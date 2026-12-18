"use client";

import { Check, MapPin, MessageCircle, Minus, Plus, Truck } from "lucide-react";
import { useId } from "react";
import { COPY, whatsappHref, type Locale } from "@/data/storefront";
import {
  MAX_OFFER_CENTS,
  estimateDelivery,
  feeMessage,
  feeRange,
  type DeliveryPlan,
} from "@/lib/delivery";
import { TENANT, formatCents } from "@/lib/tenant";

interface DeliveryEstimatorProps {
  locale: Locale;
  plan: DeliveryPlan;
  onPlanChange: (plan: DeliveryPlan) => void;
  /** Tighter spacing for the checkout window. */
  compact?: boolean;
}

const RULE = TENANT.ordering.deliveryEstimate;

/** ZIP or city in, estimated fee out, with room to propose a different fee to Chef. */
export function DeliveryEstimator({ locale, plan, onPlanChange, compact = false }: DeliveryEstimatorProps) {
  const t = COPY[locale].delivery;
  const id = useId();
  const est = estimateDelivery(plan.place);
  const typed = plan.place.trim();
  const unknown = !est && (/^\d/.test(typed) ? typed.length > 5 : typed.length > 3);
  const offer = plan.offerCents;

  function setOffer(cents: number | null) {
    onPlanChange({ ...plan, answer: "offer", offerCents: cents === null ? null : Math.min(MAX_OFFER_CENTS, Math.max(0, cents)) });
  }

  const choice = (active: boolean) =>
    `inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
      active ? "border-ground bg-brand text-ink" : "border-ink/20 bg-paper text-ink hover:border-ground"
    }`;

  return (
    <div className="text-ink">
      <label htmlFor={`${id}-place`} className="text-xs font-bold">
        {t.inputLabel}
      </label>{" "}
      <div className="relative mt-1.5">
        <MapPin aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ground" />
        <input
          id={`${id}-place`}
          value={plan.place}
          onChange={(e) => onPlanChange({ place: e.target.value.slice(0, 80), answer: null, offerCents: null })}
          placeholder={t.placeholder}
          autoComplete="postal-code"
          className="w-full rounded-xl border border-ink/25 bg-paper py-2.5 pl-9 pr-3 text-base text-ink placeholder:text-ink/55"
        />
      </div>{" "}

      <div aria-live="polite">
        {unknown && <p className="mt-2 text-xs text-ink/75">{t.unknown}</p>}
        {est?.status === "far" && <p className="mt-2 text-sm text-ink/80">{t.far(est.label)}</p>}
        {est?.status === "ok" && (
          <div className={compact ? "mt-3" : "mt-5"}>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink/75">
              <Truck aria-hidden="true" className="h-3.5 w-3.5 text-ground" />
              {t.resultLabel(est.label)}
            </p>{" "}
            <p className={`font-mono font-bold text-ground ${compact ? "text-xl" : "text-3xl"}`}>{feeRange(est)}</p>{" "}
            <p className="mt-1 text-xs text-ink/75">
              {est.zone
                ? t.zoneRate(locale === "es" ? est.zone.labelEs : est.zone.label)
                : t.formula(est.miles, formatCents(RULE.baseCents), RULE.includedMiles, formatCents(RULE.perMileCents))}{" "}
              {est.zone?.day === TENANT.ordering.deliveryDays.eastDfw && t.tuesday}
            </p>
          </div>
        )}
      </div>{" "}

      {est && (
        <>
          <div className="mt-3 flex gap-2">
            {est.status === "ok" && (
              <button
                type="button"
                aria-pressed={plan.answer === "ok"}
                onClick={() => onPlanChange({ ...plan, answer: "ok", offerCents: null })}
                className={choice(plan.answer === "ok")}
              >
                {plan.answer === "ok" && <Check aria-hidden="true" className="h-3.5 w-3.5" />}
                {t.accept}
              </button>
            )}{" "}
            <button
              type="button"
              aria-pressed={plan.answer === "offer"}
              onClick={() => plan.answer !== "offer" && setOffer(est.status === "ok" ? Math.floor(est.minCents / 100) * 100 : null)}
              className={choice(plan.answer === "offer")}
            >
              {t.propose}
            </button>
          </div>{" "}

          {plan.answer === "offer" && (
            <div className="mt-3">
              <label htmlFor={`${id}-offer`} className="text-xs font-bold">
                {t.offerLabel}
              </label>{" "}
              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  aria-label={t.less}
                  onClick={() => setOffer((offer ?? 0) - 100)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-ink/20 bg-paper hover:border-ground"
                >
                  <Minus className="h-4 w-4" />
                </button>{" "}
                <div className="relative w-28">
                  <span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-ink/70">$</span>
                  <input
                    id={`${id}-offer`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_OFFER_CENTS / 100}
                    step="any"
                    value={offer === null ? "" : offer / 100}
                    onChange={(e) => setOffer(e.target.value === "" ? null : Math.round(Number(e.target.value) * 100))}
                    className="h-11 w-full rounded-xl border border-ink/25 bg-paper pl-7 pr-2 font-mono text-base font-bold text-ink"
                  />
                </div>{" "}
                <button
                  type="button"
                  aria-label={t.more}
                  onClick={() => setOffer((offer ?? 0) + 100)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-ink hover:bg-brand-dark"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}{" "}

          <p aria-live="polite" className="mt-3 text-xs text-ink/75">
            {plan.answer === "offer" && offer !== null ? t.offerSent(formatCents(offer)) : t.confirmNote}
          </p>{" "}
          <a
            href={whatsappHref(feeMessage(plan, locale))}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-ground underline underline-offset-2"
          >
            <MessageCircle aria-hidden="true" className="h-3.5 w-3.5" />
            {t.whatsapp}
          </a>
        </>
      )}
    </div>
  );
}
