import type { Context } from "hono";

import {
  EvidenceCardService,
  evidenceCardService,
} from "../services/evidenceCardService.ts";
import {
  ParanormalAnalyzerService,
  paranormalAnalyzerService,
} from "../services/paranormalAnalyzer.ts";
import type { CaptureAnalysisInput } from "../types/domain.ts";
import { parseJsonObjectBody } from "../utils/requestBody.ts";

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
    const parsed = await parseJsonObjectBody<CaptureAnalysisInput>(
      c,
      "El cuerpo debe ser un objeto JSON válido para analizar.",
      "No se pudo analizar la captura seleccionada.",
    );
    if (!parsed.ok) return parsed.response;
    return c.json(
      this.analyzerService.analyzeCapture(parsed.data, new Date()),
      200,
    );
  };

  public readonly createEvidenceDossier = async (c: Context) => {
    const parsed = await parseJsonObjectBody<CaptureAnalysisInput>(
      c,
      "El cuerpo debe ser un objeto JSON válido para el expediente.",
      "No se pudo generar el expediente de captura.",
    );
    if (!parsed.ok) return parsed.response;
    return c.json(
      this.dossierService.buildDossier(parsed.data, new Date()),
      200,
    );
  };
}

export const captureAnalysisController = new CaptureAnalysisController();
export const analyzeCapture = captureAnalysisController.analyzeCapture;
export const createEvidenceDossier =
  captureAnalysisController.createEvidenceDossier;
