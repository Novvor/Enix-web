import type { SVGProps } from "react";

export type EnixGlyphName =
  | "discovery"
  | "engineering"
  | "ai"
  | "creative"
  | "growth"
  | "performance"
  | "industries"
  | "factory"
  | "partners"
  | "rescue"
  | "lab"
  | "steve"
  | "mining"
  | "contractors"
  | "education"
  | "healthcare"
  | "commerce"
  | "services"
  | "contact"
  | "studio"
  | "work";

interface EnixGlyphProps extends SVGProps<SVGSVGElement> {
  name: EnixGlyphName;
  size?: number;
  accent?: string;
}

/**
 * ENIX Studio — Bespoke Architectural SVG Pictogram System
 * Engineered with crisp 1.35px geometric linework and a single vermilion focal node.
 * Designed to integrate directly into editorial layouts without generic rounded-box chrome.
 */
export function EnixGlyph({
  name,
  size = 32,
  accent = "#E8451E",
  className,
  style,
  ...rest
}: EnixGlyphProps) {
  const common: SVGProps<SVGSVGElement> = {
    width: size,
    height: size,
    viewBox: "0 0 48 48",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    "aria-hidden": true,
    className,
    style: { display: "block", flexShrink: 0, ...style },
    ...rest
  };

  switch (name) {
    case "discovery":
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="17" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.85" />
          <path d="M24 4V12M24 36V44M4 24H12M36 24H44" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.45" />
          <path d="M16 32L21.5 21.5L32 16L26.5 26.5L16 32Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="2.6" fill={accent} />
        </svg>
      );

    case "engineering":
      return (
        <svg {...common}>
          <path d="M9 17L24 9L39 17L24 25L9 17Z" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" />
          <path d="M9 24.5L24 32.5L39 24.5" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.65" strokeLinejoin="round" />
          <path d="M9 32L24 40L39 32" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.4" strokeLinejoin="round" />
          <circle cx="24" cy="17" r="2.5" fill={accent} />
        </svg>
      );

    case "ai":
      return (
        <svg {...common}>
          <ellipse cx="24" cy="24" rx="18" ry="8.5" transform="rotate(-28 24 24)" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.7" />
          <ellipse cx="24" cy="24" rx="18" ry="8.5" transform="rotate(28 24 24)" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.7" />
          <circle cx="24" cy="24" r="5" stroke="currentColor" strokeWidth="1.45" />
          <circle cx="24" cy="24" r="2.4" fill={accent} />
          <circle cx="38.5" cy="16" r="2" fill="currentColor" fillOpacity="0.8" />
          <circle cx="9.5" cy="32" r="2" fill="currentColor" fillOpacity="0.8" />
        </svg>
      );

    case "creative":
      return (
        <svg {...common}>
          <path d="M24 7L40 35H8L24 7Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M24 7L30 35M24 7L18 35" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.45" />
          <path d="M13 26.5H35" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.45" />
          <circle cx="24" cy="21" r="2.6" fill={accent} />
        </svg>
      );

    case "growth":
      return (
        <svg {...common}>
          <path d="M8 38H40" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.4" />
          <path d="M10 32L19 24L26 27.5L38 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M30 13H38V21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="38" cy="13" r="2.6" fill={accent} />
          <circle cx="19" cy="24" r="1.8" fill="currentColor" fillOpacity="0.7" />
        </svg>
      );

    case "performance":
      return (
        <svg {...common}>
          <path d="M9.5 33A17 17 0 1 1 38.5 33" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M14 29A11.5 11.5 0 0 1 34 29" stroke="currentColor" strokeWidth="1.15" strokeOpacity="0.38" strokeLinecap="round" />
          <path d="M24 27L33 17" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
          <circle cx="24" cy="27" r="2.8" fill={accent} />
        </svg>
      );

    case "industries":
      return (
        <svg {...common}>
          <rect x="8" y="18" width="14" height="22" stroke="currentColor" strokeWidth="1.4" />
          <rect x="22" y="10" width="18" height="30" stroke="currentColor" strokeWidth="1.4" />
          <path d="M12 24H18M12 30H18M27 17H35M27 23H35M27 29H35" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.5" />
          <circle cx="35" cy="10" r="2.5" fill={accent} />
        </svg>
      );

    case "factory":
      return (
        <svg {...common}>
          <rect x="8" y="8" width="14" height="14" stroke="currentColor" strokeWidth="1.4" />
          <rect x="26" y="8" width="14" height="14" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.55" />
          <rect x="8" y="26" width="14" height="14" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.55" />
          <rect x="26" y="26" width="14" height="14" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="24" cy="24" r="2.8" fill={accent} />
        </svg>
      );

    case "partners":
      return (
        <svg {...common}>
          <circle cx="18.5" cy="24" r="11.5" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="29.5" cy="24" r="11.5" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.72" />
          <circle cx="24" cy="24" r="2.6" fill={accent} />
        </svg>
      );

    case "rescue":
      return (
        <svg {...common}>
          <path d="M8 34C13 20 35 20 40 34" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M8 34H40" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.45" />
          <path d="M24 12V34M16 24V34M32 24V34" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.6" />
          <circle cx="24" cy="12" r="2.6" fill={accent} />
        </svg>
      );

    case "lab":
      return (
        <svg {...common}>
          <path d="M18 9H30M21 9V19L11 36C10.2 37.4 11.2 39 12.8 39H35.2C36.8 39 37.8 37.4 37 36L27 19V9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15 30H33" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.45" />
          <circle cx="24" cy="34" r="2.4" fill={accent} />
        </svg>
      );

    case "steve":
      return (
        <svg {...common}>
          <path d="M24 8L28.5 19.5L40 24L28.5 28.5L24 40L19.5 28.5L8 24L19.5 19.5L24 8Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="2.6" fill={accent} />
        </svg>
      );

    case "mining":
      return (
        <svg {...common}>
          <path d="M8 38L18 14H30L40 38" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M12.5 28H35.5M15 21H33" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.55" />
          <path d="M6 38H42" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="24" cy="14" r="2.8" fill={accent} />
        </svg>
      );

    case "contractors":
      return (
        <svg {...common}>
          <rect x="9" y="12" width="30" height="24" rx="2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M9 20H39M20 20V36" stroke="currentColor" strokeWidth="1.3" strokeOpacity="0.55" />
          <path d="M26 27L30 31L36 24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="14.5" cy="16" r="2.2" fill={accent} />
        </svg>
      );

    case "education":
      return (
        <svg {...common}>
          <path d="M7 18L24 10L41 18L24 26L7 18Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M13 21.5V31.5C13 34 18 37 24 37C30 37 35 34 35 31.5V21.5" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.7" strokeLinecap="round" />
          <path d="M39 19V30" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
          <circle cx="39" cy="31.5" r="2.4" fill={accent} />
        </svg>
      );

    case "healthcare":
      return (
        <svg {...common}>
          <rect x="9" y="9" width="30" height="30" rx="6" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.8" />
          <path d="M24 16V32M16 24H32" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="24" cy="24" r="2.5" fill={accent} />
        </svg>
      );

    case "commerce":
      return (
        <svg {...common}>
          <path d="M24 8L39 16V32L24 40L9 32V16L24 8Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M9 16L24 24L39 16M24 24V40" stroke="currentColor" strokeWidth="1.3" strokeOpacity="0.55" />
          <circle cx="24" cy="24" r="2.6" fill={accent} />
        </svg>
      );

    case "services":
      return (
        <svg {...common}>
          <circle cx="24" cy="16" r="6" stroke="currentColor" strokeWidth="1.4" />
          <path d="M11 37C12.5 30 17.5 26 24 26C30.5 26 35.5 30 37 37" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M34 13L39 18L34 23" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="39" cy="18" r="2.4" fill={accent} />
        </svg>
      );

    case "contact":
      return (
        <svg {...common}>
          <rect x="7" y="12" width="34" height="24" rx="3" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8.5 14L24 25.5L39.5 14" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="24" cy="25.5" r="2.4" fill={accent} />
        </svg>
      );

    case "studio":
      return (
        <svg {...common}>
          <path d="M11 37V11H37" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11 37L36 12" stroke="currentColor" strokeWidth="1.3" strokeOpacity="0.55" strokeLinecap="round" />
          <rect x="21" y="21" width="16" height="16" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.7" />
          <circle cx="11" cy="11" r="2.6" fill={accent} />
        </svg>
      );

    case "work":
      return (
        <svg {...common}>
          <rect x="8" y="10" width="24" height="20" rx="2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M16 30V38H40V18H32" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.65" strokeLinejoin="round" />
          <circle cx="32" cy="18" r="2.6" fill={accent} />
        </svg>
      );
  }
}
