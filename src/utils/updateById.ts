import { Knex } from "knex";

// Changes only the fields that were sent. knex drops undefined values, but throws if nothing is left.
const updateById = async (db: Knex, table: string, id: number, values: Record<string, unknown>): Promise<void> => {
    if(Object.values(values).every((value) => value === undefined)) return
    await db(table).where({ id }).update(values)
}

export default updateById
