import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import AppRouter from "../../interface/appRouter.interface";
import validateschemaMiddleware from "../../middlewares/validateschema.middleware";
import UserRegistrationPayloadSchema from "./schemas/UserRegistrationPayloadSchema";
import { login, signUp } from "./auth.handlers";
import UserLoginPayloadSchema from "./schemas/UserLoginPayloadSchema";
import AppError from "../../utils/AppError";
import { beforeRegistration } from "../../middlewares/authentication.middleware";

// ponytail: in-memory and per-process; needs a shared store once there are several instances
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new AppError(429, 'Too many login attempts. Please try again later'))
})

class AuthRouter implements AppRouter{
    public path = '/auth'
    public router = Router()

    constructor(){
        this.initializeRoutes()
    }

    private initializeRoutes(): void {
        this.router.post(`${this.path}/login`, loginLimiter, validateschemaMiddleware(UserLoginPayloadSchema) ,login) 
        this.router.post(`${this.path}/signup`, validateschemaMiddleware(UserRegistrationPayloadSchema), beforeRegistration ,signUp)
    }

}

export default AuthRouter