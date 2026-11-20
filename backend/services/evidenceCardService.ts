import type { CaptureAnalysisInput, EvidenceDossier } from "../types/domain.ts";
import {
  ParanormalAnalyzerService,
  paranormalAnalyzerService,
} from "./paranormalAnalyzer.ts";

export class EvidenceCardService {
  private readonly analyzer: ParanormalAnalyzerService;

  public constructor(
    analyzer: ParanormalAnalyzerService = paranormalAnalyzerService,
  ) {
    this.analyzer = analyzer;
  }

  public buildDossier(
    payload: CaptureAnalysisInput = {},
    now: Date = new Date(),
  ): EvidenceDossier {
    const analysis = this.analyzer.analyzeCapture(payload, now);
    const summaryText = [
      `[${analysis.caseId}] CLASIFICACIÓN: ${analysis.threatLevel}`,
      `FILTRO: ${analysis.filterName} (${analysis.intensity}%)`,
      `LECTURA EMF: ${analysis.emfReading} | FRECUENCIA: ${analysis.frequencyHz} | ΔT: ${analysis.temperatureDrop}`,
      `ANOMALÍA: ${analysis.anomalyType}`,
      `DICTAMEN: ${analysis.verdict}`,
      `HASH: ${analysis.checksum}`,
    ].join("\n");

    return {
      classification: "NIVEL 4 · EVIDENCIA ESPECTRAL",
      sealCode: `SIGIL-${analysis.checksum.slice(0, 6)}`,
      summaryText,
      analysis,
    };
  }
}

export const evidenceCardService = new EvidenceCardService();

export function buildEvidenceDossier(
  payload: CaptureAnalysisInput = {},
  now: Date = new Date(),
): EvidenceDossier {
  return evidenceCardService.buildDossier(payload, now);
}
