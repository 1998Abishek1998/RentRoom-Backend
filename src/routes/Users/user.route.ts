import { NextFunction, Request, Response, Router } from "express";
import AppRouter from "../../interface/appRouter.interface";
import { catchAsync, responseHandler } from "../../utils/catchAndThrow";
import AppError from "../../utils/AppError";
import { deleteAddress, deleteCitizenship, updateAddress, updateCitizenship, updateUser } from "./user.handlers";
import { authenticate } from "../../middlewares/authentication.middleware";

class UserRouter implements AppRouter{
    public path = '/user'
    public router = Router()

    constructor(){
        this.initializeRoutes()
    }

    private initializeRoutes(): void {
        this.router.route(`${this.path}/:id`)
            .get(authenticate, catchAsync(this.fetchUser))
            .patch(authenticate, updateUser)

        this.router.route(`${this.path}/address/:id`)
            .patch(authenticate, updateAddress)
            .delete(authenticate, deleteAddress)

        this.router.route(`${this.path}/citizenship/:id`)
            .patch(authenticate, updateCitizenship)
            .delete(authenticate, deleteCitizenship)
    }

    private async fetchUser(req: Request, res: Response, next: NextFunction){
        if(String(req.user.id) !== req.params.id) return next(new AppError(403, 'You have no access to this user'))
        const userRepo = req.env.usersRepo
        const user = await userRepo.fetchUser(req.params.id)
        if(!user) return next(new AppError(404, 'User not found'))
        responseHandler('login successfull',{ user },res, 200)        
    }
}

export default UserRouter