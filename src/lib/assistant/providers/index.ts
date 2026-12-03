import { EnixStudioProvider } from "./enix-provider.ts";
import { NovvorMessagingProvider } from "./novvor-messaging-provider.ts";
import type { ConversationProvider, SteveProviderKind } from "./types.ts";

export * from "./types.ts";
export * from "./reconcile.ts";
export * from "./menssage-controller.ts";
export { EnixStudioProvider } from "./enix-provider.ts";
export {
  DEFAULT_HISTORY_PAGE_LIMIT,
  MAX_WEBCHAT_MESSAGE_LENGTH,
  NovvorMessagingProvider,
  parseWebChatMessage,
  validateWebChatApiBaseUrl
} from "./novvor-messaging-provider.ts";

export interface ResolvedProviderConfig {
  activeKind: SteveProviderKind;
  novvorApiBase: string;
  novvorWidgetKey: string;
  isNovvorConfigured: boolean;
}

/**
 * Resolves Steve's conversation provider from public client env flags.
 * Defaults strictly to "enix" unless PUBLIC_STEVE_PROVIDER=novvor-messaging
 * AND both PUBLIC_NOVVOR_API_BASE + PUBLIC_NOVVOR_WIDGET_KEY are configured.
 */
export function resolveSteveProviderConfig(
  env: Record<string, unknown> = (import.meta as unknown as { env?: Record<string, unknown> }).env || {}
): ResolvedProviderConfig {
  const requested = String(env.PUBLIC_STEVE_PROVIDER ?? "enix").trim().toLowerCase();
  const novvorApiBase = String(env.PUBLIC_NOVVOR_API_BASE ?? "").trim();
  const novvorWidgetKey = String(env.PUBLIC_NOVVOR_WIDGET_KEY ?? "").trim();
  const isNovvorConfigured = Boolean(novvorApiBase && novvorWidgetKey);
  const activeKind: SteveProviderKind =
    requested === "novvor-messaging" && isNovvorConfigured ? "novvor-messaging" : "enix";

  return {
    activeKind,
    novvorApiBase,
    novvorWidgetKey,
    isNovvorConfigured
  };
}

export function createSteveProvider(
  options: { env?: Record<string, unknown>; fetchImpl?: typeof fetch } = {}
): ConversationProvider {
  const cfg = resolveSteveProviderConfig(options.env);
  if (cfg.activeKind === "novvor-messaging") {
    return new NovvorMessagingProvider({
      apiBaseUrl: cfg.novvorApiBase,
      widgetKey: cfg.novvorWidgetKey,
      fetchImpl: options.fetchImpl
    });
  }
  return new EnixStudioProvider();
}
