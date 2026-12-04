import type { EnixGlyphName } from "../../components/icons/EnixIcons.tsx";

export type SprintId =
  | "discovery"
  | "engineering"
  | "ai"
  | "creative"
  | "growth"
  | "performance";

export interface SprintCatalogItem {
  id: SprintId;
  glyph: EnixGlyphName;
  name: string;
  shortName: string;
  /** Commercial benefit shown FIRST before technical detail */
  outcome: string;
  /** Problem solved */
  problem: string;
  includes: string[];
  excludes: string[];
  deliverable: string;
  inputs: string;
  prefillNote: string;
}

export interface SprintFinderPrompt {
  id: string;
  need: string;
  recommendedSprintId: SprintId;
  rationale: string;
}

export const SPRINT_CATALOG: SprintCatalogItem[] = [
  {
    id: "discovery",
    glyph: "discovery",
    name: "Discovery & Architecture",
    shortName: "Discovery",
    outcome: "Sales con un mapa claro de qué construir primero, qué evitar y cómo bajar el riesgo antes de invertir en desarrollo completo.",
    problem: "Reduce la incertidumbre técnica y comercial cuando tienes una idea importante pero todavía hay decisiones abiertas de alcance o arquitectura.",
    includes: [
      "Mapeo de usuarios, roles, procesos y excepciones críticas",
      "Arquitectura de información, integraciones y riesgos técnicos",
      "Priorización estricta de la primera versión frente a etapas posteriores"
    ],
    excludes: [
      "Programación en producción del producto completo",
      "Licencias externas o compra de infraestructura de terceros"
    ],
    deliverable: "Documento de arquitectura, flujos clave, backlog priorizado y hoja de ruta realista de implementación.",
    inputs: "Interlocutor con poder de decisión, acceso a documentación vigente y sesiones breves de alineación.",
    prefillNote: "Nos interesa el Sprint de Discovery & Architecture para definir alcance y arquitectura antes de construir."
  },
  {
    id: "engineering",
    glyph: "engineering",
    name: "Engineering",
    shortName: "Engineering",
    outcome: "Destrabas un módulo crítico, una integración compleja o una primera versión funcional lista para validar con usuarios reales.",
    problem: "Resuelve cuellos de botella de desarrollo, integraciones pendientes o fallas técnicas que frenan al negocio.",
    includes: [
      "Implementación tipada de un flujo o integración prioritaria",
      "Pruebas automatizadas sobre el camino crítico",
      "Revisión de seguridad en servidor y despliegue en entorno de validación"
    ],
    excludes: [
      "Reescritura integral de sistemas completos fuera del alcance del sprint",
      "Soporte 24/7 posterior sin acuerdo de continuidad"
    ],
    deliverable: "Código limpio en tu repositorio, pruebas pasando y entorno funcional listo para revisión.",
    inputs: "Repositorio o accesos de desarrollo y definición clara del módulo o problema prioritario.",
    prefillNote: "Nos interesa el Engineering Sprint para resolver un módulo crítico o integración prioritaria."
  },
  {
    id: "ai",
    glyph: "ai",
    name: "Agentic AI",
    shortName: "Agentic AI",
    outcome: "Validas un asistente o flujo de IA útil, conectado a información real de tu empresa, con control de costos y aprobación humana.",
    problem: "Evita perder tiempo y presupuesto en demos vacías o chatbots sin gobierno que alucinan frente a clientes o equipos internos.",
    includes: [
      "Diseño del flujo agéntico, límites de permisos y reglas de aprobación humana",
      "Prototipo conectado a documentación aprobada o herramientas acotadas",
      "Evaluación con casos reales de borde, seguridad y control de consumo"
    ],
    excludes: [
      "Entrenamiento de modelos fundacionales desde cero",
      "Autonomía financiera o clínica sin aprobación humana"
    ],
    deliverable: "Piloto funcional auditable, matriz de riesgos y hoja de ruta clara hacia producción.",
    inputs: "Documentos de referencia aprobados y ejemplos de consultas reales frecuentes del negocio.",
    prefillNote: "Nos interesa el Agentic AI Sprint para validar un asistente o flujo de IA con fuentes reales."
  },
  {
    id: "creative",
    glyph: "creative",
    name: "Creative Development",
    shortName: "Creative Dev",
    outcome: "Elevas una portada clave, lanzamiento o demostrador interactivo a un estándar visual memorable que diferencia tu marca.",
    problem: "Supera sitios genéricos o plantillas rígidas cuando necesitas transmitir nivel internacional sin sacrificar velocidad ni SEO.",
    includes: [
      "Dirección de arte digital y prototipo interactivo real en navegador",
      "Motion coreografiado o experiencia WebGL/3D controlada con degradación limpia",
      "Validación de legibilidad, accesibilidad y rendimiento móvil"
    ],
    excludes: [
      "Rebranding corporativo completo de papelería física o registro legal de marca",
      "Producción audiovisual presencial en locación"
    ],
    deliverable: "Experiencia interactiva lista para integrar junto a su guía de tokens visuales.",
    inputs: "Activos actuales de marca, mensaje comercial central y referencias de tono.",
    prefillNote: "Nos interesa el Creative Development Sprint para elevar una experiencia digital o lanzamiento clave."
  },
  {
    id: "growth",
    glyph: "growth",
    name: "Growth & Conversion",
    shortName: "Growth",
    outcome: "Ordenas captación, landings y medición para convertir mejor el tráfico y dejar de desperdiciar presupuesto publicitario.",
    problem: "Corrige embudos rotos, páginas que no convencen y campañas sin atribución clara de oportunidades comerciales.",
    includes: [
      "Auditoría de embudo, SEO técnico y fricciones de conversión",
      "Implementación o mejora de página de captación y eventos clave",
      "Estructura limpia de campañas en Google/Meta Ads y visibilidad de resultados"
    ],
    excludes: [
      "Inversión publicitaria en plataformas (siempre pagada directo por el cliente)",
      "Promesas garantizadas de ventas o ROAS fijo"
    ],
    deliverable: "Embudo medible, landing optimizada y estructura lista para operar captación.",
    inputs: "Acceso a cuentas de analítica o anuncios y claridad sobre tu oferta y público objetivo.",
    prefillNote: "Nos interesa el Growth & Conversion Sprint para mejorar captación, landings y conversión."
  },
  {
    id: "performance",
    glyph: "performance",
    name: "Performance & SEO",
    shortName: "Performance",
    outcome: "Recuperas velocidad móvil, corriges errores de indexación y dejas tu sitio técnicamente limpio para posicionar mejor en Google.",
    problem: "Elimina lentitud en carga, Core Web Vitals degradados, rutas rotas y problemas invisibles que frenan el tráfico orgánico.",
    includes: [
      "Diagnóstico real de LCP, INP, CLS, peso de assets y scripts bloqueantes",
      "Revisión de sitemap, robots, canonicals, datos estructurados y redirecciones",
      "Aplicación de correcciones prioritarias verificadas en build"
    ],
    excludes: [
      "Redacción masiva de decenas de artículos editoriales",
      "Compra de enlaces externos o tácticas spam"
    ],
    deliverable: "Sitio acelerado con comparativa técnica antes/después y checklist SEO sin errores.",
    inputs: "Acceso al repositorio o CMS y propiedad verificada del dominio.",
    prefillNote: "Nos interesa el Performance & SEO Sprint para acelerar el sitio y corregir indexación en Google."
  }
];

