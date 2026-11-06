/**
 * Wochenabschluss (ADR 0003): offene Starts auflösen, füttern, wachsen, trainieren,
 * Kosten abrechnen, Eier schlüpfen lassen, Markt erholen, Wochenbericht erstellen.
 */
import { LEBENSPHASEN } from './daten/aufzucht.ts';
import { KOSTEN } from './daten/wirtschaft.ts';
import { entwickleDrache } from './aufzucht.ts';
import {
  JAHRESZEIT_NAMEN, belegteStallplaetze, istZuchtreif, kalender, lebensphase, mitDrache, phaenotypVon, planVon,
  stallDrachen, zufallsstrom,
} from './grundlagen.ts';
import { marktWoche } from './markt.ts';
import { veranstaltung, werteStartAus } from './wettbewerb.ts';
import { zuchtnotizbuch } from './wissen.ts';
import { brutWoche } from './zucht.ts';
import type { Ereignis, Spielstand, Wochenbericht } from './typen.ts';

const PHASEN_NAMEN = Object.fromEntries(LEBENSPHASEN.map((p) => [p.phase, p.name])) as Record<string, string>;

function anzahlErschlossen(stand: Spielstand): Map<string, number> {
  const n = new Map<string, number>();
  for (const [id, loci] of Object.entries(zuchtnotizbuch(stand))) n.set(id, Object.values(loci).filter((g) => g.sicherheit === 1).length);
  return n;
}

export function beendeWoche(stand: Spielstand): { stand: Spielstand; bericht: Wochenbericht } {
  const ereignisse: Ereignis[] = [];
  const datum = kalender(stand.woche);
  let s = stand;
  const erschlossenVorher = anzahlErschlossen(s);

  // 1. Nicht ausgewertete Starts dieser Woche übernimmt der beste Coach.
  for (const start of s.wettbewerb.offeneStarts.filter((x) => x.woche <= s.woche)) {
    const r = werteStartAus(s, start.id, 'coach');
    s = r.stand;
    ereignisse.push({
      art: 'wettbewerb',
      text: `${s.drachen[start.drachenId]?.name}: Platz ${r.ergebnis.platz} von ${r.ergebnis.teilnehmer} bei „${veranstaltung(start.veranstaltungId).name}“ (Coach)`
        + (r.ergebnis.preisgeld > 0 ? `, ${r.ergebnis.preisgeld} Gold` : ''),
      drachenId: start.drachenId,
    });
  }

  // 2. Fütterung, Wachstum, Training; Phasenwechsel.
  let futter = 0;
  for (const d of stallDrachen(s)) {
    const ph = phaenotypVon(d);
    const phase = lebensphase(d, s.woche, ph);
    const r = entwickleDrache(d, planVon(s, d, phase), phase, s.woche, ph);
    futter += r.kosten;
    ereignisse.push(...r.ereignisse);
    s = mitDrache(s, r.drache);
    const neuePhase = lebensphase(r.drache, s.woche + 1, ph);
    if (neuePhase !== phase) {
      ereignisse.push({
        art: 'phasenwechsel',
        text: `${d.name} ist jetzt ${PHASEN_NAMEN[neuePhase] ?? 'alt'}${istZuchtreif(neuePhase) && !istZuchtreif(phase) ? ' und zuchtreif' : ''}.`,
        drachenId: d.id,
      });
    }
  }

  // 3. Laufende Kosten dieser Woche.
  const unterhalt = KOSTEN.unterhaltJeDrache * stallDrachen(s).length;
  const personal = s.personal.reduce((summe, p) => summe + p.gehalt, 0);
  const ueberbelegt = Math.max(0, belegteStallplaetze(s) - s.gestuet.stallplaetze);
  const notunterbringung = KOSTEN.notunterbringung * ueberbelegt;
  if (ueberbelegt > 0) ereignisse.push({ art: 'warnung', text: `Der Stall ist um ${ueberbelegt} ${ueberbelegt === 1 ? "Platz" : "Plätze"} überbelegt (Notunterbringung).` });

  // 4. Neue Woche: Schlupf, Jahreszeit, Markt.
  s = { ...s, woche: s.woche + 1 };
  const neu = kalender(s.woche);
  const brutStrom = zufallsstrom(s);
  const brut = brutWoche(brutStrom.stand, brutStrom.zufall);
  s = brut.stand;
  ereignisse.push(...brut.ereignisse);

  let verbandsgebuehr = 0;
  if (neu.jahr !== datum.jahr) {
    const zuchttiere = stallDrachen(s).filter((d) => istZuchtreif(lebensphase(d, s.woche))).length;
    verbandsgebuehr = KOSTEN.verbandsgebuehr * zuchttiere;
    ereignisse.push({ art: 'neuesJahr', text: `Jahr ${neu.jahr} beginnt. Verbandsgebühr für ${zuchttiere} Zuchttiere: ${verbandsgebuehr} Gold.` });
  }
  if (neu.jahreszeit !== datum.jahreszeit) ereignisse.push({ art: 'jahreszeit', text: `Der ${JAHRESZEIT_NAMEN[neu.jahreszeit]} beginnt.` });

  const markt = marktWoche(s);
  s = markt.stand;
  if (markt.aufgefrischt) ereignisse.push({ art: 'markt', text: `Der Händler bietet ${s.markt.angebot.length} neue Tiere an.` });

  // 5. Abrechnung; weiche Insolvenz über den Gönner.
  futter = Math.round(futter);
  const ausgaben = futter + unterhalt + personal + notunterbringung + verbandsgebuehr;
  s = { ...s, gestuet: { ...s.gestuet, geld: Math.round((s.gestuet.geld - ausgaben) * 10) / 10 } };
  if (s.gestuet.geld < 0) {
    ereignisse.push({ art: 'insolvenz', text: `Ein Gönner übernimmt ${-s.gestuet.geld} Gold Schulden – der Ruf leidet.` });
    s = {
      ...s,
      gestuet: { ...s.gestuet, geld: 0, ruf: Math.max(0, s.gestuet.ruf - KOSTEN.goennerRufverlust), goennerHilfen: s.gestuet.goennerHilfen + 1 },
    };
  }

  // 6. Neue Erkenntnisse im Zuchtnotizbuch.
  const erschlossenNachher = anzahlErschlossen(s);
  for (const [id, n] of erschlossenNachher) {
    if (n > (erschlossenVorher.get(id) ?? 0) && s.drachen[id]?.status === 'stall') {
      ereignisse.push({ art: 'notizbuch', text: `Zuchtnotizbuch: neuer Genotyp für ${s.drachen[id]!.name} erschlossen.`, drachenId: id });
    }
  }

  return {
    stand: s,
    bericht: {
      woche: stand.woche,
      jahr: datum.jahr,
      wocheImJahr: datum.wocheImJahr,
      jahreszeit: datum.jahreszeit,
      ereignisse,
      finanzen: { futter, unterhalt, personal, notunterbringung, verbandsgebuehr, ausgaben, kontostand: s.gestuet.geld },
    },
  };
}
