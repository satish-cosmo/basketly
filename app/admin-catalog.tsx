import { useState } from "react";
import {
  categories,
  products,
  stores,
  money,
  type Product,
} from "../lib/catalog";
import { Plus, Pencil, Search, Package } from "lucide-react";
type Row = Product & { revision?: number };
const photos = products
  .slice(0, 156)
  .sort((a, b) => a.name.localeCompare(b.name));
export default function AdminCatalog({
  rows,
  inventory,
  busy,
  submit,
  counts,
}: {
  rows: Row[];
  inventory: boolean;
  busy: boolean;
  submit: (action: string, body: object) => Promise<boolean | void>;
  counts: Record<number, number>[];
}) {
  const [edit, choose] = useState<Row | null | undefined>(),
    [term, filter] = useState(""),
    [store, select] = useState(0),
    [photo, setPhoto] = useState(0);
  const visible = rows
    .filter((p) =>
      [p.name, p.brand, p.unit, categories[p.c], p.id]
        .join(" ")
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
    )
    .reverse();
  function start(p: Row | null) {
    choose(p);
    setPhoto(p?.image || 0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  if (edit !== undefined)
    return (
      <form
        className="panel manageForm"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          if (Number(f.get("mrp")) < Number(f.get("price"))) return;
          const ok = await submit("product", {
            item: edit?.id,
            store,
            qty: edit ? undefined : Number(f.get("qty")),
            product: {
              name: f.get("name"),
              brand: f.get("brand"),
              unit: f.get("unit"),
              category: Number(f.get("category")),
              price: Number(f.get("price")),
              mrp: Number(f.get("mrp")),
              revision: edit?.revision,
              photo: photo || null,
            },
          });
          if (ok) {
            choose(undefined);
            filter("");
          }
        }}
      >
        <h2>{edit ? "Edit product" : "Add product"}</h2>
        <label>
          Product name
          <input
            name="name"
            required
            maxLength={90}
            defaultValue={edit?.name}
          />
        </label>
        <div>
          <label>
            Brand
            <input
              name="brand"
              required
              maxLength={60}
              defaultValue={edit?.brand}
            />
          </label>
          <label>
            Pack size
            <input
              name="unit"
              required
              maxLength={40}
              placeholder="500 g"
              defaultValue={edit?.unit}
            />
          </label>
        </div>
        <label>
          Category
          <select name="category" defaultValue={edit?.c}>
            {categories.map((c, i) => (
              <option key={c} value={i}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <div>
          <label>
            Selling price (₹)
            <input
              name="price"
              type="number"
              min="1"
              max="1000000"
              required
              defaultValue={edit?.price}
              onInput={(e) => {
                const mrp = e.currentTarget.form?.elements.namedItem(
                  "mrp",
                ) as HTMLInputElement;
                mrp.min = e.currentTarget.value || "1";
              }}
            />
          </label>
          <label>
            MRP (₹)
            <input
              name="mrp"
              type="number"
              min={edit?.price || 1}
              max="1000000"
              required
              defaultValue={edit?.mrp}
            />
          </label>
        </div>
        <label>
          Catalog photo
          <select value={photo} onChange={(e) => setPhoto(+e.target.value)}>
            <option value="0">Basketly basket</option>
            {photos.map((p) => (
              <option key={p.id} value={p.image}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <img
          src={photo ? "/" + photo + ".webp" : "/hero.webp"}
          width="88"
          height="72"
          alt="Selected catalog photo"
        />
        {!edit && (
          <>
            <label>
              Starting store
              <select value={store} onChange={(e) => select(+e.target.value)}>
                {stores.map((s, i) => (
                  <option value={i} key={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Starting stock (other stores start at zero)
              <input
                type="number"
                name="qty"
                min="0"
                max="9999"
                defaultValue={0}
                required
              />
            </label>
          </>
        )}
        <div>
          <button
            type="button"
            className="secondary"
            onClick={() => choose(undefined)}
          >
            Cancel
          </button>
          <button disabled={busy} className="primary">
            Save product
          </button>
        </div>
      </form>
    );
  return (
    <section className="manage">
      <div className="line">
        <h2>
          {inventory ? "Inventory" : "Products"} · {visible.length}
        </h2>
        {!inventory && (
          <button
            className="primary"
            disabled={busy}
            onClick={() => start(null)}
          >
            <Plus size={17} />
            Add product
          </button>
        )}
      </div>
      <label className="authField">
        <Search size={18} />
        <input
          type="search"
          placeholder="Find by product, category or brand"
          value={term}
          onChange={(e) => filter(e.target.value)}
        />
      </label>
      {inventory && (
        <label>
          Store
          <select value={store} onChange={(e) => select(+e.target.value)}>
            {stores.map((s, i) => (
              <option value={i} key={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      )}
      {visible.map((p) => {
        const previous = counts[store][p.id];
        return (
          <form
            className="manageLine"
            key={store + "-" + p.id + "-" + previous}
            onSubmit={(e) => {
              e.preventDefault();
              void submit("stock", {
                store,
                item: p.id,
                previous,
                qty: Number(new FormData(e.currentTarget).get("qty")),
              });
            }}
          >
            {p.image ? (
              <img src={"/" + p.image + ".webp"} alt="" loading="lazy" />
            ) : (
              <Package />
            )}
            <div>
              <b>{p.name}</b>
              <small>
                {p.brand} · {p.unit}
              </small>
              <strong>
                {money(p.price)} <del>{money(p.mrp)}</del>
              </strong>
            </div>
            {inventory ? (
              <>
                <input
                  aria-label={"Stock for " + p.name}
                  name="qty"
                  type="number"
                  min="0"
                  max="9999"
                  defaultValue={previous}
                  required
                />
                <button className="secondary" disabled={busy}>
                  Save
                </button>
              </>
            ) : (
              <button
                type="button"
                className="secondary"
                onClick={() => start(p)}
              >
                <Pencil size={15} />
                Edit
              </button>
            )}
          </form>
        );
      })}
    </section>
  );
}
