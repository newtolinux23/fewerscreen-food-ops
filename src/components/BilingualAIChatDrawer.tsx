"use client";

import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import {
  ChefHat,
  Globe,
  Plus,
  SendHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  COPY,
  WEEKLY_MENU,
  type BoxTierSize,
  type Locale,
} from "@/data/storefront";

interface ChatAction {
  label: string;
  type: "add-plate" | "autofill-tier";
  plateId?: string;
  tierSize?: BoxTierSize;
}

interface ChatMessage {
  id: string;
  sender: "ai" | "user";
  text: string;
  actions?: ChatAction[];
}

interface BilingualAIChatDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
  onAddPlate: (plateId: string) => void;
  onApplyPresetBox: (size: BoxTierSize, plateIds: string[]) => void;
}

function buildConciergeReply(
  rawInput: string,
  locale: Locale
): { text: string; actions?: ChatAction[] } {
  const q = rawInput.toLowerCase();

  // High protein
  if (
    q.includes("protein") ||
    q.includes("proteína") ||
    q.includes("proteina") ||
    q.includes("45g") ||
    q.includes("macro")
  ) {
    const topPlates = WEEKLY_MENU.filter((p) => p.protein >= 44);
    return {
      text:
        locale === "es"
          ? "Nuestros platos más altos en proteína esta semana son Carne Asada al Carbón (48g), Pollo al Achiote (46g) y Costilla Espresso-Chile 12h (44g). ¿Quieres agregarlos directo a tu caja?"
          : "Our highest-protein plates this week are Wood-Fired Carne Asada (48g), Achiote Fire-Roasted Chicken (46g), and 12-Hour Espresso-Chile Short Rib (44g). Tap below to drop any into your box:",
      actions: topPlates.map((p) => ({
        label: `+ ${p[locale].name} (${p.protein}g)`,
        type: "add-plate",
        plateId: p.id,
      })),
    };
  }

  // Gluten-free / dairy-free / plant-based
  if (
    q.includes("gluten") ||
    q.includes("dairy") ||
    q.includes("lácteo") ||
    q.includes("lacteo") ||
    q.includes("vegan") ||
    q.includes("plant")
  ) {
    const gfDf = WEEKLY_MENU.filter(
      (p) => p.tags.includes("gluten-free") && p.tags.includes("dairy-free")
    );
    return {
      text:
        locale === "es"
          ? "Cocina 100% libre de aceites de semilla. Estas 3 opciones son simultáneamente Sin Gluten y Sin Lácteos (incluyendo nuestro Bowl de Calabaza y Mole 100% Plant-Based):"
          : "Everything is 100% seed-oil free. These 3 plates are both Gluten-Free and Dairy-Free (including our 100% Plant-Based Calabaza & Cacao Mole Bowl):",
      actions: gfDf.map((p) => ({
        label: `+ ${p[locale].name}`,
        type: "add-plate",
        plateId: p.id,
      })),
    };
  }

  // Catering inquiry
  if (
    q.includes("catering") ||
    q.includes("guest") ||
    q.includes("persona") ||
    q.includes("evento") ||
    q.includes("office") ||
    q.includes("equipo")
  ) {
    return {
      text:
        locale === "es"
          ? "Para 25 personas recomendamos nuestra Barra Ejecutiva ($22/persona · $550 aprox.) con 2 proteínas a la brasa, 2 guarniciones, salsas artesanales y agua fresca, o el Banquete Familiar ($38/persona). Solo necesitamos 48 horas de anticipación."
          : "For 25 guests, our Executive Lunch Bar ($22/guest · ~$550) includes 2 wood-fired proteins, 2 seasonal sides, house salsas & agua fresca—or upgrade to our Family-Style Hearth Feast ($38/guest). We just need 48 hours' notice.",
      actions: [
        {
          label:
            locale === "es"
              ? "Probar 5 platos de degustación"
              : "Order 5-Plate Tasting Box",
          type: "autofill-tier",
          tierSize: 5,
        },
      ],
    };
  }

  // Delivery / cutoff timing
  if (
    q.includes("deliver") ||
    q.includes("when") ||
    q.includes("entreg") ||
    q.includes("cuándo") ||
    q.includes("cuando") ||
    q.includes("cutoff") ||
    q.includes("viernes")
  ) {
    return {
      text:
        locale === "es"
          ? "Los pedidos cierran cada viernes a las 8:00 PM en punto. Cocinamos fresco a fuego vivo el sábado y entregamos en bolsas térmicas refrigeradas el domingo entre 4:00 PM y 8:00 PM con rastreo por SMS."
          : "Orders close every Friday at 8:00 PM sharp. Our chefs cook your batch over live fire Saturday morning, chill immediately, and deliver to your door Sunday 4–8 PM with live SMS tracking.",
      actions: [
        {
          label:
            locale === "es"
              ? "Llenar Caja de 5 del Chef"
              : "Auto-Fill Chef's 5-Meal Box",
          type: "autofill-tier",
          tierSize: 5,
        },
      ],
    };
  }

  // Build 10 or 15 or 5 meal box
  if (
    q.includes("15") ||
    q.includes("10") ||
    q.includes("5") ||
    q.includes("box") ||
    q.includes("caja") ||
    q.includes("build") ||
    q.includes("arma")
  ) {
    const requestedSize: BoxTierSize = q.includes("15")
      ? 15
      : q.includes("10")
        ? 10
        : 5;
    return {
      text:
        locale === "es"
          ? `¡Listo! Preparé una selección equilibrada para tu Caja de ${requestedSize} con nuestros 5 platos de temporada (~41g proteína promedio por plato). Toca abajo para cargarla en tu caja interactiva al instante:`
          : `Done! I curated a balanced ${requestedSize}-Meal Chef's Edit across all 5 seasonal plates (~41g average protein per plate). Tap below to load it straight into your 3D Meal Box:`,
      actions: [
        {
          label:
            locale === "es"
              ? `Cargar Caja de ${requestedSize} ahora`
              : `Load ${requestedSize}-Meal Chef's Box`,
          type: "autofill-tier",
          tierSize: requestedSize,
        },
      ],
    };
  }

  // Default warm chef response
  return {
    text:
      locale === "es"
        ? "Esta semana tenemos 5 platos recién salidos de la brasa—el favorito #1 es la Carne Asada al Carbón (48g proteína) y el Salmón al Guajillo y Miel. ¿Te armo una caja de 5 o 10 platos?"
        : "This week's 5-plate lineup is led by our Wood-Fired Carne Asada (48g protein) and Guajillo-Honey Glazed Salmon. Want me to auto-fill a 5-meal or 10-meal tasting box for you?",
    actions: [
      {
        label: locale === "es" ? "Armar Caja de 5" : "Build 5-Meal Box",
        type: "autofill-tier",
        tierSize: 5,
      },
      {
        label:
          locale === "es"
            ? "Armar Caja de 10 (Envío Gratis)"
            : "Build 10-Meal Box (Free Delivery)",
        type: "autofill-tier",
        tierSize: 10,
      },
    ],
  };
}

