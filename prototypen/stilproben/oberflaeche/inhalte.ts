/**
 * Echte Inhalte für die Proben der Fensterarten: lädt den vorbereiteten Spielstand „Jahr 8, Frühling“ der App
 * (`packages/app/public/spielstaende/jahr-8-fruehling.json`), rechnet mit dem Kern und den Texthilfen der App dieselben
 * Werte aus wie die Fenster (Post, Briefe, Baupläne, Jahreswertung, Angebot der Händlerin, Rückfrage vor „Weiter“) und
 * schreibt sie nach `inhalte.json`. Die HTML-Proben baut `fensterarten.py` daraus.
 *
 * Aufruf (aus dem Projektwurzelverzeichnis, Node ≥ 23 mit Typ-Entfernung):
 *     node prototypen/stilproben/oberflaeche/inhalte.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as k from '@drachen/kern';
import { alterText, datumText, formatGold, geschlechtText, geschlechtZeichen, phaseName, zertifikatText } from '../../../packages/app/src/lib/texte.ts';
import { haltKurz, haltZiel, offeneHalte, rueckfragen } from '../../../packages/app/src/lib/halte.ts';
import { KATALOG } from '../../../packages/app/src/lib/katalog.ts';

const HIER = dirname(fileURLToPath(import.meta.url));
const STAND = join(HIER, '../../../packages/app/public/spielstaende/jahr-8-fruehling.json');
const s = k.deserialisiere(readFileSync(STAND, 'utf8'));
const datum = k.kalender(s.woche);

/** Wie `briefAbsaetze` in `packages/app/src/fenster/hilfen.ts` (die Datei zieht das Bild-Manifest nach). */
function absaetze(text: string) {
  return text.split(/\n\s*\n/).map((block) => {
    const zeilen = block.split('\n');
    const punkte = zeilen.filter((z) => z.startsWith('– ')).map((z) => z.slice(2));
    if (punkte.length === 0) return { art: 'absatz', zeilen };
    const kopf = zeilen.filter((z) => !z.startsWith('– ')).join(' ').trim();
    return { art: 'liste', kopf: kopf || null, punkte };
  });
}

const ART: Record<string, string> = {
  zeitraum: 'Bericht', wochenbrief: 'Wochenbrief', einladung: 'Einladung', urkunde: 'Urkunde', verband: 'Verband', ehrung: 'Ehrung', abschied: 'Abschied',
  mitteilung: 'Mitteilung', schlupfbrief: 'Schlupfbrief', halterbrief: 'Halterbrief', bindungsmoment: 'Bindungsmoment',
};

const brief = (b: k.Brief) => ({
  id: b.id, art: b.art, artName: ART[b.art] ?? b.art, betreff: b.betreff, absender: b.absender, gelesen: b.gelesen,
  datum: datumText(b.woche), datumKurz: datumText(b.woche).split(' · ')[0], absaetze: absaetze(b.text),
  folgen: (b as k.Brief & { folgen?: readonly string[] }).folgen ?? [],
});

const post = [...s.post].reverse();
const urkunde = post.find((b) => b.art === 'urkunde');
const ehrung = post.find((b) => b.art === 'ehrung');
const tage = k.besondereTage(s);
const einladung = post.find((b) => b.art === 'einladung');
const halterbrief = post.find((b) => b.art === 'halterbrief');
const verband = post.find((b) => b.art === 'verband');

const gebaeude = (Object.keys(k.GEBAEUDE) as k.GebaeudeId[]).map((g) => {
  const i = k.gebaeudeInfo(s, g);
  return {
    id: g, name: i.name, stufe: i.stufe, hoechsteStufe: i.hoechsteStufe, stufenName: i.stufenName,
    naechste: i.naechsteStufe ? { name: i.naechsteStufe.name, beschreibung: i.naechsteStufe.beschreibung, preis: formatGold(i.naechsteStufe.preis) } : null,
    grund: i.ausbauGrund,
  };
});

const wertung = k.jahreswertung(s, datum.jahr - 1);
const jahreswertung = {
  jahr: wertung.jahr, gewertet: wertung.gewertet, ausstehend: wertung.ausstehend, jahre: datum.jahr,
  ligen: [...new Set(wertung.tabellen.map((t) => t.liga))].map((l) => k.LIGEN[l].bezeichnung),
  tabellen: wertung.tabellen.map((t) => ({
    liga: t.liga, disziplin: t.disziplin, disziplinName: k.DISZIPLIN_NAMEN[t.disziplin], titel: k.wertungsTitel(t.liga, t.disziplin),
    rangliste: t.rangliste.map((r) => ({ ...r, plaetze: [...r.plaetze] })),
  })),
  ehrungen: [...s.wettbewerb.ehrungen].reverse().map((e) => `Jahr ${e.jahr}: Platz ${e.rang} in ${k.wertungsTitel(e.liga, e.disziplin)} · ${e.punkte} Punkte · ${e.preisgeld} Gold · Ruf +${e.ruf}`),
};

