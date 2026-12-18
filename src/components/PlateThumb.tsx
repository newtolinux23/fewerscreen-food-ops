import type { CSSProperties } from "react";
import { dishPhoto, type Locale, type MenuPlate } from "@/data/storefront";

interface PlateThumbProps {
  plate: MenuPlate;
  locale: Locale;
  className?: string;
  style?: CSSProperties;
  /** Purely visual (name shown elsewhere): empty alt / aria-hidden. */
  decorative?: boolean;
  /** Larger tiles show the dish name on the fallback. */
  showName?: boolean;
  imgClassName?: string;
}

/** Dish photo, or a warm branded tile until Chef shares a real photo of that dish. */
export function PlateThumb({
  plate,
  locale,
  className = "",
  style,
  decorative = false,
  showName = false,
  imgClassName = "",
}: PlateThumbProps) {
  const name = plate[locale].name;
  const photo = dishPhoto(plate.id);
  if (photo) {
    return (
      <img
        src={photo}
        alt={decorative ? "" : name}
        loading="lazy"
        decoding="async"
        style={style}
        className={`object-cover ${className} ${imgClassName}`}
      />
    );
  }
  const initials = name
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return (
    <div
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      style={{
        ...style,
        background: `radial-gradient(circle at 30% 25%, color-mix(in srgb, ${plate.slotColor} 55%, transparent), transparent 65%), linear-gradient(135deg, var(--color-ground-soft), var(--color-ground-deep))`,
      }}
      className={`flex items-center justify-center overflow-hidden text-paper ${className}`}
    >
      {showName ? (
        <span className="px-4 text-center font-serif text-2xl font-semibold leading-tight tracking-tight drop-shadow">
          {name}{" "}
        </span>
      ) : (
        <span className="font-serif text-xs font-bold">{initials}</span>
      )}
    </div>
  );
}
