import type { Context } from "hono";

import type { HealthStatusResponse } from "../types/domain.ts";

export class HealthController {
  private readonly serviceName: string;

  public constructor(serviceName: string = "dark-camera-hono-api") {
    this.serviceName = serviceName;
  }

  public readonly getHealthStatus = (c: Context) => {
    const payload: HealthStatusResponse = {
      status: "ok",
      service: this.serviceName,
      framework: "Hono",
      environment: process.env.NODE_ENV || "development",
      timestamp: new Date().toISOString(),
    };
    return c.json(payload);
  };
}

export const healthController = new HealthController();
export const getHealthStatus = healthController.getHealthStatus;
