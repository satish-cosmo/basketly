export default function robots() {
  return {
    rules: {
      userAgent: "*",
      disallow: [
        "/api/",
        "/admin",
        "/seller",
        "/delivery",
        "/account",
        "/orders",
        "/checkout",
        "/cart",
        "/track-order",
        "/order-confirmation",
      ],
    },
    sitemap: (process.env.SITE_URL || "http://localhost:3000") + "/sitemap.xml",
  };
}
