import type { Context, MiddlewareHandler, Next } from "hono";

export class ResponseTimeMiddleware {
  public readonly handle: MiddlewareHandler = async (
    c: Context,
    next: Next,
  ): Promise<void> => {
    const start = Date.now();
    await next();
    c.header("X-Response-Time", `${Date.now() - start}ms`);
  };
}

export const responseTimeMiddlewareInstance = new ResponseTimeMiddleware();
export const responseTimeMiddleware: MiddlewareHandler =
  responseTimeMiddlewareInstance.handle;
