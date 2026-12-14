export type Locale = "en" | "es";

export type BoxTierSize = 5 | 10 | 15;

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
  tags: ("high-protein" | "gluten-free" | "dairy-free" | "plant-based" | "chef-pick")[];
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

export const BOX_TIERS: BoxTier[] = [
  {
    size: 5,
    pricePerMeal: 14.8,
    savingsPercent: 0,
    freeDelivery: false,
    en: {
      label: "5-Meal Box",
      tagline: "Weekday Lunch Edit",
      perk: "Fresh Sunday delivery",
    },
    es: {
      label: "Caja de 5",
      tagline: "Almuerzos de la Semana",
      perk: "Entrega fresca el domingo",
    },
  },
  {
    size: 10,
    pricePerMeal: 13.5,
    savingsPercent: 9,
    freeDelivery: true,
    popular: true,
    en: {
      label: "10-Meal Box",
      tagline: "Most Popular · Couples & Pros",
      perk: "Save 9% + Free delivery",
    },
    es: {
      label: "Caja de 10",
      tagline: "Más Popular · Parejas y Pro",
      perk: "Ahorra 9% + Envío gratis",
    },
  },
  {
    size: 15,
    pricePerMeal: 12.4,
    savingsPercent: 16,
    freeDelivery: true,
    en: {
      label: "15-Meal Box",
      tagline: "Full Week · Best Value",
      perk: "Save 16% + Priority Sunday drop",
    },
    es: {
      label: "Caja de 15",
      tagline: "Semana Completa · Mejor Valor",
      perk: "Ahorra 16% + Entrega prioritaria",
    },
  },
];

