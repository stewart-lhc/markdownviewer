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
  const landingViewTrackedRef = useRef(false);

  useEffect(() => {
    if (landingViewTrackedRef.current) {
      return;
    }

    landingViewTrackedRef.current = true;
    trackProductEvent("landing_view", {
      entry_point: entryPoint,
      locale: "en",
      page: entryPoint,
      surface: "seo-landing"
    });
  }, [entryPoint]);

  return null;
}
