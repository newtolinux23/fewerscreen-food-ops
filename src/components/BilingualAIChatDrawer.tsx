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
  BRAND_CONTACT,
  COPY,
  WEEKLY_MENU,
  type BoxTierSize,
  type Locale,
} from "@/data/storefront";

interface ChatAction {
  label: string;
  type: "add-plate" | "autofill-tier" | "follow-up";
  plateId?: string;
  tierSize?: BoxTierSize;
  prompt?: string;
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

  // Path 3: Catering & Office Lunches (Arlington/DFW offices, clinics, dealerships, events)
  if (
    q.includes("catering") ||
    q.includes("office") ||
    q.includes("oficina") ||
    q.includes("clinic") ||
    q.includes("clínica") ||
    q.includes("dealership") ||
    q.includes("concesionario") ||
    q.includes("event") ||
    q.includes("evento") ||
    q.includes("guest") ||
    q.includes("persona")
  ) {
    return {
      text:
        locale === "es"
          ? `¡Con gusto preparamos tu catering en Arlington y DFW! Atendemos oficinas, clínicas, concesionarios y eventos familiares con bandejas caseras de Pechuga Rellena, Carne Frita, Volcán Mofongo, Arroz Mamposteao y más.\n\nPara cotizarte al instante, compárteme:\n• Número de personas y fecha\n• Dirección de entrega en Arlington/DFW\n• Alergias o preferencias de proteína\nTambién puedes llamarnos o textearnos al ${BRAND_CONTACT.phone}.`
          : `We'd love to cater your Arlington or DFW event! We serve local offices, medical clinics, auto dealerships, and family celebrations with fresh homemade trays (Pechuga Rellena, Carne Frita, Volcan Mofongo, Mamposteao Rice & more).\n\nTo put together your quote, reply with:\n• Headcount & event date\n• Delivery address in Arlington/DFW\n• Any allergies or protein preferences\nYou can also reach us directly at ${BRAND_CONTACT.phone} or ${BRAND_CONTACT.email}.`,
      actions: [
        {
          label:
            locale === "es"
              ? "Probar Caja de 5 (Degustación)"
              : "Try a 5-Plate Tasting Box",
          type: "autofill-tier",
          tierSize: 5,
        },
        {
          label:
            locale === "es"
              ? "Ver horarios y tarifa de entrega"
              : "Check Monday delivery & fee",
          type: "follow-up",
          prompt:
            locale === "es"
              ? "Entrega del lunes y tarifa"
              : "Monday delivery & fee",
        },
      ],
    };
  }

  // Puerto Rican Soups
  if (
    q.includes("soup") ||
    q.includes("sopa") ||
    q.includes("mondongo") ||
    q.includes("caldo")
  ) {
    return {
      text:
        locale === "es"
          ? "¡Nuestras Sopas Puertorriqueñas hechas en casa son favoritas cada semana! Tenemos:\n• Mondongo\n• Sopa de Pollo\n• Sopa de Res\n\nTodas cocinadas desde cero sin conservantes ni sabores artificiales. Dime cuántas sopas quieres agregar, cualquier alergia/modificación, tu dirección en Arlington/DFW y tu ventana de entrega de 4 horas para el lunes."
          : "Our homemade Puerto Rican Soups are available every week alongside our rotating menu:\n• Mondongo\n• Chicken Soup\n• Beef Soup\n\nAll simmered from scratch with zero preservatives or artificial flavors. Tell me which soup(s) you'd like, any allergies or modifications, your Arlington/DFW address, and your preferred Monday 4-hour delivery window!",
      actions: [
        {
          label:
            locale === "es"
              ? "Agregar Pechuga Rellena"
              : "Add Pechuga Rellena",
          type: "add-plate",
          plateId: "pechuga-rellena",
        },
        {
          label:
            locale === "es"
              ? "Agregar Volcán Mofongo"
              : "Add Volcan Mofongo",
          type: "add-plate",
          plateId: "volcan-mofongo",
        },
      ],
    };
  }

