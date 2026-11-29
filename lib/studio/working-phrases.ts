import { t } from "@/lib/i18n";
export const WORKING_PHRASES = [
  t("Storyboarding…"),
  t("Keyframing…"),
  t("Choreographing…"),
  t("Easing the curves…"),
  t("Timing the beats…"),
  t("Framing the shot…"),
  t("Blocking the scene…"),
  t("Tweening…"),
  t("Staging the entrance…"),
  t("Cutting on the beat…"),
  t("Color grading…"),
  t("Lining up the cuts…"),
  t("Dialing in the spring…"),
  t("Polishing transitions…"),
  t("Sketching frames…"),
  t("Setting the pace…"),
] as const;

export function workingPhrase(step: number): string {
  const count = WORKING_PHRASES.length;
  const index = ((Math.trunc(step) % count) + count) % count;
  return WORKING_PHRASES[index] ?? WORKING_PHRASES[0];
}
