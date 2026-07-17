"use client";

import { useEffect, useRef, useState, type AnchorHTMLAttributes } from "react";

import {
  resolveAnalyticsEntryPoint,
  trackProductEvent,
  type CompatibilityAssetKind
} from "@/lib/analytics/product-events";

const compatibilityLabProperties = {
  entry_point: "compatibility-lab",
  page: "compatibility-lab",
  surface: "compatibility-lab"
} as const;

function preserveLaunchEntryInWorkspaceHref(href: string) {
  const entryPoint = resolveAnalyticsEntryPoint("compatibility-lab");

  if (!entryPoint || !href.startsWith("/")) {
    return href;
  }

  const url = new URL(href, "https://markdownviewer.run");

  if (!/^\/(?:zh-CN\/)?workspace$/.test(url.pathname)) {
    return href;
  }

  url.searchParams.set("entry", entryPoint);

  return `${url.pathname}${url.search}${url.hash}`;
}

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
  href,
  onClick,
  ...linkProps
}: CompatibilityAssetLinkProps) {
  const [resolvedHref, setResolvedHref] = useState(href);

  useEffect(() => {
    setResolvedHref(preserveLaunchEntryInWorkspaceHref(href));
  }, [href]);

  return (
    <a
      {...linkProps}
      href={resolvedHref}
      onClick={(event) => {
        event.currentTarget.setAttribute(
          "href",
          preserveLaunchEntryInWorkspaceHref(href)
        );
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
