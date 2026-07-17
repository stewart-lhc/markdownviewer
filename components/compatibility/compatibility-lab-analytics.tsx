"use client";

import { useEffect, useRef, type AnchorHTMLAttributes } from "react";

import {
  trackProductEvent,
  type CompatibilityAssetKind
} from "@/lib/analytics/product-events";

const compatibilityLabProperties = {
  entry_point: "compatibility-lab",
  surface: "compatibility-lab"
} as const;

export function CompatibilityLabAnalytics() {
  const hasTrackedViewRef = useRef(false);

  useEffect(() => {
    if (hasTrackedViewRef.current) {
      return;
    }

    hasTrackedViewRef.current = true;
    trackProductEvent("compatibility_lab_view", compatibilityLabProperties);
  }, []);

  return null;
}

type CompatibilityAssetLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  "href"
> & {
  assetKind: CompatibilityAssetKind;
  href: string;
};

export function CompatibilityAssetLink({
  assetKind,
  onClick,
  ...linkProps
}: CompatibilityAssetLinkProps) {
  return (
    <a
      {...linkProps}
      onClick={(event) => {
        onClick?.(event);

        if (event.defaultPrevented) {
          return;
        }

        trackProductEvent("compatibility_asset_opened", {
          ...compatibilityLabProperties,
          asset_kind: assetKind
        });
      }}
    />
  );
}
