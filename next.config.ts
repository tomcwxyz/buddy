import type { NextConfig } from "next";
import { version as ocrVersion } from "tesseract.js/package.json";

const nextConfig: NextConfig = {
  // Britfone and WordNet expose package-local data files that should stay on
  // the Node server side. Keeping them external avoids bundling large lexical
  // datasets into application code and preserves their native filesystem paths.
  serverExternalPackages: ["britfone", "wordnet-db"],
  // Buddy serves its own page-reading files. The version is in the path, so they
  // can be cached for good. See scripts/prepare-ocr-assets.mjs.
  env: { NEXT_PUBLIC_OCR_ASSETS: `/ocr/${ocrVersion}` },
  async headers() {
    return [{
      source: "/ocr/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    }];
  },
  // The general help screen had no way to ask for help. Old links go home until
  // it comes back as a working feature.
  async redirects() {
    return [{ source: "/help", destination: "/", permanent: false }];
  },
  // Buddy's reviewed words are kept as plain tables that people can correct.
  webpack(config) {
    config.module.rules.push({ test: /\.tsv$/, type: "asset/source" });
    return config;
  },
  outputFileTracingIncludes: {
    "/api/word": [
      "./node_modules/britfone/**/*",
      "./node_modules/wordnet-db/**/*",
    ],
  },
};

export default nextConfig;
