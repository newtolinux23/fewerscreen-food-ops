"use client";

import { CalendarCheck2, Flame, Truck, UtensilsCrossed } from "lucide-react";
import type { ReactNode } from "react";
import { AmbientWarmth } from "@/components/AmbientWarmth";
import { Reveal, StaggerContainer, StaggerItem } from "@/components/Reveal";
import { COPY, type Locale } from "@/data/storefront";

const STEP_ICONS = [CalendarCheck2, Flame, Truck, UtensilsCrossed];

export function HowTheWeekWorks({ locale, children }: { locale: Locale; children?: ReactNode }) {
  const t = COPY[locale].timeline;

  return (
    <section
      id="how-it-works"
      className="relative overflow-hidden bg-ground py-20 text-paper sm:py-28"
    >
      <AmbientWarmth variant="ground" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-brand/35 bg-brand/12 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-brand">
            {t.eyebrow}
          </span>{" "}
          <h2 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-paper sm:text-5xl">
            {t.title}
          </h2>{" "}
          <p className="mt-3 text-base leading-relaxed text-paper/75 sm:text-lg">
            {t.subtitle}
          </p>
        </Reveal>{" "}

        {/* Horizontal connecting rail on desktop */}
        <div className="relative mt-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[12%] right-[12%] top-11 hidden h-px bg-gradient-to-r from-brand/20 via-accent/65 to-brand/20 lg:block"
          />

          <StaggerContainer className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {t.steps.map((step, index) => {
              const Icon = STEP_ICONS[index];
              return (
                <StaggerItem key={step.day}>
                  <div className="group relative flex h-full flex-col rounded-3xl border border-paper/12 bg-ground-soft/70 p-6 backdrop-blur-sm transition duration-300 hover:border-accent/45 hover:bg-ground-soft">
                    <div className="flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-brand-dark text-ink shadow-[0_10px_25px_color-mix(in_srgb,var(--color-brand)_22%,transparent)]">
                        <Icon className="h-5 w-5" />
                      </div>{" "}
                      <span className="font-mono text-xs font-bold text-paper/35">
                        0{index + 1}
                      </span>
                    </div>{" "}

                    <p className="mt-5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-brand">
                      {step.day}
                    </p>{" "}
                    <h3 className="mt-2 font-serif text-xl font-semibold text-paper">
                      {step.title}
                    </h3>{" "}
                    <p className="mt-2.5 text-sm leading-relaxed text-paper/72">
                      {step.desc}
                    </p>
                  </div>{" "}
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>

        {children}
      </div>
    </section>
  );
}
