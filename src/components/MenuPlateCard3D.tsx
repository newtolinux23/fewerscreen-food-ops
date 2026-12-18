"use client";

import {
  AnimatePresence,
  m,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { Minus, Plus } from "lucide-react";
import type { PointerEvent } from "react";
import { PlateThumb } from "@/components/PlateThumb";
import { COPY, dishPhoto, platePrice, type Locale, type MenuPlate } from "@/data/storefront";

interface MenuPlateCard3DProps {
  plate: MenuPlate;
  locale: Locale;
  quantity: number;
  onAdd: () => void;
  onRemove: () => void;
}

export function MenuPlateCard3D({
  plate,
  locale,
  quantity,
  onAdd,
  onRemove,
}: MenuPlateCard3DProps) {
  const prefersReduced = useReducedMotion();
  const t = COPY[locale].menuSection;
  const single = platePrice(plate.id);
  const copy = plate[locale];

  // GPU-accelerated 3D pointer tilt with spring damping (no React state re-renders)
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  const glareOpacity = useMotionValue(0);

  const springX = useSpring(mouseX, { stiffness: 260, damping: 26, mass: 0.55 });
  const springY = useSpring(mouseY, { stiffness: 260, damping: 26, mass: 0.55 });
  const smoothGlareOpacity = useSpring(glareOpacity, { stiffness: 240, damping: 28 });

  const rotateX = useTransform(springY, [0, 1], prefersReduced ? [0, 0] : [10, -10]);
  const rotateY = useTransform(springX, [0, 1], prefersReduced ? [0, 0] : [-10, 10]);

  const glareX = useTransform(springX, [0, 1], [0, 100]);
  const glareY = useTransform(springY, [0, 1], [0, 100]);
  const glareBg = useMotionTemplate`radial-gradient(340px circle at ${glareX}% ${glareY}%, color-mix(in srgb, var(--color-paper) 34%, transparent), color-mix(in srgb, var(--color-accent) 12%, transparent) 38%, transparent 72%)`;

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (prefersReduced || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width);
    mouseY.set((e.clientY - rect.top) / rect.height);
    glareOpacity.set(1);
  }

  function handlePointerLeave() {
    mouseX.set(0.5);
    mouseY.set(0.5);
    glareOpacity.set(0);
  }

  return (
    <div
      style={{ perspective: "1100px" }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="group relative h-full"
    >
      <m.article
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        whileTap={prefersReduced ? undefined : { scale: 0.99 }}
        className={`preserve-3d relative flex h-full flex-col rounded-[26px] border transition-shadow duration-300 ${
          quantity > 0
            ? "border-ground/60 bg-surface shadow-[0_24px_50px_color-mix(in_srgb,var(--color-brand)_16%,transparent)]"
            : "border-ink/10 bg-surface shadow-[0_14px_38px_color-mix(in_srgb,var(--color-ink)_8%,transparent)] group-hover:shadow-[0_28px_60px_color-mix(in_srgb,var(--color-ink)_16%,transparent)]"
        }`}
      >
        {/* Dynamic pointer-tracking light glare */}
        {!prefersReduced && (
          <m.div
            aria-hidden="true"
            style={{
              background: glareBg,
              opacity: smoothGlareOpacity,
            }}
            className="pointer-events-none absolute inset-0 z-20 rounded-[26px] mix-blend-overlay"
          />
        )}

        {/* Plate Image Frame */}
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-[25px] bg-ink">
          <PlateThumb
            plate={plate}
            locale={locale}
            showName
            className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent"
          />

          {/* Z-Axis Elevated Chef Badge (top-left) */}
          <div
            style={{ transform: prefersReduced ? undefined : "translateZ(34px)" }}
            className="absolute left-3.5 top-3.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-paper/25 bg-ink/80 px-3 py-1 text-[11px] font-semibold tracking-wide text-paper shadow-lg backdrop-blur-md"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: plate.slotColor }}
            />
            {copy.badge}
          </div>{" "}

          {/* Price tag (top-right): individual price, and a reminder the dish is in the boxes. */}
          <div
            style={{ transform: prefersReduced ? undefined : "translateZ(38px)" }}
            className="absolute right-3.5 top-3.5 z-10 rounded-2xl border border-accent/45 bg-ink/88 px-3 py-1.5 text-right shadow-[0_10px_24px_rgba(0,0,0,0.35)] backdrop-blur-md"
          >
            {single !== null && (
              <span className="block font-mono text-sm font-bold leading-tight text-paper">
                ${single.toFixed(2)}
                <span className="ml-1 font-sans text-[10px] font-medium text-paper/70">{t.singlePrice}</span>
              </span>
            )}{" "}
            <span className="block text-[11px] font-bold text-accent">{t.inWeeklyBox}</span>
          </div>{" "}

          {!dishPhoto(plate.id) && (
            <span className="absolute bottom-3 left-3.5 z-10 rounded-full bg-ink/70 px-2.5 py-1 text-[10px] font-medium text-paper/80 backdrop-blur-sm">
              {t.noPhoto}{" "}
            </span>
          )}
        </div>{" "}

        {/* Content Body */}
        <div
          style={{ transform: prefersReduced ? undefined : "translateZ(16px)" }}
          className="relative flex flex-1 flex-col p-5"
        >
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-serif text-xl font-semibold leading-snug tracking-tight text-ink">
              {copy.name}
            </h3>
          </div>{" "}

          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-ground">
            {copy.subtitle}
          </p>{" "}

          <p className="mt-2.5 flex-1 text-sm leading-relaxed text-ink/75">
            {copy.description}
          </p>{" "}

          {/* Category tags */}
          <div className="mt-4 flex flex-wrap gap-1 border-t border-ink/10 pt-3.5">
            {plate.tags
              .filter((tag) => tag !== "chef-pick")
              .map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-paper px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink/75 ring-1 ring-ink/10"
                >
                  {tag === "boricua-classic" ? "BORICUA" : tag === "al-horno" ? "AL HORNO" : "PASTA"}
                </span>
              ))}
          </div>{" "}

          {/* Elevated Add / Quantity Controls */}
          <div
            style={{ transform: prefersReduced ? undefined : "translateZ(24px)" }}
            className="mt-4"
          >
            <AnimatePresence mode="wait" initial={false}>
              {quantity === 0 ? (
                <m.button
                  key="add-btn"
                  type="button"
                  onClick={onAdd}
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: prefersReduced ? 0 : 0.18 }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ground px-4 py-3 text-sm font-semibold text-paper transition hover:bg-brand hover:text-ink active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4" />
                  {t.add}
                </m.button>
              ) : (
                <m.div
                  key="qty-ctrl"
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                  transition={{ type: "spring", stiffness: 420, damping: 28 }}
                  className="flex items-center justify-between rounded-2xl border border-ground bg-brand/25 p-1.5"
                >
                  <button
                    type="button"
                    onClick={onRemove}
                    aria-label={`Remove one ${copy.name}`}
                    className="flex h-9 w-10 items-center justify-center rounded-xl bg-paper text-ink shadow-sm transition hover:bg-ground hover:text-paper"
                  >
                    <Minus className="h-4 w-4" />
                  </button>{" "}
                  <div className="text-center">
                    <span className="font-mono text-sm font-bold text-ground">
                      {quantity}
                    </span>{" "}
                    <span className="ml-1.5 text-xs font-semibold text-ink/80">
                      {t.inBox}
                    </span>
                  </div>{" "}
                  <button
                    type="button"
                    onClick={onAdd}
                    aria-label={`Add one more ${copy.name}`}
                    className="flex h-9 w-10 items-center justify-center rounded-xl bg-brand text-ink shadow-sm transition hover:bg-brand-dark"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </m.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </m.article>
    </div>
  );
}
