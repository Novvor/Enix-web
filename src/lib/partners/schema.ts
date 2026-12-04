export type PartnerModality = "agency" | "technology" | "solution" | "referral";

export type EcosystemStatus = "available" | "implementation" | "in_development";

export interface PartnerApplication {
  recordType: "partner_application";
  modality: PartnerModality;
  contactName: string;
  company: string;
  email: string;
  phone?: string;
  website?: string;
  country: string;
  specialization: string;
  capabilities: string[];
  collaborationType: string;
  currentOpportunities?: string;
  additionalNotes?: string;
  consent: boolean;
  sourcePage: string;
  lang: "es" | "en";
}

export interface PartnerApplicationInput {
  modality?: unknown;
  contactName?: unknown;
  company?: unknown;
  email?: unknown;
  phone?: unknown;
  website?: unknown;
  country?: unknown;
  specialization?: unknown;
  capabilities?: unknown;
  collaborationType?: unknown;
  currentOpportunities?: unknown;
  additionalNotes?: unknown;
  consent?: unknown;
  sourcePage?: unknown;
  lang?: unknown;
  honeypot?: unknown;
  idempotencyKey?: unknown;
}

export interface PartnerValidationResult {
  ok: boolean;
  data?: PartnerApplication;
  errorCode?:
    | "spam_detected"
    | "invalid_modality"
    | "invalid_name"
    | "invalid_company"
    | "invalid_email"
    | "invalid_website"
    | "invalid_country"
    | "invalid_specialization"
    | "invalid_capabilities"
    | "invalid_collaboration_type"
    | "missing_consent";
  errorMessage?: string;
}

export const PARTNER_MODALITIES: readonly PartnerModality[] = [
  "agency",
  "technology",
  "solution",
  "referral"
] as const;

export function sanitizeField(value: unknown, maxLen = 500): string {
  return String(value ?? "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

export function isValidProfessionalEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function normalizeOptionalWebsite(raw: string): { valid: boolean; value?: string } {
  const clean = raw.trim();
  if (!clean) return { valid: true, value: undefined };
  const candidate = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
      !parsed.hostname.includes(".")
    ) {
      return { valid: false };
    }
    return { valid: true, value: parsed.toString().slice(0, 220) };
  } catch {
    return { valid: false };
  }
}

