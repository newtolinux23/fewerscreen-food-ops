import { TENANT } from "@/lib/tenant";

export type Locale = "en" | "es";

/** What a quick-reply chip in the chat does. Order paths start a guided intake. */
export type ChatIntent =
  | "weekly_prep"
  | "special_order"
  | "catering"
  | "soups"
  | "delivery";

const pricePerMeal = (size: number) =>
  (TENANT.boxTiers.find((t) => t.size === size)?.pricePerMealCents ?? 0) / 100;

export type BoxTierSize = 5 | 10 | 15;

export type PlateTag =
  | "boricua-classic"
  | "high-protein"
  | "pasta-favorite"
  | "chef-pick";

export interface MenuPlate {
  id: string;
  slotColor: string;
  image: string;
  price: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  spicyLevel: 0 | 1 | 2;
  tags: PlateTag[];
  en: {
    name: string;
    subtitle: string;
    description: string;
    badge: string;
    reheat: string;
  };
  es: {
    name: string;
    subtitle: string;
    description: string;
    badge: string;
    reheat: string;
  };
}

export interface BoxTier {
  size: BoxTierSize;
  pricePerMeal: number;
  savingsPercent: number;
  freeDelivery: boolean;
  popular?: boolean;
  en: {
    label: string;
    tagline: string;
    perk: string;
  };
  es: {
    label: string;
    tagline: string;
    perk: string;
  };
}

export const BRAND_CONTACT = {
  name: TENANT.name,
  domain: TENANT.domains.storefront[0],
  email: TENANT.contact.email,
  phone: TENANT.contact.phone,
  phoneHref: `tel:${TENANT.contact.phoneE164}`,
  instagram: TENANT.contact.instagram,
  instagramHref: TENANT.contact.instagramUrl,
  location: TENANT.contact.serviceArea,
} as const;

export const BOX_TIERS: BoxTier[] = [
  {
    size: 5,
    pricePerMeal: pricePerMeal(5),
    savingsPercent: 0,
    freeDelivery: false,
    en: {
      label: "5-Meal Box",
      tagline: "Weekday Essentials",
      perk: "Fresh Monday delivery · No contracts",
    },
    es: {
      label: "Caja de 5",
      tagline: "Esenciales de la Semana",
      perk: "Entrega fresca el lunes · Sin contratos",
    },
  },
  {
    size: 10,
    pricePerMeal: pricePerMeal(10),
    savingsPercent: 7,
    freeDelivery: false,
    popular: true,
    en: {
      label: "10-Meal Box",
      tagline: "Most Popular · Couples & Pros",
      perk: "Save 7% · Monday 4-hr window",
    },
    es: {
      label: "Caja de 10",
      tagline: "Más Popular · Parejas y Pro",
      perk: "Ahorra 7% · Ventana de 4h el lunes",
    },
  },
  {
    size: 15,
    pricePerMeal: pricePerMeal(15),
    savingsPercent: 14,
    freeDelivery: false,
    en: {
      label: "15-Meal Box",
      tagline: "Family & Full Week Value",
      perk: "Save 14% · Priority Monday window",
    },
    es: {
      label: "Caja de 15",
      tagline: "Familia y Semana Completa",
      perk: "Ahorra 14% · Ventana prioritaria el lunes",
    },
  },
];

