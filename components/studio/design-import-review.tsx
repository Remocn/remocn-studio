"use client";

import {
  type ChangeEvent,
  type ReactNode,
  useCallback,
  useId,
  useState,
} from "react";
import { ChevronDownIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { NativeCheckbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { t } from "@/lib/i18n";
import type { ProjectBrand } from "@/shared/brand";
import {
  type DesignImport,
  type DesignSelection,
  selectionError,
} from "@/shared/design-import";
import { SettingsGroup } from "./settings-group";

type ImportChange = (
  event: ChangeEvent<HTMLInputElement | HTMLSelectElement>
) => void;
const PATH_SEPARATOR = /[\\/]/;
const FONT_ROLE_ORDER = ["display", "body", "mono"] as const;
const FONT_ROLES = {
  body: t("Body text"),
  display: t("Headings"),
  mono: t("Code"),
} as const;

export function DesignImportReview({
  data,
  selection,
  current,
  loading,
  onChange,
  onReplace,
  onApply,
  onCancel,
}: {
  data: DesignImport;
  selection: DesignSelection;
  current: ProjectBrand | null;
  loading: boolean;
  onChange: ImportChange;
  onReplace: () => void;
  onApply: () => void;
  onCancel: () => void;
}) {
  const nameId = useId();
  const colors = selection.colors.filter((entry) => entry.selected);
  const fonts = selection.fonts.filter((entry) => entry.role);
  const families = [
    ...new Map(data.fonts.map((font) => [font.family, font])).values(),
  ];
  const invalid = selectionError(selection);
  return (
    <SettingsGroup
      description={t(
        "Choose what to add to your brand. Existing values stay unless you select a replacement."
      )}
      title={t("Review design import")}
    >
      <fieldset className="@container grid min-w-0 gap-4" disabled={loading}>
        <legend className="sr-only">{t("Import selection")}</legend>
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-card p-3">
          <div className="min-w-0 flex-1 basis-48">
            <p className="break-words text-sm">
              {data.document.file.source?.split(PATH_SEPARATOR).at(-1) ??
                "DESIGN.md"}
            </p>
            <p className="mt-0.5 text-muted-foreground text-xs tabular-nums">
              {selection.colors.length} {t("colors ·")} {families.length}{" "}
              {t("font families")}{" "}
            </p>
          </div>
          <Button onClick={onReplace} size="sm" type="button" variant="ghost">
            {loading ? t("Reading…") : t("Replace file")}
          </Button>
        </div>
        {data.name ? (
          <label
            className="flex min-h-10 cursor-pointer items-center gap-3 text-sm"
            htmlFor={nameId}
          >
            <NativeCheckbox
              checked={selection.name}
              id={nameId}
              name="name"
              onChange={onChange}
            />
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] text-muted-foreground leading-5">
                {t("Brand name")}{" "}
              </span>
              <span className="mt-1 block break-words">{data.name}</span>
            </span>
            <span className="max-w-[45%] break-words text-muted-foreground text-xs">
              {importChangeLabel(current?.name, selection.name)}
            </span>
          </label>
        ) : null}
        <div className="grid @min-[640px]:grid-cols-2 gap-6">
          {selection.colors.length ? (
            <div className="min-w-0">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="font-medium text-sm">{t("Colors")}</span>
                <span className="text-[11px] text-muted-foreground tabular-nums leading-5">
                  {colors.length} {t("of")} {selection.colors.length}{" "}
                  {t("selected")}{" "}
                </span>
              </div>
              <section
                aria-label={t("Imported colors")}
                className="max-h-80 overflow-y-auto overscroll-contain"
              >
                {selection.colors.map((entry, index) => (
                  <ImportColorRow
                    color={data.colors[entry.token]}
                    current={current?.colors[entry.role.trim()]}
                    entry={entry}
                    index={index}
                    key={entry.token}
                    onChange={onChange}
                  />
                ))}
              </section>
            </div>
          ) : null}
          {families.length ? (
            <div className="min-w-0">
              <div className="mb-2 flex items-center justify-between gap-4">
                <h4 className="font-medium text-sm">{t("Typography")}</h4>
                <span className="text-[11px] text-muted-foreground tabular-nums leading-5">
                  {fonts.length} {t("of 3 roles selected")}{" "}
                </span>
              </div>
              <div className="grid gap-1">
                {FONT_ROLE_ORDER.map((role) => {
                  const selected = selection.fonts.find(
                    (entry) => entry.role === role
                  );
                  const family =
                    data.fonts.find((font) => font.token === selected?.token)
                      ?.family ?? "";
                  const previous = current?.typography[role]?.family;
                  return (
                    <div
                      className="flex min-h-11 items-center justify-between gap-3"
                      key={role}
                    >
                      <div className="min-w-0 flex-1">
                        <label
                          className="text-xs leading-5"
                          htmlFor={`import-font-${role}`}
                        >
                          {FONT_ROLES[role]}
                        </label>
                        <p className="break-words text-[11px] text-muted-foreground leading-5">
                          {fontChangeLabel(previous, family)}
                        </p>
                      </div>
                      <NativeSelect
                        className="w-1/2 shrink-0 [&_select]:truncate [&_select]:text-xs"
                        id={`import-font-${role}`}
                        name={`font:${role}`}
                        onChange={onChange}
                        value={family}
                      >
                        <option value="">
                          {previous
                            ? t("Keep current font")
                            : t("Do not import")}
                        </option>
                        {families.map((font) => (
                          <option key={font.family} value={font.family}>
                            {fontName(font.family)}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
        {families.length ? (
          <ImportDisclosure
            description={t("{0} text styles", data.fonts.length)}
            title={t("Found in the document")}
          >
            <div className="grid gap-4">
              {families.map((font) => {
                const matches = data.fonts.filter(
                  (item) => item.family === font.family
                );
                return (
                  <div className="grid gap-1" key={font.family}>
                    <p className="break-words text-sm">{font.family}</p>
                    <p className="text-muted-foreground text-xs">
                      {t("Weights:")}{" "}
                      {[...new Set(matches.map((item) => item.weight))].join(
                        ", "
                      )}
                    </p>
                    <p className="break-words text-muted-foreground text-xs">
                      {t("Used for:")}{" "}
                      {matches.map((item) => item.token).join(", ")}
                    </p>
                  </div>
                );
              })}
            </div>
          </ImportDisclosure>
        ) : null}
        <ImportDisclosure
          description={
            data.warnings.length
              ? t(
                  "{0} {1} to review",
                  data.warnings.length,
                  data.warnings.length === 1 ? "note" : "notes"
                )
              : t("Original design guidance")
          }
          title={t("Document & notes")}
        >
          {data.warnings.length ? (
            <ul className="mb-4 grid list-disc gap-2 ps-4 text-muted-foreground text-xs leading-relaxed">
              {data.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-background/60 p-3 text-xs leading-relaxed">
            {data.document.markdown}
          </pre>
        </ImportDisclosure>
        <div className="grid gap-3">
          <p className="text-muted-foreground text-xs leading-relaxed">
            {t(
              "The document will be attached as design guidance. Your explicit brand settings take priority. Import adds changes to the draft; save the project to keep them."
            )}{" "}
          </p>
          {invalid ? (
            <p className="text-destructive text-sm" role="alert">
              {invalid}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-end gap-3">
            <p
              className="me-auto text-muted-foreground text-xs tabular-nums"
              role="status"
            >
              {colors.length} {t("colors ·")} {fonts.length} {t("font roles")}{" "}
              {selection.name && data.name ? " · brand name" : ""}
            </p>
            <Button onClick={onCancel} size="sm" type="button" variant="ghost">
              {t("Cancel import")}{" "}
            </Button>
            <Button disabled={!!invalid} onClick={onApply} type="button">
              {t("Import into draft")}{" "}
            </Button>
          </div>
        </div>
      </fieldset>
    </SettingsGroup>
  );
}

function fontName(family: string) {
  return family.split(",")[0].replaceAll('"', "").replaceAll("'", "").trim();
}
function fontChangeLabel(previous: string | undefined, selected: string) {
  if (!selected) {
    return previous ? t("Keeping {0}", fontName(previous)) : t("Not set");
  }
  if (previous === selected) {
    return t("Already in use");
  }
  return previous ? t("Replaces {0}", fontName(previous)) : t("New font");
}

function ImportDisclosure({
  title,
  description,
  preview,
  children,
}: {
  title: string;
  description: string;
  preview?: ReactNode;
  children: ReactNode;
}) {
  return (
    <details className="group/import min-w-0">
      <summary className="flex min-h-7 cursor-pointer list-none items-center gap-3 rounded-sm outline-offset-4 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
          <span className="block text-sm">{title}</span>
          <span className="block text-muted-foreground text-xs tabular-nums">
            {description}
          </span>
        </span>
        {preview}
        <ChevronDownIcon
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground group-open/import:rotate-180"
        />
      </summary>
      <div className="min-w-0 pt-3 pb-1">{children}</div>
    </details>
  );
}

function ImportColorRow({
  color,
  current,
  entry,
  index,
  onChange,
}: {
  color: string;
  current: string | undefined;
  entry: DesignSelection["colors"][number];
  index: number;
  onChange: ImportChange;
}) {
  const checkboxId = useId();
  const [editing, setEditing] = useState(false);
  const toggleEditing = useCallback(() => setEditing((open) => !open), []);
  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-2">
        <label
          className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2"
          htmlFor={checkboxId}
        >
          <NativeCheckbox
            aria-label={`${entry.token}: ${color}`}
            checked={entry.selected}
            id={checkboxId}
            name={`color:${index}`}
            onChange={onChange}
          />
          <span
            aria-hidden="true"
            className="size-5 shrink-0 rounded-sm"
            style={{ background: color }}
          />
          <span className="min-w-0 flex-1">
            <span className="block break-words text-xs leading-5">
              {entry.role || entry.token}
            </span>
            <span className="block text-[11px] text-muted-foreground leading-5">
              {importChangeLabel(current, entry.selected)}
            </span>
          </span>
          <span className="shrink-0 font-mono text-[11px] text-muted-foreground leading-5">
            {color}
          </span>
        </label>
        <Button
          aria-expanded={editing}
          aria-label={t("Edit role for {0}", entry.token)}
          className="h-7 px-1.5 text-[11px]"
          onClick={toggleEditing}
          size="sm"
          type="button"
          variant="secondary"
        >
          {editing ? t("Done") : t("Edit")}
        </Button>
      </div>
      {editing ? (
        <div className="grid gap-2 ps-7">
          <label
            className="text-muted-foreground text-xs"
            htmlFor={`import-color-${index}`}
          >
            {t("Import as")}{" "}
          </label>
          <Input
            id={`import-color-${index}`}
            name={`role:${index}`}
            onChange={onChange}
            value={entry.role}
          />
          <p className="text-muted-foreground text-xs">
            {t("Select the color again after changing its role.")}{" "}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function importChangeLabel(current: string | undefined, selected: boolean) {
  if (current) {
    return `${selected ? t("Replaces") : t("Keeps")} ${current}`;
  }
  return selected ? t("New") : t("Not imported");
}
