"use client";

import { formatTime, useHoursState, type Slot } from "@/components/TodayHours";
import type { Dict, Locale } from "@/lib/i18n";

/**
 * Stempel im Hero: heutige Öffnungszeiten, z. B. „Heute bis 21 Uhr“,
 * „Heute 12–14 und 17–21 Uhr“ oder nach Schluss „Morgen 12–22 Uhr“.
 */
export default function HeroHours({ labels, lang }: { labels: Dict["nav"]; lang: Locale }) {
  const state = useHoursState();
  const t = (v: string) => formatTime(v, lang);
  const range = ([a, b]: Slot) => (b ? `${t(a)}\u2060–\u2060${t(b)}` : `${labels.from} ${t(a)}`);
  const sfx = labels.timeSuffix;

  let small = labels.today;
  let main = "";
  if (state?.kind === "day") {
    small = state.day === "today" ? labels.today : labels.tomorrow;
    const parts = state.slots.map(range);
    if (state.openUntil) parts.unshift(`${labels.until} ${t(state.openUntil)}${parts.length ? sfx : ""}`);
    else if (state.openUntil === null) parts.unshift(labels.openNow);
    main = parts.join(` ${labels.and} `) + sfx;
  } else if (state?.kind === "closed") {
    main = labels.closed;
  }

  if (state?.kind === "none") return null;

  return (
    <a
      href="#oeffnungszeiten"
      className="rubber-stamp rubber-stamp--link"
      style={main ? undefined : { visibility: "hidden" }}
      aria-label={`${labels.hoursAria}: ${small} ${main}`}
    >
      <span className="rubber-stamp__small">{small}</span>{" "}
      <span suppressHydrationWarning>{main || "00–00"}</span>
    </a>
  );
}
