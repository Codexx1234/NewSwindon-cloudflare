const baseUrl = (process.env.SMOKE_BASE_URL || "http://127.0.0.1:3000").replace(
  /\/$/,
  ""
);

async function request(path, init = {}) {
  const response = await fetch(`${baseUrl}${path}`, init);
  const body = await response.text();
  return { response, body };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const health = await request("/health");
assert(
  health.response.status === 200,
  `health returned ${health.response.status}: ${health.body}`
);
const healthJson = JSON.parse(health.body);
assert(
  healthJson.status === "ok" && healthJson.database === "ok",
  "health is not ready"
);

for (const path of ["/", "/empresas"]) {
  const page = await request(path, { headers: { "accept-encoding": "br" } });
  assert(
    page.response.status === 200,
    `${path} returned ${page.response.status}`
  );
  assert(
    (page.response.headers.get("content-encoding") ?? "").includes("br"),
    `${path} did not negotiate Brotli`
  );
  assert(/<html[\s>]/i.test(page.body), `${path} is not SSR HTML`);
  assert(
    /<meta[^>]+name=["']description/i.test(page.body),
    `${path} has no description metadata`
  );
  assert(
    /rel=["']canonical/i.test(page.body),
    `${path} has no canonical metadata`
  );
}

for (const path of ["/robots.txt", "/sitemap.xml"]) {
  const asset = await request(path);
  assert(
    asset.response.status === 200,
    `${path} returned ${asset.response.status}`
  );
}

const vitalsOk = await request("/api/performance/vitals", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    metricName: "LCP",
    metricValue: 1200,
    rating: "good",
    pagePath: "/",
    navigationType: "navigate",
  }),
});
assert(
  vitalsOk.response.status === 202,
  `valid Web Vital returned ${vitalsOk.response.status}`
);

const vitalsBad = await request("/api/performance/vitals", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    metricName: "not-a-metric",
    metricValue: -1,
    rating: "unknown",
    pagePath: "javascript:bad",
  }),
});
assert(
  vitalsBad.response.status === 400,
  `invalid Web Vital returned ${vitalsBad.response.status}`
);

console.log(`Smoke checks passed for ${baseUrl}`);
