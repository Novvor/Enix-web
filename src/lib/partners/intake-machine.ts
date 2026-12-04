import {
  isValidProfessionalEmail,
  normalizeOptionalWebsite,
  type PartnerModality
} from "./schema.ts";

export type IntakeStepId =
  | "modality"
  | "identity"
  | "contact"
  | "specialization"
  | "capabilities"
  | "collaborationType"
  | "context"
  | "review"
  | "submitted";

export const INTAKE_STEP_ORDER: readonly IntakeStepId[] = [
  "modality",
  "identity",
  "contact",
  "specialization",
  "capabilities",
  "collaborationType",
  "context",
  "review",
  "submitted"
] as const;

export interface IntakeDraftState {
  step: IntakeStepId;
  modality: PartnerModality | "";
  contactName: string;
  company: string;
  country: string;
  email: string;
  phone: string;
  website: string;
  specialization: string;
  capabilities: string[];
  collaborationType: string;
  currentOpportunities: string;
  additionalNotes: string;
  consent: boolean;
  /** When the user clicks "Edit" from Review, return straight to Review after saving that step. */
  returnToReviewAfterEdit: boolean;
  referenceId: string | null;
}

export function createInitialIntakeState(initialModality?: PartnerModality): IntakeDraftState {
  return {
    step: initialModality ? "identity" : "modality",
    modality: initialModality || "",
    contactName: "",
    company: "",
    country: "",
    email: "",
    phone: "",
    website: "",
    specialization: "",
    capabilities: [],
    collaborationType: "",
    currentOpportunities: "",
    additionalNotes: "",
    consent: false,
    returnToReviewAfterEdit: false,
    referenceId: null
  };
}

export interface AdaptiveBranchConfig {
  specializationPrompt: { es: string; en: string };
  specializationOptions: { es: string[]; en: string[] };
  capabilitiesPrompt: { es: string; en: string };
  recommendedCapabilities: string[];
  collaborationPrompt: { es: string; en: string };
  collaborationOptions: { es: string[]; en: string[] };
  opportunitiesHint: { es: string; en: string };
}

