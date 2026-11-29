import { locale, t } from "@/lib/i18n";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

export function frameTime(frame: number, fps: number): string {
  if (!(Number.isFinite(fps) && fps > 0)) {
    return t("frame {0}", frame);
  }

  const total = Math.max(0, frame) / fps;
  const minutes = Math.floor(total / 60);
  const seconds = Math.floor(total % 60);
  const tenths = Math.floor((total * 10) % 10);

  return `${minutes}:${String(seconds).padStart(2, "0")}.${tenths}`;
}

// The badge on a clip's thumbnail: mm:ss, and h:mm:ss once it earns an hour.
export function clipTime(seconds: number): string | null {
  if (!(Number.isFinite(seconds) && seconds >= 0)) {
    return null;
  }

  const whole = Math.round(seconds);
  const minutes = Math.floor(whole / 60) % 60;
  const rest = String(whole % 60).padStart(2, "0");
  const hours = Math.floor(whole / 3600);

  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}`
    : `${String(minutes).padStart(2, "0")}:${rest}`;
}

export function relativeTime(at: number, now: number): string {
  const elapsed = Math.max(0, now - at);

  if (elapsed < MINUTE) {
    return t("just now");
  }
  if (elapsed < HOUR) {
    return t("{0}m ago", Math.floor(elapsed / MINUTE));
  }
  if (elapsed < DAY) {
    return t("{0}h ago", Math.floor(elapsed / HOUR));
  }
  if (elapsed < WEEK) {
    return t("{0}d ago", Math.floor(elapsed / DAY));
  }

  return new Date(at).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
  });
}

export function elapsedTime(since: number, now: number): string {
  const elapsed = Math.max(0, now - since);

  if (elapsed < MINUTE) {
    return t("<1m");
  }
  if (elapsed < HOUR) {
    return t("{0}m", Math.floor(elapsed / MINUTE));
  }
  if (elapsed < DAY) {
    const hours = Math.floor(elapsed / HOUR);
    const minutes = Math.floor((elapsed % HOUR) / MINUTE);
    return minutes === 0 ? t("{0}h", hours) : t("{0}h {1}m", hours, minutes);
  }

  return t("{0}d", Math.floor(elapsed / DAY));
}

export function runningTime(since: number, now: number): string {
  const elapsed = Math.max(0, now - since);

  if (elapsed < MINUTE) {
    return t("{0}s", Math.floor(elapsed / SECOND));
  }
  if (elapsed < HOUR) {
    const minutes = Math.floor(elapsed / MINUTE);
    const seconds = Math.floor((elapsed % MINUTE) / SECOND);
    return t("{0}m {1}s", minutes, seconds);
  }

  return elapsedTime(since, now);
}

export function shortDay(iso: string): string {
  return new Date(iso).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
  });
}
