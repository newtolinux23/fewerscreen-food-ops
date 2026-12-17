"use client";

import { BadgeCheck, Star } from "lucide-react";
import { AmbientWarmth } from "@/components/AmbientWarmth";
import { Reveal, StaggerContainer, StaggerItem } from "@/components/Reveal";
import { COPY, type Locale } from "@/data/storefront";

export function TestimonialsSection({ locale }: { locale: Locale }) {
  const t = COPY[locale].testimonials;

  return (
    <section
      id="reviews"
      className="relative overflow-hidden bg-paper py-20 sm:py-28"
    >
      <AmbientWarmth variant="paper" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/15 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ink">
            <Star className="h-3.5 w-3.5 fill-accent text-accent" />
            {t.eyebrow}
          </span>
          <h2 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
            {t.title}
          </h2>
          <p className="mt-3 font-mono text-sm font-semibold text-ground">
            {t.subtitle}
          </p>
        </Reveal>

        <StaggerContainer className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {t.items.map((review) => (
            <StaggerItem key={review.author} className="h-full">
              <blockquote className="flex h-full flex-col justify-between rounded-3xl border border-ink/10 bg-surface p-7 shadow-[0_14px_38px_color-mix(in_srgb,var(--color-ink)_6%,transparent)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_color-mix(in_srgb,var(--color-ink)_11%,transparent)]">
                <div>
                  <div className="flex items-center gap-1 text-accent">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="mt-5 font-serif text-lg leading-relaxed text-ink">
                    &ldquo;{review.quote}&rdquo;
                  </p>
                </div>

                <footer className="mt-6 border-t border-ink/10 pt-4">
                  <div className="font-semibold text-ink">
                    {review.author}
                  </div>
                  <div className="text-xs text-ink/65">{review.role}</div>
                  <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-ground ring-1 ring-ground/20">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    {review.tag}
                  </div>
                </footer>
              </blockquote>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}