export const MODALITY_BRANCH_CONFIG: Record<PartnerModality, AdaptiveBranchConfig> = {
  agency: {
    specializationPrompt: {
      es: "¿Cuál es la especialidad principal de tu agencia o estudio?",
      en: "What is your agency or studio's primary specialization?"
    },
    specializationOptions: {
      es: [
        "Agencia creativa y branding",
        "Estudio de diseño UI/UX",
        "Agencia de marketing y performance",
        "Consultora digital o de transformación",
        "Productora de experiencias digitales"
      ],
      en: [
        "Creative & branding agency",
        "UI/UX design studio",
        "Marketing & performance agency",
        "Digital transformation consultancy",
        "Digital experience studio"
      ]
    },
    capabilitiesPrompt: {
      es: "¿Qué capacidades técnicas te gustaría respaldar con ENIX bajo marca blanca?",
      en: "Which technical capabilities would you like to back with ENIX white-label engineering?"
    },
    recommendedCapabilities: [
      "ENIX Factory",
      "ENIX Experiences",
      "ENIX Growth",
      "Desarrollo personalizado",
      "Integraciones API y MCP",
      "NOVVOR Cloud Identity",
      "NOVVOR Messaging"
    ],
    collaborationPrompt: {
      es: "¿Cómo prefieres estructurar la colaboración con tu equipo?",
      en: "How do you prefer to structure collaboration with your team?"
    },
    collaborationOptions: {
      es: [
        "Ejecución marca blanca por proyecto",
        "Ingeniería bajo demanda para picos de trabajo",
        "Respaldo en Creative Dev / WebGL para pitchs",
        "Rescate técnico discreto de cuentas activas"
      ],
      en: [
        "Project-based white-label execution",
        "On-demand engineering for peak capacity",
        "Creative Dev / WebGL backing for pitches",
        "Discreet technical rescue for active accounts"
      ]
    },
    opportunitiesHint: {
      es: "Ej: Tenemos un pitch web + integraciones CRM para el próximo mes o buscamos validar un aliado técnico.",
      en: "E.g. We have an upcoming web + CRM integration pitch or want to vet an engineering partner."
    }
  },
  technology: {
    specializationPrompt: {
      es: "¿Qué tipo de tecnología, plataforma o infraestructura desarrolla tu empresa?",
      en: "What kind of technology, platform or infrastructure does your company build?"
    },
    specializationOptions: {
      es: [
        "Plataforma SaaS / software B2B",
        "ERP, CRM o sistema de gestión",
        "Infraestructura cloud, datos o seguridad",
        "IA, automatización o agentes",
        "Integrador de APIs y sistemas empresariales"
      ],
      en: [
        "B2B SaaS / software platform",
        "ERP, CRM or management system",
        "Cloud, data or security infrastructure",
        "AI, automation or agentic tooling",
        "API & enterprise systems integrator"
      ]
    },
    capabilitiesPrompt: {
      es: "¿Con qué tecnologías y capacidades del ecosistema ENIX / NOVVOR te interesa conectar?",
      en: "Which ENIX / NOVVOR ecosystem technologies and capabilities do you want to connect with?"
    },
    recommendedCapabilities: [
      "Integraciones API y MCP",
      "NOVVOR Cloud Identity",
      "ENIX Factory",
      "Desarrollo personalizado",
      "NOVVOR Messaging",
      "ORBIT Intelligence",
      "NOVVOR Workspace"
    ],
    collaborationPrompt: {
      es: "¿Qué formato de colaboración tecnológica buscas explorar?",
      en: "What type of technology collaboration are you looking to explore?"
    },
    collaborationOptions: {
      es: [
        "Integración técnica vía API o MCP",
        "Arquitectura e implementación conjunta para clientes",
        "Co-desarrollo de conectores o módulos complementarios",
        "Evaluación técnica de ecosistema NOVVOR / ORBIT"
      ],
      en: [
        "Technical integration via API or MCP",
        "Joint architecture and client implementation",
        "Co-development of connectors or complementary modules",
        "Technical evaluation of NOVVOR / ORBIT ecosystem"
      ]
    },
    opportunitiesHint: {
      es: "Ej: Queremos conectar nuestra API con portales a medida o explorar un piloto de integración MCP.",
      en: "E.g. We want to connect our API with custom portals or explore an MCP integration pilot."
    }
  },
  solution: {
    specializationPrompt: {
      es: "¿En qué sector o práctica de implementación empresarial se enfoca tu organización?",
      en: "Which industry or enterprise implementation practice does your organization focus on?"
    },
    specializationOptions: {
      es: [
        "Consultoría de procesos y operaciones",
        "Implementación de sistemas para industria y minería",
        "Soluciones para educación y capacitación",
        "Consultoría comercial y CRM",
        "Integración de plataformas empresariales"
      ],
      en: [
        "Operations & process consultancy",
        "Industrial & mining systems implementation",
        "Education & training solutions",
        "Commercial & CRM consultancy",
        "Enterprise platform integration"
      ]
    },
    capabilitiesPrompt: {
      es: "¿Qué soluciones o capacidades te interesa comercializar o implementar junto a ENIX?",
      en: "Which solutions or capabilities are you interested in positioning or implementing with ENIX?"
    },
    recommendedCapabilities: [
      "ENIX Factory",
      "Desarrollo personalizado",
      "Integraciones API y MCP",
      "ENIX Growth",
      "NOVVOR Cloud Identity",
      "VEGA Business Suite",
      "NOVVOR Workspace",
      "ORBIT Intelligence",
      "NOVVOR Messaging"
    ],
    collaborationPrompt: {
      es: "¿Cómo imaginas trabajar las oportunidades empresariales junto a ENIX?",
      en: "How do you envision working enterprise opportunities together with ENIX?"
    },
    collaborationOptions: {
      es: [
        "Implementación conjunta (consultoría + ingeniería ENIX)",
        "Comercialización acompañada con respaldo técnico senior",
        "Personalización e integración en clientes corporativos",
        "Exploración de alianzas recurrentes por vertical"
      ],
      en: [
        "Joint implementation (consultancy + ENIX engineering)",
        "Co-selling backed by senior technical architecture",
        "Customization & integration for enterprise clients",
        "Exploring recurring vertical partnerships"
      ]
    },
    opportunitiesHint: {
      es: "Ej: Trabajamos con empresas medianas que necesitan portales operativos, CRM e integraciones a medida.",
      en: "E.g. We advise mid-market companies needing operational portals, CRM and custom integrations."
    }
  },
  referral: {
    specializationPrompt: {
      es: "¿Desde qué rol o red profesional identificas oportunidades comerciales?",
      en: "From which role or professional network do you identify commercial opportunities?"
    },
    specializationOptions: {
      es: [
        "Consultor independiente / Fractional C-level",
        "Director comercial o desarrollo de negocios",
        "Asesor de empresas o director de proyectos",
        "Fundador / red de emprendedores y empresas",
        "Especialista de marketing o producto"
      ],
      en: [
        "Independent consultant / Fractional C-level",
        "Business development / commercial advisor",
        "Project advisor or management consultant",
        "Founder / business network",
        "Marketing or product specialist"
      ]
    },
    capabilitiesPrompt: {
      es: "¿Qué tipo de necesidades suelen surgir en tu red de contactos?",
      en: "Which kinds of needs typically arise in your network?"
    },
    recommendedCapabilities: [
      "ENIX Factory",
      "ENIX Experiences",
      "ENIX Growth",
      "Desarrollo personalizado",
      "Integraciones API y MCP",
      "VEGA Business Suite"
    ],
    collaborationPrompt: {
      es: "¿Cómo prefieres canalizar una oportunidad cuando surge?",
      en: "How do you prefer to introduce an opportunity when it arises?"
    },
    collaborationOptions: {
      es: [
        "Presentación directa al equipo de ENIX",
        "Reunión conjunta de calificación inicial",
        "Derivación recurrente según condiciones acordadas",
        "Acompañamiento consultivo mientras ENIX ejecuta"
      ],
      en: [
        "Direct warm introduction to the ENIX team",
        "Joint initial qualification call",
        "Recurring referrals under individually agreed terms",
        "Advisory involvement while ENIX executes"
      ]
    },
    opportunitiesHint: {
      es: "Ej: Conozco empresas buscando renovar su plataforma web, desarrollar software a medida o ordenar su adquisición.",
      en: "E.g. I know companies looking to modernize their web platform, build custom software or fix acquisition."
    }
  }
};

