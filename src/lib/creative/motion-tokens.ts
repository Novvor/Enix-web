export type QualityTier = "high" | "medium" | "low" | "static";

export const MOTION_TOKENS = {
  easeEditorial: [0.19, 1, 0.22, 1] as const,
  easeSnap: [0.22, 1, 0.36, 1] as const,
  easeMechanical: [0.4, 0, 0.2, 1] as const,
  durationFastMs: 180,
  durationBaseMs: 360,
  durationSlowMs: 680
} as const;

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function isWebGLAvailable(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function detectAdaptiveQualityTier(): QualityTier {
  if (typeof window === "undefined") return "static";
  if (prefersReducedMotion()) return "static";
  if (!isWebGLAvailable()) return "static";

  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8;
  const isSmallViewport = window.innerWidth < 768;

  if (cores <= 2 || memory <= 2) return "low";
  if (isSmallViewport || cores <= 4 || memory <= 4) return "medium";
  return "high";
}

export function getMaxPixelRatio(tier: QualityTier): number {
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  switch (tier) {
    case "high":
      return Math.min(dpr, 2);
    case "medium":
      return Math.min(dpr, 1.5);
    case "low":
      return 1;
    default:
      return 1;
  }
}