export function validatePartnerApplication(input: PartnerApplicationInput): PartnerValidationResult {
  if (sanitizeField(input.honeypot, 100)) {
    return {
      ok: false,
      errorCode: "spam_detected",
      errorMessage: "No pudimos procesar la solicitud."
    };
  }

  const modalityRaw = sanitizeField(input.modality, 40).toLowerCase() as PartnerModality;
  if (!PARTNER_MODALITIES.includes(modalityRaw)) {
    return {
      ok: false,
      errorCode: "invalid_modality",
      errorMessage: "Selecciona una modalidad de colaboración válida."
    };
  }

  const contactName = sanitizeField(input.contactName, 140);
  if (contactName.length < 2) {
    return {
      ok: false,
      errorCode: "invalid_name",
      errorMessage: "Ingresa el nombre de la persona de contacto."
    };
  }

  const company = sanitizeField(input.company, 140);
  if (company.length < 2) {
    return {
      ok: false,
      errorCode: "invalid_company",
      errorMessage: "Ingresa el nombre de tu empresa, agencia o práctica profesional."
    };
  }

  const email = sanitizeField(input.email, 180).toLowerCase();
  if (!email || !isValidProfessionalEmail(email)) {
    return {
      ok: false,
      errorCode: "invalid_email",
      errorMessage: "Ingresa un correo profesional válido."
    };
  }

  const phone = sanitizeField(input.phone, 50) || undefined;
  const rawWebsite = sanitizeField(input.website, 220);
  const websiteCheck = normalizeOptionalWebsite(rawWebsite);
  if (!websiteCheck.valid) {
    return {
      ok: false,
      errorCode: "invalid_website",
      errorMessage: "Ingresa un sitio web válido o déjalo vacío."
    };
  }

  const country = sanitizeField(input.country, 80);
  if (country.length < 2) {
    return {
      ok: false,
      errorCode: "invalid_country",
      errorMessage: "Indica el país principal desde donde operas."
    };
  }

  const specialization = sanitizeField(input.specialization, 180);
  if (specialization.length < 2) {
    return {
      ok: false,
      errorCode: "invalid_specialization",
      errorMessage: "Indica tu especialización principal."
    };
  }

  const capabilities = Array.isArray(input.capabilities)
    ? Array.from(
        new Set(
          input.capabilities
            .map((item) => sanitizeField(item, 100))
            .filter(Boolean)
            .slice(0, 12)
        )
      )
    : [];
  if (capabilities.length === 0) {
    return {
      ok: false,
      errorCode: "invalid_capabilities",
      errorMessage: "Selecciona al menos una capacidad o tecnología de interés."
    };
  }

  const collaborationType = sanitizeField(input.collaborationType, 180);
  if (collaborationType.length < 2) {
    return {
      ok: false,
      errorCode: "invalid_collaboration_type",
      errorMessage: "Indica el tipo de colaboración que buscas."
    };
  }

  if (input.consent !== true) {
    return {
      ok: false,
      errorCode: "missing_consent",
      errorMessage: "Debes confirmar tu consentimiento para evaluar esta solicitud."
    };
  }

  const currentOpportunities = sanitizeField(input.currentOpportunities, 1200) || undefined;
  const additionalNotes = sanitizeField(input.additionalNotes, 1200) || undefined;
  const sourcePage = sanitizeField(input.sourcePage, 120) || "/partners/";
  const lang = input.lang === "en" ? "en" : "es";

  return {
    ok: true,
    data: {
      recordType: "partner_application",
      modality: modalityRaw,
      contactName,
      company,
      email,
      phone,
      website: websiteCheck.value,
      country,
      specialization,
      capabilities,
      collaborationType,
      currentOpportunities,
      additionalNotes,
      consent: true,
      sourcePage,
      lang
    }
  };
}

export interface EcosystemItem {
  id: string;
  name: string;
  status: EcosystemStatus;
  modalities: PartnerModality[];
  summary: { es: string; en: string };
  partnerRole: { es: string; en: string };
}