export function getStepProgressPercent(step: IntakeStepId): number {
  const idx = INTAKE_STEP_ORDER.indexOf(step);
  if (idx < 0) return 0;
  if (step === "submitted") return 100;
  // 8 interactive steps before submitted (indices 0..7)
  return Math.round(((idx + 1) / (INTAKE_STEP_ORDER.length - 1)) * 100);
}

export function validateCurrentStep(
  state: IntakeDraftState,
  lang: "es" | "en"
): string | null {
  switch (state.step) {
    case "modality":
      if (!state.modality) {
        return lang === "en"
          ? "Please choose a collaboration modality to continue."
          : "Selecciona una modalidad de colaboración para continuar.";
      }
      return null;
    case "identity":
      if (state.contactName.trim().length < 2) {
        return lang === "en"
          ? "Please enter the contact person's name."
          : "Ingresa el nombre de la persona de contacto.";
      }
      if (state.company.trim().length < 2) {
        return lang === "en"
          ? "Please enter your company, agency or practice name."
          : "Ingresa el nombre de tu empresa, agencia o práctica profesional.";
      }
      if (state.country.trim().length < 2) {
        return lang === "en"
          ? "Please enter your primary country of operation."
          : "Indica el país principal desde donde operas.";
      }
      return null;
    case "contact": {
      if (!isValidProfessionalEmail(state.email.trim())) {
        return lang === "en"
          ? "Please enter a valid professional email address."
          : "Ingresa un correo profesional válido.";
      }
      const webCheck = normalizeOptionalWebsite(state.website);
      if (!webCheck.valid) {
        return lang === "en"
          ? "Please enter a valid website URL or leave it blank."
          : "Ingresa un sitio web válido (ej. empresa.com) o déjalo vacío.";
      }
      return null;
    }
    case "specialization":
      if (state.specialization.trim().length < 2) {
        return lang === "en"
          ? "Select or enter your main specialization."
          : "Selecciona o escribe tu especialización principal.";
      }
      return null;
    case "capabilities":
      if (state.capabilities.length === 0) {
        return lang === "en"
          ? "Select at least one capability or technology of interest."
          : "Selecciona al menos una capacidad o tecnología de interés.";
      }
      return null;
    case "collaborationType":
      if (state.collaborationType.trim().length < 2) {
        return lang === "en"
          ? "Select or describe the collaboration model you are looking for."
          : "Selecciona o describe el tipo de colaboración que buscas.";
      }
      return null;
    case "context":
      return null;
    case "review":
      if (!state.consent) {
        return lang === "en"
          ? "Please confirm consent so ENIX can review your application."
          : "Confirma el consentimiento para que ENIX pueda evaluar tu solicitud.";
      }
      return null;
    case "submitted":
      return null;
  }
}

export function advanceIntakeStep(state: IntakeDraftState): IntakeDraftState {
  if (state.returnToReviewAfterEdit && state.step !== "review" && state.step !== "submitted") {
    return { ...state, step: "review", returnToReviewAfterEdit: false };
  }
  const idx = INTAKE_STEP_ORDER.indexOf(state.step);
  if (idx < 0 || idx >= INTAKE_STEP_ORDER.length - 1) return state;
  return { ...state, step: INTAKE_STEP_ORDER[idx + 1] };
}

export function retreatIntakeStep(state: IntakeDraftState): IntakeDraftState {
  if (state.returnToReviewAfterEdit) {
    return { ...state, step: "review", returnToReviewAfterEdit: false };
  }
  const idx = INTAKE_STEP_ORDER.indexOf(state.step);
  if (idx <= 0 || state.step === "submitted") return state;
  return { ...state, step: INTAKE_STEP_ORDER[idx - 1] };
}

export function jumpToEditStep(state: IntakeDraftState, target: IntakeStepId): IntakeDraftState {
  if (state.step === "submitted" || target === "submitted") return state;
  return {
    ...state,
    step: target,
    returnToReviewAfterEdit: state.step === "review" && target !== "review"
  };
}
