import { Knex } from "knex";

// Lets `room_name ILIKE '%term%'` (room search) use an index. pg_trgm is a trusted extension, so the DB owner can create it.
export async function up(knex: Knex): Promise<void> {
    await knex.raw('create extension if not exists pg_trgm')
    await knex.raw('create index rooms_room_name_trgm on rooms using gin (room_name gin_trgm_ops)')
}

// Leaves the extension, since something else may use it
export async function down(knex: Knex): Promise<void> {
    await knex.raw('drop index rooms_room_name_trgm')
}
