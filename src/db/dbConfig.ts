import knex from "knex";
import dbConfig from "./knexfile";

// Timeouts for the running app only; migrations use knexfile.ts as is, since an index build can take longer
const db = knex({
    ...dbConfig,
    connection: {
        ...(dbConfig.connection as object),
        connectionTimeoutMillis: 5000, // connecting to Postgres
        statement_timeout: 5000,       // Postgres cancels any query running longer
    },
    // Waiting for a free pooled connection when all are busy; the default is 60 s
    acquireConnectionTimeout: 5000,
})
export default db
