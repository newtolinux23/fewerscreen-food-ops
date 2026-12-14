"use client";

import { CalendarCheck2, Flame, Truck, UtensilsCrossed } from "lucide-react";
import { AmbientWarmth } from "@/components/AmbientWarmth";
import { Reveal, StaggerContainer, StaggerItem } from "@/components/Reveal";
import { COPY, type Locale } from "@/data/storefront";

const STEP_ICONS = [CalendarCheck2, Flame, Truck, UtensilsCrossed];

export function HowTheWeekWorks({ locale }: { locale: Locale }) {
  const t = COPY[locale].timeline;

  return (
    <section
      id="how-it-works"
      className="relative overflow-hidden bg-[#1C1917] py-20 text-[#FAF6F0] sm:py-28"
    >
      <AmbientWarmth variant="espresso" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-[#E5A93C]/35 bg-[#E5A93C]/12 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#E5A93C]">
            {t.eyebrow}
          </span>
          <h2 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-[#FAF6F0] sm:text-5xl">
            {t.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#FAF6F0]/75 sm:text-lg">
            {t.subtitle}
          </p>
        </Reveal>

        {/* Horizontal connecting rail on desktop */}
        <div className="relative mt-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[12%] right-[12%] top-11 hidden h-px bg-gradient-to-r from-[#C84B31]/20 via-[#E5A93C]/65 to-[#C84B31]/20 lg:block"
          />

          <StaggerContainer className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {t.steps.map((step, index) => {
              const Icon = STEP_ICONS[index];
              return (
                <StaggerItem key={step.day}>
                  <div className="group relative flex h-full flex-col rounded-3xl border border-[#FAF6F0]/12 bg-[#292524]/70 p-6 backdrop-blur-sm transition duration-300 hover:border-[#E5A93C]/45 hover:bg-[#292524]">
                    <div className="flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C84B31] to-[#E5A93C] text-[#1C1917] shadow-[0_10px_25px_rgba(200,75,49,0.35)]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-bold text-[#FAF6F0]/35">
                        0{index + 1}
                      </span>
                    </div>

                    <p className="mt-5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#E5A93C]">
                      {step.day}
                    </p>
                    <h3 className="mt-2 font-serif text-xl font-semibold text-[#FAF6F0]">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#FAF6F0]/72">
                      {step.desc}
                    </p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </div>
    </section>
  );
}
