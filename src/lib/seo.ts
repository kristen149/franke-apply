export interface SeoMetaOptions {
  title: string;
  description: string;
  url?: string;
  image?: string;
}

/**
 * Generate SEO meta tags data for TanStack Router `head` property.
 * Returns an object compatible with the `head` callback signature.
 */
export function generateMeta({ title, description, url, image }: SeoMetaOptions) {
  const meta = [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
  ];
  if (url) {
    meta.push({ property: "og:url", content: url });
  }
  if (image) {
    meta.push({ property: "og:image", content: image });
  }
  return { meta };
}