  // Path 2: Custom / Special Meal Prep Orders (mid-week, custom macros, allergies)
  if (
    q.includes("custom") ||
    q.includes("special") ||
    q.includes("especial") ||
    q.includes("personaliz") ||
    q.includes("macro") ||
    q.includes("mid-week") ||
    q.includes("mitad") ||
    q.includes("allerg") ||
    q.includes("alerg") ||
    q.includes("mod")
  ) {
    return {
      text:
        locale === "es"
          ? "¡Claro! Hacemos Órdenes de Meal Prep Personalizadas y Especiales (entregas entre semana, macros a tu medida, sustituciones o sopas puertorriqueñas).\n\nPara preparar tu orden a la medida, dime:\n1) Tus proteínas favoritas o metas de macros\n2) Alergias o modificaciones (ej. proteína del Volcán Mofongo: Res, Pollo o Mariscos)\n3) Dirección en Arlington/DFW y ventana de entrega de 4 horas (aplica tarifa local de entrega)."
          : "Yes! We offer Custom & Special Meal Prep Orders—including mid-week drops, custom macros, allergy-friendly swaps, and Puerto Rican soups.\n\nTo customize your order, reply with:\n1) Target meals/macros or favorite proteins\n2) Custom mods or allergies (e.g., Volcan Mofongo choice: Beef, Chicken, or Seafood)\n3) Your Arlington/DFW delivery address & preferred 4-hour delivery window (flat local delivery fee applies).",
      actions: [
        {
          label:
            locale === "es"
              ? "Cargar Caja de 10 Platos"
              : "Load 10-Meal Box",
          type: "autofill-tier",
          tierSize: 10,
        },
        {
          label:
            locale === "es"
              ? "Agregar Volcán Mofongo"
              : "Add Volcan Mofongo",
          type: "add-plate",
          plateId: "volcan-mofongo",
        },
      ],
    };
  }

  // Volcan Mofongo protein choice
  if (q.includes("mofongo") || q.includes("volcan") || q.includes("volcán")) {
    return {
      text:
        locale === "es"
          ? "Nuestro Volcán Mofongo viene con tu elección de proteína: Res, Pollo o Mariscos, bañado en salsa criolla hecha en casa. ¿Cuál proteína prefieres? Indícame también si tienes alergias (como mariscos) y tu ventana de entrega de 4 horas el lunes."
          : "Our signature Volcan Mofongo comes with your choice of Beef, Chicken, or Seafood in homemade criollo sauce. Which protein would you like? Let me know any allergies (like shellfish) plus your Arlington/DFW address and Monday 4-hour delivery window.",
      actions: [
        {
          label:
            locale === "es"
              ? "+ Volcán Mofongo a mi caja"
              : "+ Add Volcan Mofongo to Box",
          type: "add-plate",
          plateId: "volcan-mofongo",
        },
      ],
    };
  }

  // Monday delivery window, cutoff, and delivery fee
  if (
    q.includes("deliver") ||
    q.includes("monday") ||
    q.includes("lunes") ||
    q.includes("entreg") ||
    q.includes("fee") ||
    q.includes("tarifa") ||
    q.includes("window") ||
    q.includes("ventana") ||
    q.includes("cutoff") ||
    q.includes("viernes") ||
    q.includes("friday")
  ) {
    return {
      text:
        locale === "es"
          ? "Así funciona nuestra entrega en Arlington, TX y DFW (sin contratos ni suscripciones):\n• Cierre de pedidos semanales: Viernes 8:00 PM\n• Cocina fresca: Sábado y Domingo en nuestra cocina familiar de Arlington\n• Entrega: Lunes en tu ventana de 4 horas elegida (9 AM–1 PM, 1 PM–5 PM o 4 PM–8 PM)\n• Aplica tarifa local de envío según tu código postal en Arlington/DFW.\n\nCompárteme tu dirección y cualquier alergia/modificación para confirmar tu cupo del lunes."
          : "Here is our Arlington, TX & DFW delivery schedule (no contracts, no subscriptions):\n• Weekly Order Cutoff: Friday at 8:00 PM\n• Cooked Fresh: Saturday & Sunday from scratch\n• Monday Delivery: Pick your preferred 4-hour window (9 AM–1 PM, 1 PM–5 PM, or 4 PM–8 PM)\n• A local delivery fee applies based on your Arlington/DFW zip code.\n\nShare your delivery address, preferred Monday 4-hour window, and any allergies or custom mods to lock in your box!",
      actions: [
        {
          label:
            locale === "es"
              ? "Llenar Caja de 5 (Los 5 Platos)"
              : "Fill 5-Meal Box (All 5 Plates)",
          type: "autofill-tier",
          tierSize: 5,
        },
        {
          label:
            locale === "es"
              ? "Llenar Caja de 10 (Ahorra 7%)"
              : "Fill 10-Meal Box (Save 7%)",
          type: "autofill-tier",
          tierSize: 10,
        },
      ],
    };
  }

