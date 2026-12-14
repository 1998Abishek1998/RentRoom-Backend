import { Response } from "express";

export const responseHandler = (message: string, data: any, res: Response, statusCode: number) => {
  res.status(statusCode).json({
    message,
    data
  })
}

export const paginatedResponse = (message: string, data: any, res: Response, statusCode: number, limit: number, nextCursor: number | null) => {
  res.status(statusCode).json({
    message,
    data,
    limit,
    nextCursor,
  })
}