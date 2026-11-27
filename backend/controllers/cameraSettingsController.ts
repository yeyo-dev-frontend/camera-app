import type { Context } from "hono";

import {
  CameraSettingsService,
  cameraSettingsService,
} from "../services/cameraSettingsService.ts";
import type { CameraSettings } from "../types/domain.ts";
import { parseJsonObjectBody } from "../utils/requestBody.ts";

export class CameraSettingsController {
  private readonly service: CameraSettingsService;

  public constructor(service: CameraSettingsService = cameraSettingsService) {
    this.service = service;
  }

  public readonly getCameraSettings = (c: Context) => {
    return c.json(this.service.getSettingsPayload());
  };

  public readonly updateCameraSettings = async (c: Context) => {
    const parsed = await parseJsonObjectBody<
      Partial<Record<keyof CameraSettings, unknown>>
    >(
      c,
      "El cuerpo debe ser un objeto JSON con los ajustes de cámara.",
      "No se pudieron actualizar los ajustes de cámara.",
    );
    if (!parsed.ok) return parsed.response;
    return c.json(this.service.updateSettingsPayload(parsed.data), 200);
  };
}

export const cameraSettingsController = new CameraSettingsController();
export const getCameraSettings = cameraSettingsController.getCameraSettings;
export const updateCameraSettings =
  cameraSettingsController.updateCameraSettings;
