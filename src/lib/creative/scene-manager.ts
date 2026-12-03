import { detectAdaptiveQualityTier, prefersReducedMotion, type QualityTier } from "./motion-tokens";

export interface ManagedSceneCallbacks {
  onFrame: (dt: number, elapsed: number) => void;
  onResize?: (width: number, height: number) => void;
  onPause?: () => void;
  onResume?: () => void;
  onDispose?: () => void;
}

/**
 * Centralized lifecycle controller for ENIX Creative Engine scenes.
 * Guarantees:
 * - Single RAF loop per visible scene
 * - Automatic pause when off-screen (IntersectionObserver) or tab hidden (visibilitychange)
 * - Clean ResizeObserver synchronization
 * - Full teardown on route navigation / unmount (zero leaked listeners or RAF handles)
 */
export class SceneLifecycleController {
  private container: HTMLElement;
  private callbacks: ManagedSceneCallbacks;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsed = 0;
  private isVisible = true;
  private isTabVisible = true;
  private isManuallyPaused = false;
  private isDisposed = false;
  private io: IntersectionObserver | null = null;
  private ro: ResizeObserver | null = null;
  public readonly qualityTier: QualityTier;

  constructor(container: HTMLElement, callbacks: ManagedSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.qualityTier = detectAdaptiveQualityTier();
    this.isTabVisible = typeof document !== "undefined" ? !document.hidden : true;

    this.bindObservers();
    if (this.qualityTier !== "static" && !prefersReducedMotion()) {
      this.startLoop();
    } else {
      // Render one crisp static frame even under reduced motion
      this.callbacks.onFrame(0, 0);
    }
  }

  private bindObservers(): void {
    if (typeof IntersectionObserver !== "undefined") {
      this.io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          this.isVisible = Boolean(entry?.isIntersecting);
          this.syncRunningState();
        },
        { threshold: 0.02 }
      );
      this.io.observe(this.container);
    }

    if (typeof ResizeObserver !== "undefined") {
      this.ro = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (rect && rect.width > 0 && rect.height > 0) {
          this.callbacks.onResize?.(rect.width, rect.height);
        }
      });
      this.ro.observe(this.container);
    }

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.handleVisibilityChange);
    }
  }

  private handleVisibilityChange = (): void => {
    this.isTabVisible = !document.hidden;
    this.syncRunningState();
  };

  private syncRunningState(): void {
    if (this.isDisposed) return;
    const shouldRun =
      this.isVisible &&
      this.isTabVisible &&
      !this.isManuallyPaused &&
      this.qualityTier !== "static" &&
      !prefersReducedMotion();

    if (shouldRun && this.rafId === null) {
      this.lastTimestamp = performance.now();
      this.callbacks.onResume?.();
      this.startLoop();
    } else if (!shouldRun && this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
      this.callbacks.onPause?.();
    }
  }

  private startLoop(): void {
    if (this.rafId !== null || this.isDisposed) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      if (this.isDisposed) return;
      const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
      this.lastTimestamp = now;
      this.elapsed += dt;
      this.callbacks.onFrame(dt, this.elapsed);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public setPaused(paused: boolean): void {
    this.isManuallyPaused = paused;
    this.syncRunningState();
  }

  public isPaused(): boolean {
    return this.isManuallyPaused || this.rafId === null;
  }

  public renderSingleFrame(): void {
    if (!this.isDisposed) {
      this.callbacks.onFrame(0, this.elapsed);
    }
  }

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.io?.disconnect();
    this.ro?.disconnect();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    }
    this.callbacks.onDispose?.();
  }
}
