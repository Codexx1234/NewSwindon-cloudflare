import { useEffect, useState } from "react";

export interface TrackingData {
  source: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  referrer?: string;
}

function bounded(value: string | null | undefined, maxLength: number) {
  const normalized = value?.trim();
  return normalized ? normalized.slice(0, maxLength) : undefined;
}

function sourceFromReferrer(referrer: string) {
  if (!referrer) return "direct";

  try {
    const hostname = new URL(referrer).hostname.toLowerCase();
    if (hostname === "google.com" || hostname.endsWith(".google.com")) {
      return "google";
    }
    if (hostname === "facebook.com" || hostname.endsWith(".facebook.com")) {
      return "facebook";
    }
    if (hostname === "instagram.com" || hostname.endsWith(".instagram.com")) {
      return "instagram";
    }
    if (
      hostname === "t.co" ||
      hostname === "twitter.com" ||
      hostname.endsWith(".twitter.com") ||
      hostname === "x.com" ||
      hostname.endsWith(".x.com")
    ) {
      return "twitter";
    }
  } catch {
    return "referral";
  }

  return "referral";
}

export function useTracking() {
  const [trackingData, setTrackingData] = useState<TrackingData>({
    source: "direct",
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const utmSource = bounded(params.get("utm_source"), 150);
    const utmMedium = bounded(params.get("utm_medium"), 150);
    const utmCampaign = bounded(params.get("utm_campaign"), 200);
    const referrer = bounded(document.referrer, 500);
    const source = bounded(utmSource, 100) || sourceFromReferrer(referrer || "");

    setTrackingData({
      source,
      utmSource,
      utmMedium,
      utmCampaign,
      referrer,
    });
  }, []);

  return trackingData;
}
