"use client";

import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Check, ChevronUp, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import {
  BOX_TIERS,
  COPY,
  WEEKLY_MENU,
  type BoxTierSize,
  type Locale,
} from "@/data/storefront";

interface FloatingMealBoxDockProps {
  locale: Locale;
  tierSize: BoxTierSize;
  boxItems: Record<string, number>;
  onCheckoutClick: () => void;
  onAddPlate: (plateId: string) => void;
  onRemovePlate: (plateId: string) => void;
}

export function FloatingMealBoxDock({
  locale,
  tierSize,
  boxItems,
  onCheckoutClick,
  onAddPlate,
  onRemovePlate,
}: FloatingMealBoxDockProps) {
  const prefersReduced = useReducedMotion();
  const [expanded, setExpanded] = useState(false);

  const selectedEntries = WEEKLY_MENU.filter((p) => (boxItems[p.id] || 0) > 0);
  const totalCount = Object.values(boxItems).reduce((a, b) => a + b, 0);
  const activeTier = BOX_TIERS.find((t) => t.size === tierSize) ?? BOX_TIERS[0];
  const pct = Math.min(100, Math.round((totalCount / tierSize) * 100));
  const estTotal = (Math.max(totalCount, tierSize) * activeTier.pricePerMeal).toFixed(2);
  const t = COPY[locale].boxPreview;

  return (
    <AnimatePresence>
      {totalCount > 0 && (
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
                className="mb-2.5 rounded-3xl border border-[#FAF6F0]/18 bg-[#1C1917]/96 p-4 text-[#FAF6F0] shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-xl"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#E5A93C]">
                    {activeTier[locale].label} · {totalCount}/{tierSize}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    aria-label="Close box summary"
                    className="rounded-lg p-1 text-[#FAF6F0]/70 hover:bg-[#FAF6F0]/10 hover:text-[#FAF6F0]"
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
                        className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAF6F0]/6 p-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={plate.image}
                            alt={plate[locale].name}
                            className="h-10 w-10 rounded-xl object-cover"
                          />
                          <div>
                            <div className="text-xs font-semibold text-[#FAF6F0]">
                              {plate[locale].name}
                            </div>
                            <div className="font-mono text-[10px] text-[#E5A93C]">
                              {plate.protein}g protein · {plate.calories} cal
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onRemovePlate(plate.id)}
                            className="h-6 w-6 rounded-lg bg-[#FAF6F0]/12 text-xs font-bold hover:bg-[#C84B31]"
                          >
                            -
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-bold">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAddPlate(plate.id)}
                            className="h-6 w-6 rounded-lg bg-[#C84B31] text-xs font-bold hover:bg-[#A63B24]"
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
          <div className="relative overflow-hidden rounded-2xl border border-[#FAF6F0]/18 bg-[#1C1917]/92 p-2.5 text-[#FAF6F0] shadow-[0_20px_50px_rgba(28,25,23,0.45)] backdrop-blur-xl">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                className="flex min-w-0 items-center gap-3 text-left"
              >
                {/* Stacked miniature 3D plate preview */}
                <div className="flex -space-x-2.5">
                  {selectedEntries.slice(0, 3).map((plate, i) => (
                    <img
                      key={plate.id}
                      src={plate.image}
                      alt=""
                      style={{ zIndex: 10 - i }}
                      className="h-9 w-9 rounded-xl border-2 border-[#1C1917] object-cover shadow-md"
                    />
                  ))}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <ShoppingBag className="h-3.5 w-3.5 text-[#E5A93C]" />
                    <span className="font-mono text-[#E5A93C]">
                      {totalCount}/{tierSize}
                    </span>
                    <span className="truncate text-[#FAF6F0]/85">
                      {activeTier[locale].label}
                    </span>
                    <ChevronUp
                      className={`h-3.5 w-3.5 text-[#FAF6F0]/60 transition-transform ${
                        expanded ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                  <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-[#FAF6F0]/12 sm:w-40">
                    <m.div
                      animate={{ width: `${pct}%` }}
                      transition={{ type: "spring", stiffness: 260, damping: 28 }}
                      className="h-full rounded-full"
                      style={{
                        background:
                          pct >= 100
                            ? "linear-gradient(90deg, #E5A93C, #58B368)"
                            : "linear-gradient(90deg, #C84B31, #E5A93C)",
                      }}
                    />
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={onCheckoutClick}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#C84B31] px-3.5 py-2 text-xs font-bold text-[#FAF6F0] shadow-md transition hover:bg-[#A63B24] active:scale-[0.98]"
              >
                {totalCount >= tierSize && <Check className="h-3.5 w-3.5 text-[#E5A93C]" />}
                <span className="hidden sm:inline">{t.checkoutCta}</span>
                <span className="font-mono">${estTotal}</span>
              </button>
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