export const WEEKLY_MENU: MenuPlate[] = [
  {
    id: "carne-asada",
    slotColor: "#C84B31",
    image: "/images/menu/plate-1-carne-asada.jpg",
    price: 15.5,
    calories: 560,
    protein: 48,
    carbs: 42,
    fat: 21,
    spicyLevel: 1,
    tags: ["high-protein", "gluten-free", "dairy-free", "chef-pick"],
    en: {
      name: "Wood-Fired Citrus Carne Asada",
      subtitle: "Cilantro-lime tri-color quinoa & charred poblano corn",
      description:
        "Prime flank steak marinated 18 hours in sour orange, garlic, and toasted cumin, seared over live oak embers and finished with bright herb chimichurri.",
      badge: "Chef's #1 Pick",
      reheat: "2.5 min",
    },
    es: {
      name: "Carne Asada al Carbón y Cítricos",
      subtitle: "Quinoa tricolor cilantro-limón y elote poblano tatemado",
      description:
        "Arrachera marinada 18 horas en naranja agria, ajo y comino tostado, sellada sobre brasas de roble y terminada con chimichurri fresco de hierbas.",
      badge: "Favorito del Chef",
      reheat: "2.5 min",
    },
  },
  {
    id: "achiote-pollo",
    slotColor: "#D96B27",
    image: "/images/menu/plate-2-achiote-pollo.jpg",
    price: 14.5,
    calories: 510,
    protein: 46,
    carbs: 44,
    fat: 15,
    spicyLevel: 1,
    tags: ["high-protein", "gluten-free", "dairy-free"],
    en: {
      name: "Achiote Fire-Roasted Chicken",
      subtitle: "Velvety sweet plantain mash & charred broccolini",
      description:
        "Pasture-raised chicken breast rubbed in Yucatán annatto paste and bitter orange, paired with silky maduro purée and golden saffron-citrus jus.",
      badge: "46g Lean Protein",
      reheat: "2.5 min",
    },
    es: {
      name: "Pollo Rostizado al Achiote",
      subtitle: "Puré cremoso de plátano maduro y broccolini tatemado",
      description:
        "Pechuga orgánica adobada en pasta de achiote yucateco y naranja agria, acompañada de puré sedoso de plátano maduro y jugo dorado de azafrán.",
      badge: "46g Proteína Magra",
      reheat: "2.5 min",
    },
  },
  {
    id: "guajillo-salmon",
    slotColor: "#E5A93C",
    image: "/images/menu/plate-3-guajillo-salmon.jpg",
    price: 16.5,
    calories: 540,
    protein: 42,
    carbs: 36,
    fat: 24,
    spicyLevel: 1,
    tags: ["high-protein", "dairy-free", "chef-pick"],
    en: {
      name: "Guajillo-Honey Glazed Salmon",
      subtitle: "Herbed farro, blistered heirloom tomatoes & asparagus",
      description:
        "Sustainably sourced Atlantic salmon lacquered with smoked guajillo chile and wildflower honey, served with toasted pepitas and charred lime.",
      badge: "Omega-3 Rich",
      reheat: "2 min",
    },
    es: {
      name: "Salmón Glaseado en Guajillo y Miel",
      subtitle: "Farro a las hierbas, tomates cherry tatemados y espárragos",
      description:
        "Salmón del Atlántico sellado con glaseado de chile guajillo ahumado y miel silvestre, coronado con pepitas tostadas y limón asado.",
      badge: "Rico en Omega-3",
      reheat: "2 min",
    },
  },
  {
    id: "birria-shortrib",
    slotColor: "#8C2F1E",
    image: "/images/menu/plate-4-birria-shortrib.jpg",
    price: 16.5,
    calories: 610,
    protein: 44,
    carbs: 38,
    fat: 29,
    spicyLevel: 2,
    tags: ["high-protein", "gluten-free"],
    en: {
      name: "12-Hour Espresso-Chile Short Rib",
      subtitle: "Golden saffron-parmesan polenta & charred baby zucchini",
      description:
        "Fork-tender beef short rib slow-braised overnight in espresso roast, roasted ancho chiles, and cinnamon bark, finished with crispy shallots.",
      badge: "Slow-Braised 12h",
      reheat: "3 min",
    },
    es: {
      name: "Costilla Braseada 12h Espresso-Chile",
      subtitle: "Polenta dorada de azafrán-parmesano y calabacín asado",
      description:
        "Costilla de res cocida lentamente durante 12 horas en espresso tostado, chile ancho y canela, terminada con chalotas crujientes.",
      badge: "Braseado 12h",
      reheat: "3 min",
    },
  },
  {
    id: "calabaza-mole",
    slotColor: "#5C6B47",
    image: "/images/menu/plate-5-calabaza-mole.jpg",
    price: 13.8,
    calories: 480,
    protein: 24,
    carbs: 58,
    fat: 17,
    spicyLevel: 1,
    tags: ["plant-based", "gluten-free", "dairy-free"],
    en: {
      name: "Roasted Calabaza & Cacao Mole Bowl",
      subtitle: "Smoky heirloom black beans, jasmine rice & toasted pepitas",
      description:
        "Caramelized honeynut squash drizzled with our 22-ingredient Oaxacan cacao-chile mole, whipped cashew crema, and ruby pomegranate jewels.",
      badge: "100% Plant-Based",
      reheat: "2.5 min",
    },
    es: {
      name: "Bowl de Calabaza Rostizada y Mole",
      subtitle: "Frijoles negros ahumados, arroz jazmín y pepitas tostadas",
      description:
        "Calabaza caramelizada bañada en nuestro mole oaxaqueño de cacao y 22 especias, crema batida de nuez de la India y granada fresca.",
      badge: "100% Plant-Based",
      reheat: "2.5 min",
    },
  },
];