const angebote = s.markt.angebot.map((a) => {
  const i = k.angebotsInfo(s, a.id);
  return {
    art: i.art, geschlecht: `${geschlechtZeichen(i.geschlecht)} ${geschlechtText(i.geschlecht)}`, phase: `${phaseName(i.lebensphase)}, ${alterText(i.alterWochen)}`,
    herkunft: i.quelle === 'wildfang' ? 'Wildfang' : 'vom Züchter',
    zertifikate: i.zertifikate.length ? i.zertifikate.map(zertifikatText).join(', ') : 'keine Zertifikate',
    preis: formatGold(i.preis), grund: k.pruefeKauf(s, a.id),
  };
});

const unbenannt = k.stallDrachen(s).find((d) => !d.benannt) ?? Object.values(s.drachen).find((d) => d.status === 'stall');
const VORSCHLAEGE = ['Funkel', 'Glimmer', 'Asche', 'Zunder', 'Flocke', 'Kiesel', 'Nebel', 'Wirbel'];

const katalog = Object.fromEntries(['ausbau', 'jahreswertung', 'zertifikat', 'assistenzmodus', 'halter', 'festtag', 'verkaufen']
  .map((n) => [n, { titel: KATALOG[n as keyof typeof KATALOG].titel, text: KATALOG[n as keyof typeof KATALOG].text }]));

const inhalte = {
  quelle: 'packages/app/public/spielstaende/jahr-8-fruehling.json',
  gestuet: s.gestuet.name,
  gold: Math.round(s.gestuet.geld).toLocaleString('de-DE'),
  tage: { uebrig: tage.uebrig, gesamt: tage.gesamt },
  halt: offeneHalte(s).map((h) => haltKurz(s, h)),
  datum: { jahreszeit: k.JAHRESZEIT_NAMEN[datum.jahreszeit], woche: datum.wocheImJahr, jahr: datum.jahr, text: datumText(s.woche) },
  ungelesen: k.ungelesenePost(s),
  post: post.slice(0, 12).map(brief),
  urkunde: urkunde ? brief(urkunde) : null,
  ehrung: ehrung ? brief(ehrung) : null,
  einladung: einladung ? brief(einladung) : null,
  halterbrief: halterbrief ? brief(halterbrief) : null,
  verband: verband ? brief(verband) : null,
  gebaeude,
  bauplaetze: ['Trainingsplatz', 'Personalhaus'], // BAUPLAETZE in packages/app/src/raeume/hof.ts
  jahreswertung,
  angebote,
  boxen: { belegt: k.belegteBoxen(s), von: k.kapazitaet(s, 'stall') },
  auffrischenIn: Math.max(1, k.MARKT.auffrischenAlleWochen - (s.woche - s.markt.aufgefrischt)),
  rueckfragen: rueckfragen(s).map((f) => ({ text: f.text, art: f.halt.art, knopf: haltZiel(s, f.halt).knopf })),
  name: unbenannt ? { kennzeichen: unbenannt.kennzeichen, benannt: unbenannt.benannt, rufname: unbenannt.rufname, voll: unbenannt.name, art: unbenannt.art, vorschlaege: VORSCHLAEGE.filter((v) => k.pruefeName(s, unbenannt.id, v) === null).slice(0, 5) } : null,
  katalog,
  stallHotspot: (() => { const i = k.gebaeudeInfo(s, 'stall'); return `${i.stufenName}${i.einheit ? `, ${i.belegt} von ${i.kapazitaet} ${i.einheit} belegt` : ''} – betreten`; })(),
  gruss: { hof: 'Klicke auf ein Gebäude, um hineinzugehen.', haendlerhof: `${s.markt.angebot.length} Drachen im Angebot – klicke auf einen Drachen.`, kontor: 'Klicke auf Post, Zuchtbuch, Kalender oder Bautisch.' },
};

writeFileSync(join(HIER, 'inhalte.json'), JSON.stringify(inhalte, null, 2) + '\n');
console.log(join(HIER, 'inhalte.json'));
