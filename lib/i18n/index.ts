import runtimeZhCN from "./runtime-zh-CN.json";
import zhCN from "./zh-CN.json";

export type Locale = "en" | "zh-CN";
export type LanguagePreference = Locale | "system";

const STORAGE_KEY = "remocn-language";
const messages: Readonly<Record<string, string>> = zhCN;
const runtimeMessages: Readonly<Record<string, string>> = runtimeZhCN;
const HAS_PLACEHOLDER = /\{\d+\}/;
const PLACEHOLDER_PARTS = /(\{\d+\})/;
const IS_PLACEHOLDER = /^\{\d+\}$/;

export function isLanguagePreference(
  value: string
): value is LanguagePreference {
  return value === "system" || value === "en" || value === "zh-CN";
}

export function languagePreference(): LanguagePreference {
  if (typeof window === "undefined") {
    return "system";
  }
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value !== null && isLanguagePreference(value) ? value : "system";
  } catch {
    return "system";
  }
}

function resolveLocale(): Locale {
  // Some model helpers are also loaded by the Bun sidecar. Bun exposes a
  // navigator without browser language settings; service messages stay English
  // and are translated only when the webview displays them.
  if (typeof window === "undefined") {
    return "en";
  }
  const preference = languagePreference();
  if (preference !== "system") {
    return preference;
  }
  return typeof navigator !== "undefined" &&
    typeof navigator.language === "string" &&
    navigator.language.toLowerCase().startsWith("zh")
    ? "zh-CN"
    : "en";
}

// Module-level labels and the native menu share one locale for the lifetime of
// the window. A language change takes effect on the next launch, preserving
// active turns and unsaved edits while the preference is changed.
export const initialLanguagePreference = languagePreference();
export const locale: Locale = resolveLocale();

export function saveLanguagePreference(preference: LanguagePreference): void {
  window.localStorage.setItem(STORAGE_KEY, preference);
}

/** English source messages are the fallback and stable translation keys.
 * Positional values are substituted only after translation, so paths, code and
 * user-authored text are never interpreted as messages. */
export function t(message: string, ...values: readonly unknown[]): string {
  const translated =
    locale === "zh-CN"
      ? (messages[message] ?? runtimeMessages[message] ?? message)
      : message;
  return translated.replace(/\{(\d+)\}/g, (placeholder, index: string) => {
    const value = values[Number(index)];
    return value === undefined ? placeholder : String(value);
  });
}

// Only service-owned status/error text goes through this boundary. The
// sidecar keeps its English protocol messages; project text and AI replies
// never enter this matcher. Longer literal portions win over broad templates.
const runtimePatterns = Object.entries(runtimeMessages)
  .filter(([message]) => HAS_PLACEHOLDER.test(message))
  .sort(
    ([a], [b]) =>
      b.replace(/\{\d+\}/g, "").length - a.replace(/\{\d+\}/g, "").length
  )
  .map(([message, translation]) => {
    const indices: number[] = [];
    const parts = message.split(PLACEHOLDER_PARTS);
    const pattern = parts
      .map((part) => {
        if (IS_PLACEHOLDER.test(part)) {
          indices.push(Number(part.slice(1, -1)));
          return "([\\s\\S]*?)";
        }
        return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      })
      .join("");
    return { indices, pattern: new RegExp(`^${pattern}$`), translation };
  });

export function translateMessage(message: string): string;
export function translateMessage<T extends null | undefined>(
  message: string | T
): string | T;
export function translateMessage(
  message: string | null | undefined
): string | null | undefined {
  if (message === null || message === undefined) {
    return message;
  }
  if (locale !== "zh-CN") {
    return message;
  }
  const exact = runtimeMessages[message] ?? messages[message];
  if (exact !== undefined) {
    return exact;
  }
  for (const { indices, pattern, translation } of runtimePatterns) {
    const match = pattern.exec(message);
    if (match !== null) {
      const values = new Map(
        indices.map((index, at) => [index, match[at + 1]])
      );
      return translation.replace(
        /\{(\d+)\}/g,
        (placeholder, index: string) => values.get(Number(index)) ?? placeholder
      );
    }
  }
  return message;
}
