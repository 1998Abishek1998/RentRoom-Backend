// Starts the built server on port 8199 against the database in .env, and leaves some rows in it.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { connect } from 'node:net'
import { once } from 'node:events'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import 'dotenv/config'
import pg from 'pg'
import jwt from 'jsonwebtoken'

const entry = fileURLToPath(new URL('../dist/index.js', import.meta.url))
const api = 'http://127.0.0.1:8199/api'
const run = `${Date.now()}`
let server, alice, bob

const db = new pg.Pool({
    host: process.env.DB_HOST, port: process.env.DB_PORT, user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, database: process.env.DB_NAME
})

const call = (path, { token, body, method } = {}) => fetch(api + path, {
    method: method ?? (body ? 'POST' : 'GET'),
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body)
})

const person = (n, extra) => ({
    username: `test${n}${run}`, firstName: 'a', lastName: 'b', email: `test${n}${run}@example.com`,
    phoneNumber: `${n}${run.slice(-9)}`, password: 'secret12', address: 'ktm', lat: 27.7, lng: 85.3,
    citizenshipNumber: `${n}-${run}`, isUser: true, ...extra
})

before(async () => {
    server = spawn(process.execPath, [entry], { env: { ...process.env, SERVER_PORT: '8199' }, stdio: ['ignore', 'ignore', 'inherit'] })
    for (let i = 0; ; i++) {
        try { await call('/room'); break } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 100)) }
    }
    alice = (await (await call('/auth/signup', { body: person(1, { role: 'admin' }) })).json()).data
    bob = (await (await call('/auth/signup', { body: person(2) })).json()).data
})

after(() => { server.kill(); return db.end() })

test('signup ignores a requested role', () => assert.equal(alice.role, 'user'))

test('signup rejects weak passwords', async () => {
    for (const password of ['x', 'abc123', 'longpassword'])
        assert.equal((await call('/auth/signup', { body: person(3, { password }) })).status, 400, password)
})

test('users read their own profile only', async () => {
    assert.equal((await call(`/user/${alice.id}`, { token: alice.token })).status, 200)
    assert.equal((await call(`/user/${bob.id}`, { token: alice.token })).status, 403)
})

test('a token signed with the old default secret is rejected', async () => {
    const token = jwt.sign({ id: alice.id }, 'somesecret@$%^&*')
    assert.equal((await call(`/user/${alice.id}`, { token })).status, 401)
})

test('server refuses to boot without a strong JWT secret', () => {
    for (const JWT_SECRET_KEY of ['', 'somesecret@$%^&*']) {
        const { status } = spawnSync(process.execPath, [entry], { env: { ...process.env, SERVER_PORT: '8198', JWT_SECRET_KEY }, timeout: 3000 })
        assert.equal(status, 1)
    }
})

test('server takes its database settings from env', async () => {
    // Nothing listens on port 1, so a server that honours DB_PORT cannot list rooms
    const other = spawn(process.execPath, [entry], { env: { ...process.env, SERVER_PORT: '8198', DB_PORT: '1' }, stdio: 'ignore' })
    try {
        let res
        for (let i = 0; !res; i++) {
            try { res = await fetch('http://127.0.0.1:8198/api/room') } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 100)) }
        }
        assert.equal(res.status, 500)
    } finally { other.kill() }
})

test('errors get a response whatever NODE_ENV is', async () => {
    const other = spawn(process.execPath, [entry], { env: { ...process.env, SERVER_PORT: '8198', NODE_ENV: 'staging' }, stdio: 'ignore' })
    try {
        const get = () => fetch('http://127.0.0.1:8198/nope', { signal: AbortSignal.timeout(3000) })
        let res
        for (let i = 0; !res; i++) {
            try { res = await get() } catch (e) { if (i > 50 || e.name === 'TimeoutError') throw e; await new Promise(r => setTimeout(r, 100)) }
        }
        assert.equal(res.status, 404)
        assert.equal((await res.json()).stack, undefined)
    } finally { other.kill() }
})