  // Path 1: Weekly 5-Plate Meal Prep / Box building
  if (
    q.includes("weekly") ||
    q.includes("semanal") ||
    q.includes("5") ||
    q.includes("10") ||
    q.includes("15") ||
    q.includes("box") ||
    q.includes("caja") ||
    q.includes("menu") ||
    q.includes("menú") ||
    q.includes("plate") ||
    q.includes("plato")
  ) {
    const requestedSize: BoxTierSize = q.includes("15")
      ? 15
      : q.includes("10")
        ? 10
        : 5;
    return {
      text:
        locale === "es"
          ? `Este es nuestro Menú Semanal Puertorriqueño de 5 Platos (sin contratos):\n1. Pechuga Rellena — Arroz Mamposteao, Ensalada de Coditos y Vegetales\n2. Carne Frita — Arroz, Habichuelas y Vegetales\n3. Volcán Mofongo — Res, Pollo o Mariscos\n4. Pasta Chicken Alfredo — Queso y Vegetales Frescos\n5. Espagueti Criollo — Albóndigas Caseras y Ensalada\n\nToca abajo para llenar tu Caja de ${requestedSize} y luego indícame tu proteína del Volcán Mofongo, alergias/modificaciones, dirección y ventana de entrega de 4 horas el lunes.`
          : `Here is this week's 5-Plate Puerto Rican Menu (no contracts, no commitments):\n1. Pechuga Rellena — Mamposteao Rice, Elbow Salad & Vegetables\n2. Carne Frita — Rice, Beans & Vegetables\n3. Volcan Mofongo — Choice of Beef, Chicken, or Seafood\n4. Chicken Alfredo Pasta — Cheese & Fresh Vegetables\n5. Spanish Spaghetti — Homemade Meatballs & Side Salad\n\nTap below to load your ${requestedSize}-Meal Box, then tell me your Volcan Mofongo protein choice, any allergies/mods, your Arlington/DFW address, and preferred Monday 4-hour delivery window!`,
      actions: [
        {
          label:
            locale === "es"
              ? `Cargar Caja de ${requestedSize} Platos`
              : `Load ${requestedSize}-Meal Box`,
          type: "autofill-tier",
          tierSize: requestedSize,
        },
        {
          label:
            locale === "es"
              ? "+ Pechuga Rellena"
              : "+ Pechuga Rellena",
          type: "add-plate",
          plateId: "pechuga-rellena",
        },
        {
          label:
            locale === "es"
              ? "+ Volcán Mofongo"
              : "+ Volcan Mofongo",
          type: "add-plate",
          plateId: "volcan-mofongo",
        },
      ],
    };
  }

