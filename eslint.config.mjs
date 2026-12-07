import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Reading browser-only values (cookies, localStorage, media queries) right after mount is deliberate here:
      // it keeps server-rendered pages identical to the first client render.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".pages-build/**",
    // third-party script copied in before dev and build
    "public/maplibre-gl-worker.mjs",
  ]),
]);

export default eslintConfig;
