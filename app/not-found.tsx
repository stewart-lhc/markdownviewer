import type { Metadata } from "next";
import { SiteFooter } from "@/components/landing/site-footer";
import { LandingTopbar } from "@/components/landing/topbar";
import { getMessages } from "@/lib/i18n/messages";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: {
    index: false,
    follow: true
  }
};

export default function NotFound() {
  const t = getMessages("en");

  return (
    <main className="landing" lang="en">
      <LandingTopbar currentPath="/404" locale="en" messages={t.landing.nav} />
      <div className="page-shell" id="main-content">
        <section className="changelog-hero" aria-labelledby="not-found-title">
          <p className="eyebrow">404</p>
          <h1 id="not-found-title">Page not found</h1>
          <p>
            The page you requested does not exist or may have moved. Try one of the main sections below.
          </p>
          <div className="hero-actions">
            <a className="button-primary" href="/">
              Go to Home
            </a>
            <a className="button-secondary" href="/workspace">
              Open Workspace
            </a>
            <a className="button-secondary" href="/features">
              Browse Features
            </a>
            <a className="button-secondary" href="/zh-CN">
              中文首页
            </a>
          </div>
        </section>
        <SiteFooter currentPath="/404" locale="en" messages={t.landing.footer} />
      </div>
    </main>
  );
}