  // Fallback friendly response capturing order info
  return {
    text:
      locale === "es"
        ? `¡Gracias por escribir a The Chef By The Cooper! Para ayudarte más rápido con tu pedido en Arlington/DFW, dime si buscas:\n• Meal Prep Semanal (5, 10 o 15 platos · entrega el lunes)\n• Orden Personalizada / Sopas (Mondongo, Pollo o Res)\n• Catering para oficina, clínica, concesionario o evento\n\nRecuerda incluir modificaciones/alergias, dirección de entrega y tu ventana de 4 horas el lunes. También nos encuentras en ${BRAND_CONTACT.phone}.`
        : `Thanks for messaging The Chef By The Cooper! Let me know which order path you'd like:\n• Weekly 5-Plate Meal Prep (5, 10, or 15 meals · Monday delivery)\n• Custom / Special Meal Prep & Puerto Rican Soups (Mondongo, Chicken, Beef)\n• Catering & Office Lunches (Arlington/DFW)\n\nShare any allergies/modifications, your delivery address, and your preferred Monday 4-hour delivery window (delivery fee applies), or call/text ${BRAND_CONTACT.phone}.`,
    actions: [
      {
        label:
          locale === "es"
            ? "Ver Menú Semanal (5 Platos)"
            : "Load Weekly 5-Meal Box",
        type: "autofill-tier",
        tierSize: 5,
      },
      {
        label:
          locale === "es"
            ? "Sopas Puertorriqueñas"
            : "Puerto Rican Soups",
        type: "follow-up",
        prompt:
          locale === "es"
            ? "Sopas Puertorriqueñas"
            : "Puerto Rican Soups",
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
    const delay = prefersReduced ? 120 : 620;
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

  // Trigger pending prompt from outside CTAs
  useEffect(() => {
    if (open && pendingPrompt) {
      sendUserMessage(pendingPrompt);
      onConsumePendingPrompt();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingPrompt]);

  function handleActionClick(action: ChatAction) {
    if (action.type === "follow-up" && action.prompt) {
      sendUserMessage(action.prompt);
      return;
    }

    if (action.type === "add-plate" && action.plateId) {
      onAddPlate(action.plateId);
      const plate = WEEKLY_MENU.find((p) => p.id === action.plateId);
      const isMofongo = action.plateId === "volcan-mofongo";
      setMessages((prev) => [
        ...prev,
        {
          id: `confirm-${Date.now()}`,
          sender: "ai",
          text:
            locale === "es"
              ? `¡Agregado! Sumé ${plate?.es.name ?? "el plato"} a tu caja semanal.${isMofongo ? " ¿Qué proteína prefieres para el Volcán Mofongo (Res, Pollo o Mariscos)?" : ""} Cuando estés listo, dime cualquier alergia/modificación, tu dirección y tu ventana de 4 horas para el lunes.`
              : `Added! Dropped ${plate?.en.name ?? "that plate"} into your weekly meal box.${isMofongo ? " Which protein would you like for your Volcan Mofongo (Beef, Chicken, or Seafood)?" : ""} Whenever you're ready, share any allergies/mods, your delivery address, and your Monday 4-hour delivery window.`,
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
              ? `¡Tu Caja de ${action.tierSize} está llena con los 5 platos de The Chef By The Cooper! Para finalizar tu entrega del lunes, indícame:\n• Proteína del Volcán Mofongo (Res, Pollo o Mariscos)\n• Alergias o modificaciones\n• Dirección en Arlington/DFW y ventana de 4 horas el lunes (aplica tarifa local de envío).`
              : `Your ${action.tierSize}-Meal Box is loaded with all 5 plates from The Chef By The Cooper! To finalize Monday delivery, share:\n• Volcan Mofongo choice (Beef, Chicken, or Seafood)\n• Any allergies or custom mods\n• Arlington/DFW delivery address & preferred Monday 4-hour delivery window (local delivery fee applies).`,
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
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C84B31] to-[#E5A93C] text-[#1C1917] shadow-md">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-serif text-base font-semibold leading-tight">
                      {t.title}
                    </h2>
                    <p className="truncate text-[11px] text-[#E5A93C]">
                      {t.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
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
                    aria-label="Close Ordering Assistant"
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
                      className={`max-w-[90%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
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
                    aria-label={
                      locale === "es"
                        ? "Asistente escribiendo"
                        : "Assistant is typing"
                    }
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
                  {locale === "es" ? "Opciones rápidas" : "Quick order paths"}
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
