"use client";

import { ArrowUpRight, CheckCircle2, MessageSquareText, Users } from "lucide-react";
import { useState } from "react";
import { AmbientWarmth } from "@/components/AmbientWarmth";
import { Reveal, StaggerContainer, StaggerItem } from "@/components/Reveal";
import { COPY, type Locale } from "@/data/storefront";

interface CateringSectionProps {
  locale: Locale;
  onOpenChatWithPrompt: (prompt: string) => void;
}

export function CateringSection({
  locale,
  onOpenChatWithPrompt,
}: CateringSectionProps) {
  const t = COPY[locale].catering;
  const [requested, setRequested] = useState(false);

  return (
    <section
      id="catering"
      className="relative overflow-hidden bg-[#F2E9DC] py-20 sm:py-28"
    >
      <AmbientWarmth variant="cream" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Editorial Photo Column */}
          <Reveal className="lg:col-span-6">
            <div className="group relative overflow-hidden rounded-[28px] border border-[#1C1917]/12 bg-[#1C1917] shadow-[0_28px_65px_rgba(28,25,23,0.2)]">
              <img
                src="/images/catering-spread.jpg"
                alt={t.title}
                loading="lazy"
                decoding="async"
                className="aspect-[16/11] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/75 via-transparent to-transparent"
              />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#FAF6F0]/20 bg-[#1C1917]/75 px-4 py-3 text-xs text-[#FAF6F0] backdrop-blur-md">
                <span className="inline-flex items-center gap-2 font-semibold">
                  <Users className="h-4 w-4 text-[#E5A93C]" />
                  {locale === "es"
                    ? "Oficinas, Clínicas, Concesionarios y Eventos · DFW"
                    : "Offices, Clinics, Dealerships & Events · Arlington & DFW"}
                </span>
                <span className="font-mono text-[#E5A93C]">(787) 639-5503</span>
              </div>
            </div>
          </Reveal>

          {/* Copy & Packages Column */}
          <div className="lg:col-span-6">
            <Reveal>
              <span className="inline-flex items-center rounded-full border border-[#C84B31]/25 bg-[#C84B31]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#C84B31]">
                {t.eyebrow}
              </span>
              <h2 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
                {t.title}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#1C1917]/75">
                {t.subtitle}
              </p>
            </Reveal>

            <StaggerContainer className="mt-7 space-y-3.5">
              {t.packages.map((pkg) => (
                <StaggerItem key={pkg.name}>
                  <div className="rounded-2xl border border-[#1C1917]/10 bg-[#FAF6F0] p-4 shadow-sm transition hover:border-[#C84B31]/45">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                        {pkg.name}
                      </h3>
                      <span className="rounded-full bg-[#1C1917] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#E5A93C]">
                        {pkg.price}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[#C84B31]">
                      {pkg.guests}
                    </p>
                    <p className="mt-1.5 text-sm text-[#1C1917]/75">{pkg.detail}</p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>

            <Reveal delay={0.14} className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setRequested(true)}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#C84B31] px-5 py-3.5 text-sm font-bold text-[#FAF6F0] shadow-[0_14px_30px_rgba(200,75,49,0.32)] transition hover:bg-[#A63B24] active:scale-[0.98]"
              >
                {requested ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#E5A93C]" />
                    {locale === "es"
                      ? "¡Cotización Solicitada! Te contactamos pronto"
                      : "Catering Inquiry Received!"}
                  </>
                ) : (
                  <>
                    {t.cta}
                    <ArrowUpRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  onOpenChatWithPrompt(
                    locale === "es"
                      ? "Catering y Oficinas DFW"
                      : "Catering & Office Lunches"
                  )
                }
                className="inline-flex items-center gap-2 rounded-2xl border border-[#1C1917]/20 bg-[#FAF6F0] px-5 py-3.5 text-sm font-semibold text-[#1C1917] transition hover:border-[#C84B31] hover:text-[#C84B31]"
              >
                <MessageSquareText className="h-4 w-4 text-[#C84B31]" />
                {t.chatCta}
              </button>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
