import { site } from "@/lib/site";

/**
 * Aktuelle Zeit für saisonabhängige Inhalte. Zum Testen der Nachsaison lokal:
 * SEASON_NOW=2027-01-05T10:00:00+01:00 npm run build
 */
export function seasonNow() {
  const override = process.env.SEASON_NOW;
  return override ? new Date(override) : new Date();
}

/** Nach dem letzten Betriebstag (3.1.2027): Website zeigt „Saison beendet“
 *  und sammelt Anfragen für die nächste Saison. Die Seite wird stündlich
 *  neu erzeugt (revalidate), die Umstellung passiert also automatisch. */
export function isSeasonOver(now = seasonNow()) {
  return now.getTime() >= new Date(site.closingIso).getTime();
}
