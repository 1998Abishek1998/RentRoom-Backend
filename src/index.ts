import App from './app'
import env from './utils/env'
import db from './db/dbConfig'
import { ServerResponse } from 'http'
import AuthRouter from './routes/Auth/auth.route'
import UserRouter from './routes/Users/user.route'
import RoomRouter from './routes/Room/room.route'

const app = new App(
    [
        new RoomRouter(),
        new AuthRouter(),
        new UserRouter(),
    ],
    env.SERVER_PORT
)

const server = app.listen()

// On SIGTERM/SIGINT: stop accepting connections, let in-flight requests finish, then close the DB pool.
// New connections are refused from here on, so run several instances (or a proxy that retries) for zero-drop restarts.
let closing = false
const inFlight = new Set<ServerResponse>()
server.on('request', (_req, res) => {
    if (closing) res.setHeader('Connection', 'close')
    inFlight.add(res)
    res.on('close', () => inFlight.delete(res))
})

const shutdown = (signal: string) => {
    console.log(`${signal} received, shutting down`)
    // Otherwise keep-alive connections stay open until their idle timeout and delay the exit
    closing = true
    for (const res of inFlight) if (!res.headersSent) res.setHeader('Connection', 'close')
    server.close(() => db.destroy().then(() => process.exit(0)))
    // A stuck request must not block the restart forever
    setTimeout(() => {
        console.error('Shutdown timed out, exiting')
        process.exit(1)
    }, 10_000).unref()
}
process.once('SIGTERM', shutdown)
process.once('SIGINT', shutdown)