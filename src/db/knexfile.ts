import type { Knex } from "knex";
import path from "path";
import env from "../utils/env";

// Create new migration
// knex migrate:make migration_name --migrations-directory src/db/migrations -x ts

// migration up or down
// knex migrate:{down/up} --knexfile src/db/migrations/{migration_filename}

const dbConfig: Knex.Config = {
  client: 'pg',
  connection: {
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME
  },
  migrations: {
    directory: path.join(__dirname, 'migrations')
  },
};

export default dbConfig;
