import * as Sentry from "@sentry/react";
import { onCLS, onFCP, onINP, onLCP, onTTFB, type Metric } from "web-vitals";

let initialized = false;

function reportVital(metric: Metric) {
  const payload = JSON.stringify({
    metricName: metric.name,
    metricValue: metric.value,
    rating: metric.rating,
    pagePath: window.location.pathname || "/",
    navigationType: metric.navigationType,
  });

  try {
    if (typeof navigator.sendBeacon === "function") {
      const accepted = navigator.sendBeacon(
        "/api/performance/vitals",
        new Blob([payload], { type: "application/json" })
      );
      if (accepted) return;
    }
    void fetch("/api/performance/vitals", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: payload,
      keepalive: true,
      credentials: "same-origin",
    }).catch(() => undefined);
  } catch {
    // Métricas no deben interrumpir la navegación ni la UX.
  }
}

export function initBrowserObservability() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (dsn) {
    Sentry.init({
      dsn,
      environment: import.meta.env.MODE,
      integrations: [Sentry.browserTracingIntegration()],
      tracesSampleRate: 0.1,
      sendDefaultPii: false,
    });
  }

  onCLS(reportVital);
  onFCP(reportVital);
  onINP(reportVital);
  onLCP(reportVital);
  onTTFB(reportVital);
}
