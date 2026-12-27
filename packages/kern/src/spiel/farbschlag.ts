/**
 * Farbschlag – erste Stufe der Anerkennung (ADR 0011, Umsetzung im Langzeit-Slice):
 * - mindestens 3 lebende Tiere aus eigener Zucht (im Stall, auf der Sonnenwiese oder eingetragen im Zuchtbuch) aus
 *   mindestens 2 Generationen,
 * - alle reinerbig für dieselbe Ausprägung eines sichtbaren Mendel-Merkmals, die vom Standard der Art abweicht
 *   (weder Ideal noch häufigster Wildtyp, z. B. Albino),
 * - Inzuchtkoeffizient jedes Tiers unter 0,25.
 * Anmeldung beim Verband für 100 Gold Prüfgebühr, Name vom Spieler; Lohn: Urkunde, Ruf +10, Eintrag auf der
 * Standardtafel.
 *
 * Vor der Anmeldung zählt nur, was der Spieler weiß: `farbschlagFortschritt` und `pruefeFarbschlag` (Knopf
 * „Anmelden“) nutzen Geräte, Zertifikate und Zuchtnotizbuch, nie den echten Genotyp. Erst `meldeFarbschlagAn` lässt
 * den Verband am echten Erbgut prüfen; die Prüfgebühr ist auch bei einer Ablehnung fällig, und der Bescheid nennt
 * den Grund.
 */
import { erzeugeVerwandtschaftsrechner } from '../abstammung.ts';
import { ARTEN } from '../daten/arten.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import { genotyp, setzeGenotyp } from '../genetik/genom.ts';
import { artFrequenzen, erzeugeReferenztier } from '../genetik/gruender.ts';
import { GEN_KATALOG } from '../genetik/katalog.ts';
import { ausdruecken } from '../genetik/phaenotyp.ts';
import type { AllelId, LocusId } from '../genetik/typen.ts';
import { FARBSCHLAG } from './daten/zucht.ts';
import { aufzaehlung, hauptart, idNummer, istEigen } from './grundlagen.ts';
import { ABSENDER, AMTLICHER_GRUSS, briefschluss, schreibeBrief } from './post.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichVerband } from './sprechtexte.ts';
import { idealstandardVon } from './standard.ts';
import { ART_GENITIV, SPIEL_ARTEN } from './daten/arten.ts';
import { type AnerkannterFarbschlag, type Drache, type Spielstand, Spielfehler } from './typen.ts';
import type { Verweis } from './wissen.ts';
import { bekannteGenotypen, zuchtnotizbuch } from './wissen.ts';
import { generation } from './zuchtbuch.ts';
import { zuchtRuf } from './wettbewerb.ts';

/** Eine mögliche Ausprägung für einen Farbschlag. */
export interface FarbschlagKandidat {
  readonly art: ArtId;
  readonly locus: LocusId;
  readonly allel: AllelId;
  /** Merkmal, z. B. „Albino“ (Locus-Name). */
  readonly merkmal: string;
  /** Ausprägung in Worten, z. B. „Albino“, „Netz“. */
  readonly auspraegung: string;
}

const KANDIDATEN = new Map<ArtId, FarbschlagKandidat[]>();

/**
 * Ausprägungen, die für einen Farbschlag der Art in Frage kommen: sichtbare Mendel-Allele (`FARBSCHLAG.loci`), die
 * in der Art vorkommen, kein Defekt sind und reinerbig anders aussehen als der Wildtyp und das Ideal.
 */
