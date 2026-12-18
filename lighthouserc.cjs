module.exports = {
  ci: {
    collect: {
      startServerCommand:
        "NODE_ENV=production E2E_TEST=true node dist/index.js",
      startServerReadyPattern: "server started",
      startServerReadyTimeout: 120000,
      url: ["http://127.0.0.1:3000/", "http://127.0.0.1:3000/empresas"],
      numberOfRuns: 1,
      settings: {
        chromeFlags: "--no-sandbox --disable-dev-shm-usage",
        onlyCategories: [
          "performance",
          "accessibility",
          "best-practices",
          "seo",
        ],
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.45 }],
        "categories:accessibility": ["error", { minScore: 0.8 }],
        "categories:best-practices": ["error", { minScore: 0.8 }],
        "categories:seo": ["error", { minScore: 0.85 }],
        "resource-summary:script:size": ["error", { maxNumericValue: 900000 }],
        "resource-summary:total:size": ["error", { maxNumericValue: 2500000 }],
      },
    },
    upload: {
      target: "filesystem",
      outputDir: "./artifacts/lighthouse",
      reportFilenamePattern: "lighthouse-%%PATHNAME%%.%%EXTENSION%%",
    },
  },
};
