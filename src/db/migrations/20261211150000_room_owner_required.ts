import { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
    // Rooms created before owners were saved. Nothing says whose they are, so set them aside instead of deleting them.
    await knex.raw('create table rooms_without_owner as select * from rooms where user_id is null')
    await knex('rooms').whereNull('user_id').del()

    await knex.schema.alterTable('rooms', (table) => {
        table.dropNullable('user_id')
        table.dropUnique(['phone_number'])
    })
}

// Fails if landlords have since listed several rooms under one phone number
export async function down(knex: Knex): Promise<void> {
    await knex.schema.alterTable('rooms', (table) => {
        table.setNullable('user_id')
        table.unique(['phone_number'])
    })

    await knex.raw('insert into rooms select * from rooms_without_owner')
    await knex.schema.dropTable('rooms_without_owner')
}
