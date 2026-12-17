"use client";

import { SlidersHorizontal, Soup } from "lucide-react";
import { useState } from "react";
import { AmbientWarmth } from "@/components/AmbientWarmth";
import { MenuPlateCard3D } from "@/components/MenuPlateCard3D";
import { Reveal, StaggerContainer, StaggerItem } from "@/components/Reveal";
import {
  BOX_TIERS,
  COPY,
  WEEKLY_MENU,
  type BoxTierSize,
  type Locale,
} from "@/data/storefront";

type FilterKey = "all" | "boricua-classic" | "high-protein" | "pasta-favorite";

interface WeeklyMenuSectionProps {
  locale: Locale;
  tierSize: BoxTierSize;
  onTierChange: (size: BoxTierSize) => void;
  boxItems: Record<string, number>;
  onAddPlate: (plateId: string) => void;
  onRemovePlate: (plateId: string) => void;
  onOpenChatWithPrompt: (prompt: string) => void;
}

export function WeeklyMenuSection({
  locale,
  tierSize,
  onTierChange,
  boxItems,
  onAddPlate,
  onRemovePlate,
  onOpenChatWithPrompt,
}: WeeklyMenuSectionProps) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const t = COPY[locale].menuSection;

  const filteredPlates =
    filter === "all"
      ? WEEKLY_MENU
      : WEEKLY_MENU.filter((plate) => plate.tags.includes(filter));

  const filterChips: { key: FilterKey; label: string }[] = [
    { key: "all", label: t.filterAll },
    { key: "boricua-classic", label: t.filterBoricua },
    { key: "high-protein", label: t.filterProtein },
    { key: "pasta-favorite", label: t.filterPasta },
  ];

  return (
    <section
      id="menu"
      className="relative overflow-hidden bg-paper py-20 sm:py-28"
    >
      <AmbientWarmth variant="paper" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-ground/25 bg-brand/25 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ground">
              {t.eyebrow}
            </span>
            <h2 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
              {t.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink/75 sm:text-lg">
              {t.subtitle}
            </p>
          </div>

          {/* Box Size Quick Switcher */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-ink/10 bg-surface p-1.5 shadow-sm">
            {BOX_TIERS.map((tier) => {
              const active = tier.size === tierSize;
              return (
                <button
                  key={tier.size}
                  type="button"
                  onClick={() => onTierChange(tier.size)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? "bg-ground text-paper shadow-sm"
                      : "text-ink/70 hover:text-ink"
                  }`}
                >
                  {tier[locale].label}
                  <span className={`ml-1.5 font-mono text-[11px] ${active ? "text-accent" : "text-ground"}`}>
                    ${tier.pricePerMeal.toFixed(2)}
                  </span>
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Menu Category Filter Chips */}
        <Reveal delay={0.08} className="mt-8 flex flex-wrap items-center gap-2">
          {filterChips.map((chip) => {
            const active = filter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setFilter(chip.key)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-brand text-ink shadow-[0_8px_20px_color-mix(in_srgb,var(--color-brand)_22%,transparent)]"
                    : "border border-ink/15 bg-surface text-ink/80 hover:border-ground/40 hover:text-ink"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </Reveal>

        {/* 5-Plate 3D Card Grid */}
        <StaggerContainer
          key={filter}
          className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3"
        >
          {filteredPlates.map((plate) => (
            <StaggerItem key={plate.id} className="h-full">
              <MenuPlateCard3D
                plate={plate}
                locale={locale}
                quantity={boxItems[plate.id] || 0}
                onAdd={() => onAddPlate(plate.id)}
                onRemove={() => onRemovePlate(plate.id)}
              />
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* Rotating Soups & Custom/Special Meal Prep Callout */}
        <Reveal
          delay={0.12}
          className="mt-12 rounded-3xl border border-ink/12 bg-surface p-6 shadow-[0_14px_38px_color-mix(in_srgb,var(--color-ink)_6%,transparent)] sm:p-8"
        >
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-ground">
                <Soup className="h-4 w-4" />
                {t.extrasTitle}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink/75 sm:text-base">
                {t.extrasBody}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onOpenChatWithPrompt(
                    locale === "es"
                      ? "Sopas Puertorriqueñas"
                      : "Puerto Rican Soups"
                  )
                }
                className="inline-flex items-center gap-2 rounded-2xl bg-ground px-4 py-3 text-xs font-bold text-paper transition hover:bg-brand hover:text-ink"
              >
                <Soup className="h-4 w-4" />
                {t.extrasSoupBtn}
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenChatWithPrompt(
                    locale === "es"
                      ? "Orden Especial / Macros"
                      : "Custom / Special Meal Prep"
                  )
                }
                className="inline-flex items-center gap-2 rounded-2xl border border-ground/40 bg-brand/25 px-4 py-3 text-xs font-bold text-ground transition hover:bg-brand hover:text-ink"
              >
                <SlidersHorizontal className="h-4 w-4" />
                {t.extrasCustomBtn}
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
