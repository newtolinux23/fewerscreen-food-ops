"use client";

import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import {
  ArrowDownRight,
  CheckCircle2,
  ChefHat,
  Flame,
  Instagram,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BilingualAIChatDrawer } from "@/components/BilingualAIChatDrawer";
import { CateringSection } from "@/components/CateringSection";
import { CutoffCountdown } from "@/components/CutoffCountdown";
import { FloatingMealBoxDock } from "@/components/FloatingMealBoxDock";
import { HeroMealBox3D } from "@/components/HeroMealBox3D";
import { HeroVideoBackground } from "@/components/HeroVideoBackground";
import { HowTheWeekWorks } from "@/components/HowTheWeekWorks";
import { TestimonialsSection } from "@/components/TestimonialsSection";
import { FullMenuSection } from "@/components/FullMenuSection";
import { WeeklyMenuSection } from "@/components/WeeklyMenuSection";
import {
  BOX_TIERS,
  BRAND_CONTACT,
  COPY,
  WEEKLY_MENU,
  builderQuote,
  distributePlates,
  whatsappHref,
  windowLabel,
  type BoxTierSize,
  type Locale,
} from "@/data/storefront";
import { TENANT, zoneRate } from "@/lib/tenant";

interface StorefrontClientProps {
  hasHeroVideo?: boolean;
}

const WINDOWS = TENANT.ordering.deliveryWindows;
const MAX_TIER = Math.max(...BOX_TIERS.map((t) => t.size)) as BoxTierSize;

