import { Knex } from "knex";
import RoomRepo, { RoomsFilter } from "../repo/room.repo";
import { CreateRoomPayload } from "../routes/Room/schemas/CreateRoomPayloadSchema";
import { IdInterface } from "../repo/users.repo";
import updateById from "../utils/updateById";
import { UpdateRoomPayload } from "../routes/Room/schemas/UpdateRoomPayloadSchema";

class DbRoomRepo implements RoomRepo{
    private db : Knex

    constructor(db: Knex){
        this.db = db
    }
    async updateRooms(payload: UpdateRoomPayload, id: number): Promise<any> {
        return updateById(this.db, 'rooms', id, {
            phone_number: payload.phoneNumber,
            description: payload.description,
            is_active: payload.isActive,
            is_verified: payload.isVerified,
            is_available: payload.isAvailable,
            is_parking_available: payload.isParkingAvailable,
            room_slug: payload.roomSlug,
            room_type: payload.roomType,
            images: payload.images,
            room_name: payload.roomName,
            price: payload.price
        })
    }

    async createRoom(payload: CreateRoomPayload , addressId: IdInterface, userId: string): Promise<any> {
        const room = await this.db('rooms').insert({
            description: payload.description,
            address_id: addressId,
            user_id: userId,
            phone_number: payload.phoneNumber,
            room_slug: `${payload.roomName}-${payload.roomType}-${payload.price}`,
            room_type: payload.roomType,
            price: payload.price,
            room_name: payload.roomName,
            is_parking_available: payload.isParkingAvailable
        }).returning('id')

        if(room.length < 0) return undefined
        else return room[0].id
    }

    async fetchRooms(filter: RoomsFilter){
        // Query values arrive as strings; anything unparsable falls back to the default
        const limit = Math.min(Math.max(parseInt(String(filter.limit)) || 10, 1), 50);
        const cursor = /^\d{1,9}$/.test(String(filter.cursor)) ? Number(filter.cursor) : undefined;

        const query = this.db('rooms as r')
                .join('users as u', 'u.id','r.user_id')
                .join('address as a','a.id', 'r.address_id')
                .where((builder) => {
                    if (filter.roomType) {
                        builder.where('r.room_type', filter.roomType);
                    }
                    if (cursor) {
                        builder.where('r.id', '<', cursor);
                    }
                    if (filter.id) {
                        builder.where('r.id', filter.id);
                    }
                    
                    if (filter.isActive) {
                        builder.where('r.is_active', filter.isActive);
                    }
                    if (filter.isAvailable) {
                        builder.where('r.is_available', filter.isAvailable);
                    }
                    if (filter.isVerified) {
                        builder.where('r.is_verified', filter.isVerified);
                    }
                    if (filter.isParkingAvaible) {
                        builder.where('r.is_parking_available', filter.isParkingAvaible);
                    }
                    if (filter.query) {
                        builder.andWhere(afterAndBuilder => {
                          afterAndBuilder.orWhereILike('r.room_name', `%${filter.query}%`)
                        });
                    }
                })

        const rooms = await query
            .orderBy('r.id', 'desc')
            .limit(limit)
            .select(
              `r.id`,
              `r.user_id as user_id`,
              `r.address_id as address_id`,
              `u.username`,
              `r.phone_number as room_contact_number`,
              `u.phone_number`,
              `r.description`,
              `r.is_active`,
              `r.is_verified`,
              `r.is_available`,
              `r.is_parking_available`,
              `r.room_name`,
              `r.price`,
              `r.room_slug`,
              `r.room_type`,
              `r.images`,
              `a.address_name`,
            )

        const payload = rooms.map((itm) => {
            let val = Object.assign({
                id: itm.id,
                userId: itm.user_id,
                addressId: itm.address_id,
                username: itm.username,
                phoneNumber: itm.phone_number,
                description: itm.description,
                isActive: itm.is_active,
                isVerified: itm.is_verified,
                isAvailable: itm.is_available,
                isParkingAvaible: itm.is_parking_available,
                roomSlug: itm.room_slug,
                roomType: itm.room_type,
                images: itm.images,
                addressName: itm.address_name,
                roomName: itm.room_name,
                price: itm.price
                })
            return val
        })

        return {
            limit,
            // A full page means there may be more; the client sends this back as ?cursor=
            nextCursor: rooms.length === limit ? rooms[rooms.length - 1].id : null,
            room: payload
        }
    }

    async fetchSingleRoom(id: Number): Promise<any> {
        const room = await this.db('rooms as r').select().where('r.id','=', id).first()
        return room
    }
}

export default DbRoomRepo