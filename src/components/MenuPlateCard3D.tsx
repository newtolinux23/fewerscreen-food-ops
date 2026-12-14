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
import { Flame, Minus, Plus, Timer } from "lucide-react";
import type { PointerEvent } from "react";
import { COPY, type Locale, type MenuPlate } from "@/data/storefront";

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
  const glareBg = useMotionTemplate`radial-gradient(340px circle at ${glareX}% ${glareY}%, rgba(250,246,240,0.34), rgba(229,169,60,0.12) 38%, transparent 72%)`;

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
            ? "border-[#C84B31]/60 bg-[#FFFDF9] shadow-[0_24px_50px_rgba(200,75,49,0.16)]"
            : "border-[#1C1917]/10 bg-[#FFFDF9] shadow-[0_14px_38px_rgba(28,25,23,0.08)] group-hover:shadow-[0_28px_60px_rgba(28,25,23,0.16)]"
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
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-[25px] bg-[#1C1917]">
          <img
            src={plate.image}
            alt={copy.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/75 via-[#1C1917]/10 to-transparent"
          />

          {/* Z-Axis Elevated Chef Badge (top-left) */}
          <div
            style={{ transform: prefersReduced ? undefined : "translateZ(34px)" }}
            className="absolute left-3.5 top-3.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#FAF6F0]/25 bg-[#1C1917]/80 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#FAF6F0] shadow-lg backdrop-blur-md"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: plate.slotColor }}
            />
            {copy.badge}
          </div>

          {/* Z-Axis Elevated Price Tag (top-right) */}
          <div
            style={{ transform: prefersReduced ? undefined : "translateZ(38px)" }}
            className="absolute right-3.5 top-3.5 z-10 rounded-2xl border border-[#E5A93C]/45 bg-[#1C1917]/88 px-3 py-1.5 text-right shadow-[0_10px_24px_rgba(0,0,0,0.35)] backdrop-blur-md"
          >
            <span className="font-mono text-sm font-bold text-[#E5A93C]">
              ${plate.price.toFixed(2)}
            </span>
          </div>

          {/* Z-Axis Elevated Macro Pills (bottom-left over photo) */}
          <div
            style={{ transform: prefersReduced ? undefined : "translateZ(30px)" }}
            className="absolute bottom-3 left-3.5 right-3.5 z-10 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#C84B31] px-2.5 py-1 font-mono text-[11px] font-bold text-[#FAF6F0] shadow-md">
                {plate.protein}g {t.protein}
              </span>
              <span className="inline-flex items-center rounded-full bg-[#1C1917]/80 px-2.5 py-1 font-mono text-[11px] font-medium text-[#FAF6F0]/90 backdrop-blur-sm">
                {plate.calories} {t.cal}
              </span>
            </div>

            <span className="inline-flex items-center gap-1 rounded-full bg-[#1C1917]/80 px-2.5 py-1 text-[11px] font-medium text-[#E5A93C] backdrop-blur-sm">
              <Timer className="h-3 w-3" />
              {copy.reheat}
            </span>
          </div>
        </div>

        {/* Content Body */}
        <div
          style={{ transform: prefersReduced ? undefined : "translateZ(16px)" }}
          className="relative flex flex-1 flex-col p-5"
        >
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-serif text-xl font-semibold leading-snug tracking-tight text-[#1C1917]">
              {copy.name}
            </h3>
            {plate.spicyLevel > 0 && (
              <span
                title={locale === "es" ? "Toque especiado" : "Warm chile spice"}
                className="mt-1 inline-flex shrink-0 items-center text-[#C84B31]"
              >
                {Array.from({ length: plate.spicyLevel }).map((_, i) => (
                  <Flame key={i} className="h-3.5 w-3.5 fill-current" />
                ))}
              </span>
            )}
          </div>

          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[#C84B31]">
            {copy.subtitle}
          </p>

          <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#1C1917]/75">
            {copy.description}
          </p>

          {/* Compact macro + dietary bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#1C1917]/10 pt-3.5 text-[11px] text-[#1C1917]/70">
            <div className="flex items-center gap-3 font-mono">
              <span>
                <strong className="text-[#1C1917]">{plate.carbs}g</strong> {t.carbs}
              </span>
              <span>
                <strong className="text-[#1C1917]">{plate.fat}g</strong> {t.fat}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {plate.tags
                .filter((tag) => tag !== "chef-pick" && tag !== "high-protein")
                .map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-[#FAF6F0] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#1C1917]/75 ring-1 ring-[#1C1917]/10"
                  >
                    {tag === "gluten-free"
                      ? "GF"
                      : tag === "dairy-free"
                        ? "DF"
                        : "VEGAN"}
                  </span>
                ))}
            </div>
          </div>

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
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1C1917] px-4 py-3 text-sm font-semibold text-[#FAF6F0] transition hover:bg-[#C84B31] active:scale-[0.98]"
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
                  className="flex items-center justify-between rounded-2xl border border-[#C84B31] bg-[#C84B31]/8 p-1.5"
                >
                  <button
                    type="button"
                    onClick={onRemove}
                    aria-label={`Remove one ${copy.name}`}
                    className="flex h-9 w-10 items-center justify-center rounded-xl bg-[#FAF6F0] text-[#1C1917] shadow-sm transition hover:bg-[#1C1917] hover:text-[#FAF6F0]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <div className="text-center">
                    <span className="font-mono text-sm font-bold text-[#C84B31]">
                      {quantity}
                    </span>
                    <span className="ml-1.5 text-xs font-semibold text-[#1C1917]/80">
                      {t.inBox}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onAdd}
                    aria-label={`Add one more ${copy.name}`}
                    className="flex h-9 w-10 items-center justify-center rounded-xl bg-[#C84B31] text-[#FAF6F0] shadow-sm transition hover:bg-[#A63B24]"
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
