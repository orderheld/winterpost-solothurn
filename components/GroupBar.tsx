"use client";

import { useEffect, useState } from "react";
import { Mail } from "@/components/Icons";

/**
 * Fester „Gruppe anfragen“-Knopf unten auf dem Handy. Öffnet die vorbereitete
 * E-Mail. Blendet sich aus, solange der Gruppen-Abschnitt (mit eigenem Knopf)
 * oder der Fuss der Seite sichtbar ist, damit nichts doppelt ist oder verdeckt.
 */
export default function GroupBar({ href, label }: { href: string; label: string }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const targets = ["reservation", "kontakt"]
      .map((id) => document.getElementById(id))
      .concat(document.querySelector("footer"))
      .filter((el): el is HTMLElement => !!el);
    if (!targets.length || !("IntersectionObserver" in window)) return;
    const visible = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target);
          else visible.delete(e.target);
        }
        setHidden(visible.size > 0);
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);

  return (
    <div className={`group-bar ${hidden ? "is-hidden" : ""}`} aria-hidden={hidden || undefined}>
      <a href={href} className="btn btn--red group-bar__btn" tabIndex={hidden ? -1 : undefined}>
        <Mail className="btn__icon" /> {label}
      </a>
    </div>
  );
}