export function farbschlagKandidaten(art: ArtId): readonly FarbschlagKandidat[] {
  const vorhanden = KANDIDATEN.get(art);
  if (vorhanden) return vorhanden;
  const referenz = erzeugeReferenztier(art, { id: `farbschlag:${art}` });
  const ergebnis: FarbschlagKandidat[] = [];
  for (const locus of FARBSCHLAG.loci) {
    const def = GEN_KATALOG.nachId[locus];
    if (!def || def.art !== 'mendel') continue;
    const f = artFrequenzen(art, def);
    const wild = Object.entries(f).sort((a, b) => b[1] - a[1])[0]![0];
    const ideal = idealstandardVon(art)?.ideal[locus];
    const aussehen = (allel: AllelId) => JSON.stringify(ausdruecken(setzeGenotyp(referenz.genom, locus, [allel, allel])).aussehen);
    const sichtbar = new Set([aussehen(wild), ...(ideal ? [aussehen(ideal)] : [])]);
    for (const a of def.allele) {
      if (a.defekt || a.id === wild || a.id === ideal || !((f[a.id] ?? 0) > 0)) continue;
      if (sichtbar.has(aussehen(a.id))) continue;
      ergebnis.push({ art, locus, allel: a.id, merkmal: def.name, auspraegung: a.name });
    }
  }
  KANDIDATEN.set(art, ergebnis);
  return ergebnis;
}

/** Lebende Tiere aus eigener Zucht, die für einen Farbschlag zählen: im Gestüt oder eingetragen im Zuchtbuch. */
function zaehlendeTiere(stand: Spielstand, art: ArtId): Drache[] {
  return Object.values(stand.drachen)
    .filter((d) => d.herkunft === 'zucht' && hauptart(d.artanteile) === art
      && (istEigen(d) || (d.status === 'halter' && stand.zucht.zuchtbuch.includes(d.id))))
    .sort((a, b) => idNummer(a.id) - idNummer(b.id));
}

function istAnerkannt(stand: Spielstand, art: ArtId, locus: LocusId, allel: AllelId): AnerkannterFarbschlag | undefined {
  return stand.zucht.farbschlaege.find((f) => f.art === art && f.locus === locus && f.allel === allel);
}

/** Bewertung einer Tiergruppe nach den Kriterien. */
function bewerte(stand: Spielstand, tiere: readonly Drache[]): { generationen: number; inzuchtZuHoch: string[]; gueltig: Drache[] } {
  const rechner = erzeugeVerwandtschaftsrechner(stand.stammbaum);
  const merk = new Map<string, number>();
  const inzuchtZuHoch = tiere.filter((d) => rechner.inzucht(d.id) >= FARBSCHLAG.inzuchtUnter).map((d) => d.id);
  const gueltig = tiere.filter((d) => !inzuchtZuHoch.includes(d.id));
  const generationen = new Set(gueltig.map((d) => generation(stand, d.id, merk))).size;
  return { generationen, inzuchtZuHoch, gueltig };
}

