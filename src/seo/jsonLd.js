import seoConfig from "./seoConfig";

export function buildGraphJsonLd({ meta = {} } = {}) {
  const siteUrl = (seoConfig.siteUrl || "https://ashmitavinyls.com").replace(/\/+$/, "");
  const siteName = meta.siteName || seoConfig.siteName || "Ashmita Vinyls";

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: siteName,
        url: siteUrl,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: siteName,
        publisher: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type": "WebPage",
        "@id": `${meta.canonical || siteUrl}/#webpage`,
        url: meta.canonical || siteUrl,
        name: meta.title || seoConfig.defaultTitle,
        description: meta.description || seoConfig.defaultDescription,
        isPartOf: { "@id": `${siteUrl}/#website` },
      },
    ],
  };
}

export default buildGraphJsonLd;
