import { book } from "../../lib/kitchen";
import Shop from "../shop";
import { notFound, redirect } from "next/navigation";
import { products, bundles, slug } from "../../lib/catalog";
type Props = { params: Promise<{ path?: string[] }> };
const pages =
  "my-kitchen categories category product search deals brands cart checkout order-confirmation orders track-order wishlist snap-and-shop budget-basket smart-swap smart-shop ai-assistant recipes bundles family-cart account login signup help privacy about admin seller delivery".split(
    " ",
  );
export async function generateMetadata({ params }: Props) {
  const path = (await params).path || [],
    [page, sub] = path;
  const product = products.find((p) => p.slug === sub);
  const title = product
    ? product.brand + " " + product.name + " " + product.unit + " | Basketly"
    : page
      ? (sub || page).replaceAll("-", " ") + " | Basketly"
      : "Basketly • Fresh groceries in Bhimavaram";
  const url = new URL(
    "/" + path.join("/"),
    process.env.SITE_URL || "http://localhost:3000",
  );
  return {
    title,
    alternates: { canonical: url },
    openGraph: {
      title,
      url,
      images: [
        new URL(product ? "/" + product.image + ".webp" : "/hero.webp", url),
      ],
    },
  };
}
export default async function Page({ params }: Props) {
  const path = (await params).path || [],
    [page, sub] = path;
  if (
    path.length > 2 ||
    (page && !pages.includes(page)) ||
    (page === "product" && !products.some((p) => p.slug === sub) && !(process.env.BASKETLY_LIVE==="true" && /^item-\d+$/.test(sub||""))) ||
    (sub &&
      ["recipes", "my-kitchen", "bundles"].includes(page) &&
      !(page !== "bundles" ? book : bundles).some((b) => slug(b.name) === sub))
  )
    notFound();

  if (page === "recipes") redirect(sub ? "/my-kitchen/" + sub : "/my-kitchen");
  return (
    <Shop
      vision={!!process.env.OPENAI_API_KEY}
      path={path}
      kitchen={page === "my-kitchen"}
    />
  );
}
