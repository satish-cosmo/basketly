import { products, categories, stores } from "../lib/catalog.ts";
import { writeFileSync } from "node:fs";
const sql = (table, rows) =>
  "insert into " +
  table +
  " values " +
  rows
    .map(
      (r) =>
        "(" +
        r
          .map((v) =>
            typeof v === "string" ? "'" + v.replaceAll("'", "''") + "'" : v,
          )
          .join(",") +
        ")",
    )
    .join(",\n") +
  " on conflict do nothing;\n";
writeFileSync(
  "supabase/seed.sql",
  sql(
    "stores",
    stores.map((n, i) => [i, n]),
  ) +
    sql(
      "categories",
      categories.map((n, i) => [i, n]),
    ) +
    sql(
      "products",
      products.map((p) => [p.id, p.c, p.name, p.brand, p.unit, p.price, p.mrp]),
    ) +
    sql(
      "inventory",
      stores.flatMap((_, i) => products.map((p) => [i, p.id, p.stock])),
    ),
);
