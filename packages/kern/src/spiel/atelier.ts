/**
 * Atelier der Malerin (ADR 0010): Aufträge zum Umdekorieren und die Briefe dazu. Der laufende Auftrag steht im Stand
 * (`atelier.auftrag`), die Bilder nicht: Die App malt, was hier bestellt ist, und meldet mit `liefereEntwuerfe` oder
 * `erstatteUmdekorieren`, wie es ausging. So überlebt ein bezahlter Auftrag das Schließen des Fensters und der Seite.
 */
import { ATELIER_BRIEF, DEKO_RAUM_AKKUSATIV } from './daten/atelier.ts';
import { GEBAEUDE, KOSTEN } from './daten/wirtschaft.ts';
import { fuelleText, gebaeudeStufe } from './grundlagen.ts';
import { briefschluss, schreibeBrief } from './post.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichAtelierbrief } from './sprechtexte.ts';
import { preisNachGrad, stellwerte } from './stellwerte.ts';
import {
  type AtelierAuftrag, type AtelierBriefziel, type AtelierDekoEintrag, type DekoRaumId, type GebaeudeId, type Spielstand,
  Spielfehler,
} from './typen.ts';

/** Zugehöriges Gebäude je umdekorierbarem Raum (für Ausbaustufe & kostenloses Neumalen nach Ausbau; `null` = immer Stufe 1). */
export const DEKO_RAUM_GEBAEUDE = {
  kontor: 'kontor',
  stall: 'stall',
  bruthaus: 'bruthaus',
  labor: 'labor',
  box: 'stall',
  trainingsplatz: null,
  trophaeenzimmer: 'kontor',
} as const satisfies Readonly<Record<DekoRaumId, GebaeudeId | null>>;

/** Aktuelle Ausbaustufe eines umdekorierbaren Raums (0 = zugehöriges Gebäude noch nicht gebaut). */
export function dekoRaumStufe(stand: Spielstand, raum: DekoRaumId): number {
  const gebaeude = DEKO_RAUM_GEBAEUDE[raum];
  if (gebaeude === null) return 1;
  return gebaeudeStufe(stand, gebaeude);
}

/** Wurde der Raum auf einer niedrigeren Stufe umdekoriert, sodass das Neumalen der neuen Ausbaustufe kostenlos ist? */
export function istUmdekorierenKostenlosNachAusbau(stand: Spielstand, raum: DekoRaumId): boolean {
  const eintrag = stand.atelier.deko[raum];
  if (!eintrag) return false;
  return dekoRaumStufe(stand, raum) > eintrag.stufe;
}

/** Gebühr der Malerin für das Umdekorieren eines Raums (0 Gold nach Gebäude-Ausbau, sonst `KOSTEN.umdekorieren` nach Grad). */
export function umdekorierPreis(stand: Spielstand, raum: DekoRaumId): number {
  if (istUmdekorierenKostenlosNachAusbau(stand, raum)) return 0;
  return preisNachGrad(stellwerte(stand), KOSTEN.umdekorieren);
}

/** Prüft einen Umdekorier-Auftrag; liefert den Sperrgrund oder `null`. */
export function pruefeUmdekorieren(stand: Spielstand, raum: DekoRaumId, beschreibung: string): string | null {
  if (!(raum in DEKO_RAUM_GEBAEUDE)) return 'Unbekannter Raum.';
  if (stand.atelier.auftrag) return 'Die Malerin arbeitet noch an deinem letzten Auftrag.';
  if (dekoRaumStufe(stand, raum) < 1) {
    const g = DEKO_RAUM_GEBAEUDE[raum]!;
    return `${GEBAEUDE[g].name} muss zuerst gebaut werden.`;
  }
  if (beschreibung.trim().length < 3) return 'Bitte beschreibe kurz, wie der Raum aussehen soll.';
  const preis = umdekorierPreis(stand, raum);
  if (stand.gestuet.geld < preis) return `Dir fehlen ${Math.ceil(preis - stand.gestuet.geld)} Gold.`;
  return null;
}