export function StorefrontClient({ hasHeroVideo = false }: StorefrontClientProps) {
  const prefersReduced = useReducedMotion();
  const [locale, setLocale] = useState<Locale>("en");
  const [tierSize, setTierSize] = useState<BoxTierSize>(5);
  // Pre-seed 2 Boricua signature favorites so the 3D Hero Box feels alive immediately
  const [boxItems, setBoxItems] = useState<Record<string, number>>({
    "pechuga-rellena": 1,
    "pernil-al-horno": 1,
  });
  const [chatOpen, setChatOpen] = useState(false);
  const [pendingChatPrompt, setPendingChatPrompt] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedWindow, setSelectedWindow] = useState<string>(WINDOWS[0]);
  // The hero already holds the box builder + countdown; the floating bar only shows once it scrolls away
  // (on mobile it otherwise covered the countdown).
  const heroRef = useRef<HTMLElement>(null);
  const [heroVisible, setHeroVisible] = useState(true);

  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setHeroVisible(entry.isIntersecting), {
      rootMargin: "0px 0px -35% 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const t = COPY[locale];

  function handleAddPlate(plateId: string) {
    const total = Object.values(boxItems).reduce((a, b) => a + b, 0) + 1;
    // Past the largest fixed box it becomes a custom combo, arranged with the kitchen.
    if (total > MAX_TIER) {
      handleCustomCombo();
      return;
    }
    if (total > tierSize) setTierSize(MAX_TIER);
    setBoxItems((prev) => ({ ...prev, [plateId]: (prev[plateId] || 0) + 1 }));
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
    setBoxItems(distributePlates(tierSize, WEEKLY_MENU.map((p) => p.id)));
  }

  function handleApplyPresetBox(size: BoxTierSize, plateIds: string[]) {
    setTierSize(size);
    setBoxItems(distributePlates(size, plateIds));
  }

  function handleCustomCombo() {
    handleOpenChatWithPrompt(t.boxPreview.customPrompt);
  }

  function handleSetBox(size: BoxTierSize, counts: Record<string, number>) {
    setTierSize(size);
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
  const quote = builderQuote(boxItems, tierSize, locale);

  /** 5 or 10 plates: weekly box checkout. 1–4 plates: a special order carrying the picked plates and total. */
  function handleConfirmBox() {
    setCheckoutOpen(false);
    const es = locale === "es";
    if (quote.count > 0 && quote.boxSize === null) {
      const plates = WEEKLY_MENU.filter((p) => boxItems[p.id])
        .map((p) => `${boxItems[p.id]}x ${p[locale].name}`)
        .join(", ");
      const summary = `${quote.count} ${quote.count === 1 ? (es ? "plato" : "plate") : es ? "platos" : "plates"}: ${plates} · ${quote.total} ${es ? "+ impuestos" : "+ tax"} · ${windowLabel(selectedWindow, locale)}`;
      handleOpenChatWithPrompt(`${es ? "Orden especial" : "Special order"}: ${summary}`);
      return;
    }
    // Exactly 5 plates is a 5-meal box even if the 10 tab is selected.
    const tier = (quote.count === 5 && BOX_TIERS.find((b) => b.size === 5)) || activeTier;
    setTierSize(tier.size);
    handleOpenChatWithPrompt(
      es
        ? `Quiero confirmar mi caja semanal ${tier.es.label} · ${selectedWindow}`
        : `Confirm my weekly box ${tier.en.label} · ${selectedWindow}`
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Sticky Glass Flagship Header */}
      <header className="sticky top-0 z-40 border-b border-paper/12 bg-ground/88 text-paper backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-dark text-ink shadow-md">
              <Flame className="h-5 w-5 fill-current" />
            </span>{" "}
            <span className="leading-none">
              <span className="block font-serif text-base font-bold tracking-tight text-paper sm:text-lg">
                {t.brand}
              </span>{" "}
              <span className="hidden text-[10px] uppercase tracking-[0.14em] text-brand lg:block">
                {t.brandSub}
              </span>
            </span>
          </a>{" "}

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-paper/80 md:flex"
          >
            <a href="#menu" className="transition hover:text-brand">
              {t.nav.menu}
            </a>{" "}
            <a href="#full-menu" className="transition hover:text-brand">
              {t.nav.prices}
            </a>{" "}
            <a href="#how-it-works" className="transition hover:text-brand">
              {t.nav.howItWorks}
            </a>{" "}
            <a href="#catering" className="transition hover:text-brand">
              {t.nav.catering}
            </a>{" "}
            {TENANT.content.reviewsConfirmed && (
              <a href="#reviews" className="transition hover:text-brand">
                {t.nav.reviews}
              </a>
            )}
          </nav>

          <div className="flex items-center gap-2.5">
            {/* Bilingual EN | ES Toggle */}
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-full border border-paper/20 bg-ground-soft p-0.5 text-xs font-bold"
            >
              <button
                type="button"
                onClick={() => setLocale("en")}
                className={`rounded-full px-2.5 py-1 transition ${
                  locale === "en"
                    ? "bg-brand text-ink"
                    : "text-paper/75 hover:text-paper"
                }`}
              >
                EN
              </button>{" "}
              <button
                type="button"
                onClick={() => setLocale("es")}
                className={`rounded-full px-2.5 py-1 transition ${
                  locale === "es"
                    ? "bg-brand text-ink"
                    : "text-paper/75 hover:text-paper"
                }`}
              >
                ES
              </button>
            </div>{" "}

            <a
              href="#menu"
              className="hidden rounded-full bg-brand px-4 py-2 text-xs font-bold tracking-wide text-ink shadow-[0_8px_20px_color-mix(in_srgb,var(--color-brand)_22%,transparent)] transition hover:bg-brand-dark sm:inline-flex"
            >
              {t.nav.orderNow}
            </a>
          </div>
        </div>
      </header>{" "}

      <main id="top">
        {/* HERO SECTION: Ambient Video + Scrim + Countdown + 3D Meal Box */}
        <section ref={heroRef} className="relative flex min-h-[90vh] items-center overflow-hidden bg-ground pb-20 pt-12 text-paper sm:pb-24 sm:pt-16">
          <HeroVideoBackground videoEnabled={hasHeroVideo} />

          <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
            {/* Hero Copy & Countdown Column */}
            <div className="lg:col-span-7">
              <m.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReduced ? 0 : 0.55 }}
                className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-ground/65 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-accent backdrop-blur-md"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t.hero.eyebrow}
              </m.div>{" "}

              <m.h1
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReduced ? 0 : 0.65, delay: 0.06 }}
                className="mt-5 font-serif text-4xl font-semibold leading-[1.06] tracking-tight text-paper sm:text-6xl lg:text-[3.95rem]"
              >
                {t.hero.headlineTop}{" "}
                <span className="bg-gradient-to-r from-accent via-accent-soft to-brand bg-clip-text text-transparent">
                  {t.hero.headlineAccent}
                </span>
              </m.h1>{" "}

              <m.p
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReduced ? 0 : 0.65, delay: 0.09 }}
                className="mt-5 flex max-w-xl items-center gap-3"
              >
                <span aria-hidden="true" className="h-px w-8 shrink-0 bg-accent/60" />
                <span className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2.5">
                  <span className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">
                    {t.hero.signature}
                  </span>{" "}
                  <span className="font-serif text-base italic text-paper/90 sm:text-lg">
                    {t.hero.slogan}
                  </span>
                </span>
              </m.p>{" "}

              <m.p
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReduced ? 0 : 0.65, delay: 0.12 }}
                className="mt-5 max-w-xl text-base leading-relaxed text-paper/85 sm:text-lg"
              >
                {t.hero.subhead}
              </m.p>{" "}

              {/* CTAs */}
              <m.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReduced ? 0 : 0.6, delay: 0.18 }}
                className="mt-7 flex flex-wrap items-center gap-3.5"
              >
                <a
                  href="#menu"
                  className="inline-flex items-center gap-2 rounded-2xl bg-brand px-6 py-3.5 text-sm font-bold tracking-wide text-ink shadow-[0_16px_38px_color-mix(in_srgb,var(--color-brand)_22%,transparent)] transition hover:bg-brand-dark active:scale-[0.98]"
                >
                  {t.hero.primaryCta}
                  <ArrowDownRight className="h-4 w-4" />
                </a>{" "}
                <button
                  type="button"
                  onClick={() => setChatOpen(true)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-paper/25 bg-ground/60 px-5 py-3.5 text-sm font-semibold text-paper backdrop-blur-md transition hover:border-brand hover:text-brand"
                >
                  <ChefHat className="h-4 w-4 text-accent" />
                  {t.hero.secondaryCta}
                </button>
              </m.div>{" "}

              {/* Trust Strip */}
              <m.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: prefersReduced ? 0 : 0.6, delay: 0.24 }}
                className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-paper/80"
              >
                {t.hero.trustBadges.map((badge) => (
                  <span key={badge} className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                    {badge}{" "}
                  </span>
                ))}
              </m.div>{" "}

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
                  note={t.hero.cutoffNote}
                  noteHref={whatsappHref(
                    locale === "es"
                      ? "¡Hola Chef! Quiero coordinar una orden especial / entrega entre semana."
                      : "Hi Chef! I'd like to coordinate a special order / mid-week delivery."
                  )}
                />
              </m.div>
            </div>{" "}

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
                onCustomCombo={handleCustomCombo}
                onFlexibleChat={() =>
                  handleOpenChatWithPrompt(
                    locale === "es"
                      ? "Orden especial: platos sueltos / cantidad a medida"
                      : "Special order: single plates / custom count"
                  )
                }
              />
            </m.div>
          </div>
        </section>{" "}

        {/* 5-PLATE 3D WEEKLY MENU */}
        <WeeklyMenuSection
          locale={locale}
          tierSize={tierSize}
          onTierChange={setTierSize}
          onCustomCombo={handleCustomCombo}
          boxItems={boxItems}
          onAddPlate={handleAddPlate}
          onRemovePlate={handleRemovePlate}
          onOpenChatWithPrompt={handleOpenChatWithPrompt}
        />

        {/* FULL MENU & INDIVIDUAL PRICES (official price list) */}
        <FullMenuSection locale={locale} onOpenChatWithPrompt={handleOpenChatWithPrompt} />

        {/* HOW THE WEEK WORKS TIMELINE */}
        <HowTheWeekWorks locale={locale} />

        {/* CATERING & OFFICE LUNCHES */}
        <CateringSection
          locale={locale}
          onOpenChatWithPrompt={handleOpenChatWithPrompt}
        />

        {/* CUSTOMER TESTIMONIALS: shown only once the tenant confirms they are real */}
        {TENANT.content.reviewsConfirmed && <TestimonialsSection locale={locale} />}
      </main>

      {/* Footer with Real Brand Story & Contact */}
      <footer className="border-t border-paper/10 bg-ground pb-28 pt-14 text-paper sm:pb-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 md:grid-cols-12 lg:px-8">
          <div className="md:col-span-7">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-dark text-ink">
                <Flame className="h-4 w-4 fill-current" />
              </span>{" "}
              <span className="font-serif text-xl font-bold">{t.brand}</span>
            </div>{" "}
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-paper/75">
              {t.footer.story}
            </p>{" "}
            <p className="mt-3 font-mono text-xs text-accent">
              {t.footer.cutoffReminder}
            </p>
          </div>{" "}

          <div className="space-y-2.5 text-sm text-paper/80 md:col-span-5 md:text-right">
            <div className="inline-flex items-center gap-2 md:justify-end">
              <MapPin className="h-4 w-4 text-accent" />
              <span>{BRAND_CONTACT.location}</span>
            </div>{" "}
            <div className="flex flex-col gap-2 md:items-end">
              <a
                href={BRAND_CONTACT.phoneHref}
                className="inline-flex items-center gap-2 transition hover:text-brand"
              >
                <Phone className="h-4 w-4 text-accent" />
                <span>{BRAND_CONTACT.phone}</span>
              </a>{" "}
              <a
                href={`mailto:${BRAND_CONTACT.email}`}
                className="inline-flex items-center gap-2 transition hover:text-brand"
              >
                <Mail className="h-4 w-4 text-accent" />
                <span>{BRAND_CONTACT.email}</span>
              </a>{" "}
              <a
                href={BRAND_CONTACT.instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 transition hover:text-brand"
              >
                <Instagram className="h-4 w-4 text-accent" />
                <span>{BRAND_CONTACT.instagram}</span>
              </a>
            </div>{" "}
            <p className="pt-2 text-xs text-paper/70">
              © {new Date().getFullYear()} {BRAND_CONTACT.name} ({BRAND_CONTACT.domain}).{" "}
              {t.footer.rights}{" "}
            </p>
          </div>
        </div>
      </footer>

      {/* Floating Meal Box Progress Bar */}
      <FloatingMealBoxDock
        locale={locale}
        tierSize={tierSize}
        boxItems={boxItems}
        hidden={heroVisible}
        onCheckoutClick={() => setCheckoutOpen(true)}
        onAddPlate={handleAddPlate}
        onRemovePlate={handleRemovePlate}
      />

      {/* Spring-Animated Bilingual AI Ordering Assistant Drawer */}
      <BilingualAIChatDrawer
        open={chatOpen}
        onOpenChange={setChatOpen}
        locale={locale}
        onLocaleChange={setLocale}
        pendingPrompt={pendingChatPrompt}
        onConsumePendingPrompt={() => setPendingChatPrompt(null)}
        onAddPlate={handleAddPlate}
        onApplyPresetBox={handleApplyPresetBox}
        onSetBox={handleSetBox}
        boxItems={boxItems}
        tierSize={tierSize}
      />

      {/* Monday Delivery Reservation Preview Modal */}
      <AnimatePresence>
        {checkoutOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Delivery Reservation Summary"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCheckoutOpen(false)}
              className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
            />
            <m.div
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 16 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="relative z-10 w-full max-w-md rounded-3xl border border-paper/15 bg-paper p-6 text-ink shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                aria-label="Close modal"
                className="absolute right-4 top-4 rounded-xl p-1.5 text-ink/60 hover:bg-ink/10"
              >
                <X className="h-5 w-5" />
              </button>{" "}

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/25 text-ground">
                <CheckCircle2 className="h-6 w-6" />
              </div>{" "}

              <h3 className="mt-4 font-serif text-2xl font-semibold">
                {locale === "es" ? "Reserva Tu Caja" : "Reserve Your Box"}
              </h3>{" "}
              <p className="mt-1.5 text-sm text-ink/75">
                {locale === "es"
                  ? `${quote.boxSize === null ? `${totalCount} ${totalCount === 1 ? "plato seleccionado" : "platos seleccionados"}` : `${activeTier.es.label} (${totalCount}/${tierSize} platos seleccionados)`} · Sin contratos ni suscripciones.`
                  : `${quote.boxSize === null ? `${totalCount} ${totalCount === 1 ? "plate" : "plates"} selected` : `${activeTier.en.label} (${totalCount}/${tierSize} plates selected)`} · No contracts, no subscriptions.`}
              </p>{" "}

              {/* Delivery window / Tuesday East DFW / Pickup selector */}
              <div className="mt-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink/65">
                  {locale === "es"
                    ? `Entrega o pickup gratis · ruta del lunes ${TENANT.ordering.routeHours}`
                    : `Delivery or free pickup · Monday route ${TENANT.ordering.routeHours}`}
                </p>{" "}
                <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {WINDOWS.map((win) => {
                    const active = selectedWindow === win;
                    return (
                      <button
                        key={win}
                        type="button"
                        onClick={() => setSelectedWindow(win)}
                        className={`rounded-xl border px-2 py-2 font-mono text-[11px] font-semibold transition ${
                          active
                            ? "border-ground bg-brand text-ink"
                            : "border-ink/15 bg-surface text-ink/80 hover:border-ground/50"
                        }`}
                      >
                        {windowLabel(win, locale)}
                      </button>
                    );
                  })}
                </div>
              </div>{" "}

              <div className="mt-4 rounded-2xl border border-ink/10 bg-surface p-4 text-xs">
                <div className="flex justify-between py-1">
                  <span className="text-ink/70">
                    {locale === "es" ? "Cierre de pedidos" : "Order cutoff"}
                  </span>{" "}
                  <span className="font-mono font-bold text-ground">
                    {locale === "es" ? "Viernes 8:00 PM" : "Friday 8:00 PM"}
                  </span>
                </div>{" "}
                <div className="flex justify-between py-1">
                  <span className="text-ink/70">
                    {locale === "es" ? "Entrega" : "Delivery"}
                  </span>{" "}
                  <span className="font-mono font-semibold text-ink">
                    {windowLabel(selectedWindow, locale)}
                  </span>
                </div>{" "}
                <div className="py-1">
                  <div className="flex justify-between gap-3">
                    <span className="text-ink/70">
                      {locale === "es" ? "Envío" : "Delivery fee"}
                    </span>{" "}
                    <span className="text-right font-medium text-ink">
                      {selectedWindow === TENANT.ordering.pickupWindow
                        ? locale === "es"
                          ? "Pickup gratis — sin envío"
                          : "Free pickup — no delivery fee"
                        : locale === "es"
                          ? "Según el área o código postal"
                          : "Varies by area / ZIP code"}
                    </span>
                  </div>{" "}
                  {selectedWindow !== TENANT.ordering.pickupWindow && (
                    <ul className="mt-1.5 space-y-0.5 text-[11px] text-ink/65">
                      {TENANT.ordering.deliveryZones.map((z) => (
                        <li key={z.id} className="flex justify-between gap-3">
                          <span>{locale === "es" ? z.labelEs : z.label}</span>{" "}
                          <span className="font-mono">{zoneRate(z)}</span>{" "}
                        </li>
                      ))}
                      <li>
                        {locale === "es"
                          ? "Se confirma cuando pones tu dirección o ZIP."
                          : "Confirmed when you enter your address or ZIP."}{" "}
                      </li>
                    </ul>
                  )}
                </div>{" "}
                <div className="mt-1 flex justify-between border-t border-ink/10 pt-2">
                  <span className="font-semibold">
                    {locale === "es" ? "Subtotal de platos" : "Meal subtotal"}
                  </span>{" "}
                  <span className="font-mono text-sm font-bold text-ink">
                    {quote.total}
                  </span>
                </div>{" "}
                <p className="text-right text-[10px] font-medium text-ink/60">{quote.note}</p>
              </div>{" "}

              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleConfirmBox}
                  className="w-full rounded-2xl bg-brand py-3 text-sm font-bold text-ink shadow-md transition hover:bg-brand-dark"
                >
                  {locale === "es"
                    ? "Continuar: dirección y detalles"
                    : "Continue: Address & Details"}
                </button>{" "}
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  className="w-full rounded-2xl border border-ink/15 bg-surface py-2.5 text-xs font-semibold text-ink transition hover:border-ink/40"
                >
                  {locale === "es"
                    ? "Seguir personalizando mi caja"
                    : "Keep Customizing Box"}
                </button>
              </div>
            </m.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
