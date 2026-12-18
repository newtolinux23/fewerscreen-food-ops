"use client";

import { Coffee, MessageCircle, SlidersHorizontal, Soup } from "lucide-react";
import { useState } from "react";
import { AmbientWarmth } from "@/components/AmbientWarmth";
import { MenuPlateCard3D } from "@/components/MenuPlateCard3D";
import { Reveal, StaggerContainer, StaggerItem } from "@/components/Reveal";
import {
  BOX_TIERS,
  COPY,
  EXTRAS,
  WEEKLY_MENU,
  dishPhoto,
  whatsappHref,
  type BoxTierSize,
  type Locale,
} from "@/data/storefront";

type FilterKey = "all" | "boricua-classic" | "al-horno" | "pasta-favorite";

interface WeeklyMenuSectionProps {
  locale: Locale;
  tierSize: BoxTierSize;
  onTierChange: (size: BoxTierSize) => void;
  onCustomCombo: () => void;
  boxItems: Record<string, number>;
  onAddPlate: (plateId: string) => void;
  onRemovePlate: (plateId: string) => void;
  onOpenChatWithPrompt: (prompt: string) => void;
}

export function WeeklyMenuSection({
  locale,
  tierSize,
  onTierChange,
  onCustomCombo,
  boxItems,
  onAddPlate,
  onRemovePlate,
  onOpenChatWithPrompt,
}: WeeklyMenuSectionProps) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const t = COPY[locale].menuSection;
  const bp = COPY[locale].boxPreview;

  const filteredPlates =
    filter === "all"
      ? WEEKLY_MENU
      : WEEKLY_MENU.filter((plate) => plate.tags.includes(filter));

  const filterChips: { key: FilterKey; label: string }[] = [
    { key: "all", label: t.filterAll },
    { key: "boricua-classic", label: t.filterBoricua },
    { key: "al-horno", label: t.filterHorno },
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
            </span>{" "}
            <h2 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
              {t.title}
            </h2>{" "}
            <p className="mt-3 text-base leading-relaxed text-ink/75 sm:text-lg">
              {t.subtitle}
            </p>{" "}
            <p className="mt-2 text-sm font-medium text-ground">{t.includedNote}</p>
          </div>{" "}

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
                  {tier[locale].label}{" "}
                  <span className={`ml-1.5 font-mono text-[11px] ${active ? "text-accent" : "text-ground"}`}>
                    ${tier.pricePerMeal.toFixed(2)} · {bp.save(tier.savingsPct)}{" "}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onCustomCombo}
              className="rounded-xl px-3.5 py-2 text-xs font-bold text-ink/70 transition hover:text-ink"
            >
              {bp.customTier}
            </button>{" "}
            <span className="px-2 text-[11px] text-ink/60">{bp.taxNote}</span>
          </div>
        </Reveal>{" "}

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
                {chip.label}{" "}
              </button>
            );
          })}
        </Reveal>{" "}

        {/* Weekly Rotation 3D Card Grid */}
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
              />{" "}
            </StaggerItem>
          ))}
        </StaggerContainer>{" "}

        {/* Breakfasts, Add-Ons & Seasonal (arranged via chat / WhatsApp) */}
        <Reveal delay={0.1} className="mt-14">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-ground">
            <Coffee className="h-4 w-4" />
            {t.addOnsTitle}
          </p>{" "}
          <p className="mt-2 text-sm text-ink/75">{t.addOnsBody}</p>{" "}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {EXTRAS.map((x) => {
              const c = x[locale];
              const photo = dishPhoto(x.id);
              return (
                <div
                  key={x.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-surface p-4 shadow-sm"
                >
                  {photo && (
                    <img
                      src={photo}
                      alt={c.name}
                      loading="lazy"
                      decoding="async"
                      className="-mx-4 -mt-4 mb-3 aspect-[16/10] w-[calc(100%+2rem)] max-w-none object-cover"
                    />
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-lg font-semibold text-ink">{c.name}</h3>{" "}
                    <span className="shrink-0 rounded-full bg-ground px-2.5 py-0.5 font-mono text-xs font-semibold text-accent">
                      {x.price !== null ? `$${x.price.toFixed(2)}${c.unit}` : x.specialOrder ? t.specialOrder : t.askPrice}
                    </span>
                  </div>{" "}
                  {x.seasonal && (
                    <span className="mt-1 w-fit rounded-md bg-heat/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink/80">
                      {t.seasonal}{" "}
                    </span>
                  )}
                  <p className="mt-1.5 flex-1 text-sm text-ink/75">{c.detail}</p>{" "}
                  {x.specialOrder ? (
                    <a
                      href={whatsappHref(t.specialOrderMessage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-ground/40 bg-brand/25 px-3 py-2 text-xs font-bold text-ground transition hover:bg-brand hover:text-ink"
                    >
                      <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                      {t.specialOrderAsk}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenChatWithPrompt(
                          locale === "es" ? `Orden especial: ${c.name}` : `Special order: ${c.name}`
                        )
                      }
                      className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-ground/40 bg-brand/25 px-3 py-2 text-xs font-bold text-ground transition hover:bg-brand hover:text-ink"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {t.addOnAsk}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </Reveal>{" "}

        {/* Custom / Special Meal Prep Callout + soups coming soon */}
        <Reveal
          delay={0.12}
          className="mt-12 rounded-3xl border border-ink/12 bg-surface p-6 shadow-[0_14px_38px_color-mix(in_srgb,var(--color-ink)_6%,transparent)] sm:p-8"
        >
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-ground">
                <SlidersHorizontal className="h-4 w-4" />
                {t.extrasTitle}
              </p>{" "}
              <p className="mt-2 text-sm leading-relaxed text-ink/75 sm:text-base">
                {t.extrasBody}
              </p>{" "}
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-ink/65">
                <Soup className="h-3.5 w-3.5 text-ground" />
                {t.soupsSoon}
              </p>
            </div>{" "}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onOpenChatWithPrompt(
                    locale === "es"
                      ? "Orden Especial / Macros"
                      : "Custom / Special Meal Prep"
                  )
                }
                className="inline-flex items-center gap-2 rounded-2xl bg-ground px-4 py-3 text-xs font-bold text-paper transition hover:bg-brand hover:text-ink"
              >
                <SlidersHorizontal className="h-4 w-4" />
                {t.extrasCustomBtn}
              </button>{" "}
              <a
                href={whatsappHref(bp.flexibleMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl border border-ground/40 bg-brand/25 px-4 py-3 text-xs font-bold text-ground transition hover:bg-brand hover:text-ink"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