const room = (extra) => ({
    description: 'd', phoneNumber: alice.phoneNumber, roomType: '1', address: 'ktm', lat: 27.7, lng: 85.3,
    price: 5000, roomName: `Room ${run}`, isParkingAvailable: true, ...extra
})
const list = async () => (await (await call(`/room?query=${run}`)).json()).data
const getRoom = async (id) => (await (await call(`/room/${id}`, { token: alice.token })).json()).data
const update = async (id, token, body) => (await call(`/room/${id}`, { method: 'PUT', token, body })).status
const create = async () => (await (await call('/room', { token: alice.token, body: room() })).json()).data.room

test('a created room is listed under its owner, and one landlord can list several', async () => {
    const ids = [await create(), await create()]
    const rooms = await list()
    assert.deepEqual(rooms.map(r => r.id).sort((a, b) => a - b), ids)
    for (const r of rooms) {
        assert.equal(r.userId, alice.id)
        assert.equal(r.roomName, `Room ${run}`)
        assert.equal(r.price, 5000)
    }
})

test('rooms page newest first by cursor, at most 50 per page', async () => {
    const ids = [await create(), await create(), await create()].reverse()
    const page = async (q) => (await call(`/room?query=${run}&${q}`)).json()
    const first = await page('limit=2')
    assert.deepEqual(first.data.slice(0, 2).map(r => r.id), ids.slice(0, 2))
    assert.equal(first.nextCursor, ids[1])
    const second = await page(`limit=2&cursor=${first.nextCursor}`)
    assert.equal(second.data[0].id, ids[2])
    for (const q of ['limit=100000', 'limit=-1', 'limit=abc', 'cursor=abc']) assert.equal((await call(`/room?${q}`)).status, 200, q)
    const big = await (await call('/room?limit=100000')).json()
    assert.equal(big.limit, 50)
    assert.ok(big.data.length <= 50)
})

test('an owner can update a room, including to false', async () => {
    const id = await create()
    assert.equal(await update(id, alice.token, { isActive: false, isParkingAvailable: false, price: 6000, address: 'pokhara' }), 200)
    const r = await getRoom(id)
    assert.deepEqual([r.is_active, r.is_parking_available, r.price], [false, false, 6000])
    assert.deepEqual([r.room_name, r.description], [`Room ${run}`, 'd'], 'fields not sent stay as they were')
    const { rows } = await db.query('select address_name, lng from address where id = $1', [r.address_id])
    assert.equal(rows[0].address_name, 'pokhara')
    assert.ok(Math.abs(rows[0].lng - 85.3) < 0.001)
    assert.equal(await update(id, alice.token, {}), 200)
})

test('only the owner or an admin can update a room, and only an admin can verify one', async () => {
    const id = await create()
    assert.equal(await update(id, bob.token, { price: 1 }), 403)
    assert.equal((await getRoom(id)).price, 5000)
    assert.equal(await update(id, alice.token, { isVerified: true }), 403)
    await db.query("update users set role = 'admin' where id = $1", [bob.id])
    assert.equal(await update(id, bob.token, { isVerified: true }), 200)
    await db.query("update users set role = 'user' where id = $1", [bob.id])
    assert.equal((await getRoom(id)).is_verified, true)
})

