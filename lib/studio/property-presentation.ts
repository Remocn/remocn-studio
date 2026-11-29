import { t } from "@/lib/i18n";
import type { StudioField } from "@/shared/studio-document";

export type PropertyTab = "appearance" | "animation";
const CAMEL = /([a-z0-9])([A-Z])/g;
const SEPARATORS = /[_-]+/g;
const MOTION_GROUP =
  /^(motion|animation|entry|exit|timing|spring|physics)(\b|[._-])/i;
const MOTION_FIELD =
  /^(entry|exit|spring|animation|transition)[A-Z_.-]|^(spring|easing|damping|stiffness|mass|words|delay|duration)$/;
const LABELS: Record<string, string> = {
  align: t("Alignment"),
  damping: t("Damping"),
  easing: t("Easing"),
  end: t("End time"),
  entryDistance: t("Entry distance"),
  entryDuration: t("Entry duration"),
  entryEasing: t("Entry easing"),
  entryFrames: t("Entry duration"),
  exitDuration: t("Exit duration"),
  exitEasing: t("Exit easing"),
  exitFrames: t("Exit duration"),
  fill: t("Background color"),
  fontSize: t("Font size"),
  fontWeight: t("Font weight"),
  height: t("Height"),
  letterSpacing: t("Letter spacing"),
  lineHeight: t("Line height"),
  mass: t("Mass"),
  opacity: t("Opacity"),
  padding: t("Padding"),
  radius: t("Corner radius"),
  spring: t("Use spring"),
  start: t("Start time"),
  stiffness: t("Stiffness"),
  width: t("Width"),
  words: t("Animate by word"),
  x: "X",
  y: "Y",
};
const GROUPS: Record<string, string> = {
  Fill: t("Colors"),
  Layout: t("Layout"),
  Motion: t("Motion"),
  Properties: t("Properties"),
  Typography: t("Text"),
};
export function readableLabel(label: string): string {
  const words = label.replace(CAMEL, "$1 $2").replace(SEPARATORS, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
export function propertyLabel(
  field: StudioField,
  fields: readonly StudioField[]
): string {
  if (field.label !== field.id) {
    return field.label;
  }
  if (field.id === "color") {
    return fields.some((item) => item.id === "text")
      ? t("Text color")
      : t("Color");
  }
  return LABELS[field.id] ?? readableLabel(field.label);
}
export function propertyTab(field: StudioField): PropertyTab {
  return field.type === "easing" ||
    MOTION_GROUP.test(field.group ?? "") ||
    MOTION_FIELD.test(field.id) ||
    field.unit === "s" ||
    field.unit === "frames"
    ? "animation"
    : "appearance";
}
export function propertyGroup(field: StudioField): string {
  if (field.group?.trim()) {
    return field.group.trim();
  }
  if (propertyTab(field) === "animation") {
    return "Motion";
  }
  if (
    [
      "text",
      "fontSize",
      "fontWeight",
      "letterSpacing",
      "lineHeight",
      "align",
    ].includes(field.id)
  ) {
    return "Typography";
  }
  if (field.type === "color" || field.id === "opacity") {
    return "Fill";
  }
  if (["x", "y", "width", "height", "radius", "padding"].includes(field.id)) {
    return "Layout";
  }
  return "Properties";
}
export function propertyGroupLabel(group: string): string {
  return GROUPS[group] ?? readableLabel(group);
}
