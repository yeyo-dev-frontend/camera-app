import { serve, type ServerType } from "@hono/node-server";
import type { Hono } from "hono";

import { app } from "./app.ts";

export class DarkCameraServer {
  private readonly application: Hono;
  private readonly port: number;
  private readonly hostname: string;
  private serverInstance: ServerType | null = null;

  public constructor(
    application: Hono = app,
    port: number = Number(process.env.PORT) || 3000,
    hostname: string = process.env.HOST || "0.0.0.0",
  ) {
    this.application = application;
    this.port = port;
    this.hostname = hostname;
  }

  public start(): ServerType {
    this.serverInstance = serve(
      {
        fetch: this.application.fetch,
        port: this.port,
        hostname: this.hostname,
      },
      (info) => {
        console.log(
          `[DARK-CAMERA BACKEND] Hono escuchando en http://localhost:${info.port}`,
        );
        console.log(
          `[ENDPOINTS] GET /api/health | GET /api/frequencies | POST /api/analyze-capture | POST /api/evidence-dossier`,
        );
      },
    );

    this.registerSignalHandlers();
    return this.serverInstance;
  }

  public readonly shutdown = (): void => {
    if (!this.serverInstance) {
      process.exit(0);
    }
    this.serverInstance.close(() => {
      process.exit(0);
    });
  };

  private registerSignalHandlers(): void {
    process.on("SIGINT", this.shutdown);
    process.on("SIGTERM", this.shutdown);
  }
}

const server = new DarkCameraServer();
server.start();
