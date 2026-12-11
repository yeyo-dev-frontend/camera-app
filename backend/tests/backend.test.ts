import assert from "node:assert/strict";
import test from "node:test";

import { app, DarkCameraApplication } from "../app.ts";
import { CameraSettingsService } from "../services/cameraSettingsService.ts";
import { EvidenceCardService } from "../services/evidenceCardService.ts";
import { FrequencyService } from "../services/frequencyService.ts";
import { ParanormalAnalyzerService } from "../services/paranormalAnalyzer.ts";
import type {
  CameraSettingsPayload,
  CaptureAnalysisReport,
  EvidenceDossier,
  HealthStatusResponse,
  RemoteFrequenciesResponse,
} from "../types/domain.ts";

test("GET /api/health responds with Hono service metadata", async () => {
  const res = await app.request("/api/health");
  assert.equal(res.status, 200);
  assert.ok(res.headers.get("X-Response-Time"));
  const body = (await res.json()) as HealthStatusResponse;
  assert.equal(body.status, "ok");
  assert.equal(body.framework, "Hono");
});

test("GET /api/frequencies returns valid remote presets and filters by collection", async () => {
  const res = await app.request("/api/frequencies");
  assert.equal(res.status, 200);
  const body = (await res.json()) as RemoteFrequenciesResponse;
  assert.equal(body.status, "online");
  assert.ok(Array.isArray(body.presets));
  assert.equal(body.presets.length, 4);

  for (const preset of body.presets) {
    assert.equal(typeof preset.id, "string");
    assert.equal(typeof preset.name, "string");
    assert.equal(preset.colorMatrix.length, 20);
    assert.equal(preset.edgeColors.length, 3);
    assert.equal(typeof preset.vignetteColor, "string");
  }

  const espRes = await app.request("/api/frequencies?collection=espectral");
  const espBody = (await espRes.json()) as RemoteFrequenciesResponse;
  assert.equal(espBody.presets.length, 2);
  assert.ok(espBody.presets.every((p) => p.collection === "espectral"));

  const baseRes = await app.request("/api/frequencies?collection=clasica");
  const baseBody = (await baseRes.json()) as RemoteFrequenciesResponse;
  assert.equal(baseBody.presets.length, 0);
});

test("GET and PUT /api/camera-settings manage camera settings and scene profiles", async () => {
  const getRes = await app.request("/api/camera-settings");
  assert.equal(getRes.status, 200);
  const initial = (await getRes.json()) as CameraSettingsPayload;
  assert.ok(Array.isArray(initial.profiles));
  assert.equal(initial.settings.photoQuality, "high");

  const putRes = await app.request("/api/camera-settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      timerSeconds: 3,
      photoQuality: "max",
      flash: "auto",
      zoom: 2,
      exposureBias: -0.5,
      activeProfileId: "retrato_nocturno",
    }),
  });
  assert.equal(putRes.status, 200);
  const updated = (await putRes.json()) as CameraSettingsPayload;
  assert.equal(updated.settings.timerSeconds, 3);
  assert.equal(updated.settings.photoQuality, "max");
  assert.equal(updated.settings.flash, "auto");
  assert.equal(updated.settings.zoom, 2);
  assert.equal(updated.settings.exposureBias, -0.5);
  assert.equal(updated.settings.activeProfileId, "retrato_nocturno");
});

test("POST /api/analyze-capture computes deterministic spectral report from capture signature", async () => {
  const payload = {
    filterId: "sangre",
    filterName: "SANGRE 100%",
    intensity: 1,
    showParanormalOverlay: true,
    fileSize: 284912,
    byteSignature: "ffd8ffe000104a464946",
  };

  const res1 = await app.request("/api/analyze-capture", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  assert.equal(res1.status, 200);
  const report1 = (await res1.json()) as CaptureAnalysisReport;

  const res2 = await app.request("/api/analyze-capture", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  assert.equal(res2.status, 200);
  const report2 = (await res2.json()) as CaptureAnalysisReport;

  assert.equal(report1.caseId, report2.caseId);
  assert.equal(report1.checksum, report2.checksum);
  assert.equal(report1.emfReading, report2.emfReading);
  assert.equal(report1.whisper, report2.whisper);
  assert.ok(report1.whisper.startsWith("«") && report1.whisper.endsWith("»"));
  assert.ok(report1.caseId.startsWith("EXP-"));
  assert.ok(
    ["CRÍTICO", "ALTO", "MODERADO", "LATENTE"].includes(report1.threatLevel),
  );
});

test("POST /api/analyze-capture delivers entity-synced horror lore even on original normal photos", async () => {
  const res = await app.request("/api/analyze-capture", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      filterId: "original",
      filterName: "ORIGINAL",
      intensity: 0,
      showParanormalOverlay: true,
      entityId: "watcher_shoulder",
      entitySide: "left",
      shotFraming: "selfie",
      faceEffect: "possessed",
      fileSize: 512000,
      byteSignature: "deadbeef12345678",
    }),
  });
  assert.equal(res.status, 200);
  const report = (await res.json()) as CaptureAnalysisReport;
  assert.ok(report.anomalyType.includes("hombro izquierdo"));
  assert.ok(report.verdict.startsWith("A lente limpio y sin alteraciones"));
  assert.ok(!report.verdict.toLowerCase().includes("filtro"));
  assert.ok(!report.caseId.includes("ORIGIN"));
  assert.ok(report.whisper.startsWith("«"));

  // Normal photo without explicit entityId still produces horror lore + whisper
  const normalRes = await app.request("/api/analyze-capture", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      filterId: "original",
      filterName: "ORIGINAL",
      intensity: 0,
      showParanormalOverlay: false,
      fileSize: 310000,
      byteSignature: "0011223344556677",
    }),
  });
  assert.equal(normalRes.status, 200);
  const normalReport = (await normalRes.json()) as CaptureAnalysisReport;
  assert.ok(normalReport.anomalyType.length > 8);
  assert.ok(normalReport.verdict.length > 20);
  assert.ok(normalReport.whisper.startsWith("«"));
});

