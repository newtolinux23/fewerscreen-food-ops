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
import { DeliveryEstimator } from "@/components/DeliveryEstimator";
import { FloatingMealBoxDock } from "@/components/FloatingMealBoxDock";
import { HeroMealBox3D } from "@/components/HeroMealBox3D";
import { HeroVideoBackground } from "@/components/HeroVideoBackground";
import { HowTheWeekWorks } from "@/components/HowTheWeekWorks";
import { TestimonialsSection } from "@/components/TestimonialsSection";
import { FullMenuSection } from "@/components/FullMenuSection";
import { WeeklyMenuSection } from "@/components/WeeklyMenuSection";
import {
  BRAND_CONTACT,
  COPY,
  WEEKLY_MENU,
  boxDeal,
  builderQuote,
  cartCount,
  fillCart,
  platesLabel,
  whatsappHref,
  windowLabel,
  type BoxTierSize,
  type Locale,
} from "@/data/storefront";
import { EMPTY_PLAN, estimateDelivery, type DeliveryPlan } from "@/lib/delivery";
import { quotePlates } from "@/lib/pricing";
import { TENANT, formatCents } from "@/lib/tenant";

interface StorefrontClientProps {
  hasHeroVideo?: boolean;
}

const WINDOWS = TENANT.ordering.deliveryWindows;
const MAX_PLATES = TENANT.maxPlatesPerOrder;
const CART_KEY = `fs_cart_${TENANT.id}`;
const WEEKLY_IDS = new Set(WEEKLY_MENU.map((p) => p.id));

