// The web app's files inside the Android app: android/app/src/main/assets/web (docs in android/README.md).
// Reads no .env files: what's in the APK must only depend on this repository.
import { build } from "vite";

for (const k of Object.keys(process.env)) if (k.startsWith("VITE_")) delete process.env[k];
await build({ mode: "android", envDir: "android", build: { outDir: "android/app/src/main/assets/web", emptyOutDir: true } });