const NAME_MUSTER = /^\p{L}[\p{L}\p{N} '’-]*$/u;

export interface FarbschlagAnmeldung {
  readonly art: ArtId;
  readonly locus: LocusId;
  readonly allel: AllelId;
  readonly name: string;
}

/** Gemeinsame Prüfung der Anmeldung (ohne Erbgut): Kandidat, schon anerkannt, Name. */
function pruefeAngaben(stand: Spielstand, a: FarbschlagAnmeldung): string | null {
  const k = farbschlagKandidaten(a.art).find((x) => x.locus === a.locus && x.allel === a.allel);
  if (!k) return 'Diese Ausprägung eignet sich nicht für einen Farbschlag.';
  if (istAnerkannt(stand, a.art, a.locus, a.allel)) return `Der Farbschlag „${k.auspraegung}“ ist schon anerkannt.`;
  const name = a.name.trim().replace(/\s+/g, ' ');
  if (name.length < FARBSCHLAG.nameMin || name.length > FARBSCHLAG.nameMax) return `Der Name braucht ${FARBSCHLAG.nameMin} bis ${FARBSCHLAG.nameMax} Zeichen.`;
  if (!NAME_MUSTER.test(name)) return 'Erlaubt sind Buchstaben, Ziffern, Leerzeichen, Bindestrich und Apostroph.';
  if (stand.zucht.farbschlaege.some((f) => f.name.toLocaleLowerCase('de') === name.toLocaleLowerCase('de'))) return `Einen Farbschlag „${name}“ gibt es schon.`;
  return null;
}

/**
 * Prüft die Anmeldung eines Farbschlags **nach dem Wissen des Spielers** (Knopf „Beim Verband anmelden“); liefert den
 * Grund oder `null`. Sie nutzt nur `farbschlagFortschritt` (Geräte, Zertifikate, Zuchtnotizbuch) – nie den echten
 * Genotyp. Ob der Verband zustimmt, zeigt erst `meldeFarbschlagAn`.
 */
export function pruefeFarbschlag(stand: Spielstand, a: FarbschlagAnmeldung): string | null {
  const angaben = pruefeAngaben(stand, a);
  if (angaben) return angaben;
  const f = farbschlagFortschritt(stand).find((x) => x.art === a.art && x.locus === a.locus && x.allel === a.allel);
  if (!f || !f.bereit) {
    const fehlt = f?.fehlt.filter((x) => !x.includes('Inzucht')) ?? [];
    return fehlt.length > 0 ? `Nach deinem Wissen fehlt noch: ${fehlt.join(' und ')}.` : 'Nach deinem Wissen fehlen noch reinerbige Tiere.';
  }
  if (stand.gestuet.geld < FARBSCHLAG.gebuehr) return `Für die Prüfgebühr fehlen dir ${Math.ceil(FARBSCHLAG.gebuehr - stand.gestuet.geld)} Gold.`;
  return null;
}

/**
 * Prüfung des Verbands am echten Erbgut (nur bei der Anmeldung): Grund der Ablehnung oder `null`. Nicht reinerbige
 * Tiere nennt der Bescheid beim Namen.
 */
function verbandspruefung(stand: Spielstand, a: FarbschlagAnmeldung, gemeldet: readonly string[]): string | null {
  const tiere = zaehlendeTiere(stand, a.art);
  const reinerbig = tiere.filter((d) => genotyp(d.genom, a.locus).every((x) => x === a.allel));
  const { generationen, gueltig } = bewerte(stand, reinerbig);
  const mischerbig = gemeldet.filter((id) => !reinerbig.some((d) => d.id === id)).map((id) => stand.drachen[id]?.rufname ?? id);
  if (gueltig.length < FARBSCHLAG.mindestTiere) {
    return `Es fanden sich nur ${gueltig.length} der ${FARBSCHLAG.mindestTiere} erforderlichen reinerbigen Tiere`
      + (mischerbig.length > 0 ? `, denn ${mischerbig.join(' und ')} ${mischerbig.length === 1 ? 'trägt' : 'tragen'} verdeckt ein anderes Allel.` : '.');
  }
  if (generationen < FARBSCHLAG.mindestGenerationen) {
    return `Die reinerbigen Tiere stammen erst aus ${generationen === 1 ? 'einer Generation' : `${generationen} Generationen`}.`;
  }
  return null;
}

/** Ergebnis der Anmeldung: anerkannt (`farbschlag`) oder abgelehnt (`ablehnung` mit Grund); die Prüfgebühr ist bezahlt. */
export interface FarbschlagBescheid {
  readonly stand: Spielstand;
  readonly farbschlag: AnerkannterFarbschlag | null;
  /** Grund der Ablehnung, `null` bei Anerkennung. */
  readonly ablehnung: string | null;
  /** Bezahlte Prüfgebühr (auch bei Ablehnung). */
  readonly gebuehr: number;
  /** Ruf aus der Anerkennung (unter dem Deckel für Zucht und Handel, `zuchtRuf`). */
  readonly rufAenderung: number;
  readonly rufGedeckelt: boolean;
}

/**
 * Meldet einen Farbschlag beim Verband an (Prüfung `pruefeFarbschlag`, nach dem Wissen des Spielers). Die Prüfgebühr
 * ist sofort fällig, dann prüft der Verband am echten Erbgut: Anerkennung mit Urkunde, Ruf +10 und Eintrag
 * (`stand.zucht.farbschlaege`) oder Ablehnung mit Bescheid (Brief mit dem Grund).
 */
export function meldeFarbschlagAn(stand: Spielstand, a: FarbschlagAnmeldung): FarbschlagBescheid {
  const grund = pruefeFarbschlag(stand, a);
  if (grund) throw new Spielfehler('farbschlagNichtMoeglich', grund);
  const k = farbschlagKandidaten(a.art).find((x) => x.locus === a.locus && x.allel === a.allel)!;
  const name = a.name.trim().replace(/\s+/g, ' ');
  const gemeldet = farbschlagFortschritt(stand).find((x) => x.art === a.art && x.locus === a.locus && x.allel === a.allel)!.tiere.map((t) => t.id);
  let s: Spielstand = { ...stand, gestuet: { ...stand.gestuet, geld: stand.gestuet.geld - FARBSCHLAG.gebuehr } };
  const ablehnung = verbandspruefung(stand, a, gemeldet);
  if (ablehnung) {
    s = schreibeBrief(s, {
      art: 'verband', absender: ABSENDER.verband, betreff: `Bescheid über den Farbschlag „${name}“`,
      text: `Der Verband hat den von Ihnen angemeldeten Farbschlag „${name}“ am Erbgut der Tiere geprüft. `
        + `Zu unserem Bedauern kann er derzeit nicht anerkannt werden. ${ablehnung}\n\n`
        + `Eine erneute Anmeldung steht Ihnen jederzeit offen.\n\n${briefschluss(AMTLICHER_GRUSS, ABSENDER.verband)}`,
      folgen: [`Prüfgebühr ${FARBSCHLAG.gebuehr} Gold einbehalten`],
      aufnahmen: aufnahmen(sprichVerband('farbschlagAbgelehnt')),
    });
    return { stand: s, farbschlag: null, ablehnung, gebuehr: FARBSCHLAG.gebuehr, rufAenderung: 0, rufGedeckelt: false };
  }
  const tiere = bewerte(stand, zaehlendeTiere(stand, a.art).filter((d) => genotyp(d.genom, a.locus).every((x) => x === a.allel))).gueltig;
  const farbschlag: AnerkannterFarbschlag = {
    id: `F${stand.zucht.farbschlaege.length + 1}`, name, art: a.art, locus: a.locus, allel: a.allel, auspraegung: k.auspraegung,
    woche: stand.woche, tiere: tiere.map((d) => d.id),
  };
  const ruf = zuchtRuf(s, FARBSCHLAG.ruf);
  s = {
    ...s,
    gestuet: { ...s.gestuet, ruf: Math.min(100, s.gestuet.ruf + ruf.ruf) },
    zucht: { ...s.zucht, farbschlaege: [...s.zucht.farbschlaege, farbschlag] },
  };
  s = schreibeBrief(s, {
    art: 'urkunde', absender: ABSENDER.verband, betreff: `Urkunde über den Farbschlag „${name}“`,
    text: `Hiermit erkennt der Verband der Drachenzüchter den Farbschlag „${name}“ des ${ART_GENITIV[a.art]} an. `
      + `Gezüchtet wurde er vom Gestüt ${stand.gestuet.name}, begründet mit ${aufzaehlung(tiere.map((d) => d.rufname))}.\n\n`
      + 'Der Farbschlag wird fortan auf der Standardtafel geführt. Der Verband beglückwünscht Sie herzlich.',
    aufnahmen: aufnahmen(sprichVerband('farbschlag')),
    ...(ruf.ruf > 0 || ruf.gedeckelt ? { folgen: [...(ruf.ruf > 0 ? [`Ruf +${ruf.ruf}`] : []), ...(ruf.gedeckelt ? ['Kein Ruf mehr aus der Zucht'] : [])] } : {}),
  });
  return { stand: s, farbschlag, ablehnung: null, gebuehr: FARBSCHLAG.gebuehr, rufAenderung: ruf.ruf, rufGedeckelt: ruf.gedeckelt };
}

/** Anerkannte Farbschläge (für Standardtafel und Kontor), optional nur einer Art. */
export function anerkannteFarbschlaege(stand: Spielstand, art?: ArtId): readonly AnerkannterFarbschlag[] {
  return stand.zucht.farbschlaege.filter((f) => !art || f.art === art);
}

export interface FarbschlagFortschritt extends FarbschlagKandidat {
  /** Tiere, die nach dem Wissen des Spielers reinerbig sind und zählen (im Gestüt bzw. eingetragen). */
  readonly tiere: readonly Verweis[];
  /** Davon mit Inzucht ≥ 0,25 (zählen nicht). */
  readonly inzuchtZuHoch: readonly Verweis[];
  /** Verschiedene Generationen unter den zählenden Tieren. */
  readonly generationen: number;
  /** Bekannte mischerbige Träger (lebend, aus eigener Zucht). */
  readonly traeger: number;
  readonly erfuellt: { readonly tiere: boolean; readonly generationen: boolean; readonly inzucht: boolean };
  /** Nach dem Wissen des Spielers anmeldbar (der Verband prüft trotzdem am echten Genotyp). */
  readonly bereit: boolean;
  readonly anerkannt: AnerkannterFarbschlag | null;
  /** Was noch fehlt, in Worten. */
  readonly fehlt: readonly string[];
}

/**
 * Fortschritt zu jedem möglichen Farbschlag der Arten, die in der eigenen Zucht vorkommen – nur aus dem, was der
 * Spieler weiß (Geräte, früherer Befund, Zertifikate, Zuchtnotizbuch). Sortiert nach Fortschritt.
 */
export function farbschlagFortschritt(stand: Spielstand): FarbschlagFortschritt[] {
  const notizbuch = zuchtnotizbuch(stand);
  const verweis = (d: Drache): Verweis => ({ id: d.id, name: d.name });
  const ergebnis: FarbschlagFortschritt[] = [];
  for (const art of SPIEL_ARTEN) {
    const tiere = zaehlendeTiere(stand, art);
    if (tiere.length === 0) continue;
    const gene = new Map(tiere.map((d) => [d.id, bekannteGenotypen(stand, d.id, notizbuch)]));
    for (const k of farbschlagKandidaten(art)) {
      const bekannt = (d: Drache) => gene.get(d.id)?.[k.locus];
      const reinerbig = tiere.filter((d) => {
        const g = bekannt(d);
        return g !== undefined && g.sicherheit === 1 && g.allele.length > 0 && g.allele.every((x) => x === k.allel);
      });
      const traeger = tiere.filter((d) => {
        const g = bekannt(d);
        return g !== undefined && g.sicherheit === 1 && g.allele.includes(k.allel) && !g.allele.every((x) => x === k.allel);
      }).length;
      const { generationen, inzuchtZuHoch, gueltig } = bewerte(stand, reinerbig);
      const erfuellt = {
        tiere: gueltig.length >= FARBSCHLAG.mindestTiere,
        generationen: generationen >= FARBSCHLAG.mindestGenerationen,
        inzucht: inzuchtZuHoch.length === 0,
      };
      const fehlt: string[] = [];
      const mehr = FARBSCHLAG.mindestTiere - gueltig.length;
      if (!erfuellt.tiere) fehlt.push(mehr === 1 ? 'ein reinerbiges Tier' : `${mehr} reinerbige Tiere`);
      if (!erfuellt.generationen) fehlt.push(`Tiere aus ${FARBSCHLAG.mindestGenerationen} Generationen, bisher ${generationen}`);
      if (!erfuellt.inzucht) fehlt.push(`${inzuchtZuHoch.length} ${inzuchtZuHoch.length === 1 ? 'Tier zählt' : 'Tiere zählen'} wegen Inzucht nicht`);
      const anerkannt = istAnerkannt(stand, art, k.locus, k.allel) ?? null;
      ergebnis.push({
        ...k, tiere: gueltig.map(verweis), inzuchtZuHoch: inzuchtZuHoch.map((id) => verweis(stand.drachen[id]!)), generationen, traeger,
        erfuellt, bereit: !anerkannt && erfuellt.tiere && erfuellt.generationen, anerkannt, fehlt,
      });
    }
  }
  return ergebnis.sort((a, b) => b.tiere.length - a.tiere.length || b.traeger - a.traeger);
}
