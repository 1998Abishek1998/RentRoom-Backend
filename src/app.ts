import express, { Application, json, urlencoded } from "express";
import AppRouter from "./interface/appRouter.interface";
import helmet from "helmet";
import cors from 'cors'
import env from "./utils/env";
import morgan from "morgan";
import { errorMiddleware } from "./middlewares/error.middleware";
import AppError from "./utils/AppError";
import createRepos from "./dbRepo";
import db from "./db/dbConfig";

class App {
    public express: Application
    public port: number

    constructor(routers: AppRouter[], port: number){
        this.express = express()
        this.port = port
        this.express.set('trust proxy', env.TRUST_PROXY)

        this.initializeMiddleware()
        this.initializeRouters(routers)
        this.initializeErrorHandling()
    }

    private initializeMiddleware(): void {
        this.express.use(helmet())
        this.express.use(cors())
        this.express.use(urlencoded({ extended: false }))
        this.express.use(json())
        // One line per request; health checks are skipped so polling does not drown real traffic
        this.express.use(morgan(':date[iso] :remote-addr :method :url :status :res[content-length] :response-time ms', {
            skip: (req) => req.url === '/api/health'
        }))
        
        this.express.use((req: express.Request, res, next) => {
            req.env = {
              ...createRepos(db),
              transaction: (work) => db.transaction((trx) => work(createRepos(trx)))
            };
            next();
          });
    }

    private initializeRouters(routers: AppRouter[]): void {
        // For load balancers and uptime checks: 200 when the app can reach the database, 503 otherwise
        this.express.get('/api/health', (_req, res) => {
            db.raw('select 1')
                .then(() => res.json({ status: 'ok' }))
                .catch(() => res.status(503).json({ status: 'database unreachable' }))
        })
        routers.forEach((route) => this.express.use('/api', route.router ))
    }

    private initializeErrorHandling(): void{
        this.express.all('*', (req, _res, next) => {
            next(new AppError(404, `Can't find ${req.originalUrl} on this server!`));
        })
        this.express.use(errorMiddleware)
    }

    public listen(){
        return this.express.listen(this.port, () => console.log(`App listening on port: ${this.port}`))
    }
}

export default App