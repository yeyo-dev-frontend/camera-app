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
    const sealCode = `SIGIL-${analysis.checksum.slice(0, 6)}`;
    const phaseInfo = analysis.phaseLabel || "UMBRAL ACTIVO";
    const summaryText = [
      `[${analysis.caseId}] DIAGNÓSTICO PARANORMAL · RIESGO ${analysis.threatLevel}`,
      `FASE ESPECTRAL: ${phaseInfo} · SELLO ${sealCode}`,
      `PRESENCIA EMF: ${analysis.emfReading} | PSICOFONÍA: ${analysis.frequencyHz} | FRÍO MORTAL: ${analysis.temperatureDrop}`,
      `ENTIDAD DETECTADA: ${analysis.anomalyType}`,
      `DICTAMEN FORENSE: ${analysis.verdict}`,
      `SUSURRO CAPTADO: ${analysis.whisper}`,
      `HASH: ${analysis.checksum} · ARCHIVO FORENSE`,
    ].join("\n");

    return {
      classification: "DIAGNÓSTICO PARANORMAL · EXPEDIENTE MALDITO",
      sealCode,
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
