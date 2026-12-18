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
import { Check, MessageCircle, Minus, Plus, RotateCcw, Sparkles, Truck, X } from "lucide-react";
import { useState, type PointerEvent } from "react";
import { PlateThumb } from "@/components/PlateThumb";
import {
  BOX_TIERS,
  COPY,
  WEEKLY_MENU,
  boxDeal,
  builderQuote,
  whatsappHref,
  type BoxTierSize,
  type Locale,
} from "@/data/storefront";
import { TENANT } from "@/lib/tenant";

interface HeroMealBox3DProps {
  locale: Locale;
  tierSize: BoxTierSize;
  onTierChange: (size: BoxTierSize) => void;
  boxItems: Record<string, number>;
  onAddPlate: (plateId: string) => void;
  onRemovePlate: (plateId: string) => void;
  onAutoFill: () => void;
  onClear: () => void;
  onCheckoutClick: () => void;
  /** Custom combo (e.g. 10 lunches + 5 breakfasts) arranged by chat. */
  onCustomCombo: () => void;
  /** Breakfasts, coquito or a custom plan. */
  onFlexibleChat: () => void;
}

export function HeroMealBox3D({
  locale,
  tierSize,
  onTierChange,
  boxItems,
  onAddPlate,
  onRemovePlate,
  onAutoFill,
  onClear,
  onCheckoutClick,
  onCustomCombo,
  onFlexibleChat,
}: HeroMealBox3DProps) {
  const prefersReduced = useReducedMotion();
  const t = COPY[locale].boxPreview;
  const [pickerOpen, setPickerOpen] = useState(false);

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
  const quote = builderQuote(boxItems, locale);
  const deal = boxDeal(boxItems, locale);
  const perPlate = quote.perPlate ?? `$${activeTier.pricePerMeal.toFixed(2)}`;

  // Tray slots (5-col grid). A full box still shows one open slot, so extra plates can be added from here.
  const slotCount = Math.max(tierSize, Math.min(totalSelected + 1, TENANT.maxPlatesPerOrder));
  const slotIndices = Array.from({ length: slotCount }, (_, i) => i);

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
            </p>{" "}
            <p className="mt-0.5 text-xs text-paper/70">{t.subtitle}</p>
          </div>{" "}
          <div className="rounded-xl border border-accent/35 bg-accent/12 px-2.5 py-1 text-right">
            <div className="font-mono text-sm font-bold text-accent">
              {perPlate}
            </div>{" "}
            <div className="text-[10px] text-paper/70">{t.perMeal}</div>
          </div>
        </div>{" "}

        {/* Rows with buttons stay flat: a translateZ here makes most of each button ignore taps. */}
        {/* 5 / 10 Tier Selector + custom combo with animated active pill */}
        <div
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
                </span>{" "}
                <span
                  className={`relative z-10 block text-[10px] font-medium ${
                    active ? "text-ink/80" : "text-accent"
                  }`}
                >
                  {t.save(tier.savingsPct)}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={onCustomCombo}
            className="relative rounded-xl px-2 py-2 text-center text-paper/75 transition-colors hover:text-paper"
          >
            <span className="relative z-10 block text-xs font-bold sm:text-sm">{t.customTier}</span>{" "}
            <span className="relative z-10 block text-[10px] font-medium text-accent">{t.customTierSub}</span>
          </button>
        </div>{" "}
        <p className="relative -mt-3 mb-4 text-center text-[11px] font-semibold text-brand">{activeTier[locale].perk}</p>{" "}

        {/* 3D Isometric Insulated Meal Box Tray Preview */}
        <div
          className="relative mb-4 rounded-2xl border border-paper/14 bg-gradient-to-b from-ground-deep to-ground p-3.5 shadow-inner"
        >
          {/* Decorative ribbon seal */}
          <div className="mb-3 flex items-center justify-between text-[11px]">
            <span className="font-mono font-semibold text-paper/90">
              {totalSelected} {t.slotsFilled}
            </span>{" "}
            <span className="font-mono text-accent">
              {perPlate}
              {t.perMeal}
            </span>
          </div>{" "}

          {/* Animated 3D tray slots */}
          <div className="grid grid-cols-5 gap-2">
            {slotIndices.map((idx) => {
              const plate = selectedPlateList[idx];
              return (
                <div
                  key={idx}
                  className="relative aspect-square overflow-hidden rounded-xl border border-dashed border-paper/18 bg-paper/[0.04]"
                >
                  <AnimatePresence mode="popLayout">
                    {plate && (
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
                        <PlateThumb
                          plate={plate}
                          locale={locale}
                          className="h-full w-full"
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 h-1.5"
                          style={{ backgroundColor: plate.slotColor }}
                        />
                      </m.div>
                    )}
                  </AnimatePresence>
                  {!plate && (
                    <button
                      type="button"
                      onClick={() => setPickerOpen(true)}
                      aria-label={t.addPlate}
                      aria-expanded={pickerOpen}
                      aria-controls="hero-dish-picker"
                      className="flex h-full w-full items-center justify-center rounded-xl text-brand transition hover:bg-brand hover:text-ink"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>{" "}

          {/* Dish picker, opened from any empty slot */}
          {pickerOpen && (
            <div id="hero-dish-picker" className="mt-3 rounded-xl border border-paper/18 bg-ground-deep p-2">
              <div className="flex items-center justify-between gap-2 pl-1">
                <p className="text-xs font-bold text-paper">{t.pickDish}</p>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  aria-label={t.closePicker}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-paper/75 hover:bg-paper/10 hover:text-paper"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ul className="mt-1 max-h-56 space-y-1 overflow-y-auto pr-1 [color-scheme:dark] [scrollbar-width:thin]">
                {WEEKLY_MENU.map((dish) => {
                  const qty = boxItems[dish.id] || 0;
                  const name = dish[locale].name;
                  return (
                    <li key={dish.id} className="flex items-center justify-between gap-2 rounded-lg bg-paper/6 py-1 pl-2.5 pr-1">
                      <span className="min-w-0 text-xs font-medium text-paper">{name}</span>
                      <span className="flex shrink-0 items-center gap-1">
                        {qty > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => onRemovePlate(dish.id)}
                              aria-label={t.removeOne(name)}
                              className="flex h-9 w-9 items-center justify-center rounded-lg bg-paper/12 text-paper hover:bg-paper/20"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="w-5 text-center font-mono text-xs font-bold text-paper">{qty}</span>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onAddPlate(dish.id)}
                          aria-label={t.addOne(name)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-ink hover:bg-brand-dark"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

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
            </div>{" "}
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
              <span aria-live="polite" className="font-semibold text-accent">
                {deal?.text ?? t.emptyHint}
              </span>{" "}
              <span className="hidden items-center gap-1 text-[10px] font-medium text-accent sm:inline-flex">
                <Truck className="h-3 w-3" />
                {t.deliveryNote}
              </span>
            </div>
          </div>
        </div>{" "}

        {/* Actions footer */}
        <div
          className="relative flex flex-wrap items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2">
            {remaining > 0 && (
            <button
              type="button"
              onClick={onAutoFill}
              className="inline-flex items-center gap-1.5 rounded-xl border border-accent/40 bg-accent/14 px-3 py-2 text-xs font-semibold text-paper transition hover:bg-accent/25 active:scale-[0.98]"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              {t.autoFill(tierSize)}
            </button>
            )}{" "}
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
          </div>{" "}

          <button
            type="button"
            onClick={onCheckoutClick}
            disabled={totalSelected === 0}
            className="inline-flex flex-1 disabled:opacity-50 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-bold tracking-wide text-ink shadow-[0_10px_25px_color-mix(in_srgb,var(--color-brand)_22%,transparent)] transition hover:bg-brand-dark active:scale-[0.98] sm:flex-none"
          >
            <span>{t.checkoutCta}</span>{" "}
            <span className="rounded-md bg-ink/12 px-1.5 py-0.5 font-mono text-[11px]">
              {quote.total}
            </span>
          </button>
        </div>{" "}
        <p className="relative mt-2 text-right text-[10px] text-paper/60">{quote.note}</p>{" "}

        {/* Breakfasts, coquito and custom plans, via chat / WhatsApp */}
        <div
          className="relative mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-paper/12 bg-paper/[0.04] px-3 py-2.5 text-[11px]"
        >
          <span className="text-paper/80">{t.flexibleTitle}</span>{" "}
          <span className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onFlexibleChat}
              className="inline-flex items-center gap-1 rounded-lg border border-accent/40 px-2.5 py-1 font-semibold text-paper transition hover:bg-accent/20"
            >
              <MessageCircle className="h-3 w-3 text-accent" />
              {t.flexibleChat}
            </button>{" "}
            <a
              href={whatsappHref(t.flexibleMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-lg bg-brand px-2.5 py-1 font-semibold text-ink transition hover:bg-brand-dark"
            >
              {t.flexibleWhatsApp}
            </a>
          </span>
        </div>
      </m.div>
    </div>
  );
}