export const WEEKLY_MENU: MenuPlate[] = [
  {
    id: "pechuga-rellena",
    slotColor: "var(--color-plate-1)",
    image: "/images/menu/plate-1-pechuga-rellena.jpg",
    price: 15.0,
    calories: 620,
    protein: 46,
    carbs: 54,
    fat: 22,
    spicyLevel: 0,
    tags: ["boricua-classic", "high-protein", "chef-pick"],
    en: {
      name: "Pechuga Rellena",
      subtitle: "Mamposteao Rice, Elbow Salad & Vegetables",
      description:
        "Tender homemade stuffed chicken breast seasoned with our family sofrito, served with rich Puerto Rican arroz mamposteao, classic creamy elbow macaroni salad, and fresh vegetables.",
      badge: "Boricua Favorite",
      reheat: "3 min",
    },
    es: {
      name: "Pechuga Rellena",
      subtitle: "Arroz Mamposteao, Ensalada de Coditos y Vegetales",
      description:
        "Pechuga rellena hecha en casa sazonada con nuestro sofrito familiar, acompañada de sabroso arroz mamposteao, clásica ensalada de coditos y vegetales frescos.",
      badge: "Favorito Boricua",
      reheat: "3 min",
    },
  },
  {
    id: "carne-frita",
    slotColor: "var(--color-plate-2)",
    image: "/images/menu/plate-2-carne-frita.jpg",
    price: 14.5,
    calories: 640,
    protein: 44,
    carbs: 52,
    fat: 26,
    spicyLevel: 0,
    tags: ["boricua-classic", "high-protein"],
    en: {
      name: "Carne Frita",
      subtitle: "Rice, Beans & Vegetables",
      description:
        "Crispy, savory adobo-marinated pork chunks cooked golden with caramelized onions, paired with fluffy rice, slow-simmered Puerto Rican stewed beans, and seasoned vegetables.",
      badge: "Classic Criollo",
      reheat: "3 min",
    },
    es: {
      name: "Carne Frita",
      subtitle: "Arroz, Habichuelas y Vegetales",
      description:
        "Trozos dorados y crujientes de cerdo marinado en adobo criollo con cebollas salteadas, servidos con arroz blanco, habichuelas guisadas lentamente y vegetales frescos.",
      badge: "Clásico Criollo",
      reheat: "3 min",
    },
  },
  {
    id: "volcan-mofongo",
    slotColor: "var(--color-plate-3)",
    image: "/images/menu/plate-3-volcan-mofongo.jpg",
    price: 16.0,
    calories: 660,
    protein: 45,
    carbs: 58,
    fat: 24,
    spicyLevel: 0,
    tags: ["boricua-classic", "high-protein", "chef-pick"],
    en: {
      name: "Volcan Mofongo",
      subtitle: "Choice of Beef, Chicken, or Seafood",
      description:
        "Our signature garlic mashed green plantain volcano overflowing with your choice of savory stewed Beef, Chicken, or Seafood in homemade criollo sauce—zero artificial flavors.",
      badge: "Chef's Signature",
      reheat: "3 min",
    },
    es: {
      name: "Volcán Mofongo",
      subtitle: "A Elegir: Res, Pollo o Mariscos",
      description:
        "Nuestro emblemático volcán de mofongo de plátano verde al ajo rebosante de tu elección de Res, Pollo o Mariscos en salsa criolla hecha en casa, sin sabores artificiales.",
      badge: "Especial del Chef",
      reheat: "3 min",
    },
  },
  {
    id: "chicken-alfredo",
    slotColor: "var(--color-plate-4)",
    image: "/images/menu/plate-4-chicken-alfredo.jpg",
    price: 14.5,
    calories: 610,
    protein: 42,
    carbs: 56,
    fat: 23,
    spicyLevel: 0,
    tags: ["pasta-favorite", "high-protein"],
    en: {
      name: "Chicken Alfredo Pasta",
      subtitle: "Cheese & Fresh Vegetables",
      description:
        "Seasoned seared chicken breast over tender pasta folded into creamy homemade Alfredo sauce, finished with melted cheese and a crisp medley of fresh vegetables.",
      badge: "Creamy & Hearty",
      reheat: "2.5 min",
    },
    es: {
      name: "Pasta Chicken Alfredo",
      subtitle: "Queso y Vegetales Frescos",
      description:
        "Pechuga de pollo sazonada sobre pasta al dente en cremosa salsa Alfredo hecha en casa, terminada con queso derretido y una selección de vegetales frescos.",
      badge: "Cremosa y Generosa",
      reheat: "2.5 min",
    },
  },
  {
    id: "spanish-spaghetti",
    slotColor: "var(--color-plate-5)",
    image: "/images/menu/plate-5-spanish-spaghetti.jpg",
    price: 14.0,
    calories: 590,
    protein: 36,
    carbs: 62,
    fat: 20,
    spicyLevel: 0,
    tags: ["pasta-favorite", "boricua-classic"],
    en: {
      name: "Spanish Spaghetti",
      subtitle: "Homemade Meatballs & Side Salad",
      description:
        "Comforting Puerto Rican-style spaghetti simmered in house sofrito tomato sauce, topped with juicy homemade meatballs and paired with a crisp garden side salad.",
      badge: "Family Comfort",
      reheat: "2.5 min",
    },
    es: {
      name: "Espagueti Criollo",
      subtitle: "Albóndigas Hechas en Casa y Ensalada",
      description:
        "Reconfortante espagueti al estilo puertorriqueño en salsa de tomate con sofrito de la casa, coronado con jugosas albóndigas caseras y ensalada fresca.",
      badge: "Sabor de Hogar",
      reheat: "2.5 min",
    },
  },
];

