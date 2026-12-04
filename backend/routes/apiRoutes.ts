import { Hono } from "hono";

import { CameraSettingsController } from "../controllers/cameraSettingsController.ts";
import { CameraSettingsService } from "../services/cameraSettingsService.ts";
import {
  CaptureAnalysisController,
  captureAnalysisController,
} from "../controllers/captureAnalysisController.ts";
import {
  FrequencyController,
  frequencyController,
} from "../controllers/frequencyController.ts";
import {
  HealthController,
  healthController,
} from "../controllers/healthController.ts";

export class ApiRouter {
  private readonly healthCtrl: HealthController;
  private readonly frequencyCtrl: FrequencyController;
  private readonly cameraSettingsCtrl: CameraSettingsController;
  private readonly captureAnalysisCtrl: CaptureAnalysisController;

  public constructor(
    healthCtrl: HealthController = healthController,
    frequencyCtrl: FrequencyController = frequencyController,
    cameraSettingsCtrl: CameraSettingsController = new CameraSettingsController(
      new CameraSettingsService(),
    ),
    captureAnalysisCtrl: CaptureAnalysisController = captureAnalysisController,
  ) {
    this.healthCtrl = healthCtrl;
    this.frequencyCtrl = frequencyCtrl;
    this.cameraSettingsCtrl = cameraSettingsCtrl;
    this.captureAnalysisCtrl = captureAnalysisCtrl;
  }

  public createRoutes(): Hono {
    const api = new Hono();

    api.get("/health", this.healthCtrl.getHealthStatus);
    api.get("/frequencies", this.frequencyCtrl.listFrequencies);
    api.get("/camera-settings", this.cameraSettingsCtrl.getCameraSettings);
    api.put("/camera-settings", this.cameraSettingsCtrl.updateCameraSettings);
    api.post("/analyze-capture", this.captureAnalysisCtrl.analyzeCapture);
    api.post(
      "/evidence-dossier",
      this.captureAnalysisCtrl.createEvidenceDossier,
    );

    return api;
  }
}

export const apiRouter = new ApiRouter();

export function createApiRoutes(): Hono {
  return apiRouter.createRoutes();
}
