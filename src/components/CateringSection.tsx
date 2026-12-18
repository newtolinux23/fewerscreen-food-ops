"use client";

import { ArrowUpRight, MessageSquareText, Users } from "lucide-react";
import { AmbientWarmth } from "@/components/AmbientWarmth";
import { Reveal, StaggerContainer, StaggerItem } from "@/components/Reveal";
import { COPY, WHATSAPP_URL, type Locale } from "@/data/storefront";

interface CateringSectionProps {
  locale: Locale;
  onOpenChatWithPrompt: (prompt: string) => void;
}

export function CateringSection({
  locale,
  onOpenChatWithPrompt,
}: CateringSectionProps) {
  const t = COPY[locale].catering;

  return (
    <section
      id="catering"
      className="relative overflow-hidden bg-paper-deep py-20 sm:py-28"
    >
      <AmbientWarmth variant="paper" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Editorial Photo Column */}
          <Reveal className="lg:col-span-6">
            <div className="group relative overflow-hidden rounded-[28px] border border-ink/12 bg-ink shadow-[0_28px_65px_color-mix(in_srgb,var(--color-ink)_20%,transparent)]">
              <img
                src="/images/catering-spread.jpg"
                alt={t.title}
                loading="lazy"
                decoding="async"
                className="aspect-[16/11] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-ink/75 via-transparent to-transparent"
              />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-paper/20 bg-ink/75 px-4 py-3 text-xs text-paper backdrop-blur-md">
                <span className="inline-flex items-center gap-2 font-semibold">
                  <Users className="h-4 w-4 text-accent" />
                  {locale === "es"
                    ? "Oficinas, Clínicas, Concesionarios y Eventos · DFW"
                    : "Offices, Clinics, Dealerships & Events · Arlington & DFW"}
                </span>{" "}
                <span className="font-mono text-accent">(787) 639-5503</span>
              </div>
            </div>
          </Reveal>{" "}

          {/* Copy & Packages Column */}
          <div className="lg:col-span-6">
            <Reveal>
              <span className="inline-flex items-center rounded-full border border-ground/25 bg-brand/25 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ground">
                {t.eyebrow}
              </span>{" "}
              <h2 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                {t.title}
              </h2>{" "}
              <p className="mt-3 text-base leading-relaxed text-ink/75">
                {t.subtitle}
              </p>
            </Reveal>{" "}

            <StaggerContainer className="mt-7 space-y-3.5">
              {t.packages.map((pkg) => (
                <StaggerItem key={pkg.name}>
                  <div
                    className={`rounded-2xl border bg-paper p-4 shadow-sm transition hover:border-ground/45 ${
                      "highlight" in pkg && pkg.highlight
                        ? "border-ground/60 ring-2 ring-brand/50"
                        : "border-ink/10"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-serif text-lg font-semibold text-ink">
                        {pkg.name}
                      </h3>{" "}
                      <span className="rounded-full bg-ground px-2.5 py-0.5 font-mono text-xs font-semibold text-accent">
                        {pkg.price}
                      </span>
                    </div>{" "}
                    <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-ground">
                      {pkg.guests}
                    </p>{" "}
                    <p className="mt-1.5 text-sm text-ink/75">{pkg.detail}</p>
                  </div>{" "}
                </StaggerItem>
              ))}
            </StaggerContainer>{" "}

            <p className="mt-4 text-sm leading-relaxed text-ink/75">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-ink/25 underline-offset-2 transition hover:text-ground"
              >
                {t.note}
              </a>
            </p>{" "}

            <Reveal delay={0.14} className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onOpenChatWithPrompt(
                    locale === "es"
                      ? "Catering y Oficinas DFW"
                      : "Catering & Office Lunches"
                  )
                }
                className="inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-3.5 text-sm font-bold text-ink shadow-[0_14px_30px_color-mix(in_srgb,var(--color-brand)_22%,transparent)] transition hover:bg-brand-dark active:scale-[0.98]"
              >
                {t.cta}
                <ArrowUpRight className="h-4 w-4" />
              </button>{" "}

              <button
                type="button"
                onClick={() =>
                  onOpenChatWithPrompt(
                    locale === "es"
                      ? "Catering y Oficinas DFW"
                      : "Catering & Office Lunches"
                  )
                }
                className="inline-flex items-center gap-2 rounded-2xl border border-ink/20 bg-paper px-5 py-3.5 text-sm font-semibold text-ink transition hover:border-ground hover:text-ground"
              >
                <MessageSquareText className="h-4 w-4 text-ground" />
                {t.chatCta}
              </button>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
