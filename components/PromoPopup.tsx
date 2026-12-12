"use client";

import { useEffect, useState } from "react";
import { promo } from "@/lib/site";
import type { Dict } from "@/lib/i18n";

const KEY = "wp-promo";

/** Heutiges Datum in Zürich als JJJJ-MM-TT. */
function todayZurich() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(new Date());
}

/**
 * Kleiner Luftpost-Hinweis (z. B. „Neu: heisse Maroni“), unten rechts bzw. unten auf dem Handy.
 * Kein Modal: verdeckt keinen Inhalt, verschiebt nichts (position: fixed), wird erst nach
 * dem Laden im Browser eingeblendet und erscheint pro Browser höchstens einmal am Tag.
 */
export default function PromoPopup({ t }: { t: Dict["promo"] }) {
  const [state, setState] = useState<"hidden" | "in" | "out">("hidden");

  useEffect(() => {
    if (!promo) return;
    const today = todayZurich();
    if (today < promo.from || today > promo.until) return;
    let seen = "";
    try {
      seen = localStorage.getItem(KEY) ?? "";
    } catch {}
    if (seen === `${promo.id}:${today}`) return;
    const timer = window.setTimeout(() => {
      setState("in");
      try {
        localStorage.setItem(KEY, `${promo!.id}:${today}`);
      } catch {}
    }, 1800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (state !== "in") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setState("out");
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state]);

  if (!promo || state === "hidden") return null;

  return (
    <aside
      className={`promo ${state === "out" ? "promo--out" : ""}`}
      aria-label={t.label}
      onAnimationEnd={() => state === "out" && setState("hidden")}
    >
      <div className="promo__paper">
        <button type="button" className="promo__close" onClick={() => setState("out")} aria-label={t.close}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <span className="promo__stamp" aria-hidden="true">
          {t.stamp}
        </span>
        <svg className="promo__art" viewBox="0 0 96 96" aria-hidden="true">
          {/* Maroni-Tüte mit drei Kastanien und Dampf */}
          <g className="promo__steam">
            <path d="M34 22c-4-5 4-8 0-14" />
            <path d="M48 20c-4-5 4-8 0-14" />
            <path d="M62 22c-4-5 4-8 0-14" />
          </g>
          <path className="promo__bag" d="M18 44h60l-8 44H26z" />
          <path className="promo__bag-band" d="M21.5 60h53l-1.6 9H23.1z" />
          <g className="promo__nut">
            <path d="M24 44c0-9 7-15 13-15s11 5 11 11c0 3-1 4-2 4z" />
            <path d="M48 44c0-11 8-18 15-18s13 7 13 13c0 3-1 5-3 5z" />
            <path d="M36 44c1-9 7-14 12-14s10 5 10 10l-1 4z" />
          </g>
          <g className="promo__shine">
            <path d="M30 37c1-3 3-4 5-4" />
            <path d="M42 36c1-2 3-3 5-3" />
            <path d="M57 33c1-2 3-3 5-3" />
          </g>
        </svg>
        <div className="promo__body">
          <p className="promo__kicker">{t.kicker}</p>
          <p className="promo__title">{t.title}</p>
          <p className="promo__text">
            {t.text} <span className="promo__extra">{t.extra}</span>
          </p>
          <a href={promo.href} className="promo__cta" onClick={() => setState("out")}>
            {t.cta} <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </aside>
  );
}