export function BilingualAIChatDrawer({
  open,
  onOpenChange,
  locale,
  onLocaleChange,
  pendingPrompt,
  onConsumePendingPrompt,
  onAddPlate,
  onApplyPresetBox,
}: BilingualAIChatDrawerProps) {
  const prefersReduced = useReducedMotion();
  const t = COPY[locale].chat;

  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "ai",
      text: COPY[locale].chat.greeting,
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  // Sync welcome greeting if conversation hasn't started yet and locale switches
  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === "welcome"
        ? [{ id: "welcome", sender: "ai", text: COPY[locale].chat.greeting }]
        : prev
    );
  }, [locale]);

  // Close drawer with Escape key for accessibility
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  // Auto-scroll to latest message
  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }, [messages, isTyping, open, prefersReduced]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  function sendUserMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    if (timerRef.current) window.clearTimeout(timerRef.current);
    const delay = prefersReduced ? 120 : 680;
    timerRef.current = window.setTimeout(() => {
      const reply = buildConciergeReply(trimmed, locale);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: "ai",
          text: reply.text,
          actions: reply.actions,
        },
      ]);
      setIsTyping(false);
    }, delay);
  }

  // Trigger pending prompt from outside CTAs (e.g., Catering quote button)
  useEffect(() => {
    if (open && pendingPrompt) {
      sendUserMessage(pendingPrompt);
      onConsumePendingPrompt();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingPrompt]);

  function handleActionClick(action: ChatAction) {
    if (action.type === "add-plate" && action.plateId) {
      onAddPlate(action.plateId);
      const plate = WEEKLY_MENU.find((p) => p.id === action.plateId);
      setMessages((prev) => [
        ...prev,
        {
          id: `confirm-${Date.now()}`,
          sender: "ai",
          text:
            locale === "es"
              ? `¡Agregado! Sumé ${plate?.es.name ?? "el plato"} a tu caja semanal.`
              : `Added! Dropped ${plate?.en.name ?? "that plate"} into your weekly meal box.`,
        },
      ]);
    } else if (action.type === "autofill-tier" && action.tierSize) {
      const allIds = WEEKLY_MENU.map((p) => p.id);
      onApplyPresetBox(action.tierSize, allIds);
      setMessages((prev) => [
        ...prev,
        {
          id: `preset-${Date.now()}`,
          sender: "ai",
          text:
            locale === "es"
              ? `¡Tu Caja de ${action.tierSize} está llena con nuestra curaduría del chef! Revisa el avance flotante abajo para reservar tu entrega del domingo.`
              : `Your ${action.tierSize}-Meal Box is now packed with our Chef's Edit! Check the floating meal box bar below whenever you're ready to reserve Sunday delivery.`,
        },
      ]);
    }
  }

  return (
    <>
      {/* Floating Spring Launcher Button */}
      <m.button
        type="button"
        onClick={() => onOpenChange(true)}
        whileHover={prefersReduced ? undefined : { scale: 1.05 }}
        whileTap={prefersReduced ? undefined : { scale: 0.95 }}
        aria-label={t.title}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-[#E5A93C]/50 bg-[#1C1917] px-4 py-3 text-sm font-bold text-[#FAF6F0] shadow-[0_18px_40px_rgba(28,25,23,0.45)] transition hover:border-[#E5A93C] sm:bottom-5 sm:right-5"
      >
        <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#C84B31] to-[#E5A93C] text-[#1C1917]">
          <ChefHat className="h-4 w-4" />
          <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E5A93C] opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#FAF6F0]" />
          </span>
        </span>
        <span className="hidden flex-col items-start leading-tight sm:flex">
          <span className="text-xs font-bold">{t.triggerLabel}</span>
          <span className="font-mono text-[10px] text-[#E5A93C]">EN | ES</span>
        </span>
      </m.button>

      {/* Spring-Animated Drawer Overlay + Panel */}
      <AnimatePresence>
        {open && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.title}
            className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch"
          >
            {/* Backdrop */}
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReduced ? 0 : 0.22 }}
              onClick={() => onOpenChange(false)}
              className="absolute inset-0 bg-[#1C1917]/65 backdrop-blur-sm"
            />

            {/* Drawer Surface */}
            <m.div
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { x: "100%", opacity: 0.85 }
              }
              animate={{ x: 0, opacity: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { x: "100%", opacity: 0.85 }
              }
              transition={{
                type: "spring",
                stiffness: 340,
                damping: 32,
                mass: 0.85,
              }}
              className="relative z-10 flex h-[86dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border-l border-[#FAF6F0]/15 bg-[#FAF6F0] text-[#1C1917] shadow-[0_24px_80px_rgba(0,0,0,0.5)] sm:h-full sm:rounded-none sm:rounded-l-3xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 bg-[#1C1917] px-5 py-4 text-[#FAF6F0]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C84B31] to-[#E5A93C] text-[#1C1917] shadow-md">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-serif text-base font-semibold leading-tight">
                      {t.title}
                    </h2>
                    <p className="text-[11px] text-[#E5A93C]">{t.subtitle}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Inline EN | ES Switch */}
                  <div
                    role="group"
                    aria-label="Chat language"
                    className="inline-flex items-center rounded-full border border-[#FAF6F0]/20 bg-[#292524] p-0.5 text-[11px] font-bold"
                  >
                    <button
                      type="button"
                      onClick={() => onLocaleChange("en")}
                      className={`rounded-full px-2 py-1 transition ${
                        locale === "en"
                          ? "bg-[#E5A93C] text-[#1C1917]"
                          : "text-[#FAF6F0]/75 hover:text-[#FAF6F0]"
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => onLocaleChange("es")}
                      className={`rounded-full px-2 py-1 transition ${
                        locale === "es"
                          ? "bg-[#E5A93C] text-[#1C1917]"
                          : "text-[#FAF6F0]/75 hover:text-[#FAF6F0]"
                      }`}
                    >
                      ES
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    aria-label="Close AI Concierge"
                    className="rounded-xl p-1.5 text-[#FAF6F0]/75 transition hover:bg-[#FAF6F0]/10 hover:text-[#FAF6F0]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Message Feed */}
              <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-5">
                {messages.map((msg) => (
                  <m.div
                    key={msg.id}
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: prefersReduced ? 0 : 0.24 }}
                    className={`flex flex-col ${
                      msg.sender === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                        msg.sender === "user"
                          ? "rounded-br-sm bg-[#C84B31] text-[#FAF6F0]"
                          : "rounded-bl-sm border border-[#1C1917]/10 bg-[#FFFDF9] text-[#1C1917]"
                      }`}
                    >
                      {msg.text}
                    </div>

                    {msg.actions && msg.actions.length > 0 && (
                      <div className="mt-2 flex max-w-[92%] flex-wrap gap-1.5">
                        {msg.actions.map((action) => (
                          <button
                            key={action.label}
                            type="button"
                            onClick={() => handleActionClick(action)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#C84B31]/40 bg-[#C84B31]/10 px-3 py-1.5 text-xs font-bold text-[#C84B31] transition hover:bg-[#C84B31] hover:text-[#FAF6F0]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {action.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </m.div>
                ))}

                {/* Animated Spring Typing Indicator */}
                {isTyping && (
                  <m.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    aria-label={locale === "es" ? "Chef escribiendo" : "Chef is typing"}
                    className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-[#1C1917]/10 bg-[#FFFDF9] px-4 py-3 shadow-sm"
                  >
                    {[0, 1, 2].map((dot) => (
                      <m.span
                        key={dot}
                        animate={
                          prefersReduced
                            ? { opacity: 0.7 }
                            : { y: [0, -5, 0], opacity: [0.45, 1, 0.45] }
                        }
                        transition={{
                          repeat: Infinity,
                          duration: 0.75,
                          delay: dot * 0.14,
                          ease: "easeInOut",
                        }}
                        className="h-2 w-2 rounded-full bg-[#C84B31]"
                      />
                    ))}
                  </m.div>
                )}
                <div ref={scrollEndRef} />
              </div>

              {/* Tap-to-Pick Bilingual Chips */}
              <div className="border-t border-[#1C1917]/10 bg-[#F2E9DC]/75 px-4 py-3">
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#1C1917]/60">
                  <Globe className="h-3 w-3 text-[#C84B31]" />
                  {locale === "es" ? "Sugerencias rápidas" : "Tap-to-pick prompts"}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {t.chips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => sendUserMessage(chip)}
                      className="rounded-full border border-[#1C1917]/15 bg-[#FAF6F0] px-3 py-1.5 text-xs font-semibold text-[#1C1917] transition hover:border-[#C84B31] hover:bg-[#C84B31] hover:text-[#FAF6F0] active:scale-[0.97]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendUserMessage(input);
                }}
                className="flex items-center gap-2 border-t border-[#1C1917]/10 bg-[#FFFDF9] p-3"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t.placeholder}
                  className="flex-1 rounded-xl border border-[#1C1917]/15 bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#1C1917]/45 focus:border-[#C84B31] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label={t.send}
                  disabled={!input.trim()}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C84B31] text-[#FAF6F0] shadow-sm transition hover:bg-[#A63B24] disabled:opacity-40"
                >
                  <SendHorizontal className="h-4 w-4" />
                </button>
              </form>
            </m.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
