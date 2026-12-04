import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import vercel from "@astrojs/vercel";

const EXCLUDED_SITEMAP_PATHS = [
  "/create-project/",
  "/playground",
  "/api/",
  "/404",
  "/crear-proyecto",
  "/soluciones",
  "/solutions",
  "/marketing",
  "/para-quien",
  "/for",
  "/demostraciones",
  "/demos",
  "/como-trabajamos",
  "/how-we-work",
  "/opportunity-scan",
  "/experiences",
  "/estudio",
  "/contacto",
  "/nosotros",
  "/servicios",
  "/casos",
  "/diagnostico",
  "/our-services",
  "/cl",
  "/industrias",
  "/politicas",
  "/politica-de-privacidad"
];

const CONTENT_LASTMOD = "2026-12-03T00:00:00.000Z";

export default defineConfig({
  site: "https://www.enix.studio",
  trailingSlash: "always",
  output: "static",
  adapter: vercel(),
  integrations: [
    react(),
    sitemap({
      filter: (page) => {
        if (page.includes("?")) return false;
        const { pathname } = new URL(page);
        return !EXCLUDED_SITEMAP_PATHS.some(
          (excluded) => pathname === excluded || pathname.startsWith(excluded)
        );
      },
      serialize(item) {
        return {
          ...item,
          lastmod: CONTENT_LASTMOD
        };
      }
    })
  ],
  redirects: {
    // Consolidated 1-hop 301 redirects (zero 2-hop chains, thematic equivalence preserved)
    "/crear-proyecto": { status: 301, destination: "/create-project/" },
    "/diagnostico": { status: 301, destination: "/growth/#diagnostico" },
    "/contacto": { status: 301, destination: "/contact/" },
    "/nosotros": { status: 301, destination: "/studio/" },
    "/estudio": { status: 301, destination: "/studio/" },
    "/como-trabajamos": { status: 301, destination: "/studio/#proceso" },
    "/how-we-work": { status: 301, destination: "/studio/#proceso" },
    "/politica-de-privacidad": { status: 301, destination: "/privacy/" },
    "/opportunity-scan": { status: 301, destination: "/growth/#diagnostico" },
    "/experiences": { status: 301, destination: "/factory/#experiencias" },

    // Legacy v2 /solutions/* & /soluciones/* & /servicios/* -> Factory / Agentic Systems
    "/our-services": { status: 301, destination: "/factory/" },
    "/solutions": { status: 301, destination: "/factory/" },
    "/solutions/websites": { status: 301, destination: "/factory/#desarrollo-web" },
    "/solutions/applications": { status: 301, destination: "/factory/#aplicaciones" },
    "/solutions/management-systems": { status: 301, destination: "/factory/#sistemas" },
    "/solutions/platforms": { status: 301, destination: "/factory/#plataformas" },
    "/solutions/automations": { status: 301, destination: "/factory/agentic-systems/" },
    "/solutions/ai-solutions": { status: 301, destination: "/factory/agentic-systems/" },
    "/soluciones": { status: 301, destination: "/factory/" },
    "/soluciones/sitios-web": { status: 301, destination: "/factory/#desarrollo-web" },
    "/soluciones/aplicaciones": { status: 301, destination: "/factory/#aplicaciones" },
    "/soluciones/sistemas": { status: 301, destination: "/factory/#sistemas" },
    "/soluciones/plataformas": { status: 301, destination: "/factory/#plataformas" },
    "/soluciones/automatizaciones": { status: 301, destination: "/factory/agentic-systems/" },
    "/soluciones/inteligencia-artificial": { status: 301, destination: "/factory/agentic-systems/" },
    "/servicios": { status: 301, destination: "/factory/" },
    "/servicios/catalogo": { status: 301, destination: "/factory/" },
    "/servicios/diseno-y-desarrollo-web": { status: 301, destination: "/factory/#desarrollo-web" },
    "/servicios/desarrollo-web": { status: 301, destination: "/factory/#desarrollo-web" },
    "/servicios/diseno-ui-ux": { status: 301, destination: "/factory/#desarrollo-web" },
    "/servicios/landing-pages": { status: 301, destination: "/growth/#conversion" },
    "/servicios/ecommerce-y-catalogos": { status: 301, destination: "/factory/#desarrollo-web" },
    "/servicios/mantenimiento-web": { status: 301, destination: "/rescue/" },
    "/servicios/plataformas-e-integraciones": { status: 301, destination: "/factory/#plataformas" },
    "/servicios/automatizacion-ia": { status: 301, destination: "/factory/agentic-systems/" },

    // Legacy v2 /marketing/* & marketing /servicios/* -> Growth
    "/marketing": { status: 301, destination: "/growth/" },
    "/marketing/digital-strategy": { status: 301, destination: "/growth/#estrategia" },
    "/marketing/digital-advertising": { status: 301, destination: "/growth/#ads" },
    "/marketing/seo-local": { status: 301, destination: "/growth/#seo" },
    "/marketing/content-social": { status: 301, destination: "/growth/#branding" },
    "/marketing/email-crm-automation": { status: 301, destination: "/growth/#crm" },
    "/marketing/analytics-cro": { status: 301, destination: "/growth/#conversion" },
    "/marketing/brand-design": { status: 301, destination: "/growth/#branding" },
    "/servicios/branding": { status: 301, destination: "/growth/#branding" },
    "/servicios/estrategia-y-marca": { status: 301, destination: "/growth/#branding" },
    "/servicios/seo": { status: 301, destination: "/growth/#seo" },
    "/servicios/publicidad-digital": { status: 301, destination: "/growth/#ads" },
    "/servicios/marketing-digital": { status: 301, destination: "/growth/" },
    "/servicios/marketing-y-evolucion": { status: 301, destination: "/growth/" },
    "/servicios/analitica-conversion": { status: 301, destination: "/growth/#conversion" },

    // Legacy /for/* & /para-quien/* -> Industries / Sprints
    "/for/entrepreneurs": { status: 301, destination: "/sprints/" },
    "/for/businesses": { status: 301, destination: "/industries/" },
    "/para-quien/emprendedores": { status: 301, destination: "/sprints/" },
    "/para-quien/empresas": { status: 301, destination: "/industries/" },

    // Demos consolidated into Lab Showcase
    "/demos": { status: 301, destination: "/lab/" },
    "/demos/bookings": { status: 301, destination: "/lab/#bookings" },
    "/demos/order-management": { status: 301, destination: "/lab/#order-management" },
    "/demos/automation": { status: 301, destination: "/lab/#automation" },
    "/demostraciones": { status: 301, destination: "/lab/" },
    "/demostraciones/reservas": { status: 301, destination: "/lab/#bookings" },
    "/demostraciones/gestion-de-pedidos": { status: 301, destination: "/lab/#order-management" },
    "/demostraciones/automatizacion": { status: 301, destination: "/lab/#automation" },
    "/demostraciones/diagnostico-web": { status: 301, destination: "/growth/#diagnostico" },
    "/demostraciones/catalogo-b2b": { status: 301, destination: "/lab/" },
    "/demostraciones/experiencia-corporativa": { status: 301, destination: "/factory/#experiencias" }
  },
  compressHTML: true,
  build: {
    inlineStylesheets: "auto"
  }
});