/**
 * Beauftragt die Malerin mit Entwürfen für eine Ansicht eines Raums: zieht die Gebühr ab (0 Gold nach Ausbau), merkt
 * Ausbaustufe und Beschreibung und legt den Auftrag an. `ansicht` benennt das Bild in der App; der Kern reicht es nur durch.
 */
export function beauftrageUmdekorieren(stand: Spielstand, raum: DekoRaumId, ansicht: string, beschreibung: string): Spielstand {
  const grund = pruefeUmdekorieren(stand, raum, beschreibung);
  if (grund) throw new Spielfehler('umdekorierenNichtMoeglich', grund);
  const bezahlt = umdekorierPreis(stand, raum);
  const wunsch = beschreibung.trim();
  const eintrag: AtelierDekoEintrag = { stufe: dekoRaumStufe(stand, raum), beschreibung: wunsch };
  return {
    ...stand,
    gestuet: { ...stand.gestuet, geld: stand.gestuet.geld - bezahlt },
    atelier: {
      deko: { ...stand.atelier.deko, [raum]: eintrag },
      auftrag: { raum, ansicht, beschreibung: wunsch, bezahlt, vorher: stand.atelier.deko[raum] ?? null },
    },
  };
}

function laufenderAuftrag(stand: Spielstand): AtelierAuftrag {
  const auftrag = stand.atelier.auftrag;
  if (!auftrag) throw new Spielfehler('keinAtelierAuftrag', 'Die Malerin hat gerade keinen Auftrag.');
  return auftrag;
}

function schreibeAtelierBrief(stand: Spielstand, ziel: AtelierBriefziel, name: string, folgen: readonly string[] = [], drachenId?: string): Spielstand {
  const t = ATELIER_BRIEF.anlass[ziel.art];
  return schreibeBrief(stand, {
    art: 'atelier', absender: ATELIER_BRIEF.absender, betreff: t.betreff.replace('{name}', name),
    text: `${fuelleText(t.text, null, { name })}\n\n${briefschluss(ATELIER_BRIEF.gruss, ATELIER_BRIEF.absender)}`,
    atelier: ziel, aufnahmen: aufnahmen(sprichAtelierbrief(ziel.art)), ...(folgen.length > 0 ? { folgen } : {}), ...(drachenId ? { drachenId } : {}),
  });
}

/** Die Entwürfe des laufenden Auftrags sind fertig. `brief`: Die Malerin schreibt es dem Spieler (er ist nicht im Atelier). */
export function liefereEntwuerfe(stand: Spielstand, brief: boolean): Spielstand {
  const { raum, ansicht } = laufenderAuftrag(stand);
  const s: Spielstand = { ...stand, atelier: { deko: stand.atelier.deko } };
  return brief ? schreibeAtelierBrief(s, { art: 'entwuerfe', raum, ansicht }, DEKO_RAUM_AKKUSATIV[raum]) : s;
}

/** Beendet den laufenden Auftrag ohne Entwürfe (gescheitert oder zurückgezogen): Gold und Vorzustand kommen zurück. */
export function erstatteUmdekorieren(stand: Spielstand, brief: boolean): Spielstand {
  const { raum, ansicht, bezahlt, vorher } = laufenderAuftrag(stand);
  const { [raum]: _, ...uebrige } = stand.atelier.deko;
  const s: Spielstand = {
    ...stand,
    gestuet: { ...stand.gestuet, geld: stand.gestuet.geld + bezahlt },
    atelier: { deko: vorher ? { ...uebrige, [raum]: vorher } : uebrige },
  };
  if (!brief) return s;
  return schreibeAtelierBrief(s, { art: 'ohneEntwurf', raum, ansicht }, DEKO_RAUM_AKKUSATIV[raum], bezahlt > 0 ? [`${bezahlt} Gold zurück`] : []);
}

/** Die Malerin meldet, dass das Porträt eines Drachen fertig ist. */
export function meldePortraet(stand: Spielstand, drachenId: string): Spielstand {
  const d = stand.drachen[drachenId];
  if (!d) throw new Spielfehler('unbekannterDrache', 'Diesen Drachen gibt es nicht.');
  return schreibeAtelierBrief(stand, { art: 'portraet' }, d.rufname, [], drachenId);
}
