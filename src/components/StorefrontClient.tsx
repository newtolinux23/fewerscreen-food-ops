"use client";

import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import {
  ArrowDownRight,
  CheckCircle2,
  ChefHat,
  Flame,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import { BilingualAIChatDrawer } from "@/components/BilingualAIChatDrawer";
import { CateringSection } from "@/components/CateringSection";
import { CutoffCountdown } from "@/components/CutoffCountdown";
import { FloatingMealBoxDock } from "@/components/FloatingMealBoxDock";
import { HeroMealBox3D } from "@/components/HeroMealBox3D";
import { HeroVideoBackground } from "@/components/HeroVideoBackground";
import { HowTheWeekWorks } from "@/components/HowTheWeekWorks";
import { TestimonialsSection } from "@/components/TestimonialsSection";
import { WeeklyMenuSection } from "@/components/WeeklyMenuSection";
import {
  BOX_TIERS,
  COPY,
  WEEKLY_MENU,
  type BoxTierSize,
  type Locale,
} from "@/data/storefront";

export function StorefrontClient() {
  const prefersReduced = useReducedMotion();
  const [locale, setLocale] = useState<Locale>("en");
  const [tierSize, setTierSize] = useState<BoxTierSize>(5);
  // Pre-seed 2 chef favorites so the 3D Hero Box feels alive right away for ad visitors
  const [boxItems, setBoxItems] = useState<Record<string, number>>({
    "carne-asada": 1,
    "guajillo-salmon": 1,
  });
  const [chatOpen, setChatOpen] = useState(false);
  const [pendingChatPrompt, setPendingChatPrompt] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const t = COPY[locale];

  function handleAddPlate(plateId: string) {
    setBoxItems((prev) => {
      const next = { ...prev, [plateId]: (prev[plateId] || 0) + 1 };
      const total = Object.values(next).reduce((a, b) => a + b, 0);
      // Auto-upgrade tier if shopper exceeds current box size
      if (total > tierSize) {
        if (total <= 10) setTierSize(10);
        else setTierSize(15);
      }
      return next;
    });
  }

  function handleRemovePlate(plateId: string) {
    setBoxItems((prev) => {
      const current = prev[plateId] || 0;
      if (current <= 1) {
        const copy = { ...prev };
        delete copy[plateId];
        return copy;
      }
      return { ...prev, [plateId]: current - 1 };
    });
  }

  function handleAutoFill() {
    const counts: Record<string, number> = {};
    const platesPerItem = tierSize / 5; // 1, 2, or 3 of each of the 5 signature plates
    for (const plate of WEEKLY_MENU) {
      counts[plate.id] = platesPerItem;
    }
    setBoxItems(counts);
  }

  function handleApplyPresetBox(size: BoxTierSize, plateIds: string[]) {
    setTierSize(size);
    const counts: Record<string, number> = {};
    const qtyEach = Math.max(1, Math.floor(size / plateIds.length));
    for (const id of plateIds) {
      counts[id] = qtyEach;
    }
    setBoxItems(counts);
  }

  function handleClearBox() {
    setBoxItems({});
  }

  function handleOpenChatWithPrompt(prompt: string) {
    setPendingChatPrompt(prompt);
    setChatOpen(true);
  }

  const totalCount = Object.values(boxItems).reduce((a, b) => a + b, 0);
  const activeTier = BOX_TIERS.find((tier) => tier.size === tierSize) ?? BOX_TIERS[0];
  const estimatedTotal = (Math.max(totalCount, tierSize) * activeTier.pricePerMeal).toFixed(2);

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#1C1917]">
      {/* Sticky Glass Flagship Header */}
      <header className="sticky top-0 z-40 border-b border-[#FAF6F0]/12 bg-[#1C1917]/88 text-[#FAF6F0] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#C84B31] to-[#E5A93C] text-[#1C1917] shadow-md">
              <Flame className="h-5 w-5 fill-current" />
            </span>
            <span className="leading-none">
              <span className="block font-serif text-lg font-bold tracking-tight text-[#FAF6F0]">
                {t.brand}
              </span>
              <span className="hidden text-[10px] uppercase tracking-[0.18em] text-[#E5A93C] sm:block">
                {t.brandSub}
              </span>
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-[#FAF6F0]/80 md:flex"
          >
            <a href="#menu" className="transition hover:text-[#E5A93C]">
              {t.nav.menu}
            </a>
            <a href="#how-it-works" className="transition hover:text-[#E5A93C]">
              {t.nav.howItWorks}
            </a>
            <a href="#catering" className="transition hover:text-[#E5A93C]">
              {t.nav.catering}
            </a>
            <a href="#reviews" className="transition hover:text-[#E5A93C]">
              {t.nav.reviews}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {/* Bilingual EN | ES Toggle */}
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-full border border-[#FAF6F0]/20 bg-[#292524] p-0.5 text-xs font-bold"
            >
              <button
                type="button"
                onClick={() => setLocale("en")}
                className={`rounded-full px-2.5 py-1 transition ${
                  locale === "en"
                    ? "bg-[#E5A93C] text-[#1C1917]"
                    : "text-[#FAF6F0]/75 hover:text-[#FAF6F0]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale("es")}
                className={`rounded-full px-2.5 py-1 transition ${
                  locale === "es"
                    ? "bg-[#E5A93C] text-[#1C1917]"
                    : "text-[#FAF6F0]/75 hover:text-[#FAF6F0]"
                }`}
              >
                ES
              </button>
            </div>

            <a
              href="#menu"
              className="hidden rounded-full bg-[#C84B31] px-4 py-2 text-xs font-bold tracking-wide text-[#FAF6F0] shadow-[0_8px_20px_rgba(200,75,49,0.4)] transition hover:bg-[#A63B24] sm:inline-flex"
            >
              {t.nav.orderNow}
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        {/* HERO SECTION: Ambient Video + Espresso/Terracotta Scrim + Countdown + 3D Meal Box */}
        <section className="relative flex min-h-[90vh] items-center overflow-hidden bg-[#1C1917] pb-20 pt-12 text-[#FAF6F0] sm:pb-24 sm:pt-16">
          <HeroVideoBackground />

          <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
            {/* Hero Copy & Countdown Column */}
            <div className="lg:col-span-7">
              <m.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReduced ? 0 : 0.55 }}
                className="inline-flex items-center gap-2 rounded-full border border-[#E5A93C]/35 bg-[#1C1917]/65 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#E5A93C] backdrop-blur-md"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t.hero.eyebrow}
              </m.div>

              <m.h1
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReduced ? 0 : 0.65, delay: 0.06 }}
                className="mt-5 font-serif text-4xl font-semibold leading-[1.06] tracking-tight text-[#FAF6F0] sm:text-6xl lg:text-[4.1rem]"
              >
                {t.hero.headlineTop}{" "}
                <span className="bg-gradient-to-r from-[#E5A93C] via-[#F3CB7C] to-[#C84B31] bg-clip-text text-transparent">
                  {t.hero.headlineAccent}
                </span>
              </m.h1>

              <m.p
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReduced ? 0 : 0.65, delay: 0.12 }}
                className="mt-5 max-w-xl text-base leading-relaxed text-[#FAF6F0]/82 sm:text-lg"
              >
                {t.hero.subhead}
              </m.p>

              {/* CTAs */}
              <m.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReduced ? 0 : 0.6, delay: 0.18 }}
                className="mt-7 flex flex-wrap items-center gap-3.5"
              >
                <a
                  href="#menu"
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#C84B31] px-6 py-3.5 text-sm font-bold tracking-wide text-[#FAF6F0] shadow-[0_16px_38px_rgba(200,75,49,0.48)] transition hover:bg-[#A63B24] active:scale-[0.98]"
                >
                  {t.hero.primaryCta}
                  <ArrowDownRight className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setChatOpen(true)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#FAF6F0]/25 bg-[#1C1917]/60 px-5 py-3.5 text-sm font-semibold text-[#FAF6F0] backdrop-blur-md transition hover:border-[#E5A93C] hover:text-[#E5A93C]"
                >
                  <ChefHat className="h-4 w-4 text-[#E5A93C]" />
                  {t.hero.secondaryCta}
                </button>
              </m.div>

              {/* Trust Strip */}
              <m.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: prefersReduced ? 0 : 0.6, delay: 0.24 }}
                className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#FAF6F0]/78"
              >
                {t.hero.trustBadges.map((badge) => (
                  <span key={badge} className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#E5A93C]" />
                    {badge}
                  </span>
                ))}
              </m.div>

              {/* Smooth Animated Friday 8 PM Cutoff Countdown */}
              <m.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReduced ? 0 : 0.65, delay: 0.28 }}
                className="mt-8"
              >
                <CutoffCountdown
                  locale={locale}
                  label={t.hero.cutoffLabel}
                  slotsNote={t.hero.slotsNote}
                />
              </m.div>
            </div>

            {/* Interactive 3D Meal Box Centerpiece Column */}
            <m.div
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReduced ? 0 : 0.72, delay: 0.2 }}
              className="flex justify-center lg:col-span-5 lg:justify-end"
            >
              <HeroMealBox3D
                locale={locale}
                tierSize={tierSize}
                onTierChange={setTierSize}
                boxItems={boxItems}
                onAutoFill={handleAutoFill}
                onClear={handleClearBox}
                onCheckoutClick={() => setCheckoutOpen(true)}
              />
            </m.div>
          </div>
        </section>

        {/* 5-PLATE 3D WEEKLY MENU */}
        <WeeklyMenuSection
          locale={locale}
          tierSize={tierSize}
          onTierChange={setTierSize}
          boxItems={boxItems}
          onAddPlate={handleAddPlate}
          onRemovePlate={handleRemovePlate}
        />

        {/* HOW THE WEEK WORKS TIMELINE */}
        <HowTheWeekWorks locale={locale} />

        {/* CATERING & PRIVATE EVENTS */}
        <CateringSection
          locale={locale}
          onOpenChatWithPrompt={handleOpenChatWithPrompt}
        />

        {/* VERIFIED TESTIMONIALS */}
        <TestimonialsSection locale={locale} />
      </main>

      {/* Flagship Espresso Footer */}
      <footer className="border-t border-[#FAF6F0]/10 bg-[#1C1917] pb-28 pt-14 text-[#FAF6F0] sm:pb-24">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:px-6 md:flex-row md:items-end lg:px-8">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#C84B31] to-[#E5A93C] text-[#1C1917]">
                <Flame className="h-4 w-4 fill-current" />
              </span>
              <span className="font-serif text-xl font-bold">{t.brand}</span>
            </div>
            <p className="mt-3 max-w-md text-sm text-[#FAF6F0]/70">
              {t.footer.tagline}
            </p>
            <p className="mt-2 font-mono text-xs text-[#E5A93C]">
              {t.footer.cutoffReminder}
            </p>
          </div>
          <p className="text-xs text-[#FAF6F0]/50">
            © {new Date().getFullYear()} {t.brand}. {t.footer.rights}
          </p>
        </div>
      </footer>

      {/* Floating Meal Box Progress Bar */}
      <FloatingMealBoxDock
        locale={locale}
        tierSize={tierSize}
        boxItems={boxItems}
        onCheckoutClick={() => setCheckoutOpen(true)}
        onAddPlate={handleAddPlate}
        onRemovePlate={handleRemovePlate}
      />

      {/* Spring-Animated Bilingual AI Ordering Chatbot Drawer */}
      <BilingualAIChatDrawer
        open={chatOpen}
        onOpenChange={setChatOpen}
        locale={locale}
        onLocaleChange={setLocale}
        pendingPrompt={pendingChatPrompt}
        onConsumePendingPrompt={() => setPendingChatPrompt(null)}
        onAddPlate={handleAddPlate}
        onApplyPresetBox={handleApplyPresetBox}
      />

      {/* Order Reservation Preview Modal */}
      <AnimatePresence>
        {checkoutOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Reservation Summary"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCheckoutOpen(false)}
              className="absolute inset-0 bg-[#1C1917]/70 backdrop-blur-sm"
            />
            <m.div
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 16 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="relative z-10 w-full max-w-md rounded-3xl border border-[#FAF6F0]/15 bg-[#FAF6F0] p-6 text-[#1C1917] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                aria-label="Close modal"
                className="absolute right-4 top-4 rounded-xl p-1.5 text-[#1C1917]/60 hover:bg-[#1C1917]/10"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C84B31]/12 text-[#C84B31]">
                <CheckCircle2 className="h-6 w-6" />
              </div>

              <h3 className="mt-4 font-serif text-2xl font-semibold">
                {locale === "es"
                  ? "Tu Caja del Domingo Está Lista"
                  : "Your Sunday Box Is Reserved"}
              </h3>
              <p className="mt-2 text-sm text-[#1C1917]/75">
                {locale === "es"
                  ? `${activeTier.es.label} (${totalCount}/${tierSize} platos seleccionados) · Total estimado $${estimatedTotal}.`
                  : `${activeTier.en.label} (${totalCount}/${tierSize} plates selected) · Estimated total $${estimatedTotal}.`}
              </p>

              <div className="mt-4 rounded-2xl border border-[#1C1917]/10 bg-[#FFFDF9] p-4 text-xs">
                <div className="flex justify-between py-1">
                  <span className="text-[#1C1917]/70">
                    {locale === "es" ? "Cierre de lote" : "Batch cutoff"}
                  </span>
                  <span className="font-mono font-bold text-[#C84B31]">
                    {locale === "es" ? "Viernes 8:00 PM" : "Friday 8:00 PM"}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#1C1917]/70">
                    {locale === "es" ? "Ventana de entrega" : "Delivery window"}
                  </span>
                  <span className="font-mono font-semibold text-[#1C1917]">
                    {locale === "es" ? "Domingo 4–8 PM" : "Sunday 4–8 PM"}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#1C1917]/10 pt-2 mt-1">
                  <span className="font-semibold">
                    {locale === "es" ? "Total estimado" : "Estimated total"}
                  </span>
                  <span className="font-mono text-sm font-bold text-[#1C1917]">
                    ${estimatedTotal}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="mt-5 w-full rounded-2xl bg-[#1C1917] py-3 text-sm font-bold text-[#FAF6F0] transition hover:bg-[#C84B31]"
              >
                {locale === "es" ? "Seguir explorando el menú" : "Continue Customizing Box"}
              </button>
            </m.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
