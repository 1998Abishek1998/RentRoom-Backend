import path from 'path'
import { config } from 'dotenv'
import { cleanEnv, makeValidator, num, port, str } from 'envalid'

// Resolved from this file because the knex CLI changes the working directory to src/db
config({ path: path.join(__dirname, '../../.env'), quiet: true })

const secret = makeValidator((input: string) => {
    if (input.length < 32) throw new Error('must be at least 32 characters')
    return input
})

const env = cleanEnv(process.env, {
    NODE_ENV: str({ default: 'development'}),
    DB_NAME: str(),
    DB_HOST: str(),
    DB_PASSWORD: str(),
    DB_USER: str(),
    DB_PORT: port({ default: 5432 }),
    SERVER_PORT: port({ default: 8000}),
    // Number of reverse proxies in front of the app, so rate limiting sees real client IPs
    TRUST_PROXY: num({ default: 0 }),
    JWT_SECRET_KEY: secret({ desc: 'Generate with: openssl rand -hex 32' }),
    JWT_EXPIRES_IN: str({ default: '2D'}),
    IMAGE_CLOUD_NAME: str(),
    IMAGE_API_KEY: str(),
    IMAGE_API_SECRET: str()
})

export default env
