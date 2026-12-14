import type { Knex } from "knex";
import path from "path";
import env from "../utils/env";

// The knex CLI needs tsx to load TypeScript (TypeScript 7 has no API for ts-node), so run it as:
//   node --import tsx node_modules/knex/bin/cli.js <command> --knexfile src/db/knexfile.ts
// Create a migration: migrate:make migration_name -x ts
// Undo the last batch: migrate:rollback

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
