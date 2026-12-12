import { isValidEmail, isValidPassword, isValidPhoneNumber, minPasswordLen } from "../../../utils/validators"
import z from "../../../utils/zod"

const UserRegistrationPayloadSchema = z.object({
    username: z.string({ error: 'Please enter your username.'}),
    firstName: z.string({ error: 'Please enter your first name.'}),
    lastName: z.string({ error: 'Please enter your last name.'}),
    email: z.string({ error: 'Please enter your email.'}).refine((val) => isValidEmail(val), 'Please enter a valid email.'),
    phoneNumber: z.string({ error: 'Please enter your phone number.'}).refine((val) => isValidPhoneNumber(val), 'Please enter a valid phone number.'),
    password: z.string({ error: 'Please enter your password.'}).refine((val) => isValidPassword(val), `Password must be at least ${minPasswordLen} characters and contain a letter or symbol followed by a number.`),
    address: z.string({ error: 'Please enter your address.'}),
    lat: z.number({ error: 'Please provide address latitude. '}),
    lng: z.number({ error: 'Please provide address longitude. '}),
    citizenshipNumber: z.string({ error: 'Please enter your citizenship number '}),
    isUser: z.boolean({error: 'Please verify the address is of user or room'})
})

export type UserRegistrationPayload = z.infer<typeof UserRegistrationPayloadSchema>

export default UserRegistrationPayloadSchema