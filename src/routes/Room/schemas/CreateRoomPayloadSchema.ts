import { isValidPhoneNumber } from "../../../utils/validators"
import z from "../../../utils/zod"

const CreateRoomPayloadSchema = z.object({
    description: z.string({ error: 'Please enter your description.'}),
    phoneNumber: z.string({ error: 'Please enter your phone number.'}).refine((val) => isValidPhoneNumber(val), 'Please enter a valid phone number.'),
    roomType: z.string({ error: 'Please provide a room type.' }),
    address: z.string({ error: 'Please enter your address.'}),
    isParkingAvailable: z.boolean({ error: 'Please provide valid parking status.' }).optional(),
    lat: z.number({ error: 'Please provide address latitude. '}),
    lng: z.number({ error: 'Please provide address longitude. '}),
    roomName: z.string().optional().default('TestRoom'),
    price: z.number({ error: 'Please enter the price for the room.'}),
    isUser: z.boolean().default(false)
})

export type CreateRoomPayload = z.infer<typeof CreateRoomPayloadSchema>

export default CreateRoomPayloadSchema