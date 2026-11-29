"use client";

import { type ChangeEvent, useCallback, useState } from "react";
import {
  initialLanguagePreference,
  isLanguagePreference,
  languagePreference,
  saveLanguagePreference,
  t,
} from "@/lib/i18n";

export function LanguageSettings() {
  const [preference, setPreference] = useState(languagePreference);
  const [error, setError] = useState(false);

  const onChange = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    const next = event.target.value;
    if (!isLanguagePreference(next)) {
      return;
    }
    try {
      saveLanguagePreference(next);
      setPreference(next);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  return (
    <div className="flex flex-col gap-2 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="font-medium text-sm" htmlFor="studio-language">
          {t("Language")}
        </label>
        <select
          className="max-w-full rounded-md border bg-background px-3 py-2 text-sm"
          id="studio-language"
          onChange={onChange}
          value={preference}
        >
          <option value="system">{t("Follow system")}</option>
          <option lang="zh-CN" value="zh-CN">
            简体中文
          </option>
          <option lang="en" value="en">
            English
          </option>
        </select>
      </div>
      {preference === initialLanguagePreference ? null : (
        <p className="text-muted-foreground text-xs" role="status">
          {t("Restart the app to apply the language change.")}
        </p>
      )}
      {error ? (
        <p className="text-destructive text-xs" role="alert">
          {t("The language preference could not be saved.")}
        </p>
      ) : null}
    </div>
  );
}
