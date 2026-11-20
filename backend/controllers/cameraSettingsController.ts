import type { Context } from "hono";

import {
  CameraSettingsService,
  cameraSettingsService,
} from "../services/cameraSettingsService.ts";
import type { CameraSettings, ErrorResponse } from "../types/domain.ts";

export class CameraSettingsController {
  private readonly service: CameraSettingsService;

  public constructor(service: CameraSettingsService = cameraSettingsService) {
    this.service = service;
  }

  public readonly getCameraSettings = (c: Context) => {
    return c.json(this.service.getSettingsPayload());
  };

  public readonly updateCameraSettings = async (c: Context) => {
    try {
      const body =
        await c.req.json<Partial<Record<keyof CameraSettings, unknown>>>();
      return c.json(this.service.updateSettingsPayload(body), 200);
    } catch {
      const errorResponse: ErrorResponse = {
        error: "No se pudieron actualizar los ajustes de cámara.",
      };
      return c.json(errorResponse, 400);
    }
  };
}

export const cameraSettingsController = new CameraSettingsController();
export const getCameraSettings = cameraSettingsController.getCameraSettings;
export const updateCameraSettings =
  cameraSettingsController.updateCameraSettings;
