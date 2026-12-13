import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/create", "/guide", "/privacy"],
        disallow: ["/api/", "/chat", "/settings"],
      },
    ],
  };
}