export const COPY = {
  en: {
    brand: "The Chef By The Cooper",
    brandSub: "Authentic Puerto Rican Meal Prep & Catering · Arlington, TX & DFW",
    nav: {
      menu: "Weekly Menu",
      howItWorks: "How It Works",
      catering: "Catering",
      reviews: "Reviews",
      orderNow: "Build Your Box",
    },
    hero: {
      eyebrow: "Arlington, TX & DFW · Order Cutoff Friday 8:00 PM",
      headlineTop: "Authentic Puerto Rican Meal Prep,",
      headlineAccent: "Delivered Fresh.",
      subhead:
        "Five Boricua plates that change every week, cooked from scratch with our own sofrito. Order by Friday 8 PM, we cook all weekend, and it's at your door Monday anywhere in Arlington & DFW. No contracts, no subscriptions — just food that tastes like home.",
      primaryCta: "Build My Weekly Box",
      secondaryCta: "Order by Chat",
      trustBadges: [
        "No Contracts, No Subscriptions",
        "Homemade Boricua Flavor",
        "Monday 4-Hour Delivery Window",
      ],
      cutoffLabel: "Friday 8:00 PM Order Cutoff",
      slotsNote: "Monday spots are limited — we only cook what we can deliver fresh.",
    },
    boxPreview: {
      title: "Your Interactive Meal Box",
      subtitle: "Choose 5, 10, or 15 meals — no contracts, delivered fresh Monday.",
      autoFill: "Auto-Fill All 5 Plates",
      clear: "Reset",
      perMeal: "/plate",
      total: "Est. Box Total",
      slotsFilled: "plates selected",
      complete: "Box Complete · Ready for Monday Delivery!",
      remaining: (n: number) =>
        `Add ${n} more ${n === 1 ? "plate" : "plates"} to complete your box`,
      checkoutCta: "Reserve Monday Delivery",
      deliveryNote: "Arlington & DFW Monday 4-hr window",
    },
    menuSection: {
      eyebrow: "This Week's 5-Plate Puerto Rican Menu",
      title: "Cooked Fresh. Rotated Weekly.",
      subtitle:
        "Tap any plate to see what's on it and the macros, then hit + to add it to your 5, 10 or 15-meal box. No artificial flavors, no preservatives — same as we'd cook at home.",
      filterAll: "All 5 Plates",
      filterBoricua: "Boricua Classics",
      filterProtein: "High Protein (40g+)",
      filterPasta: "Pasta Favorites",
      add: "Add to Box",
      inBox: "In Box",
      protein: "Protein",
      cal: "Cal",
      carbs: "Carbs",
      fat: "Fat",
      extrasTitle: "Also Available Every Week: Puerto Rican Soups & Custom Meal Prep",
      extrasBody:
        "Craving Mondongo, sopa de pollo or sopa de res? Need custom macros, a mid-week drop, or swaps for an allergy? Tell us what you need and Chef will make it work.",
      extrasSoupBtn: "Order Puerto Rican Soups",
      extrasCustomBtn: "Request Custom Meal Prep",
    },
    timeline: {
      eyebrow: "How The Week Works",
      title: "From Our Arlington Family Kitchen to Your Table",
      subtitle:
        "We started in 2024 in our family kitchen in Arlington, cooking the food we grew up on. What customers tell us most? \"This tastes like home.\"",
      steps: [
        {
          day: "MON – FRI 8 PM",
          title: "Order Your Weekly or Custom Box",
          desc: "Pick 5, 10, or 15 rotating plates—or request Puerto Rican soups (Mondongo, Chicken, Beef) and custom/mid-week meal prep. Zero subscriptions required.",
        },
        {
          day: "SATURDAY & SUNDAY",
          title: "Cooked Fresh From Scratch",
          desc: "Every dish is prepared fresh over the weekend with homemade sofrito and authentic Boricua seasoning—never artificial flavors or preservatives.",
        },
        {
          day: "MONDAY (4-HR WINDOW)",
          title: "Fresh Delivery Across Arlington & DFW",
          desc: "Delivered straight to your home or office during your selected Monday 4-hour delivery window (flat local delivery fee applies).",
        },
        {
          day: "MON – FRI",
          title: "Heat, Eat & Taste Home",
          desc: "Generous, hearty portions ready in minutes—bringing real homemade Boricua comfort to busy schedules, families, and teams.",
        },
      ],
    },
    catering: {
      eyebrow: "Catering & Office Lunches · Arlington & DFW",
      title: "Authentic Puerto Rican Catering for Offices, Clinics & Events",
      subtitle:
        "Feeding Arlington & DFW offices, medical clinics, auto dealerships, and family celebrations with generous trays of homemade Boricua classics made fresh with love.",
      cta: "Request Catering Quote",
      chatCta: "Start a Quote by Chat",
      packages: [
        {
          name: "Office, Clinic & Dealership Lunches",
          guests: "15 – 60 Guests",
          price: "Custom Per-Head",
          detail:
            "Individually packed or hot-tray Boricua lunch spreads—perfect for Arlington & DFW staff appreciation, clinics, and dealership sales days.",
        },
        {
          name: "Family & Celebration Catering Trays",
          guests: "20 – 150+ Guests",
          price: "Half & Full Trays",
          detail:
            "Arroz mamposteao or arroz con gandules, pechuga rellena, carne frita, mofongo bar, elbow salad & homemade Puerto Rican soups.",
        },
        {
          name: "Custom & Special Meal Prep Orders",
          guests: "Mid-Week or Custom Macros",
          price: "Tailored Menu",
          detail:
            "Need custom protein portions, allergy accommodations, or mid-week meal prep drops? We cook to your exact specs.",
        },
      ],
    },
    testimonials: {
      eyebrow: "This Tastes Like Home",
      title: "Real Boricua Flavor. Loved Across Arlington & DFW.",
      subtitle: "Founded in 2024 · Homemade with love, zero preservatives.",
      items: [
        {
          quote:
            "The arroz con gandules and carne guisada taste just like my abuela's!",
          author: "Carlos M.",
          role: "Weekly Meal Prep Customer · Arlington, TX",
          tag: "Verified Customer",
        },
        {
          quote:
            "Authentic, fresh, and flavorful! Generous portions and top-notch quality.",
          author: "Monica H.",
          role: "Repeat Meal Prep Customer · DFW",
          tag: "Verified Customer",
        },
        {
          quote:
            "Every meal tastes homemade, full of flavor, and made with love.",
          author: "Jessica C.",
          role: "Weekly Box Customer · Arlington, TX",
          tag: "Verified Customer",
        },
      ],
    },
    footer: {
      story:
        "A Puerto Rican family kitchen in Arlington, TX since 2024. We cook the way we were taught — real sofrito, no shortcuts, no preservatives — for busy people, families and offices across DFW.",
      cutoffReminder: "Weekly orders close Friday at 8:00 PM · Delivered fresh Monday across Arlington & DFW.",
      rights: "All rights reserved.",
    },
    chat: {
      triggerLabel: "Order Here",
      title: "The Chef By The Cooper",
      subtitle: "Ordering line · EN | ES",
      greeting:
        "¡Wepa! You've reached The Chef By The Cooper's kitchen in Arlington. What are we cooking for you?\n\n1. Weekly meal prep — 5, 10 or 15 plates, order by Friday 8 PM, delivered Monday\n2. Special order — soups, custom macros, mid-week, allergy swaps\n3. Catering — offices, clinics, dealerships, family parties\n\nTap one below or just tell me what you need.",
      placeholder: "Ask about the menu, soups, mofongo, delivery…",
      send: "Send",
      chips: [
        { label: "Weekly meal prep", intent: "weekly_prep" },
        { label: "Special order", intent: "special_order" },
        { label: "Catering", intent: "catering" },
        { label: "Puerto Rican soups", intent: "soups" },
        { label: "Monday delivery", intent: "delivery" },
      ] as { label: string; intent: ChatIntent }[],
    },
  },
  es: {
    brand: "The Chef By The Cooper",
    brandSub: "Meal Prep Puertorriqueño Auténtico y Catering · Arlington, TX y DFW",
    nav: {
      menu: "Menú Semanal",
      howItWorks: "Cómo Funciona",
      catering: "Catering",
      reviews: "Reseñas",
      orderNow: "Arma Tu Caja",
    },
    hero: {
      eyebrow: "Arlington, TX y DFW · Cierre de Pedidos Viernes 8:00 PM",
      headlineTop: "Meal Prep Puertorriqueño Auténtico,",
      headlineAccent: "Entregado Fresco.",
      subhead:
        "Cinco platos boricuas que cambian cada semana, hechos desde cero con nuestro propio sofrito. Ordena antes del viernes 8 PM, cocinamos todo el fin de semana y el lunes te llega a la puerta en Arlington y DFW. Sin contratos, sin suscripciones — comida que sabe a casa.",
      primaryCta: "Armar Mi Caja Semanal",
      secondaryCta: "Ordena por Chat",
      trustBadges: [
        "Sin Contratos ni Suscripciones",
        "Sabor Boricua Hecho en Casa",
        "Ventana de Entrega de 4h los Lunes",
      ],
      cutoffLabel: "Cierre de Pedidos: Viernes 8:00 PM",
      slotsNote: "Los cupos del lunes son limitados — solo cocinamos lo que podemos entregar fresco.",
    },
    boxPreview: {
      title: "Tu Caja Semanal Interactiva",
      subtitle: "Elige 5, 10 o 15 platos — sin contratos, entrega fresca el lunes.",
      autoFill: "Llenar los 5 Platos",
      clear: "Reiniciar",
      perMeal: "/plato",
      total: "Total Estimado",
      slotsFilled: "platos elegidos",
      complete: "¡Caja Completa · Lista para el Lunes!",
      remaining: (n: number) =>
        `Agrega ${n} ${n === 1 ? "plato más" : "platos más"} para completar tu caja`,
      checkoutCta: "Reservar Entrega del Lunes",
      deliveryNote: "Ventana de 4h los lunes en Arlington y DFW",
    },
    menuSection: {
      eyebrow: "Menú Semanal Puertorriqueño de 5 Platos",
      title: "Cocinado Fresco. Menú Nuevo Cada Semana.",
      subtitle:
        "Toca cualquier plato para ver qué lleva y sus macros, y dale + para agregarlo a tu caja de 5, 10 o 15. Sin sabores artificiales ni conservantes — como lo haríamos en casa.",
      filterAll: "Los 5 Platos",
      filterBoricua: "Clásicos Boricuas",
      filterProtein: "Alta Proteína (40g+)",
      filterPasta: "Pastas Favoritas",
      add: "Agregar",
      inBox: "En tu Caja",
      protein: "Proteína",
      cal: "Cal",
      carbs: "Carbs",
      fat: "Grasa",
      extrasTitle: "También Disponibles Cada Semana: Sopas Puertorriqueñas y Órdenes Especiales",
      extrasBody:
        "¿Antojo de mondongo, sopa de pollo o sopa de res? ¿Necesitas macros a la medida, entrega entre semana o cambios por alergias? Dinos qué necesitas y el Chef lo resuelve.",
      extrasSoupBtn: "Ordenar Sopas Boricuas",
      extrasCustomBtn: "Pedir Meal Prep Personalizado",
    },
    timeline: {
      eyebrow: "Cómo Funciona La Semana",
      title: "De Nuestra Cocina Familiar en Arlington a Tu Mesa",
      subtitle:
        "Empezamos en 2024 en la cocina de nuestra familia en Arlington, cocinando la comida con la que crecimos. ¿Lo que más nos dicen? \"Esto sabe a casa.\"",
      steps: [
        {
          day: "LUN – VIE 8 PM",
          title: "Ordena Tu Caja Semanal o Especial",
          desc: "Elige 5, 10 o 15 platos rotativos—o pide sopas puertorriqueñas (Mondongo, Pollo, Res) y meal prep personalizado. Sin suscripción obligatoria.",
        },
        {
          day: "SÁBADO Y DOMINGO",
          title: "Cocinado Fresco Desde Cero",
          desc: "Cada plato se prepara fresco el fin de semana con sofrito casero y sazón boricua auténtica—sin sabores artificiales ni conservantes.",
        },
        {
          day: "LUNES (VENTANA 4H)",
          title: "Entrega Fresca en Arlington y DFW",
          desc: "Entregamos directamente en tu hogar u oficina durante tu ventana de entrega de 4 horas elegida el lunes (aplica tarifa local de envío).",
        },
        {
          day: "LUN – VIE",
          title: "Calienta, Come y Siente el Sabor de Casa",
          desc: "Porciones generosas listas en minutos—llevando auténtico sazón boricua hecho en casa a personas ocupadas, familias y oficinas.",
        },
      ],
    },
    catering: {
      eyebrow: "Catering y Almuerzos de Oficina · Arlington y DFW",
      title: "Catering Puertorriqueño Auténtico para Oficinas, Clínicas y Eventos",
      subtitle:
        "Alimentamos oficinas, clínicas médicas, concesionarios de autos y celebraciones familiares en Arlington y DFW con bandejas generosas hechas en casa con amor.",
      cta: "Solicitar Cotización de Catering",
      chatCta: "Cotiza por Chat",
      packages: [
        {
          name: "Almuerzos para Oficinas, Clínicas y Concesionarios",
          guests: "15 – 60 Personas",
          price: "Cotización por Persona",
          detail:
            "Bandejas calientes o platos individuales boricuas—ideales para equipos de trabajo, clínicas y días de ventas en Arlington y DFW.",
        },
        {
          name: "Bandejas Familiares y Eventos Especiales",
          guests: "20 – 150+ Invitados",
          price: "Bandejas Medianas y Grandes",
          detail:
            "Arroz mamposteao o con gandules, pechuga rellena, carne frita, barra de mofongo, ensalada de coditos y sopas puertorriqueñas caseras.",
        },
        {
          name: "Órdenes de Meal Prep Personalizadas / Especiales",
          guests: "Mitad de Semana o Macros a Medida",
          price: "Menú a Tu Medida",
          detail:
            "¿Necesitas porciones específicas de proteína, ajustes por alergias o entregas entre semana? Cocinamos según tus especificaciones.",
        },
      ],
    },
    testimonials: {
      eyebrow: "Esto Sabe a Casa",
      title: "Sabor Boricua Real. Favorito en Arlington y DFW.",
      subtitle: "Fundado en 2024 · Hecho en casa con amor, sin conservantes.",
      items: [
        {
          quote:
            "¡El arroz con gandules y la carne guisada saben exactamente como los de mi abuela!",
          author: "Carlos M.",
          role: "Cliente de Meal Prep Semanal · Arlington, TX",
          tag: "Cliente Verificado",
        },
        {
          quote:
            "¡Auténtico, fresco y lleno de sabor! Porciones generosas y calidad de primera.",
          author: "Monica H.",
          role: "Clienta Frecuente · DFW",
          tag: "Clienta Verificada",
        },
        {
          quote:
            "Cada comida sabe a hecha en casa, llena de sabor y preparada con amor.",
          author: "Jessica C.",
          role: "Clienta de Caja Semanal · Arlington, TX",
          tag: "Clienta Verificada",
        },
      ],
    },
    footer: {
      story:
        "Una cocina familiar puertorriqueña en Arlington, TX desde 2024. Cocinamos como nos enseñaron — sofrito de verdad, sin atajos, sin conservantes — para gente ocupada, familias y oficinas en todo DFW.",
      cutoffReminder:
        "Pedidos semanales cierran el viernes a las 8:00 PM · Entrega fresca el lunes en Arlington y DFW.",
      rights: "Todos los derechos reservados.",
    },
    chat: {
      triggerLabel: "Ordena Aquí",
      title: "The Chef By The Cooper",
      subtitle: "Línea de pedidos · EN | ES",
      greeting:
        "¡Wepa! Llegaste a la cocina de The Chef By The Cooper en Arlington. ¿Qué te cocinamos?\n\n1. Meal prep semanal — 5, 10 o 15 platos, ordena antes del viernes 8 PM y te llega el lunes\n2. Orden especial — sopas, macros a la medida, entre semana, cambios por alergias\n3. Catering — oficinas, clínicas, concesionarios, fiestas familiares\n\nToca una opción o dime qué necesitas.",
      placeholder: "Pregunta por el menú, sopas, mofongo, entregas…",
      send: "Enviar",
      chips: [
        { label: "Meal prep semanal", intent: "weekly_prep" },
        { label: "Orden especial", intent: "special_order" },
        { label: "Catering", intent: "catering" },
        { label: "Sopas boricuas", intent: "soups" },
        { label: "Entrega del lunes", intent: "delivery" },
      ] as { label: string; intent: ChatIntent }[],
    },
  },
} as const;