export const PARTNER_ECOSYSTEM_ITEMS: EcosystemItem[] = [
  {
    id: "novvor-cloud-identity",
    name: "NOVVOR Cloud Identity",
    status: "available",
    modalities: ["technology", "solution", "agency"],
    summary: {
      es: "Base de identidad, autenticación y gestión segura de accesos para plataformas y productos digitales.",
      en: "Identity, authentication and secure access management foundation for digital platforms and products."
    },
    partnerRole: {
      es: "Integración en portales, apps y ecosistemas de clientes que requieren control de sesiones y permisos.",
      en: "Integration into client portals, apps and ecosystems requiring session and permission control."
    }
  },
  {
    id: "api-mcp-integrations",
    name: "Integraciones API y MCP",
    status: "available",
    modalities: ["technology", "solution", "agency"],
    summary: {
      es: "Conectores tipados, contratos OpenAPI y servidores MCP para enlazar ERP, CRM y flujos operativos.",
      en: "Typed connectors, OpenAPI contracts and MCP servers bridging ERPs, CRMs and operational workflows."
    },
    partnerRole: {
      es: "Co-ingeniería entre tu plataforma y sistemas existentes del cliente con trazabilidad y pruebas.",
      en: "Co-engineering between your platform and existing client systems with traceability and testing."
    }
  },
  {
    id: "enix-factory",
    name: "ENIX Factory",
    status: "implementation",
    modalities: ["agency", "solution", "technology", "referral"],
    summary: {
      es: "Ingeniería de software a medida, aplicaciones web/móvil, arquitectura backend y sistemas empresariales.",
      en: "Custom software engineering, web/mobile applications, backend architecture and enterprise systems."
    },
    partnerRole: {
      es: "Brazo senior de ejecución marca blanca o implementación conjunta para proyectos de alta exigencia.",
      en: "Senior white-label execution arm or joint implementation for demanding software builds."
    }
  },
  {
    id: "enix-experiences",
    name: "ENIX Experiences",
    status: "implementation",
    modalities: ["agency", "referral"],
    summary: {
      es: "Dirección de arte digital, Creative Dev, motion coreografiado, WebGL/3D y sitios editoriales de alto impacto.",
      en: "Digital art direction, Creative Dev, choreographed motion, WebGL/3D and editorial web experiences."
    },
    partnerRole: {
      es: "Capacidad creativa y frontend avanzado para cuentas que buscan diferenciación visual y velocidad.",
      en: "Creative and advanced frontend capacity for accounts seeking visual distinction and speed."
    }
  },
  {
    id: "enix-growth",
    name: "ENIX Growth",
    status: "implementation",
    modalities: ["agency", "solution", "referral"],
    summary: {
      es: "SEO técnico, analítica, CRO, páginas de captación y estructura limpia de adquisición digital.",
      en: "Technical SEO, analytics, CRO, conversion landing pages and clean digital acquisition architecture."
    },
    partnerRole: {
      es: "Complemento de captación y conversión para proyectos de producto o transformación comercial.",
      en: "Acquisition and conversion complement for product launches or commercial transformation."
    }
  },
  {
    id: "custom-development",
    name: "Desarrollo personalizado",
    status: "implementation",
    modalities: ["agency", "technology", "solution", "referral"],
    summary: {
      es: "Módulos a medida, portales sectoriales, automatizaciones y rescate técnico de sistemas críticos.",
      en: "Bespoke modules, vertical portals, automations and technical rescue of critical systems."
    },
    partnerRole: {
      es: "Resolución de cuellos de botella técnicos con código heredable, documentado y sin lock-in.",
      en: "Resolving technical bottlenecks with inheritable, documented code and zero lock-in."
    }
  },
  {
    id: "novvor-messaging",
    name: "NOVVOR Messaging",
    status: "in_development",
    modalities: ["technology", "solution", "agency"],
    summary: {
      es: "Infraestructura conversacional omnicanal con continuidad de sesión y transición ordenada hacia equipos humanos.",
      en: "Omnichannel conversational infrastructure with session continuity and clean human handoff."
    },
    partnerRole: {
      es: "Evaluación temprana para integradores y consultoras interesadas en casos piloto controlados.",
      en: "Early evaluation for integrators and consultancies interested in controlled pilot cases."
    }
  },
  {
    id: "orbit-intelligence",
    name: "ORBIT Intelligence",
    status: "in_development",
    modalities: ["technology", "solution"],
    summary: {
      es: "Capa de orquestación agéntica y asistentes gobernados con políticas Human-in-the-Loop y trazabilidad.",
      en: "Agentic orchestration layer and governed assistants with Human-in-the-Loop policies and auditability."
    },
    partnerRole: {
      es: "Exploración de casos de uso empresariales con gobierno de permisos y control de costos.",
      en: "Exploring enterprise use cases with permission governance and cost controls."
    }
  },
  {
    id: "novvor-workspace",
    name: "NOVVOR Workspace",
    status: "in_development",
    modalities: ["solution", "technology"],
    summary: {
      es: "Entorno operativo modular para coordinación de equipos, flujos internos y visibilidad de entregas.",
      en: "Modular operational environment for team coordination, internal workflows and delivery visibility."
    },
    partnerRole: {
      es: "Diálogo con solution partners para necesidades de operación interna y despliegues futuros.",
      en: "Dialogue with solution partners on internal operations needs and future deployments."
    }
  },
  {
    id: "vega-business-suite",
    name: "VEGA Business Suite",
    status: "in_development",
    modalities: ["solution", "referral"],
    summary: {
      es: "Suite empresarial en evolución orientada a gestión comercial, operación y control administrativo.",
      en: "Evolving business suite focused on commercial management, operations and administrative control."
    },
    partnerRole: {
      es: "Identificación temprana de verticales y requerimientos con socios de implementación empresarial.",
      en: "Early vertical and requirements discovery with enterprise implementation partners."
    }
  }
];
