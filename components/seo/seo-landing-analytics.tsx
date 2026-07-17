"use client";

import { useEffect, useRef } from "react";
import {
  trackProductEvent,
  type AnalyticsEntryPoint
} from "@/lib/analytics/product-events";

type SeoLandingAnalyticsProps = {
  entryPoint: AnalyticsEntryPoint;
};

export function SeoLandingAnalytics({ entryPoint }: SeoLandingAnalyticsProps) {
  const trackedEntryPointRef = useRef<AnalyticsEntryPoint | null>(null);

  useEffect(() => {
    if (trackedEntryPointRef.current === entryPoint) {
      return;
    }

    trackedEntryPointRef.current = entryPoint;
    trackProductEvent("landing_view", {
      entry_point: entryPoint,
      locale: "en",
      page: entryPoint,
      surface: "seo-landing"
    });
  }, [entryPoint]);

  return null;
}