export const SPRINT_FINDER_PROMPTS: SprintFinderPrompt[] = [
  {
    id: "need-idea",
    need: "Tengo una idea, pero no sé cómo empezar",
    recommendedSprintId: "discovery",
    rationale: "Antes de escribir código conviene bajar riesgos, priorizar la primera versión y definir la arquitectura exacta."
  },
  {
    id: "need-tech",
    need: "Mi software tiene problemas técnicos o un módulo trabado",
    recommendedSprintId: "engineering",
    rationale: "Un foco acotado de ingeniería permite estabilizar o construir la pieza crítica con pruebas reales."
  },
  {
    id: "need-ai",
    need: "Quiero implementar inteligencia artificial útil en mi negocio",
    recommendedSprintId: "ai",
    rationale: "Validamos un flujo agéntico sobre tus datos reales con límites claros, seguridad y aprobación humana."
  },
  {
    id: "need-creative",
    need: "Necesito una experiencia digital diferente que destaque",
    recommendedSprintId: "creative",
    rationale: "Combinamos dirección de arte digital, interacción a medida y velocidad móvil real."
  },
  {
    id: "need-growth",
    need: "Quiero conseguir más clientes y convertir mejor",
    recommendedSprintId: "growth",
    rationale: "Ordenamos propuesta, páginas de captación, medición y estructura de adquisición."
  },
  {
    id: "need-seo",
    need: "Mi sitio es lento o no aparece en Google",
    recommendedSprintId: "performance",
    rationale: "Atacamos cuellos de botella de rendimiento móvil e indexación técnica verificable."
  }
];

export function recommendSprintForNeed(needId: string): SprintCatalogItem | null {
  const prompt = SPRINT_FINDER_PROMPTS.find((p) => p.id === needId);
  if (!prompt) return null;
  return SPRINT_CATALOG.find((s) => s.id === prompt.recommendedSprintId) || null;
}

export function getSprintById(id: string): SprintCatalogItem | null {
  return SPRINT_CATALOG.find((s) => s.id === id) || null;
}
