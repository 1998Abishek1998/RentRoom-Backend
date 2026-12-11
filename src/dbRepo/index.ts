import { Knex } from "knex";
import DbUsersRepo from "./users.dbrepo";
import DbAddressRepo from "./address.dbrepo";
import DbCitizenshipRepo from "./citizenship.derepo";
import DbRoomRepo from "./room.dbrepo";

const createRepos = (db: Knex) => ({
    usersRepo: new DbUsersRepo(db),
    addressRepo: new DbAddressRepo(db),
    citizenShipRepo: new DbCitizenshipRepo(db),
    roomRepo: new DbRoomRepo(db)
})

export default createRepos
