import { book as recipes } from "../lib/kitchen";
import { products, categories, slug } from "../lib/catalog";
export default function sitemap() {
  return [
    "",
    "categories",
    "deals",
    "my-kitchen",

    "bundles",
    ...categories.map((c) => "category/" + slug(c)),
    ...products.map((p) => "product/" + p.slug),
    ...recipes.map((r) => "my-kitchen/" + slug(r.name)),
  ].map((p) => ({
    url: (process.env.SITE_URL || "http://localhost:3000") + "/" + p,
  }));
}
