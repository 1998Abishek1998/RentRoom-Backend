import { CreateRoomPayload } from "../routes/Room/schemas/CreateRoomPayloadSchema"
import { UpdateRoomPayload } from "../routes/Room/schemas/UpdateRoomPayloadSchema"
import { UserRegistrationPayload } from "../routes/Auth/schemas/UserRegistrationPayloadSchema"

interface AddressRepo{
    addressRegistration(payload: UserRegistrationPayload | CreateRoomPayload ): Promise<any>
    updateAddress(payload: UpdateRoomPayload, id: number): Promise<any>
}
  
export default AddressRepo
