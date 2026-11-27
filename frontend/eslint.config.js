const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  { ignores: [".expo/**", "dist/**"] },
  {
    files: ["plugins/**/*.js", "tests/**/*.{js,ts}"],
    languageOptions: {
      globals: {
        __dirname: "readonly",
        __filename: "readonly",
      },
    },
  },
  {
    files: [
      "src/constants/theme.ts",
      "src/components/organisms/viewfinder/FilterCamera.tsx",
      "src/components/organisms/viewfinder/VideoCamera.tsx",
      "src/services/face-detection/mlKitFaceDetector.ts",
      "tests/**/*.ts",
    ],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },
]);