export function StorefrontClient({ hasHeroVideo = false }: StorefrontClientProps) {
  const prefersReduced = useReducedMotion();
  const [locale, setLocale] = useState<Locale>("en");
  // Price break the shopper is aiming for (5 or 10). Never limits how many plates they can order.
  const [goal, setGoal] = useState<BoxTierSize>(5);
  const [boxItems, setBoxItems] = useState<Record<string, number>>({});
  const [emptiedCart, setEmptiedCart] = useState<Record<string, number> | null>(null);
  const cartLoaded = useRef(false);
  const [deliveryPlan, setDeliveryPlan] = useState<DeliveryPlan>(EMPTY_PLAN);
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

  // Keep the cart through a refresh or a trip to Square and back; a paid order clears it.
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("paid") === "1") {
        localStorage.removeItem(CART_KEY);
      } else {
        const saved = JSON.parse(localStorage.getItem(CART_KEY) ?? "{}") as Record<string, unknown>;
        const valid = Object.entries(saved).filter(
          (e): e is [string, number] => WEEKLY_IDS.has(e[0]) && Number.isInteger(e[1]) && (e[1] as number) > 0
        );
        const cart = Object.fromEntries(valid);
        if (valid.length && cartCount(cart) <= MAX_PLATES) setBoxItems(cart);
      }
    } catch {
      // Storage blocked or corrupt: start with an empty cart.
    }
  }, []);

  useEffect(() => {
    // The first run still holds the empty initial cart; saving it would wipe the stored one.
    if (!cartLoaded.current) {
      cartLoaded.current = true;
      return;
    }
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(boxItems));
    } catch {
      // Storage blocked: the cart still works for this visit.
    }
  }, [boxItems]);

  useEffect(() => {
    if (!emptiedCart) return;
    const id = window.setTimeout(() => setEmptiedCart(null), 8000);
    return () => window.clearTimeout(id);
  }, [emptiedCart]);

  const t = COPY[locale];

  function handleAddPlate(plateId: string) {
    // Above the maximum it becomes a custom order, arranged with the kitchen.
    if (cartCount(boxItems) >= MAX_PLATES) {
      handleCustomCombo();
      return;
    }
    setEmptiedCart(null);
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
    setBoxItems(fillCart(boxItems, tierSize));
  }

  function handleCustomCombo() {
    handleOpenChatWithPrompt(t.boxPreview.customPrompt);
  }

  function handleClearBox() {
    if (cartCount(boxItems) > 0) setEmptiedCart(boxItems);
    setBoxItems({});
    setGoal(5);
  }

  function handleUndoEmpty() {
    if (emptiedCart) setBoxItems(emptiedCart);
    setEmptiedCart(null);
  }

  function handleOpenChatWithPrompt(prompt: string) {
    setPendingChatPrompt(prompt);
    setChatOpen(true);
  }

  const totalCount = cartCount(boxItems);
  const tierSize: BoxTierSize = totalCount > 5 ? 10 : goal;
  const quote = builderQuote(boxItems, locale);
  const deal = boxDeal(boxItems, locale);

  // Subtotal plus the customer's offer or the estimate, so nobody is surprised by the fee.
  const isPickup = selectedWindow === TENANT.ordering.pickupWindow;
  const deliveryEst = estimateDelivery(deliveryPlan.place);
  const mealCents = quotePlates(boxItems)?.subtotalCents ?? 0;
  const feeCents = deliveryPlan.offerCents ?? (deliveryEst?.status === "ok" ? deliveryEst.feeCents : null);
  const withDelivery = !isPickup && feeCents !== null && mealCents > 0 ? formatCents(mealCents + feeCents) : null;

  /** Any number of plates: the chat collects address and contact for exactly this cart. */
  function handleConfirmBox() {
    setCheckoutOpen(false);
    const summary = `${platesLabel(totalCount, locale)}, ${quote.total} · ${windowLabel(selectedWindow, locale)}`;
    handleOpenChatWithPrompt(
      locale === "es" ? `Confirmar mi pedido semanal: ${summary}` : `Confirm my weekly order: ${summary}`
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
                onTierChange={setGoal}
                boxItems={boxItems}
                onAddPlate={handleAddPlate}
                onRemovePlate={handleRemovePlate}
                onAutoFill={handleAutoFill}
                onClear={handleClearBox}
                onCheckoutClick={() => setCheckoutOpen(true)}
                onCustomCombo={handleCustomCombo}
                onFlexibleChat={() =>
                  handleOpenChatWithPrompt(
                    locale === "es"
                      ? "Orden especial / plan a la medida"
                      : "Special order / custom plan"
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
          onTierChange={setGoal}
          onCustomCombo={handleCustomCombo}
          boxItems={boxItems}
          onAddPlate={handleAddPlate}
          onRemovePlate={handleRemovePlate}
          onOpenChatWithPrompt={handleOpenChatWithPrompt}
        />

        {/* FULL MENU & INDIVIDUAL PRICES (official price list) */}
        <FullMenuSection locale={locale} boxItems={boxItems} onAddPlate={handleAddPlate} onOpenChatWithPrompt={handleOpenChatWithPrompt} />

        {/* HOW THE WEEK WORKS TIMELINE */}
        <HowTheWeekWorks locale={locale}>
          {/* DELIVERY FEE ESTIMATOR */}
          <div
            id="delivery"
            className="mx-auto mt-10 grid max-w-4xl scroll-mt-24 gap-6 rounded-3xl bg-surface p-5 text-ink sm:p-8 md:grid-cols-2"
          >
            <div>
              <h3 className="font-serif text-2xl font-semibold sm:text-3xl">{t.delivery.title}</h3>{" "}
              <p className="mt-2 text-sm leading-relaxed text-ink/75">{t.delivery.subtitle}</p>{" "}
              <p className="mt-3 text-sm font-semibold text-ground">{t.delivery.pickup}</p>
            </div>{" "}
            <div>
              <DeliveryEstimator locale={locale} plan={deliveryPlan} onPlanChange={setDeliveryPlan} />{" "}
              {deliveryPlan.answer && (
                <a
                  href="#menu"
                  onClick={(e) => {
                    if (totalCount === 0) return;
                    e.preventDefault();
                    setCheckoutOpen(true);
                  }}
                  className="mt-4 block rounded-2xl bg-brand py-3 text-center text-sm font-bold text-ink transition hover:bg-brand-dark"
                >
                  {totalCount === 0 ? t.delivery.pickPlates : t.delivery.checkout}
                </a>
              )}
            </div>
          </div>
        </HowTheWeekWorks>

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
        boxItems={boxItems}
        hidden={heroVisible}
        onEmpty={handleClearBox}
        canUndo={emptiedCart !== null}
        onUndo={handleUndoEmpty}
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
        onSetBox={setBoxItems}
        boxItems={boxItems}
        deliveryPlan={deliveryPlan}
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
              className="relative z-10 max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-paper/15 bg-paper p-6 text-ink shadow-2xl"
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
                {locale === "es" ? "Tu Pedido" : "Your Order"}
              </h3>{" "}
              <p className="mt-1.5 text-sm text-ink/75">
                {locale === "es"
                  ? `${platesLabel(totalCount, locale)} · Sin contratos ni suscripciones.`
                  : `${platesLabel(totalCount, locale)} · No contracts, no subscriptions.`}
              </p>{" "}

              {/* Cart: change or empty it right here */}
              {totalCount === 0 ? (
                <p className="mt-4 rounded-2xl border border-ink/10 bg-surface p-4 text-sm text-ink/75">{quote.note}</p>
              ) : (
                <div className="mt-4 rounded-2xl border border-ink/10 bg-surface p-3">
                  <ul className="space-y-1.5">
                    {WEEKLY_MENU.filter((p) => boxItems[p.id]).map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3 text-sm">
                        <span className="min-w-0 font-medium">{p[locale].name}</span>{" "}
                        <span className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleRemovePlate(p.id)}
                            aria-label={locale === "es" ? `Quitar uno: ${p.es.name}` : `Remove one: ${p.en.name}`}
                            className="h-8 w-8 rounded-lg border border-ink/15 bg-paper font-bold hover:border-ground"
                          >
                            −
                          </button>
                          <span className="w-6 text-center font-mono font-bold">{boxItems[p.id]}</span>
                          <button
                            type="button"
                            onClick={() => handleAddPlate(p.id)}
                            aria-label={locale === "es" ? `Agregar uno: ${p.es.name}` : `Add one: ${p.en.name}`}
                            className="h-8 w-8 rounded-lg bg-brand font-bold text-ink hover:bg-brand-dark"
                          >
                            +
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                  {deal && (
                    <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-brand/20 px-3 py-2.5">
                      <p aria-live="polite" className="text-xs font-semibold text-ground">{deal.text}</p>{" "}
                      {deal.fillTo !== null && (
                        <button
                          type="button"
                          onClick={() => setBoxItems(fillCart(boxItems, deal.fillTo as number))}
                          className="shrink-0 rounded-lg bg-ground px-3 py-2 text-xs font-bold text-paper hover:bg-ground-soft"
                        >
                          {t.boxPreview.upgrade(deal.fillTo)}
                        </button>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleClearBox}
                    className="mt-2.5 text-xs font-semibold text-ink/70 underline underline-offset-2 hover:text-ink"
                  >
                    {t.boxPreview.clear}
                  </button>
                </div>
              )}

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
                {isPickup ? (
                  <div className="flex justify-between gap-3 py-1">
                    <span className="text-ink/70">{locale === "es" ? "Envío" : "Delivery fee"}</span>{" "}
                    <span className="text-right font-medium text-ink">
                      {locale === "es" ? "Pickup gratis, sin envío" : "Free pickup, no delivery fee"}
                    </span>
                  </div>
                ) : (
                  <div className="my-2 border-t border-ink/10 pt-3">
                    <DeliveryEstimator compact locale={locale} plan={deliveryPlan} onPlanChange={setDeliveryPlan} />
                  </div>
                )}{" "}
                <div className="mt-1 flex justify-between border-t border-ink/10 pt-2">
                  <span className="font-semibold">
                    {locale === "es" ? "Subtotal de platos" : "Meal subtotal"}
                  </span>{" "}
                  <span className="font-mono text-sm font-bold text-ink">
                    {quote.total}
                  </span>
                </div>{" "}
                <p className="text-right text-[10px] font-medium text-ink/60">{quote.note}</p>{" "}
                {withDelivery && (
                  <div className="mt-2 flex justify-between gap-3 border-t border-ink/10 pt-2">
                    <span className="font-semibold">
                      {t.delivery.totalLabel}{" "}
                      <span className="block text-[10px] font-medium text-ink/65">{t.delivery.beforeTax}</span>
                    </span>{" "}
                    <span className="font-mono text-sm font-bold text-ground">{withDelivery}</span>
                  </div>
                )}
              </div>{" "}

              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleConfirmBox}
                  disabled={totalCount === 0}
                  className="disabled:opacity-50 w-full rounded-2xl bg-brand py-3 text-sm font-bold text-ink shadow-md transition hover:bg-brand-dark"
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
                    ? "Seguir escogiendo platos"
                    : "Keep Picking Plates"}
                </button>
              </div>
            </m.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
