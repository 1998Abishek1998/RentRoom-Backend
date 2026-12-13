import { v2 as cloudinary } from 'cloudinary'
import env from './env'

const folder = (roomId: number) => `rooms/${roomId}`

// Fields for the browser to post, with the photo as `file`, straight to Cloudinary; the photo never passes through this server.
// The signature fixes the folder and formats, and Cloudinary rejects it after an hour.
export const signRoomPhotoUpload = (roomId: number) => {
    const params = { folder: folder(roomId), allowed_formats: 'jpg,jpeg,png,webp', timestamp: Math.round(Date.now() / 1000) }
    return {
        uploadUrl: `https://api.cloudinary.com/v1_1/${env.IMAGE_CLOUD_NAME}/image/upload`,
        fields: { ...params, api_key: env.IMAGE_API_KEY, signature: cloudinary.utils.api_sign_request(params, env.IMAGE_API_SECRET) },
    }
}

// Only a photo uploaded with signRoomPhotoUpload for this room; stops rooms pointing at arbitrary URLs or other rooms' photos
export const isRoomPhotoUrl = (url: string, roomId: number) =>
    url.startsWith(`https://res.cloudinary.com/${env.IMAGE_CLOUD_NAME}/image/upload/`) &&
    new RegExp(`^/(v\\d+/)?${folder(roomId)}/[\\w-]+\\.(jpe?g|png|webp)$`).test(
        url.slice(`https://res.cloudinary.com/${env.IMAGE_CLOUD_NAME}/image/upload`.length))
