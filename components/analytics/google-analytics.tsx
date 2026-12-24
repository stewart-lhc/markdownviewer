type GoogleAnalyticsProps = {
  measurementId?: string;
};

const productionHosts = ["markdownviewer.run", "www.markdownviewer.run"];
const noisyQueryParams = [
  "f_link_type",
  "flow_extra",
  "use_xbridge3",
  "loader_name",
  "need_sec_link",
  "sec_link_scene"
];

export function GoogleAnalytics({ measurementId }: GoogleAnalyticsProps) {
  if (!measurementId) {
    return null;
  }

  const analyticsInitScript = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
(function () {
  try {
    var allowedHosts = ${JSON.stringify(productionHosts)};
    if (allowedHosts.indexOf(window.location.hostname) === -1) {
      return;
    }
    var url = new URL(window.location.href);
    var pathname = url.pathname;
    var config = {};
    if (/^(\\/zh-CN)?\\/share\\/.+$/.test(pathname)) {
      var isZhShare = pathname.indexOf("/zh-CN/") === 0;
      config.page_location = url.origin + (isZhShare ? "/zh-CN/share/:id" : "/share/:id");
      config.page_title = isZhShare ? "分享的 Markdown | markdownviewer.run" : "Shared Markdown | markdownviewer.run";
    } else {
      var noisy = ${JSON.stringify(noisyQueryParams)};
      for (var i = 0; i < noisy.length; i++) {
        url.searchParams.delete(noisy[i]);
      }
      if (url.searchParams.has("source") && !String(url.searchParams.get("source") || "").trim()) {
        url.searchParams.delete("source");
      }
      config.page_location = url.toString();
    }
    gtag("js", new Date());
    gtag("config", ${JSON.stringify(measurementId)}, config);
  } catch (error) {}
})();
`;

  return (
    <>
      <script async src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`} />
      <script dangerouslySetInnerHTML={{ __html: analyticsInitScript }} />
    </>
  );
}
