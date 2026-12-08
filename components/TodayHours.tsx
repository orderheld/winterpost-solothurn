"use client";

import { useEffect, useState } from "react";

import { Clock } from "@/components/Icons";
import type { Dict, Locale } from "@/lib/i18n";
import { openingHours, site, specialHours, type Weekday } from "@/lib/site";

type Labels = Dict["nav"];
export type Slot = [string, string | null];

export type HoursState =
  | {
      kind: "day";
      day: "today" | "tomorrow";
      /** Jetzt geöffnet bis (null = offenes Ende); undefined = gerade geschlossen */
      openUntil?: string | null;
      /** Weitere Zeitfenster dieses Tages, die noch kommen */
      slots: Slot[];
    }
  | { kind: "closed" }
  | { kind: "none" };

const TZ = "Europe/Zurich";

/** Datum (YYYY-MM-DD), Wochentag und Minuten seit Mitternacht in Solothurner Zeit. */
function zurich(d: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: parts.weekday as Weekday,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

/** Zeitfenster eines Tages: Sonderöffnungszeiten gehen vor, sonst Wochenplan. */
function slotsFor(date: string, weekday: Weekday): Slot[] {
  const special = specialHours.find((s) => s.date === date);
  if (special) return special.opens ? [[special.opens, special.closes ?? null]] : [];
  return openingHours.find((o) => o.days.includes(weekday))?.slots ?? [];
}

function compute(now: Date): HoursState {
  if (now < new Date(site.openingIso) || now >= new Date(site.closingIso)) return { kind: "none" };
  const today = zurich(now);
  const slots = slotsFor(today.date, today.weekday);

  const current = slots.find(([a, b]) => toMin(a) <= today.minutes && (b === null || today.minutes < toMin(b)));
  const rest = slots.filter(([a]) => toMin(a) > today.minutes);
  if (current) return { kind: "day", day: "today", openUntil: current[1], slots: rest };
  if (rest.length) return { kind: "day", day: "today", slots: rest };

  // Heute vorbei: morgen anzeigen (12 Uhr Ortszeit morgen ist sicher der nächste Tag).
  const noonTomorrow = new Date(`${today.date}T12:00:00Z`);
  noonTomorrow.setUTCDate(noonTomorrow.getUTCDate() + 1);
  if (noonTomorrow >= new Date(site.closingIso)) return { kind: "none" };
  const tomorrow = zurich(noonTomorrow);
  const next = slotsFor(tomorrow.date, tomorrow.weekday);
  return next.length ? { kind: "day", day: "tomorrow", slots: next } : { kind: "closed" };
}

/** Aktueller Öffnungsstatus, alle 30 Sekunden neu berechnet (null bis nach dem Laden). */
export function useHoursState() {
  const [state, setState] = useState<HoursState | null>(null);
  useEffect(() => {
    const tick = () => setState(compute(new Date()));
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  return state;
}

/** Zeitformat: 17:00 → 17 (FR: 17h), 17:30 bleibt 17:30 (FR: 17h30). */
export function formatTime(v: string, lang: Locale) {
  return lang === "fr" ? v.replace(":00", "h").replace(":", "h") : v.replace(":00", "");
}

export default function TodayHours({ labels, lang }: { labels: Labels; lang: Locale }) {
  const state = useHoursState();
  const t = (v: string) => formatTime(v, lang);
  const range = ([a, b]: Slot) => (b ? `${t(a)}–${t(b)}` : `${labels.from} ${t(a)}`);
  const sfx = labels.timeSuffix;

  let text = labels.hours;
  let open = false;
  if (state?.kind === "day" && state.openUntil !== undefined) {
    open = true;
    text = state.openUntil ? `${labels.openNow} · ${labels.until} ${t(state.openUntil)}${sfx}` : labels.openNow;
  } else if (state?.kind === "day") {
    text = `${state.day === "today" ? labels.today : labels.tomorrow} ${state.slots.map(range).join(" & ")}${sfx}`;
  } else if (state?.kind === "closed") {
    text = `${labels.today} ${labels.closed}`;
  }

  return (
    <a
      href="#oeffnungszeiten"
      className={`today-hours ${open ? "is-open" : ""}`}
      aria-label={`${labels.hoursAria}: ${text}`}
      title={labels.hoursAria}
    >
      {state && state.kind !== "none" ? (
        <span className="today-hours__dot" aria-hidden="true" />
      ) : (
        <Clock className="today-hours__icon" />
      )}
      <span className="today-hours__text" suppressHydrationWarning>
        {text}
      </span>
    </a>
  );
}