test('room photos: only the owner gets a signed upload, and only that room\'s uploads can be saved', async () => {
    const id = await create(), other = await create()
    const sign = (token) => call(`/room/${id}/photo`, { method: 'POST', token })
    assert.equal((await sign(bob.token)).status, 403)
    const { uploadUrl, fields } = (await (await sign(alice.token)).json()).data
    assert.equal(uploadUrl, `https://api.cloudinary.com/v1_1/${process.env.IMAGE_CLOUD_NAME}/image/upload`)
    assert.equal(fields.folder, `rooms/${id}`)
    assert.equal(fields.api_secret, undefined)
    // Cloudinary's rule: sha1 of the sorted signed params joined with &, then the secret
    const { signature, api_key, ...signed } = fields
    const plain = Object.keys(signed).sort().map(k => `${k}=${signed[k]}`).join('&') + process.env.IMAGE_API_SECRET
    assert.equal(signature, createHash('sha1').update(plain).digest('hex'))

    const base = `https://res.cloudinary.com/${process.env.IMAGE_CLOUD_NAME}/image/upload`
    for (const images of ['https://example.com/a.jpg', `${base}/v1/rooms/${other}/a.jpg`, `${base}/v1/rooms/${id}/a.svg`, `${base}/v1/rooms/${id}/../${other}/a.jpg`])
        assert.equal(await update(id, alice.token, { images }), 400, images)
    assert.equal(await update(id, alice.token, { images: `${base}/v1/rooms/${id}/a.jpg` }), 200)
    assert.equal((await getRoom(id)).images, `${base}/v1/rooms/${id}/a.jpg`)
})

test('missing rooms return 404 and bad tokens 401', async () => {
    for (const id of ['999999999', '99999999999', 'abc', '1.5']) {
        assert.equal((await call(`/room/${id}`, { token: alice.token })).status, 404, id)
        assert.equal(await update(id, alice.token, { price: 1 }), 404, id)
    }
    const expired = jwt.sign({ id: alice.id }, process.env.JWT_SECRET_KEY, { expiresIn: -1 })
    for (const token of ['junk', expired]) assert.equal((await call('/room/1', { token })).status, 401)
})

test('failed signups and rooms leave no orphan addresses', async () => {
    const address = `orphan ${run}`
    const { citizenshipNumber } = person(1)
    assert.equal((await call('/auth/signup', { body: person(4, { address, citizenshipNumber }) })).status, 402)
    assert.notEqual((await call('/room', { token: alice.token, body: room({ address, roomType: '999' }) })).status, 200)
    assert.equal((await db.query('select 1 from address where address_name = $1', [address])).rowCount, 0)
})

test('an underscore in a username is not a wildcard', async () => {
    assert.equal((await call('/auth/signup', { body: person(5, { username: `tes_1${run}` }) })).status, 200)
})

test('login is rate limited', async () => {
    const statuses = []
    for (let i = 0; i < 21; i++) statuses.push((await call('/auth/login', { body: { username: 'nobody', password: 'x' } })).status)
    assert.deepEqual(statuses, [...Array(20).fill(404), 429])
})

test('health check reports the database', async () => {
    const res = await call('/health')
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { status: 'ok' })
})

test('SIGTERM lets an in-flight request finish, then exits cleanly', async () => {
    const other = spawn(process.execPath, [entry], { env: { ...process.env, SERVER_PORT: '8197' }, stdio: ['ignore', 'pipe', 'inherit'] })
    try {
        await once(other.stdout, 'data')  // "App listening"
        // Send half a login request so it is in flight when the signal arrives
        const body = JSON.stringify({ username: 'nobody', password: 'x' })
        const socket = connect(8197, '127.0.0.1')
        await once(socket, 'connect')
        socket.write(`POST /api/auth/login HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: ${body.length}\r\n\r\n${body.slice(0, 5)}`)
        await new Promise(r => setTimeout(r, 200))
        other.kill('SIGTERM')
        await new Promise(r => setTimeout(r, 200))
        socket.write(body.slice(5))
        let reply = ''
        socket.on('data', d => { reply += d })
        const [code] = await once(other, 'exit')
        assert.match(reply, /^HTTP\/1.1 404/)
        assert.match(reply, /connection: close/i)
        assert.equal(code, 0)
    } finally { other.kill() }
})

// Last, because the old code dies here
test('a malformed user id does not kill the server', async () => {
    assert.equal((await call('/user/abc', { token: alice.token })).status, 403)
    assert.equal((await call('/room')).status, 200)
})
