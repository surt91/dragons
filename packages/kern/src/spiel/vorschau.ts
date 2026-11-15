/**
 * Nachwuchs-Vorschau als Bild (Erbfolge-Abakus, Vorschlag 5 der Konzept-Überarbeitung): einige mögliche Kinder eines
 * Paares als `Aussehen` zum Zeichnen. Gezogen wird nur aus den bekannten Genen beider Eltern; alle übrigen Loci
 * kommen vom typischen Vertreter der Art (nicht von den Eltern), damit nichts Verdecktes durchsickert. Bereiche des
 * Bildes, in denen ein Locus bei einem Elternteil unbekannt ist, sind als unbekannt gekennzeichnet (Fragezeichen).
 *
 * Deterministisch aus dem Spielstand (Weltsamen, Eltern, Woche), ohne den Zufallszustand zu verbrauchen.
 */
import type { Aussehen } from '../aussehen.ts';
import type { ArtId } from '../daten/referenz-aussehen.ts';
import { genotyp, setzeGenotyp } from '../genetik/genom.ts';
import { erzeugeReferenztier } from '../genetik/gruender.ts';
import { GEN_KATALOG } from '../genetik/katalog.ts';
import { ausdruecken } from '../genetik/phaenotyp.ts';
import type { AllelId, Geschlecht, LocusId } from '../genetik/typen.ts';
import { artanteileNachwuchs } from '../kreuzbarkeit.ts';
import { NACHWUCHS_VORSCHAU, type VorschauBereich } from './daten/zucht.ts';
import { mitPartner } from './deckdienst.ts';
import { drache, festerZufall, hauptart } from './grundlagen.ts';
import { SPIEL_ARTEN } from './daten/arten.ts';
import { type Spielstand, Spielfehler } from './typen.ts';
import { PROGNOSE_LOCI, bekannteGenotypen, hatGeraet, phaenotypLabel, verdecktIm, zuchtnotizbuch } from './wissen.ts';

export interface VorschauKind {
  readonly geschlecht: Geschlecht;
  /** Aussehen eines ausgewachsenen Kindes zum Zeichnen; unbekannte Bereiche vom typischen Vertreter der Art. */
  readonly aussehen: Aussehen;
  /** Ausprägung je bekanntem Locus in Worten (z. B. HUE → „zwischen Bernstein und Zitrin“). */
  readonly auspraegungen: Readonly<Record<LocusId, string | null>>;
}

export interface NachwuchsVorschau {
  readonly kinder: readonly VorschauKind[];
  /** Bereiche des Bildes mit mindestens einem unbekannten Locus („?“). */
  readonly unbekannt: readonly VorschauBereich[];
  /** Loci, die bei beiden Eltern bekannt sind und gezogen wurden. */
  readonly bekannteLoci: readonly LocusId[];
  /** Art, deren typischer Vertreter die unbekannten Bereiche füllt. */
  readonly grundlage: ArtId;
}

/**
 * Einige mögliche Kinder eines Paares (Erbfolge-Abakus nötig). Der Vater kann ein eigenes Männchen, ein
 * eingetragenes Halter-Männchen oder ein Deckrüde des Katalogs sein.
 */
export function nachwuchsVorschau(stand0: Spielstand, mutterId: string, vaterId: string, anzahl: number = NACHWUCHS_VORSCHAU.anzahl): NachwuchsVorschau {
  if (!hatGeraet(stand0, 'erbfolgeAbakus')) throw new Spielfehler('keinAbakus', 'Dafür fehlt dir der Erbfolge-Abakus.');
  const stand = mitPartner(stand0, vaterId);
  const m = drache(stand, mutterId);
  const v = drache(stand, vaterId);
  const notizbuch = zuchtnotizbuch(stand);
  const bm = bekannteGenotypen(stand, mutterId, notizbuch);
  const bv = bekannteGenotypen(stand, vaterId, notizbuch);
  const bekannteLoci = PROGNOSE_LOCI.filter((l) => bm[l] && bv[l]);
  const unbekannt = (Object.entries(NACHWUCHS_VORSCHAU.bereiche) as [VorschauBereich, readonly LocusId[]][])
    .filter(([, loci]) => loci.some((l) => !bekannteLoci.includes(l)))
    .map(([b]) => b);
  const grundlage = hauptart(artanteileNachwuchs(m.artanteile, v.artanteile)) ?? hauptart(m.artanteile) ?? SPIEL_ARTEN[0];
  const mutterZW = m.genom.gonosomen[0] === 'W';

  const kinder: VorschauKind[] = [];
  for (let i = 0; i < anzahl; i++) {
    const z = festerZufall(stand.zufall.seed, `vorschau:${mutterId}:${vaterId}:${stand.woche}:${i}`);
    // Weibchen (ZW) bekommen das W der Mutter; nur ZW-Mütter können Töchter mit W haben.
    const weiblich = mutterZW && z.chance(0.5);
    const geschlecht: Geschlecht = weiblich ? 'weiblich' : 'maennlich';
    let genom = erzeugeReferenztier(grundlage, { id: 'vorschau', geschlecht }).genom;
    const auspraegungen: Record<LocusId, string | null> = {};
    for (const locus of bekannteLoci) {
      const zLocus = GEN_KATALOG.nachId[locus]!.chromosom === 'Z';
      const ziehe = (allele: readonly AllelId[]) => allele[allele.length > 1 && z.chance(0.5) ? 1 : 0]!;
      const vomVater = ziehe(bv[locus]!.allele);
      const allele = zLocus && weiblich ? [vomVater] : [ziehe(bm[locus]!.allele), vomVater];
      genom = setzeGenotyp(genom, locus, allele, 'vorschau');
    }
    // Verdeckte Anlagen (Flügelform eines flügellosen Kindes) mit „verdeckt: …“.
    for (const locus of bekannteLoci) auspraegungen[locus] = phaenotypLabel(locus, genotyp(genom, locus), verdecktIm(genom, locus));
    kinder.push({ geschlecht, aussehen: ausdruecken(genom, { musterSeed: Math.floor(z.zahl() * 2 ** 31) }).aussehen, auspraegungen });
  }
  return { kinder, unbekannt, bekannteLoci, grundlage };
}