test("POST /api/evidence-dossier generates classified paranormal dossier", async () => {
  const res = await app.request("/api/evidence-dossier", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      filterId: "nocturna",
      filterName: "IR NOCTURNO",
      intensity: 0.85,
      fileSize: 192000,
      byteSignature: "a1b2c3d4e5f6",
    }),
  });
  assert.equal(res.status, 200);
  const dossier = (await res.json()) as EvidenceDossier;
  assert.ok(dossier.sealCode.startsWith("SIGIL-"));
  assert.ok(dossier.summaryText.includes("DIAGNÓSTICO PARANORMAL"));
  assert.ok(dossier.summaryText.includes("PRESENCIA EMF:"));
  assert.ok(dossier.summaryText.includes("PSICOFONÍA:"));
  assert.ok(dossier.summaryText.includes("FRÍO MORTAL:"));
  assert.ok(dossier.summaryText.includes("SUSURRO CAPTADO:"));
  assert.ok(!dossier.summaryText.toUpperCase().includes("FILTRO"));
  assert.equal(dossier.analysis.filterId, "nocturna");

  const preformattedRes = await app.request("/api/evidence-dossier", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      filterId: "noir",
      filterName: "NOIR 100%",
      intensity: 1,
      fileSize: 192000,
      byteSignature: "ff8cf1b6c181",
    }),
  });
  const preformatted = (await preformattedRes.json()) as EvidenceDossier;
  assert.ok(!preformatted.summaryText.toUpperCase().includes("FILTRO"));
  assert.ok(!preformatted.summaryText.toUpperCase().includes("NOIR"));
  assert.ok(preformatted.summaryText.includes("RIESGO "));
});

test("OOP services and application classes instantiate independently with isolated state", () => {
  const settingsSvc = new CameraSettingsService();
  assert.equal(settingsSvc.getSettingsPayload().settings.flash, "off");
  settingsSvc.updateSettingsPayload({ flash: "on" });
  assert.equal(settingsSvc.getSettingsPayload().settings.flash, "on");

  const freqSvc = new FrequencyService();
  const analyzerSvc = new ParanormalAnalyzerService(freqSvc);
  const dossierSvc = new EvidenceCardService(analyzerSvc);
  const dossier = dossierSvc.buildDossier({ filterId: "abismo", intensity: 1 });
  assert.ok(dossier.sealCode.startsWith("SIGIL-"));

  const customApp = new DarkCameraApplication().getApp();
  assert.ok(customApp);
});

test("API endpoints reject non-object JSON payloads and invalid activeProfileId cleanly", async () => {
  const isolatedApp = new DarkCameraApplication().getApp();

  for (const invalidBody of ["null", "[]", '"text"', "42"]) {
    const putRes = await isolatedApp.request("/api/camera-settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: invalidBody,
    });
    assert.equal(putRes.status, 400);

    const analyzeRes = await isolatedApp.request("/api/analyze-capture", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: invalidBody,
    });
    assert.equal(analyzeRes.status, 400);

    const dossierRes = await isolatedApp.request("/api/evidence-dossier", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: invalidBody,
    });
    assert.equal(dossierRes.status, 400);
  }

  const beforeRes = await isolatedApp.request("/api/camera-settings");
  const beforePayload = (await beforeRes.json()) as CameraSettingsPayload;

  const badProfileRes = await isolatedApp.request("/api/camera-settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ activeProfileId: "perfil_inexistente" }),
  });
  assert.equal(badProfileRes.status, 200);
  const badProfilePayload =
    (await badProfileRes.json()) as CameraSettingsPayload;
  assert.equal(
    badProfilePayload.settings.activeProfileId,
    beforePayload.settings.activeProfileId,
  );

  const settingsSvc = new CameraSettingsService();
  assert.equal(
    settingsSvc.updateSettingsPayload({ activeProfileId: "perfil_inexistente" })
      .settings.activeProfileId,
    "exploracion",
  );
  assert.doesNotThrow(() =>
    settingsSvc.updateSettingsPayload(
      null as unknown as Record<string, unknown>,
    ),
  );
  const analyzerSvc = new ParanormalAnalyzerService();
  assert.doesNotThrow(() =>
    analyzerSvc.analyzeCapture(null as unknown as Record<string, unknown>),
  );
});

test("application factories isolate camera settings", async () => {
  const first = new DarkCameraApplication().getApp();
  const second = new DarkCameraApplication().getApp();
  await first.request("/api/camera-settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ flash: "on", photoQuality: "max" }),
  });
  const response = await second.request("/api/camera-settings");
  const body = (await response.json()) as CameraSettingsPayload;
  assert.equal(body.settings.flash, "off");
  assert.equal(body.settings.photoQuality, "high");
});

test("analysis rejects inherited lore keys and unsafe numeric coercion without crashing", async () => {
  const isolatedApp = new DarkCameraApplication().getApp();
  for (const filterId of ["constructor", "__proto__", "toString"]) {
    for (const path of ["/api/analyze-capture", "/api/evidence-dossier"]) {
      const response = await isolatedApp.request(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filterId,
          entityId: filterId,
          entitySide: filterId,
          faceEffect: filterId,
          intensity: { toString: null, valueOf: null },
        }),
      });
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.ok(body);
    }
  }
});
