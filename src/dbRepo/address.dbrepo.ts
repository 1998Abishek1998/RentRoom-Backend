import { Knex } from "knex";
import { UserRegistrationPayload } from "../routes/Auth/schemas/UserRegistrationPayloadSchema";
import { UpdateRoomPayload } from "../routes/Room/schemas/UpdateRoomPayloadSchema";
import updateById from "../utils/updateById";
import AddressRepo from "../repo/address.repo";

class DbAddressRepo implements AddressRepo{
    private db: Knex
    
    constructor(db: Knex){
        this.db = db
    }
   
    async addressRegistration(payload: UserRegistrationPayload): Promise<number | undefined> {

        const result = await this.db.insert({
            "address_name": payload.address,
            "lat": payload.lat,
            "lng": payload.lng,
            "is_user": payload.isUser
        }).into('address').returning('id')
        
        if(result.length < 0) return undefined
        else return result[0].id
    }

    async updateAddress(payload: UpdateRoomPayload, id: number): Promise<any> {
        return updateById(this.db, 'address', id, {
            address_name: payload.address,
            lat: payload.lat,
            lng: payload.lng
        })
    }

}

export default DbAddressRepo