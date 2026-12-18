"use client";

import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { ChevronUp, ShoppingBag, Trash2, X } from "lucide-react";
import { useState } from "react";
import { PlateThumb } from "@/components/PlateThumb";
import {
  COPY,
  WEEKLY_MENU,
  boxDeal,
  builderQuote,
  platesLabel,
  type Locale,
} from "@/data/storefront";

interface FloatingMealBoxDockProps {
  locale: Locale;
  boxItems: Record<string, number>;
  /** Hide while the hero builder is on screen (it would cover the countdown on mobile). */
  hidden?: boolean;
  onCheckoutClick: () => void;
  onEmpty: () => void;
  /** True for a few seconds after emptying, to offer an undo. */
  canUndo: boolean;
  onUndo: () => void;
  onAddPlate: (plateId: string) => void;
  onRemovePlate: (plateId: string) => void;
}

export function FloatingMealBoxDock({
  locale,
  boxItems,
  hidden = false,
  onCheckoutClick,
  onEmpty,
  canUndo,
  onUndo,
  onAddPlate,
  onRemovePlate,
}: FloatingMealBoxDockProps) {
  const prefersReduced = useReducedMotion();
  const [expanded, setExpanded] = useState(false);

  const selectedEntries = WEEKLY_MENU.filter((p) => (boxItems[p.id] || 0) > 0);
  const totalCount = Object.values(boxItems).reduce((a, b) => a + b, 0);
  const quote = builderQuote(boxItems, locale);
  const deal = boxDeal(boxItems, locale);
  const t = COPY[locale].boxPreview;

  return (
    <AnimatePresence>
      {totalCount === 0 && canUndo && (
        <m.div
          key="undo"
          role="status"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed bottom-4 left-4 right-20 z-30 mx-auto flex max-w-xs items-center justify-between gap-3 rounded-2xl border border-paper/18 bg-ground/95 px-4 py-3 text-sm text-paper shadow-lg sm:right-24"
        >
          <span>{t.emptied}</span>
          <button type="button" onClick={onUndo} className="rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-ink hover:bg-brand-dark">
            {t.undo}
          </button>
        </m.div>
      )}
      {totalCount > 0 && !hidden && (
        <m.div
          initial={prefersReduced ? { opacity: 1 } : { y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={prefersReduced ? { opacity: 0 } : { y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          className="fixed bottom-4 left-4 right-20 z-30 mx-auto max-w-xl sm:right-24"
        >
          {/* Expandable box review popover */}
          <AnimatePresence>
            {expanded && (
              <m.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
                transition={{ type: "spring", stiffness: 360, damping: 28 }}
                className="mb-2.5 rounded-3xl border border-paper/18 bg-ground/96 p-4 text-paper shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-xl"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
                    {platesLabel(totalCount, locale)} · {quote.total}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    aria-label="Close box summary"
                    className="rounded-lg p-1 text-paper/70 hover:bg-paper/10 hover:text-paper"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {selectedEntries.map((plate) => {
                    const qty = boxItems[plate.id] || 0;
                    return (
                      <div
                        key={plate.id}
                        className="flex items-center justify-between gap-3 rounded-2xl bg-paper/6 p-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <PlateThumb
                            plate={plate}
                            locale={locale}
                            className="h-10 w-10 rounded-xl"
                          />
                          <div>
                            <div className="text-xs font-semibold text-paper">
                              {plate[locale].name}
                            </div>
                            <div className="text-[10px] text-accent">
                              {plate[locale].subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onRemovePlate(plate.id)}
                            className="h-6 w-6 rounded-lg bg-paper/12 text-xs font-bold hover:bg-brand hover:text-ink"
                          >
                            -
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-bold">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAddPlate(plate.id)}
                            className="h-6 w-6 rounded-lg bg-brand text-xs text-ink font-bold hover:bg-brand-dark"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </m.div>
            )}
          </AnimatePresence>

          {/* Compact Floating 3D-layered Meal Box Pill */}
          <div className="relative overflow-hidden rounded-2xl border border-paper/18 bg-ground/92 p-2.5 text-paper shadow-[0_20px_50px_color-mix(in_srgb,var(--color-ink)_45%,transparent)] backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                className="flex min-w-0 items-center gap-3 text-left"
              >
                {/* Stacked miniature 3D plate preview */}
                <div className="hidden -space-x-2.5 sm:flex">
                  {selectedEntries.slice(0, 3).map((plate, i) => (
                    <PlateThumb
                      key={plate.id}
                      plate={plate}
                      locale={locale}
                      decorative
                      style={{ zIndex: 10 - i }}
                      className="h-9 w-9 rounded-xl border-2 border-ink shadow-md"
                    />
                  ))}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <ShoppingBag className="hidden h-3.5 w-3.5 shrink-0 text-accent sm:block" />
                    <span className="whitespace-nowrap">{platesLabel(totalCount, locale)}</span>
                    <ChevronUp
                      className={`h-3.5 w-3.5 shrink-0 text-paper/60 transition-transform ${
                        expanded ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={onEmpty}
                aria-label={t.clear}
                title={t.clear}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-paper/20 text-paper/80 transition hover:border-paper/45 hover:text-paper"
              >
                <Trash2 className="h-4 w-4" />
              </button>{" "}
              <button
                type="button"
                onClick={onCheckoutClick}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand px-2.5 py-2 text-xs sm:px-3.5 font-bold text-ink shadow-md transition hover:bg-brand-dark active:scale-[0.98]"
              >
                <span>{t.checkoutCta}</span>{" "}
                <span className="font-mono">{quote.total}</span>
              </button>
              </div>
            </div>
            {deal && <p className="mt-1.5 text-[11px] font-semibold leading-snug text-accent">{deal.text}</p>}
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
