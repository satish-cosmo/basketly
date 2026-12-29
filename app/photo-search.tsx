"use client";
import { useState, useEffect, useRef } from "react";
import { Camera, Image as Gallery, X, ChevronRight } from "lucide-react";
import { type Product, money } from "../lib/catalog";
import { food } from "../lib/food";
import { translate } from "../lib/language";
import { descriptor, nearest } from "../lib/visual";
export default function PhotoSearch({
  ps,
  lang,
  close,
  vision,
}: {
  ps: Product[];
  lang: string;
  close: () => void;
  vision: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    camera = useRef<HTMLInputElement>(null),
    gallery = useRef<HTMLInputElement>(null);
  const [photo, preview] = useState(""),
    [busy, setBusy] = useState(false),
    [results, show] = useState<Product[]>([]),
    [note, say] = useState("");
  const t = (s: string) => translate(s, lang);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  async function scan(f?: File) {
    if (!f) return;
    say("");
    show([]);
    preview("");
    setBusy(true);
    try {
      if (
        f.size > 15000000 ||
        !/^image\/(jpeg|png|webp|heic|heif)$/.test(f.type)
      )
        throw Error();
      const image = await createImageBitmap(f, {
        imageOrientation: "from-image",
      });
      const canvas = document.createElement("canvas"),
        scale = Math.min(1, 1200 / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();
      preview(canvas.toDataURL("image/jpeg", 0.8));
      if (vision) {
        try {
          const body = new FormData();
          body.append("mode", "search");
          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, "image/jpeg", 0.84),
          );
          if (blob) {
            body.append("image", blob, "grocery.jpg");
            const res = await fetch("/api/vision", { method: "POST", body });
            if (res.ok) {
              const { text } = await res.json();
              const ids = String(text)
                .split("\n")
                .map((x) => x.trim())
                .filter((x) => /^\d+$/.test(x))
                .map(Number);
              const matches = [...new Set(ids)]
                .map((i) => ps[i])
                .filter((p) => p?.stock);
              if (matches.length) {
                show(matches);
                say(t("Suggested matches"));
                return;
              }
            }
          }
        } catch {
          /* The local catalog is still searchable. */
        }
      }
      const mini = document.createElement("canvas");
      mini.width = mini.height = 12;
      const m = mini.getContext("2d")!,
        side = Math.min(canvas.width, canvas.height);
      m.imageSmoothingQuality = "high";
      m.drawImage(
        canvas,
        (canvas.width - side) / 2,
        (canvas.height - side) / 2,
        side,
        side,
        0,
        0,
        12,
        12,
      );
      const pixels = m
        .getImageData(0, 0, 12, 12)
        .data.filter((_, i) => i % 4 !== 3);
      const index = await (await fetch("/catalog-photos.json")).json();
      const ranked = nearest(descriptor(pixels), index);
      const choices = ranked
        .map((x) => ps.find((p) => p.image === x.image && p.stock > 0))
        .filter((p): p is Product => !!p);
      show(choices.slice(0, 6));
      say(t("Visually similar items · check before buying"));
    } catch {
      say(t("Try a JPEG, PNG or WebP under 15 MB."));
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="photoDialog"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <section>
        <div className="line">
          <h2>{t("Search by photo")}</h2>
          <button aria-label={t("Close")} onClick={close}>
            <X />
          </button>
        </div>
        <p>{t("Centre one grocery item in good light.")}</p>
        <input
          hidden
          ref={camera}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            scan(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          hidden
          ref={gallery}
          type="file"
          accept="image/*"
          onChange={(e) => {
            scan(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className="photoOptions">
          <button
            className="primary"
            disabled={busy}
            onClick={() => camera.current?.click()}
          >
            <Camera />
            {t("Take photo")}
          </button>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => gallery.current?.click()}
          >
            <Gallery />
            {t("Choose from gallery")}
          </button>
        </div>
        <small>
          {t(
            vision
              ? "A resized photo is sent to OpenAI for recognition."
              : "Local preview · compares shapes and colours on this device.",
          )}
        </small>
        {photo && (
          <img className="photoPreview" src={photo} alt={t("Selected photo")} />
        )}
        <p role="status">{busy ? t("Searching…") : note}</p>
        {results.map((p) => (
          <a key={p.id} href={"/product/" + p.slug} className="photoHit">
            <img alt="" src={"/" + p.image + ".webp"} />
            <div>
              {p.brand} {food(p, lang)}
              <small>{p.unit}</small>
            </div>
            <b>{money(p.price)}</b>
            <ChevronRight size={18} />
          </a>
        ))}
      </section>
    </dialog>
  );
}
