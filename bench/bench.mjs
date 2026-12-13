// Usage: node bench/bench.mjs [base url, default http://127.0.0.1:8000/api]
// Needs the server running on a database seeded with bench/seed.sql.
// Each run: 10 concurrent clients for 10 s; prints req/s and p95.
const api = process.argv[2] ?? 'http://127.0.0.1:8000/api'
const seconds = 10

async function load(name, request, { during } = {}) {
    const times = []
    let errors = 0
    const end = Date.now() + seconds * 1000
    const bg = during?.(end)
    await Promise.all(Array.from({ length: 10 }, async () => {
        while (Date.now() < end) {
            const t = performance.now()
            const res = await request()
            await res.arrayBuffer()
            if (res.ok) times.push(performance.now() - t); else errors++
        }
    }))
    await bg
    times.sort((a, b) => a - b)
    console.log(`${name}: ${Math.round(times.length / seconds)} req/s, p95 ${Math.round(times[Math.floor(times.length * 0.95)])} ms, ${errors} errors`)
}

const get = (path) => () => fetch(api + path)
// Logins from a different forwarded IP each, so the rate limit (per IP) does not cut them off; needs TRUST_PROXY=1
let ip = 0
const login = () => fetch(api + '/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.${++ip >> 16 & 255}.${ip >> 8 & 255}.${ip & 255}` },
    body: JSON.stringify({ username: `bench${1 + ip % 100000}`, password: 'secret12' })
})
const logins = (end) => Promise.all(Array.from({ length: 10 }, async () => {
    while (Date.now() < end) await (await login()).arrayBuffer()
}))

await load('room list', get('/room'))
await load('room list, page 50', get('/room?cursor=99500'))
await load('room search', get('/room?query=abc'))
await load('room list during logins', get('/room'), { during: logins })
