"use client";

import { MessageCircle, Plus, Receipt } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import {
  BOX_TIERS,
  COPY,
  FULL_MENU,
  INDIVIDUAL_PRICING,
  WHATSAPP_URL,
  WEEKLY_MENU,
  dishPhoto,
  platePrice,
  type Locale,
} from "@/data/storefront";

interface FullMenuSectionProps {
  locale: Locale;
  boxItems: Record<string, number>;
  onAddPlate: (plateId: string) => void;
  onOpenChatWithPrompt: (prompt: string) => void;
}

const IN_ROTATION = new Set(WEEKLY_MENU.map((p) => p.id));
const money = (n: number) => `$${n.toFixed(2)}`;

/** Official price list: pricing rules + every dish with its sides and individual price. */
export function FullMenuSection({ locale, boxItems, onAddPlate, onOpenChatWithPrompt }: FullMenuSectionProps) {
  const t = COPY[locale].catalog;
  const boxPrices = BOX_TIERS.map((b) => money(b.size * b.pricePerMeal)).join(" / ");

  const rules: { title: string; price: string; body: string; highlight?: boolean }[] = [
    { title: t.ruleSingles, price: `${t.from} ${money(INDIVIDUAL_PRICING.minPlate)}`, body: t.ruleSinglesBody },
    { title: t.ruleCombo, price: money(INDIVIDUAL_PRICING.combo3), body: t.ruleComboBody },
    { title: t.ruleFour, price: `${money(INDIVIDUAL_PRICING.combo3)} ${t.ruleFourExtra}`, body: t.ruleFourBody },
    { title: t.ruleBoxes, price: boxPrices, body: t.ruleBoxesBody, highlight: true },
  ];

  return (
    <section id="full-menu" aria-labelledby="full-menu-title" className="relative bg-surface py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-ground/25 bg-brand/25 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ground">
            <Receipt className="h-3.5 w-3.5" />
            {t.eyebrow}
          </span>{" "}
          <h2 id="full-menu-title" className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
            {t.title}
          </h2>{" "}
          <p className="mt-3 text-base leading-relaxed text-ink/75 sm:text-lg">{t.subtitle}</p>
        </Reveal>{" "}

        {/* Pricing rules */}
        <Reveal delay={0.06} className="mt-10">
          <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-ground">{t.rulesTitle}</h3>{" "}
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {rules.map((r) => (
              <li
                key={r.title}
                className={`flex flex-col rounded-2xl border p-4 ${
                  r.highlight ? "border-ground bg-ground text-paper" : "border-ink/10 bg-paper text-ink"
                }`}
              >
                <span className="text-xs font-semibold uppercase tracking-wider opacity-80">{r.title}</span>{" "}
                <span className={`mt-1 font-mono text-xl font-bold ${r.highlight ? "text-accent" : "text-ground"}`}>
                  {r.price}
                </span>{" "}
                <span className="mt-1.5 text-sm leading-snug opacity-80">{r.body}</span>{" "}
              </li>
            ))}
          </ul>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-3.5 text-sm font-bold text-ink transition hover:bg-brand-dark"
          >
            <MessageCircle className="h-4 w-4" />
            {t.customPlansCta}
          </a>
        </Reveal>{" "}

        {/* Dish list */}
        <Reveal delay={0.1} className="mt-12">
          <ul className="grid grid-cols-1 gap-x-10 lg:grid-cols-2">
            {FULL_MENU.map((dish) => {
              const price = platePrice(dish.id);
              const photo = dishPhoto(dish.id);
              return (
                <li key={dish.id} className="flex items-start gap-4 border-b border-ink/10 py-4">
                  {photo && (
                    <img
                      src={photo}
                      alt={dish.name}
                      loading="lazy"
                      decoding="async"
                      className="h-16 w-16 shrink-0 rounded-xl object-cover shadow-sm sm:h-20 sm:w-20"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h3 className="font-serif text-lg font-semibold leading-snug text-ink">{dish.name}</h3>{" "}
                      {IN_ROTATION.has(dish.id) && (
                        <span className="rounded-full bg-brand/35 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ground">
                          {t.thisWeek}
                        </span>
                      )}
                    </div>{" "}
                    {locale === "en" && dish.name !== dish.en.gloss && (
                      <p className="text-xs font-medium text-ink/55">{dish.en.gloss}{" "}</p>
                    )}
                    <p className="mt-1 text-sm leading-snug text-ink/75">{dish[locale].sides}</p>
                  </div>{" "}
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    {price !== null && <span className="font-mono text-base font-bold text-ground">{money(price)}</span>}{" "}
                    <button
                      type="button"
                      aria-label={`${IN_ROTATION.has(dish.id) ? t.addAria : t.orderAria} ${dish.name}`}
                      onClick={() =>
                        IN_ROTATION.has(dish.id)
                          ? onAddPlate(dish.id)
                          : onOpenChatWithPrompt(
                              locale === "es" ? `Orden especial: ${dish.name}` : `Special order: ${dish.name}`
                            )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-ground/35 px-2.5 py-1 text-[11px] font-bold text-ground transition hover:bg-brand hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ground"
                    >
                      {IN_ROTATION.has(dish.id) ? <Plus className="h-3 w-3" /> : <MessageCircle className="h-3 w-3" />}
                      {IN_ROTATION.has(dish.id)
                        ? `${t.add}${boxItems[dish.id] ? ` (${boxItems[dish.id]})` : ""}`
                        : t.order}
                    </button>
                  </div>{" "}
                </li>
              );
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
