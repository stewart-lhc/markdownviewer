import type { MetadataRoute } from "next";
import { productUpdates } from "@/lib/product-updates";
import { seoLandingPages } from "@/lib/seo/landing-pages";
import { siteUrl } from "@/lib/seo/metadata";
import { siteInfoPages } from "@/lib/site-info-pages";

export default function sitemap(): MetadataRoute.Sitemap {
  const latestProductDate = productUpdates[0]?.date ?? "2026-06-11";
  const lastModified = new Date(`${latestProductDate}T00:00:00.000Z`);
  const homeAlternates = {
    languages: {
      en: siteUrl,
      "zh-CN": `${siteUrl}/zh-CN`,
      "x-default": siteUrl
    }
  };
  const workspaceAlternates = {
    languages: {
      en: `${siteUrl}/workspace`,
      "zh-CN": `${siteUrl}/zh-CN/workspace`,
      "x-default": `${siteUrl}/workspace`
    }
  };
  const changelogAlternates = {
    languages: {
      en: `${siteUrl}/changelog`,
      "zh-CN": `${siteUrl}/zh-CN/changelog`,
      "x-default": `${siteUrl}/changelog`
    }
  };
  const pricingAlternates = {
    languages: {
      en: `${siteUrl}/pricing`,
      "zh-CN": `${siteUrl}/zh-CN/pricing`,
      "x-default": `${siteUrl}/pricing`
    }
  };

  return [
    {
      url: siteUrl,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
      alternates: homeAlternates
    },
    {
      url: `${siteUrl}/zh-CN`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
      alternates: homeAlternates
    },
    {
      url: `${siteUrl}/workspace`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: workspaceAlternates
    },
    {
      url: `${siteUrl}/zh-CN/workspace`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: workspaceAlternates
    },
    {
      url: `${siteUrl}/changelog`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.7,
      alternates: changelogAlternates
    },
    {
      url: `${siteUrl}/zh-CN/changelog`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.7,
      alternates: changelogAlternates
    },
    {
      url: `${siteUrl}/pricing`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.7,
      alternates: pricingAlternates
    },
    {
      url: `${siteUrl}/zh-CN/pricing`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.7,
      alternates: pricingAlternates
    },
    {
      url: `${siteUrl}/features`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8
    },
    {
      url: `${siteUrl}/use-cases`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8
    },
    ...siteInfoPages.flatMap((page) => {
      const alternates = {
        languages: {
          en: `${siteUrl}${page.path}`,
          "zh-CN": `${siteUrl}${page.zhPath}`,
          "x-default": `${siteUrl}${page.path}`
        }
      };

      return [
        {
          url: `${siteUrl}${page.path}`,
          lastModified,
          changeFrequency: "monthly" as const,
          priority: 0.6,
          alternates
        },
        {
          url: `${siteUrl}${page.zhPath}`,
          lastModified,
          changeFrequency: "monthly" as const,
          priority: 0.6,
          alternates
        }
      ];
    }),
    ...seoLandingPages.map((page) => ({
      url: `${siteUrl}${page.path}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.75
    }))
  ];
}
