import { Request, RequestHandler } from "express";
import { catchAsync, paginatedResponse, responseHandler } from "../../utils/catchAndThrow";
import AppError from "../../utils/AppError";
import { isRoomPhotoUrl, signRoomPhotoUpload } from "../../utils/cloudinary";

const findRoom = async (req: Request) => {
    const { roomId } = req.params
    // Anything else is not a valid id column value, and Postgres would raise an error
    const room = /^\d{1,9}$/.test(roomId) && await req.env.roomRepo.fetchSingleRoom(Number(roomId))
    if(!room) throw new AppError(404, 'Room not found')
    return room
}

export const createRoom: RequestHandler = catchAsync( async(req, res) => {
    const room = await req.env.transaction(async ({ addressRepo, roomRepo }) => {
        const addr = await addressRepo.addressRegistration(req.body)
        return roomRepo.createRoom(req.body, addr, req.user.id)
    })

    responseHandler('Room has been created', { room }, res, 200)
})

export const getAllRooms: RequestHandler = catchAsync( async(req, res, next) => {
    const room = await req.env.roomRepo.fetchRooms(req.query)
    if(!room.room) return next(new AppError(404, 'Could not fetch room currently'))
    paginatedResponse('room list fetch successfully.', room.room, res, 200, room.limit, room.nextCursor)
})

export const getSingleRoom: RequestHandler = catchAsync( async(req, res) => {
    responseHandler('room fetched successfully', await findRoom(req), res, 200)
})

const findOwnRoom = async (req: Request) => {
    const room = await findRoom(req)
    if(room.user_id !== req.user.id && req.user.role !== 'admin') throw new AppError(403, 'You have no access to this room')
    return room
}

export const signPhotoUpload: RequestHandler = catchAsync( async(req, res) => {
    const room = await findOwnRoom(req)
    responseHandler('upload signed', signRoomPhotoUpload(room.id), res, 200)
})

export const updateRoom: RequestHandler = catchAsync( async(req, res, next) => {
    const room = await findOwnRoom(req)
    const isAdmin = req.user.role === 'admin'

    if(req.body.images !== undefined && !isRoomPhotoUrl(req.body.images, room.id)) return next(new AppError(400, 'Upload the photo with POST /room/:roomId/photo first'))
    // Otherwise owners could verify their own rooms
    if(req.body.isVerified !== undefined && !isAdmin) return next(new AppError(403, 'Only an admin can verify a room'))

    await req.env.transaction(async ({ addressRepo, roomRepo }) => {
        await addressRepo.updateAddress(req.body, room.address_id)
        await roomRepo.updateRooms(req.body, room.id)
    })
    responseHandler('room updated sucessfully', '', res, 200)
})