export const COPY = {
  en: {
    brand: "BRASA & MESA",
    brandSub: "Small-Batch Culinary Meal Prep",
    nav: {
      menu: "Weekly Menu",
      howItWorks: "How It Works",
      catering: "Catering",
      reviews: "Reviews",
      orderNow: "Build Your Box",
    },
    hero: {
      eyebrow: "Menu Drop #50 · Accepting Orders Until Friday 8 PM",
      headlineTop: "Wood-Fired Chef Plates,",
      headlineAccent: "Ready in 3 Minutes.",
      subhead:
        "Five rotating small-batch dishes seared over live fire every Saturday, chilled immediately, and delivered to your doorstep Sunday evening. Never frozen. Zero seed oils.",
      primaryCta: "Build My Weekly Box",
      secondaryCta: "Ask the AI Chef",
      trustBadges: [
        "100% Seed-Oil Free",
        "42–48g Protein / Plate",
        "Chilled Sunday Delivery",
      ],
      cutoffLabel: "Friday 8:00 PM Order Cutoff",
      slotsNote: "84% of this week's kitchen batch claimed",
    },
    boxPreview: {
      title: "Your Interactive Meal Box",
      subtitle: "Click any tier or add plates below — watch your box fill live.",
      autoFill: "Auto-Fill Chef's 5",
      clear: "Reset",
      perMeal: "/plate",
      total: "Est. Box Total",
      slotsFilled: "plates selected",
      complete: "Box Complete · Ready for Sunday Drop!",
      remaining: (n: number) => `Add ${n} more ${n === 1 ? "plate" : "plates"} to lock your tier`,
      checkoutCta: "Reserve Sunday Delivery",
      freeShip: "Free Insulated Delivery Unlocked",
    },
    menuSection: {
      eyebrow: "This Week's 5-Plate Lineup",
      title: "Crafted Fresh. Rotated Weekly.",
      subtitle:
        "Move your cursor across any plate to inspect macros in 3D, or tap + to drop plates straight into your 5, 10, or 15-meal box.",
      filterAll: "All 5 Plates",
      filterProtein: "High Protein (40g+)",
      filterGF: "Gluten-Free",
      filterPlant: "Plant-Based",
      add: "Add to Box",
      inBox: "In Box",
      protein: "Protein",
      cal: "Cal",
      carbs: "Carbs",
      fat: "Fat",
    },
    timeline: {
      eyebrow: "How The Week Works",
      title: "From Live Fire to Your Table in Four Steps",
      subtitle:
        "No subscriptions required unless you want one. Order by Friday night and reclaim 8+ hours of cooking and cleanup.",
      steps: [
        {
          day: "MON – FRI 8 PM",
          title: "Pick Your 5, 10, or 15 Plates",
          desc: "Mix and match our 5 rotating seasonal plates or let our bilingual AI Chef build a macro-matched box in 15 seconds.",
        },
        {
          day: "SATURDAY DAWN",
          title: "Market Sourcing & Live-Fire Prep",
          desc: "Our culinary team sources peak produce, marinates proteins, and cooks everything in small batches using avocado & olive oils only.",
        },
        {
          day: "SUNDAY 4–8 PM",
          title: "Chilled Insulated Doorstep Drop",
          desc: "Sealed fresh (never frozen) in compostable chef trays with live SMS tracking straight to your home or condo lobby.",
        },
        {
          day: "MON – FRI",
          title: "Heat in 3 Minutes & Savor",
          desc: "Restaurant-caliber seared crust, glossy sauces, and crisp greens—ready faster than opening a delivery app.",
        },
      ],
    },
    catering: {
      eyebrow: "Private Dining & Executive Catering",
      title: "Bring the Brasa Table to Your Team or Celebration",
      subtitle:
        "From 15-person studio lunches and leadership offsites to 150-guest candlelit family-style dinners. Delivered hot in heirloom stoneware or sleek chafing setups.",
      cta: "Request Custom Tasting Menu",
      chatCta: "Quote Instantly via AI Concierge",
      packages: [
        {
          name: "Executive Lunch Bar",
          guests: "15 – 60 Guests",
          price: "From $22 / guest",
          detail: "2 wood-fired proteins, 2 seasonal grains/sides, house salsas & agua fresca.",
        },
        {
          name: "Family-Style Hearth Feast",
          guests: "20 – 120 Guests",
          price: "From $38 / guest",
          detail: "3 signature platters, artisan starters, roasted vegetables & warm churro bread pudding.",
        },
        {
          name: "Full-Service Chef Table",
          guests: "12 – 40 Guests",
          price: "Custom Proposal",
          detail: "On-site finishing chef, bilingual hospitality staff & curated wine/mocktail pairings.",
        },
      ],
    },
    testimonials: {
      eyebrow: "Loved Across The City",
      title: "Real Plates. Zero Meal-Prep Fatigue.",
      subtitle: "4.94★ average across 1,400+ weekly boxes delivered.",
      items: [
        {
          quote:
            "I've tried every national meal delivery brand and they all taste steamed and sad. The espresso short rib and carne asada from Brasa & Mesa legitimately taste like a $34 restaurant entree.",
          author: "Camila R.",
          role: "Creative Director · 10-Meal Weekly Regular",
          tag: "Verified 18-Week Customer",
        },
        {
          quote:
            "We ordered a 15-meal box after seeing an Instagram reel and canceled all our weekday UberEats. Saved over $180 the first week and hit my 150g daily protein goal effortlessly.",
          author: "Marcus T.",
          role: "Founder & Marathoner · 15-Meal Box",
          tag: "Verified 11-Week Customer",
        },
        {
          quote:
            "Their bilingual team catered our 45-person architectural studio launch—every single person asked for the chef's card. The guajillo salmon disappeared in twelve minutes flat.",
          author: "Sofía & Daniel M.",
          role: "Studio Partners · Catering + Weekly Box",
          tag: "Verified Catering Client",
        },
      ],
    },
    footer: {
      tagline: "Small-batch wood-fired weekly meal prep & modern Latin-inspired catering.",
      cutoffReminder: "Orders close every Friday at 8:00 PM sharp.",
      rights: "All rights reserved.",
    },
    chat: {
      triggerLabel: "AI Chef",
      title: "Brasa AI Chef Concierge",
      subtitle: "Bilingual EN | ES · Instant Box Builder",
      greeting:
        "¡Hola! I'm your Brasa & Mesa AI Chef. Tell me your goals (protein, spice, dietary needs, or catering headcount) and I'll curate your box right here.",
      placeholder: "Ask about macros, allergens, delivery, or say 'build my 5-meal box'...",
      send: "Send",
      chips: [
        "Build my 5-meal box",
        "High-protein picks (45g+)",
        "Gluten-free & Dairy-free",
        "Catering for 25 guests",
        "When is delivery?",
      ],
    },
  },
  es: {
    brand: "BRASA & MESA",
    brandSub: "Cocina Semanal de Autor en Pequeños Lotes",
    nav: {
      menu: "Menú Semanal",
      howItWorks: "Cómo Funciona",
      catering: "Catering",
      reviews: "Reseñas",
      orderNow: "Arma Tu Caja",
    },
    hero: {
      eyebrow: "Menú #50 · Pedidos Abiertos Hasta el Viernes 8 PM",
      headlineTop: "Platos de Chef a la Brasa,",
      headlineAccent: "Listos en 3 Minutos.",
      subhead:
        "Cinco platos rotativos cocinados a fuego vivo cada sábado, enfriados al instante y entregados en tu puerta el domingo por la tarde. Nunca congelados. Cero aceites refinados.",
      primaryCta: "Armar Mi Caja Semanal",
      secondaryCta: "Hablar con el Chef IA",
      trustBadges: [
        "100% Sin Aceites de Semilla",
        "42–48g Proteína / Plato",
        "Entrega Fría el Domingo",
      ],
      cutoffLabel: "Cierre de Pedidos: Viernes 8:00 PM",
      slotsNote: "84% del lote semanal de cocina ya reservado",
    },
    boxPreview: {
      title: "Tu Caja Semanal Interactiva",
      subtitle: "Elige tu tamaño o agrega platos abajo — mira tu caja llenarse en vivo.",
      autoFill: "Llenar 5 del Chef",
      clear: "Reiniciar",
      perMeal: "/plato",
      total: "Total Estimado",
      slotsFilled: "platos elegidos",
      complete: "¡Caja Completa · Lista para el Domingo!",
      remaining: (n: number) => `Agrega ${n} ${n === 1 ? "plato más" : "platos más"} para completar tu caja`,
      checkoutCta: "Reservar Entrega del Domingo",
      freeShip: "Envío Refrigerado Gratis Activado",
    },
    menuSection: {
      eyebrow: "Los 5 Platos de Esta Semana",
      title: "Cocina Fresca. Menú Nuevo Cada Semana.",
      subtitle:
        "Desliza el cursor sobre cada plato para explorar macros en 3D o toca + para agregarlo a tu caja de 5, 10 o 15 comidas.",
      filterAll: "Los 5 Platos",
      filterProtein: "Alta Proteína (40g+)",
      filterGF: "Sin Gluten",
      filterPlant: "Plant-Based",
      add: "Agregar",
      inBox: "En tu Caja",
      protein: "Proteína",
      cal: "Cal",
      carbs: "Carbs",
      fat: "Grasa",
    },
    timeline: {
      eyebrow: "Cómo Funciona La Semana",
      title: "De Las Brasas a Tu Mesa en Cuatro Pasos",
      subtitle:
        "Sin suscripción obligatoria. Ordena antes del viernes por la noche y recupera más de 8 horas de cocina y limpieza.",
      steps: [
        {
          day: "LUN – VIE 8 PM",
          title: "Elige 5, 10 o 15 Platos",
          desc: "Combina nuestros 5 platos de temporada o deja que nuestro Chef IA bilingüe arme tu caja según tus macros en 15 segundos.",
        },
        {
          day: "SÁBADO AL ALBA",
          title: "Mercado Fresco y Fuego Vivo",
          desc: "Nuestro equipo cocina en pequeños lotes con ingredientes locales y únicamente aceite de aguacate y oliva extra virgen.",
        },
        {
          day: "DOMINGO 4–8 PM",
          title: "Entrega Refrigerada a Tu Puerta",
          desc: "Sellado en fresco (nunca congelado) en envases compostables con rastreo SMS en vivo hasta tu hogar.",
        },
        {
          day: "LUN – VIE",
          title: "Calienta en 3 Minutos y Disfruta",
          desc: "Sellado de restaurante, salsas brillantes y vegetales al punto—más rápido que pedir por aplicación.",
        },
      ],
    },
    catering: {
      eyebrow: "Eventos Privados y Catering Ejecutivo",
      title: "Lleva la Mesa Brasa a Tu Equipo o Celebración",
      subtitle:
        "Desde almuerzos ejecutivos de 15 personas hasta cenas familiares de 150 invitados a la luz de las velas. Servicio impecable y bilingüe.",
      cta: "Solicitar Menú de Degustación",
      chatCta: "Cotizar al Instante con Chef IA",
      packages: [
        {
          name: "Barra Ejecutiva de Almuerzo",
          guests: "15 – 60 Invitados",
          price: "Desde $22 / persona",
          detail: "2 proteínas a la brasa, 2 guarniciones de temporada, salsas de la casa y agua fresca.",
        },
        {
          name: "Banquete Familiar a la Brasa",
          guests: "20 – 120 Invitados",
          price: "Desde $38 / persona",
          detail: "3 platos insignia, entradas artesanales, vegetales rostizados y postre tibio.",
        },
        {
          name: "Mesa de Chef Servicio Completo",
          guests: "12 – 40 Invitados",
          price: "Propuesta a Medida",
          detail: "Chef en sitio, hospitalidad bilingüe y maridaje curado de vinos o mocktails.",
        },
      ],
    },
    testimonials: {
      eyebrow: "Reseñas Reales",
      title: "Sabor de Restaurante. Cero Fatiga de Meal-Prep.",
      subtitle: "4.94★ promedio en más de 1,400 cajas semanales entregadas.",
      items: [
        {
          quote:
            "Probé todas las marcas nacionales y todo sabía a comida al vapor. La costilla al espresso y la carne asada de Brasa & Mesa saben realmente a restaurante de autor.",
          author: "Camila R.",
          role: "Directora Creativa · Caja Semanal de 10",
          tag: "Clienta Verificada · 18 Semanas",
        },
        {
          quote:
            "Pedimos la caja de 15 tras ver un reel en Instagram y dejamos de pedir delivery entre semana. Ahorramos más de $180 la primera semana y cumplo mis 150g de proteína diarios.",
          author: "Marcus T.",
          role: "Fundador y Maratonista · Caja de 15",
          tag: "Cliente Verificado · 11 Semanas",
        },
        {
          quote:
            "Su equipo bilingüe hizo el catering para 45 personas en nuestro estudio de arquitectura—todos pidieron el contacto del chef. El salmón al guajillo voló en doce minutos.",
          author: "Sofía y Daniel M.",
          role: "Socios de Estudio · Catering + Caja Semanal",
          tag: "Clientes de Catering Verificados",
        },
      ],
    },
    footer: {
      tagline: "Cocina semanal a la brasa en pequeños lotes y catering latino contemporáneo.",
      cutoffReminder: "Pedidos cierran cada viernes a las 8:00 PM en punto.",
      rights: "Todos los derechos reservados.",
    },
    chat: {
      triggerLabel: "Chef IA",
      title: "Brasa Chef IA Concierge",
      subtitle: "Bilingüe EN | ES · Armador Instantáneo",
      greeting:
        "¡Hola! Soy tu Chef IA de Brasa & Mesa. Cuéntame tus metas (proteína, picante, dieta o número de invitados para catering) y armo tu caja aquí mismo.",
      placeholder: "Pregunta por macros, alérgenos, entregas o escribe 'arma mi caja de 5'...",
      send: "Enviar",
      chips: [
        "Arma mi caja de 5 platos",
        "Alta proteína (45g+)",
        "Sin gluten / Sin lácteos",
        "Catering para 25 personas",
        "¿Cuándo entregan?",
      ],
    },
  },
} as const;
