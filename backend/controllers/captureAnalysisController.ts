import type { Context } from "hono";

import {
  EvidenceCardService,
  evidenceCardService,
} from "../services/evidenceCardService.ts";
import {
  ParanormalAnalyzerService,
  paranormalAnalyzerService,
} from "../services/paranormalAnalyzer.ts";
import type { CaptureAnalysisInput, ErrorResponse } from "../types/domain.ts";

export class CaptureAnalysisController {
  private readonly analyzerService: ParanormalAnalyzerService;
  private readonly dossierService: EvidenceCardService;

  public constructor(
    analyzerService: ParanormalAnalyzerService = paranormalAnalyzerService,
    dossierService: EvidenceCardService = evidenceCardService,
  ) {
    this.analyzerService = analyzerService;
    this.dossierService = dossierService;
  }

  public readonly analyzeCapture = async (c: Context) => {
    try {
      const body = await c.req.json<CaptureAnalysisInput>();
      const report = this.analyzerService.analyzeCapture(body, new Date());
      return c.json(report, 200);
    } catch {
      const errorResponse: ErrorResponse = {
        error: "No se pudo analizar la captura seleccionada.",
      };
      return c.json(errorResponse, 400);
    }
  };

  public readonly createEvidenceDossier = async (c: Context) => {
    try {
      const body = await c.req.json<CaptureAnalysisInput>();
      const dossier = this.dossierService.buildDossier(body, new Date());
      return c.json(dossier, 200);
    } catch {
      const errorResponse: ErrorResponse = {
        error: "No se pudo generar el expediente de captura.",
      };
      return c.json(errorResponse, 400);
    }
  };
}

export const captureAnalysisController = new CaptureAnalysisController();
export const analyzeCapture = captureAnalysisController.analyzeCapture;
export const createEvidenceDossier =
  captureAnalysisController.createEvidenceDossier;
