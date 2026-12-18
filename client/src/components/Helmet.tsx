import { useEffect } from "react";

interface HelmetProps {
  title?: string;
  description?: string;
  canonical?: string;
  image?: string;
  structuredData?: Record<string, unknown>;
}

const SITE_URL = "https://newswindon.com";
const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&h=630&q=82";

function setMeta(attribute: "name" | "property", key: string, content: string) {
  let meta = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute(attribute, key);
    document.head.appendChild(meta);
  }
  meta.content = content;
}

export function Helmet({ title, description, canonical, image, structuredData }: HelmetProps) {
  useEffect(() => {
    const pageTitle = title ? `${title} | NewSwindon` : document.title;
    const pageDescription = description ?? "Academia de inglés NewSwindon en Carapachay, Buenos Aires.";
    const pageUrl = `${SITE_URL}${canonical ?? window.location.pathname}`;
    const pageImage = image ?? DEFAULT_IMAGE;

    document.title = pageTitle;
    setMeta("name", "description", pageDescription);
    setMeta("property", "og:title", pageTitle);
    setMeta("property", "og:description", pageDescription);
    setMeta("property", "og:url", pageUrl);
    setMeta("property", "og:image", pageImage);
    setMeta("property", "og:type", "website");
    setMeta("property", "og:locale", "es_AR");
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", pageTitle);
    setMeta("name", "twitter:description", pageDescription);
    setMeta("name", "twitter:image", pageImage);

    let canonicalLink = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement("link");
      canonicalLink.rel = "canonical";
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = pageUrl;

    const schemaId = 'newswindon-structured-data';
    let schemaScript = document.head.querySelector<HTMLScriptElement>(`script#${schemaId}`);
    if (structuredData) {
      if (!schemaScript) {
        schemaScript = document.createElement('script');
        schemaScript.id = schemaId;
        schemaScript.type = 'application/ld+json';
        document.head.appendChild(schemaScript);
      }
      schemaScript.textContent = JSON.stringify(structuredData);
    } else {
      schemaScript?.remove();
    }
  }, [title, description, canonical, image, structuredData]);

  return null;
}
