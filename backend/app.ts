import { Hono } from "hono";
import { cors } from "hono/cors";

import {
  ResponseTimeMiddleware,
  responseTimeMiddlewareInstance,
} from "./middlewares/responseTimeMiddleware.ts";
import { ApiRouter, apiRouter } from "./routes/apiRoutes.ts";

export class DarkCameraApplication {
  private readonly honoApp: Hono;
  private readonly router: ApiRouter;
  private readonly responseTimeMiddleware: ResponseTimeMiddleware;

  public constructor(
    router: ApiRouter = apiRouter,
    responseTimeMiddleware: ResponseTimeMiddleware = responseTimeMiddlewareInstance,
  ) {
    this.honoApp = new Hono();
    this.router = router;
    this.responseTimeMiddleware = responseTimeMiddleware;
    this.configureMiddlewares();
    this.configureRoutes();
  }

  private configureMiddlewares(): void {
    this.honoApp.use("*", cors());
    this.honoApp.use("*", this.responseTimeMiddleware.handle);
  }

  private configureRoutes(): void {
    this.honoApp.route("/api", this.router.createRoutes());
  }

  public getApp(): Hono {
    return this.honoApp;
  }
}

export function createApp(): Hono {
  return new DarkCameraApplication().getApp();
}

export const app: Hono = createApp();
