export interface InsightArticle {
  slug: string;
  code: string;
  category: string;
  title: string;
  description: string;
  readingTime: string;
  publishedDate: string;
  summary: string;
  sections: { heading: string; paragraphs: string[] }[];
  relatedLinks: { label: string; href: string }[];
}

export const insightArticles: InsightArticle[] = [
  {
    slug: "agentic-systems-enterprise-governance",
    code: "INS-01",
    category: "Agentic AI & Arquitectura",
    title: "Más allá del chatbot: cómo diseñar sistemas agénticos que resistan auditoría empresarial",
    description:
      "Por qué la diferencia entre un prototipo llamativo y un agente empresarial útil está en RAG verificado, herramientas tipadas, permisos y aprobación humana.",
    readingTime: "6 min de lectura",
    publishedDate: "2026-11",
    summary:
      "Conectar un modelo de lenguaje a un chat toma horas; hacer que opere de forma predecible sobre datos reales de clientes, inventario o CRM sin inventar precios ni romper permisos exige arquitectura de software seria.",
    sections: [
      {
        heading: "1. El error habitual: pedirle autonomía total al prompt",
        paragraphs: [
          "Muchos proyectos de IA fallan en producción porque delegan reglas de negocio críticas exclusivamente a instrucciones en lenguaje natural dentro de un prompt. Ante entradas inesperadas o intentos de inyección, un modelo sin guardrails de servidor puede inventar condiciones comerciales o ejecutar acciones fuera de política.",
          "En ENIX Studio separamos siempre tres capas: razonamiento conversacional del modelo, validación estricta en servidor (esquemas, idempotencia, control de presupuesto) y políticas explícitas de permisos por herramienta."
        ]
      },
      {
        heading: "2. RAG verificado y fronteras claras de conocimiento",
        paragraphs: [
          "Un agente empresarial solo debe afirmar lo que está respaldado por documentación aprobada y versionada — catálogos vigentes, manuales operativos o runbooks de soporte. Cuando una consulta excede lo documentado, el comportamiento correcto no es improvisar: es transparentar el límite y escalar.",
          "Separar el contexto de usuario en bloques tratados como datos no confiables protege al sistema frente a intentos de sobrescribir instrucciones o extraer lógica interna."
        ]
      },
      {
        heading: "3. Human-in-the-Loop donde realmente importa",
        paragraphs: [
          "La automatización inteligente no busca eliminar el criterio humano en decisiones de alto impacto (como emitir una orden de compra excepcional, modificar un registro ERP o cerrar una cotización compleja). Busca preparar el 80% del trabajo estructurado para que un operador apruebe en segundos con toda la trazabilidad a la vista."
        ]
      }
    ],
    relatedLinks: [
      { label: "Explorar simulador Agentic Systems", href: "/factory/agentic-systems/" },
      { label: "Ver Agentic AI Sprint", href: "/sprints/#ai" }
    ]
  },
  {
    slug: "creative-engineering-core-web-vitals-seo",
    code: "INS-02",
    category: "Creative Dev & Performance",
    title: "Ingeniería creativa sin sacrificar Core Web Vitals, SEO ni accesibilidad móvil",
    description:
      "Cómo construir portadas con WebGL, shaders GLSL y coreografía de scroll que diferencien una marca internacional sin destruir la velocidad en celulares.",
    readingTime: "5 min de lectura",
    publishedDate: "2026-11",
    summary:
      "Existe un falso dilema entre sitios corporativos genéricos y experiencias creativas lentas. Con presupuesto técnico real, WebGL controlado y degradación limpia en móvil se puede lograr diferenciación visual y rigor SEO al mismo tiempo.",
    sections: [
      {
        heading: "1. La diferencia entre efecto decorativo y arquitectura visual",
        paragraphs: [
          "Un efecto 3D desconectado de la tipografía y de la narrativa comercial solo añade peso innecesario. La ingeniería creativa útil refuerza la identidad del producto, guía la lectura y deja claro en pocos segundos el estándar técnico del estudio o empresa.",
          "Para sostener esa experiencia en dispositivos reales, el shader o escena 3D debe limitar su DPR (pixel ratio), pausar el render fuera del viewport, liberar memoria GPU al desmontarse y ofrecer un respaldo limpio cuando WebGL no está disponible."
        ]
      },
      {
        heading: "2. Móvil primero en estabilidad, escritorio en coreografía",
        paragraphs: [
          "Las animaciones de scroll sticky y efectos de profundidad que brillan en pantallas de 1440px o 1920px pueden oscurecer contenido o generar saltos en 390px si no se condicionan con media queries y gsap.matchMedia(). En móvil, la prioridad absoluta es legibilidad inmediata, carga liviana y navegación táctil sin bloqueos."
        ]
      },
      {
        heading: "3. HTML semántico real para buscadores y teclado",
        paragraphs: [
          "Todo sitio flagship debe compilar HTML semántico indexable con encabezados únicos, canonicals limpios, hreflang cuando opera en varios idiomas, foco visible por teclado y respeto estricto por prefers-reduced-motion."
        ]
      }
    ],
    relatedLinks: [
      { label: "Probar configurador 3D en Factory", href: "/factory/#experiencias" },
      { label: "Ver Creative Dev Sprint", href: "/sprints/#creative" }
    ]
  },
  {
    slug: "software-rescue-when-not-to-rewrite",
    code: "INS-03",
    category: "Software Rescue & Arquitectura",
    title: "Cuándo rescatar un software heredado en lugar de reescribirlo desde cero",
    description:
      "Criterios prácticos para auditar código abandonado o prototipos frágiles, contener riesgos en producción y decidir qué conservar frente a qué reconstruir.",
    readingTime: "5 min de lectura",
    publishedDate: "2026-11",
    summary:
      "Cuando un proveedor abandona un sistema o un prototipo falla al crecer, el impulso inicial suele ser «botar todo y empezar de nuevo». En muchos casos, esa decisión duplica costos y retrasa meses la operación.",
    sections: [
      {
        heading: "1. Diagnóstico forense antes de opinar",
        paragraphs: [
          "Antes de proponer una reescritura completa, conviene mapear qué partes del sistema ya reflejan reglas reales del negocio y dónde están concentrados los fallos: consultas lentas sin índices, integraciones sin idempotencia, falta de validación en servidor o ausencia total de pruebas.",
          "Separar deuda cosmética de riesgo operativo evita gastar semanas reescribiendo pantallas que ya funcionan mientras el problema real está en el puente con el ERP o la autenticación."
        ]
      },
      {
        heading: "2. Contención incremental con pruebas en caminos críticos",
        paragraphs: [
          "El rescate ordenado comienza creando una red de seguridad: pruebas automatizadas sobre los 3 a 5 flujos que generan ingresos o sostienen la operación, despliegue reproducible y corrección quirúrgica de los cuellos de botella más costosos."
        ]
      },
      {
        heading: "3. Cuándo sí conviene reconstruir una capa",
        paragraphs: [
          "Reemplazar un módulo tiene sentido cuando el costo de mantenerlo supera el de construir una versión limpia o cuando la arquitectura impide cumplir requisitos básicos de seguridad y concurrencia. Incluso entonces, migrar por capas (strangler pattern) protege la continuidad diaria."
        ]
      }
    ],
    relatedLinks: [
      { label: "Explorar Software Rescue", href: "/rescue/" },
      { label: "Solicitar evaluación técnica", href: "/contact/" }
    ]
  }
];
