"use client";

import { formatTime, useHoursState, type Slot } from "@/components/TodayHours";
import type { Dict, Locale } from "@/lib/i18n";

/**
 * Heutige Öffnungszeiten im Hero, z. B. „Heute bis 21 Uhr“,
 * „Heute 12–14 und 17–21 Uhr“ oder nach Schluss „Morgen 12–22 Uhr“.
 * Grüner Punkt = jetzt geöffnet.
 */
export default function HeroHours({ labels, lang }: { labels: Dict["nav"]; lang: Locale }) {
  const state = useHoursState();
  const t = (v: string) => formatTime(v, lang);
  const range = ([a, b]: Slot) => (b ? `${t(a)}⁠–⁠${t(b)}` : `${labels.from} ${t(a)}`);
  const sfx = labels.timeSuffix;

  if (state?.kind === "none") return null;

  let text = "";
  let open = false;
  if (state?.kind === "day") {
    const parts = state.slots.map(range);
    if (state.openUntil) {
      open = true;
      parts.unshift(`${labels.until} ${t(state.openUntil)}${parts.length ? sfx : ""}`);
    } else if (state.openUntil === null) {
      open = true;
      parts.unshift(labels.openNow);
    }
    text = `${state.day === "today" ? labels.today : labels.tomorrow} ${parts.join(` ${labels.and} `)}${sfx}`;
  } else if (state?.kind === "closed") {
    text = `${labels.today} ${labels.closed}`;
  }

  return (
    <a
      href="#oeffnungszeiten"
      className={`today-hours today-hours--hero ${open ? "is-open" : ""}`}
      style={text ? undefined : { visibility: "hidden" }}
      aria-label={`${labels.hoursAria}: ${text}`}
      title={labels.hoursAria}
    >
      <span className="today-hours__dot" aria-hidden="true" />
      <span suppressHydrationWarning>{text || labels.hours}</span>
    </a>
  );
}
