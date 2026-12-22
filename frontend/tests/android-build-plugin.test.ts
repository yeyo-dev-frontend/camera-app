import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const withAndroidBuildOptimizations = require("../plugins/withAndroidBuildOptimizations");

test("withAndroidBuildOptimizations registers expected Expo config plugin mods and eas.json overrides", () => {
  assert.equal(typeof withAndroidBuildOptimizations, "function");

  const pluginSource = fs.readFileSync(
    path.join(__dirname, "..", "plugins", "withAndroidBuildOptimizations.js"),
    "utf8",
  );
  assert.match(pluginSource, /reactNativeArchitectures/);
  assert.match(pluginSource, /CMAKE_JOB_POOLS=compile=/);
  assert.match(pluginSource, /CMAKE_JOB_POOL_LINK=link/);
  assert.match(pluginSource, /cppFlags\s*\(?\s*"-g0"/);

  const easConfig = JSON.parse(
    fs.readFileSync(path.join(__dirname, "..", "eas.json"), "utf8"),
  ) as {
    build: Record<string, { env: Record<string, string> }>;
  };
  assert.equal(
    easConfig.build.development.env.REACT_NATIVE_ARCHITECTURES,
    "arm64-v8a",
  );
  for (const profileName of ["preview", "production"]) {
    assert.equal(
      easConfig.build[profileName].env.REACT_NATIVE_ARCHITECTURES,
      "armeabi-v7a,arm64-v8a",
    );
  }
  for (const profileName of ["development", "preview", "production"]) {
    const env = easConfig.build[profileName].env;
    assert.equal(env.GRADLE_MAX_WORKERS, "1");
    assert.match(env.GRADLE_OPTS, /-Dorg\.gradle\.parallel=false/);
    assert.match(env.GRADLE_OPTS, /-Dorg\.gradle\.workers\.max=1/);
    assert.match(env.GRADLE_OPTS, /-Xmx2560m/);
  }
});

test("withReleaseSigning wires a release keystore from Gradle properties", () => {
  const { applyReleaseSigning } = require("../plugins/withReleaseSigning");
  const gradle = `android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            signingConfig signingConfigs.debug
        }
    }
}`;
  const out = applyReleaseSigning(gradle) as string;
  assert.match(out, /release \{\n\s+if \(project\.hasProperty\('CAMERA_RELEASE_STORE_FILE'\)\)/);
  assert.match(out, /debug \{\n\s+signingConfig signingConfigs\.debug/);
  assert.match(
    out,
    /signingConfig project\.hasProperty\('CAMERA_RELEASE_STORE_FILE'\) \? signingConfigs\.release : signingConfigs\.debug/,
  );
  assert.equal(applyReleaseSigning(out), out);
});
