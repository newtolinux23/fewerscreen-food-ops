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
import { Check, Plus, RotateCcw, Sparkles, Truck } from "lucide-react";
import type { PointerEvent } from "react";
import {
  BOX_TIERS,
  COPY,
  WEEKLY_MENU,
  type BoxTierSize,
  type Locale,
} from "@/data/storefront";

interface HeroMealBox3DProps {
  locale: Locale;
  tierSize: BoxTierSize;
  onTierChange: (size: BoxTierSize) => void;
  boxItems: Record<string, number>;
  onAutoFill: () => void;
  onClear: () => void;
  onCheckoutClick: () => void;
}

export function HeroMealBox3D({
  locale,
  tierSize,
  onTierChange,
  boxItems,
  onAutoFill,
  onClear,
  onCheckoutClick,
}: HeroMealBox3DProps) {
  const prefersReduced = useReducedMotion();
  const t = COPY[locale].boxPreview;

  // Pointer-driven 3D stage tilt (zero React state re-renders -> locked 60fps)
  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);

  const smoothX = useSpring(pointerX, { stiffness: 210, damping: 24, mass: 0.6 });
  const smoothY = useSpring(pointerY, { stiffness: 210, damping: 24, mass: 0.6 });

  const rotateX = useTransform(smoothY, [0, 1], prefersReduced ? [0, 0] : [8, -8]);
  const rotateY = useTransform(smoothX, [0, 1], prefersReduced ? [0, 0] : [-10, 10]);

  const glareX = useTransform(smoothX, [0, 1], [15, 85]);
  const glareY = useTransform(smoothY, [0, 1], [15, 85]);
  const glareBackground = useMotionTemplate`radial-gradient(320px circle at ${glareX}% ${glareY}%, color-mix(in srgb, var(--color-accent) 18%, transparent), transparent 72%)`;

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (prefersReduced || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerX.set((e.clientX - rect.left) / rect.width);
    pointerY.set((e.clientY - rect.top) / rect.height);
  }

  function handlePointerLeave() {
    pointerX.set(0.5);
    pointerY.set(0.5);
  }

  // Flatten selected plates into visual slots
  const selectedPlateList: typeof WEEKLY_MENU = [];
  for (const plate of WEEKLY_MENU) {
    const qty = boxItems[plate.id] || 0;
    for (let i = 0; i < qty; i++) {
      selectedPlateList.push(plate);
    }
  }

  const totalSelected = selectedPlateList.length;
  const activeTier = BOX_TIERS.find((tier) => tier.size === tierSize) ?? BOX_TIERS[0];
  const progressPct = Math.min(100, Math.round((totalSelected / tierSize) * 100));
  const remaining = Math.max(0, tierSize - totalSelected);
  const totalProtein = selectedPlateList.reduce((acc, p) => acc + p.protein, 0);
  const estimatedTotal = (Math.max(totalSelected, tierSize) * activeTier.pricePerMeal).toFixed(2);

  // Visual slots in the 3D tray (show up to 15 compactly: 5-col grid)
  const slotIndices = Array.from({ length: tierSize }, (_, i) => i);

  return (
    <div
      className="relative w-full max-w-lg"
      style={{ perspective: "1200px" }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <m.div
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className="preserve-3d relative rounded-3xl border border-paper/18 bg-gradient-to-br from-ground-soft/92 via-ground/94 to-ground-deep/95 p-5 text-paper shadow-[0_32px_80px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:p-6"
      >
        {/* Dynamic warm specular sheen */}
        <m.div
          aria-hidden="true"
          style={{ background: glareBackground }}
          className="pointer-events-none absolute inset-0 rounded-3xl"
        />

        {/* Floating Z-axis golden savings pill */}
        <div
          style={{ transform: prefersReduced ? undefined : "translateZ(34px)" }}
          className="relative mb-4 flex items-start justify-between gap-3"
        >
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
              <Sparkles className="h-3.5 w-3.5" />
              {t.title}
            </p>
            <p className="mt-0.5 text-xs text-paper/70">{t.subtitle}</p>
          </div>
          <div className="rounded-xl border border-accent/35 bg-accent/12 px-2.5 py-1 text-right">
            <div className="font-mono text-sm font-bold text-accent">
              ${activeTier.pricePerMeal.toFixed(2)}
            </div>
            <div className="text-[10px] text-paper/70">{t.perMeal}</div>
          </div>
        </div>

        {/* 5 / 10 / 15 Tier Selector with animated active pill */}
        <div
          style={{ transform: prefersReduced ? undefined : "translateZ(26px)" }}
          className="relative mb-5 grid grid-cols-3 gap-1.5 rounded-2xl border border-paper/12 bg-ground-deep/80 p-1"
          role="radiogroup"
          aria-label="Meal box size"
        >
          {BOX_TIERS.map((tier) => {
            const active = tier.size === tierSize;
            return (
              <button
                key={tier.size}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onTierChange(tier.size)}
                className={`relative rounded-xl px-2 py-2 text-center transition-colors ${
                  active ? "text-ink" : "text-paper/75 hover:text-paper"
                }`}
              >
                {active && (
                  <m.span
                    layoutId="hero-box-tier-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand to-brand shadow-md"
                  />
                )}
                <span className="relative z-10 block text-xs font-bold sm:text-sm">
                  {tier[locale].label}
                </span>
                <span
                  className={`relative z-10 block text-[10px] font-medium ${
                    active ? "text-ink/80" : "text-accent"
                  }`}
                >
                  {tier.savingsPercent > 0
                    ? locale === "es"
                      ? `-${tier.savingsPercent}%`
                      : `Save ${tier.savingsPercent}%`
                    : `$${tier.pricePerMeal.toFixed(2)}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* 3D Isometric Insulated Meal Box Tray Preview */}
        <div
          style={{
            transform: prefersReduced ? undefined : "translateZ(20px)",
          }}
          className="relative mb-4 rounded-2xl border border-paper/14 bg-gradient-to-b from-ground-deep to-ground p-3.5 shadow-inner"
        >
          {/* Decorative ribbon seal */}
          <div className="mb-3 flex items-center justify-between text-[11px]">
            <span className="font-mono font-semibold text-paper/90">
              {totalSelected} / {tierSize} {t.slotsFilled}
            </span>
            <span className="font-mono text-accent">
              {totalProtein > 0 ? `${totalProtein}g protein` : "0g protein"}
            </span>
          </div>

          {/* Animated 3D tray slots */}
          <div className="grid grid-cols-5 gap-2">
            {slotIndices.map((idx) => {
              const plate = selectedPlateList[idx];
              return (
                <div
                  key={`${tierSize}-${idx}`}
                  className="relative aspect-square overflow-hidden rounded-xl border border-dashed border-paper/18 bg-paper/[0.04]"
                >
                  <AnimatePresence mode="popLayout">
                    {plate ? (
                      <m.div
                        key={`${plate.id}-${idx}`}
                        initial={
                          prefersReduced
                            ? { opacity: 1 }
                            : { scale: 0.45, opacity: 0, y: -16, rotateZ: -6 }
                        }
                        animate={{ scale: 1, opacity: 1, y: 0, rotateZ: 0 }}
                        exit={
                          prefersReduced
                            ? { opacity: 0 }
                            : { scale: 0.5, opacity: 0, y: 12 }
                        }
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 26,
                        }}
                        className="relative h-full w-full overflow-hidden rounded-xl border border-accent/50 shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
                      >
                        <img
                          src={plate.image}
                          alt={plate[locale].name}
                          className="h-full w-full object-cover"
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 h-1.5"
                          style={{ backgroundColor: plate.slotColor }}
                        />
                      </m.div>
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-paper/22">
                        <Plus className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Smooth progress bar */}
          <div className="mt-3.5">
            <div className="h-2 w-full overflow-hidden rounded-full bg-paper/10">
              <m.div
                className="h-full rounded-full"
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={{ type: "spring", stiffness: 220, damping: 28 }}
                style={{
                  background:
                    progressPct >= 100
                      ? "linear-gradient(90deg, var(--color-accent), var(--color-brand))"
                      : "linear-gradient(90deg, var(--color-heat), var(--color-accent))",
                }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
              <span
                className={
                  remaining === 0
                    ? "inline-flex items-center gap-1 font-semibold text-accent"
                    : "text-paper/75"
                }
              >
                {remaining === 0 ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    {t.complete}
                  </>
                ) : (
                  t.remaining(remaining)
                )}
              </span>
              <span className="hidden items-center gap-1 text-[10px] font-medium text-accent sm:inline-flex">
                <Truck className="h-3 w-3" />
                {t.deliveryNote}
              </span>
            </div>
          </div>
        </div>

        {/* Actions footer */}
        <div
          style={{ transform: prefersReduced ? undefined : "translateZ(30px)" }}
          className="relative flex flex-wrap items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onAutoFill}
              className="inline-flex items-center gap-1.5 rounded-xl border border-accent/40 bg-accent/14 px-3 py-2 text-xs font-semibold text-paper transition hover:bg-accent/25 active:scale-[0.98]"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              {t.autoFill}
            </button>
            {totalSelected > 0 && (
              <button
                type="button"
                onClick={onClear}
                aria-label={t.clear}
                className="inline-flex items-center gap-1 rounded-xl border border-paper/15 px-2.5 py-2 text-xs text-paper/70 transition hover:border-paper/35 hover:text-paper"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t.clear}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onCheckoutClick}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-bold tracking-wide text-ink shadow-[0_10px_25px_color-mix(in_srgb,var(--color-brand)_22%,transparent)] transition hover:bg-brand-dark active:scale-[0.98] sm:flex-none"
          >
            <span>{t.checkoutCta}</span>
            <span className="rounded-md bg-ink/12 px-1.5 py-0.5 font-mono text-[11px]">
              ${estimatedTotal}
            </span>
          </button>
        </div>
      </m.div>
    </div>
  );
}
