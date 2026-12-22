"use client";

import { useState } from "react";

/** E-Mail-Adresse zum Abschreiben plus Kopier-Knopf (für Leute ohne Mailprogramm). */
export default function CopyEmail({
  email,
  label,
  copy,
  copied,
}: {
  email: string;
  label: string;
  copy: string;
  copied: string;
}) {
  const [done, setDone] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      // Fallback für ältere Browser
      const ta = document.createElement("textarea");
      ta.value = email;
      ta.setAttribute("readonly", "");
      ta.style.position = "absolute";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {}
      ta.remove();
    }
    setDone(true);
    window.setTimeout(() => setDone(false), 2200);
  }

  return (
    <div className="copy-email">
      <p className="copy-email__label">{label}</p>
      <div className="copy-email__row">
        <a className="copy-email__address" href={`mailto:${email}`}>
          {email}
        </a>
        <button type="button" className={`copy-email__btn ${done ? "is-done" : ""}`} onClick={onCopy}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {done ? (
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            ) : (
              <>
                <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
                <path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
              </>
            )}
          </svg>
          <span aria-live="polite">{done ? copied : copy}</span>
        </button>
      </div>
    </div>
  );
}
