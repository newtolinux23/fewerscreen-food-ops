"use client";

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

type FilterKey = "all" | "high-protein" | "gluten-free" | "plant-based";

interface WeeklyMenuSectionProps {
  locale: Locale;
  tierSize: BoxTierSize;
  onTierChange: (size: BoxTierSize) => void;
  boxItems: Record<string, number>;
  onAddPlate: (plateId: string) => void;
  onRemovePlate: (plateId: string) => void;
}

export function WeeklyMenuSection({
  locale,
  tierSize,
  onTierChange,
  boxItems,
  onAddPlate,
  onRemovePlate,
}: WeeklyMenuSectionProps) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const t = COPY[locale].menuSection;

  const filteredPlates =
    filter === "all"
      ? WEEKLY_MENU
      : WEEKLY_MENU.filter((plate) => plate.tags.includes(filter));

  const filterChips: { key: FilterKey; label: string }[] = [
    { key: "all", label: t.filterAll },
    { key: "high-protein", label: t.filterProtein },
    { key: "gluten-free", label: t.filterGF },
    { key: "plant-based", label: t.filterPlant },
  ];

  return (
    <section
      id="menu"
      className="relative overflow-hidden bg-[#FAF6F0] py-20 sm:py-28"
    >
      <AmbientWarmth variant="cream" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#C84B31]/25 bg-[#C84B31]/8 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#C84B31]">
              {t.eyebrow}
            </span>
            <h2 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-5xl">
              {t.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#1C1917]/75 sm:text-lg">
              {t.subtitle}
            </p>
          </div>

          {/* Box Size Quick Switcher */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#1C1917]/10 bg-[#FFFDF9] p-1.5 shadow-sm">
            {BOX_TIERS.map((tier) => {
              const active = tier.size === tierSize;
              return (
                <button
                  key={tier.size}
                  type="button"
                  onClick={() => onTierChange(tier.size)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? "bg-[#1C1917] text-[#FAF6F0] shadow-sm"
                      : "text-[#1C1917]/70 hover:text-[#1C1917]"
                  }`}
                >
                  {tier[locale].label}
                  <span className="ml-1.5 font-mono text-[11px] text-[#E5A93C]">
                    ${tier.pricePerMeal.toFixed(2)}
                  </span>
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Dietary Filter Chips */}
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
                    ? "bg-[#C84B31] text-[#FAF6F0] shadow-[0_8px_20px_rgba(200,75,49,0.28)]"
                    : "border border-[#1C1917]/15 bg-[#FFFDF9] text-[#1C1917]/80 hover:border-[#C84B31]/40 hover:text-[#1C1917]"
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
      </div>
    </section>
  );
}
