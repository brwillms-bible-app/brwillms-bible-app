/*
 * Walkers-apart Emmaus mark (Barry approved for a private preview, Jan 1, 2027).
 * Each spot uses its own ready sizes: wide left bar 40px, phone 38px, tablet 46px,
 * collapsed rail about 25px (36x25). Decorative: the link already names Emmaus.
 */

type MarkKind = "bar" | "rail" | "topbar";

function sources(kind: "bar" | "rail" | "phone" | "tablet") {
  const base = `/brand/emmaus-mark-${kind}`;
  const sizes = kind === "bar" ? [40, 80, 120] : kind === "phone" ? [38, 76, 114] : kind === "tablet" ? [46, 92, 138] : [25, 50, 75];
  const set = (ext: string) => sizes.map((n, i) => `${base}-${n}.${ext} ${i + 1}x`).join(", ");
  return { webp: set("webp"), png: set("png"), fallback: `${base}-${sizes[0]}.png` };
}

export function EmmausMark({ kind }: { kind: MarkKind }) {
  if (kind === "topbar") {
    const phone = sources("phone");
    const tablet = sources("tablet");
    return (
      <span className="emmaus-mark-slot emmaus-mark-topbar" aria-hidden="true">
        <picture>
          <source media="(max-width: 767px)" type="image/webp" srcSet={phone.webp} />
          <source media="(max-width: 767px)" srcSet={phone.png} />
          <source type="image/webp" srcSet={tablet.webp} />
          <img src={tablet.fallback} srcSet={tablet.png} alt="" decoding="async" />
        </picture>
      </span>
    );
  }
  const s = sources(kind);
  return (
    <span className={`emmaus-mark-slot emmaus-mark-${kind}`} aria-hidden="true">
      <picture>
        <source type="image/webp" srcSet={s.webp} />
        <img src={s.fallback} srcSet={s.png} alt="" decoding="async" />
      </picture>
    </span>
  );
}
