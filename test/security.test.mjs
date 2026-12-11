// Starts the built server on port 8199 against the database in .env, and adds two users to it.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import jwt from 'jsonwebtoken'

const entry = fileURLToPath(new URL('../dist/index.js', import.meta.url))
const api = 'http://127.0.0.1:8199/api'
const run = `${Date.now()}`
let server, alice, bob

const call = (path, { token, body } = {}) => fetch(api + path, {
    method: body ? 'POST' : 'GET',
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

after(() => server.kill())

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
    assert.notEqual((await call(`/user/${alice.id}`, { token })).status, 200)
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

test('login is rate limited', async () => {
    const statuses = []
    for (let i = 0; i < 21; i++) statuses.push((await call('/auth/login', { body: { username: 'nobody', password: 'x' } })).status)
    assert.deepEqual(statuses, [...Array(20).fill(404), 429])
})

// Last, because the old code dies here
test('a malformed user id does not kill the server', async () => {
    assert.equal((await call('/user/abc', { token: alice.token })).status, 403)
    assert.equal((await call('/room')).status, 200)
})
