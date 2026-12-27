/**
 * Wochenabschluss (ADR 0003, ADR 0007, ADR 0012, ADR 0013, ADR 0061): offene Starts auflösen, Pflege durch das
 * Personal und Vorhaben der Jahreszeit auswerten, füttern, wachsen, trainieren, Bindung und Stimmung, Eigenheiten beim Halbstarken, Kinderstube,
 * Entdeckungen, Kosten, Brut (Schlupf), Halter (abgelaufene Eier, Schlupfbriefe), Abschied am Lebensende (auch bei
 * Haltern), Lehraufträge der Coaches, Jahreswechsel (Verbands- und Zuchtbuchgebühr), Briefe der Halter, Markt, Bindungsmomente, Einladung,
 * Briefe der Rivalen, Besuch auf dem Gestüt,
 * Archiv (alte Ranglisten gekürzt, alte Einladungen entfernt).
 *
 * `beendeWoche` ist der Rechenschritt einer Woche. Die App nutzt `weiter` bzw. `naechsteWoche` (`zeit.ts`): Sie
 * halten an, sammeln den Zeitraum und schreiben beim Halt den Brief über den Zeitraum.
 */
import { BINDUNG, COACH_TRAINING_JE_SKILL, LEBEN, STIMMUNG, ZUWENDUNG } from './daten/drachenleben.ts';
import { KOSTEN, WISSENSCHAFTLER_BONUS } from './daten/wirtschaft.ts';
import { pruefeKeinAusflugOffen } from './besondere-tage.ts';
import { anlagenGrund, entwickleDrache, trainingsDisziplin } from './aufzucht.ts';
import {
  bindungsZuwachs, deckeAuf, deckeZufaelligAuf, hatEigenheit, istGepraegt, mitBindung, mitLebensbuch, praegeLieblingsfutter,
  stimmungAusWert, verabschiede, waehleEigenheiten,
} from './drachenleben.ts';
import { EIGENHEITEN_AB_WOCHE } from './erzeugung.ts';
import {
  JAHRESZEIT_NAMEN, alterInWochen, anlagenTrainingsFaktor, eigeneDrachen, festerZufall, gebaeudeStufe, idNummer, istZuchtreif, kalender,
  lebensendeAlter, lebensphase, mitDrache, phaenotypVon, planVon, stallDrachen, unterbringung, zufallsstrom,
} from './grundlagen.ts';
import { marktWoche } from './markt.ts';
import { personalAbwesend, personalImWochenwechsel } from './gestuet.ts';
import { aufnahmen } from './sprechen.ts';
import { sprichEinladung, sprichVerband } from './sprechtexte.ts';
import { stellwerte } from './stellwerte.ts';
import { ABSENDER, AMTLICHER_GRUSS, briefschluss, raeumeEinladungenAuf, schreibeBrief } from './post.ts';
import { schliesseVorhabenAb, vorhabenTrainingsFaktor } from './vorhaben.ts';
import { eigenheitErschoepfungsFaktor, eigenheitTrainingsFaktor, werteZuwendungAus } from './zuwendung.ts';
import { schreibeBindungsmomente } from './bindungsmomente.ts';
import { ladeEhrengaesteEin } from './ehrengast.ts';
import { saisonSchluessel } from './drachenleben.ts';
import { type Festtag, festtagInWoche, imWettbewerb } from './festtage.ts';
import { FESTTAGE, type FesttagDef, JAHRESWERTUNG } from './daten/wettbewerb.ts';
import { EINLADUNG } from './daten/post.ts';
import type { BriefEntwurf } from './post.ts';
import { ehreGestuete } from './jahreswertung.ts';
import { startAusgangText } from './kampfliga.ts';
import { archiviereWettbewerb, besterCoach, werteStartAus } from './wettbewerb.ts';
import { archiviereDrachen } from './archiv.ts';
import { mitChronikEintrag } from './chronik.ts';
import { zuchtnotizbuch } from './wissen.ts';
import { brutWoche } from './zucht.ts';
import { beendeEigenesFest, meldeEigenesFest } from './eigenes-fest.ts';
import { besuchImWochenwechsel } from './besuch.ts';
import { szenarioImWochenwechsel } from './szenario.ts';
import { rivalenPost } from './rivalen-post.ts';
import { abschiedBeiHaltern, halterWoche } from './halter.ts';
import { kinderstubeImWochenwechsel } from './kinderstube.ts';
import { lehrauftraegeImWochenwechsel } from './trainingsplatz.ts';
import { heileBlessuren } from './blessur.ts';
import { expeditionenImWochenwechsel } from './expedition.ts';
import { auftraegeImWochenwechsel } from './auftraege.ts';
import { einsatzGrund, istUnterwegs } from './unterwegs.ts';
import { gedenktafelBeimAbschied } from './trophaeenzimmer.ts';
import { halterBriefe, zuchtbuchGebuehr } from './zuchtbuch.ts';
import { DISZIPLINEN, type Disziplin, type Drache, type Ereignis, type Finanzen, type FutterId, type Lebensphase, type Plan, type Spielstand, Spielfehler, type Wochenbericht } from './typen.ts';

/** Satzende für den Phasenwechsel im Bericht: „Elster ist jetzt halbstark.“ */
const PHASEN_SATZ: Readonly<Record<Lebensphase, string>> = {
  schluepfling: 'ist geschlüpft', jungdrache: 'ist jetzt ein Jungdrache', halbstarker: 'ist jetzt halbstark',
  adult: 'ist jetzt erwachsen', alt: 'ist jetzt alt',
};
const PHASEN_LEBENSBUCH: Readonly<Record<Lebensphase, string>> = {
  schluepfling: 'Geschlüpft.', jungdrache: 'Wird zum Jungdrachen und zieht in den Stall.', halbstarker: 'Wird halbstark.',
  adult: 'Ist erwachsen.', alt: 'Wird alt.',
};
const JUNG: ReadonlySet<Lebensphase> = new Set(['schluepfling', 'jungdrache', 'halbstarker']);

function anzahlErschlossen(stand: Spielstand): Map<string, number> {
  const n = new Map<string, number>();
  for (const [id, loci] of Object.entries(zuchtnotizbuch(stand))) n.set(id, Object.values(loci).filter((g) => g.sicherheit === 1).length);
  return n;
}

interface Umfeld {
  /** Andere eigene Drachen außer dem betrachteten (für Gesellschaft). */
  readonly stallTiere: number;
  readonly notunterbringung: ReadonlySet<string>;
  readonly mentoren: readonly Drache[];
  readonly beschuetzerImStall: readonly string[];
}

/** Stimmungswert der Woche (gestrafft auf klare, sichtbare Faktoren, ADR 0037) – daraus die Stimmungsstufe. */
function stimmungsWert(
  d: Drache, planFutter: Plan['futter'], zustand: { uebertrainiert: boolean; verdauung: boolean },
  krank: boolean, zuwendung: number, u: Umfeld, woche: number,
): number {
  let w = 0;
  const imPlan = (f: FutterId) => (planFutter[f] ?? 0) > 0;
  if (imPlan(d.vorlieben.lieblingsfutter)) w += STIMMUNG.lieblingsfutter * (hatEigenheit(d, 'naschkatze') ? 2 : 1);
  if (imPlan(d.vorlieben.abneigung) && !hatEigenheit(d, 'genuegsam')) w += STIMMUNG.abneigung;
  w += Math.min(STIMMUNG.zuwendungMax, zuwendung * STIMMUNG.zuwendung);
  if (zustand.uebertrainiert) w += STIMMUNG.uebertrainiert;
  else if (d.erschoepfung >= STIMMUNG.erschoepftAb) w += STIMMUNG.erschoepft;
  if (krank) w += STIMMUNG.krank;
  if (zustand.verdauung) w += STIMMUNG.verdauung;
  const andere = d.status === 'ruhestand' ? u.mentoren.length - 1 + u.stallTiere : u.stallTiere - 1;
  if (andere <= 0) {
    if (!hatEigenheit(d, 'einzelgaenger')) w += STIMMUNG.allein * (hatEigenheit(d, 'gesellig') ? 2 : 1);
  } else if (andere >= STIMMUNG.geselligAb) {
    if (hatEigenheit(d, 'gesellig')) w += STIMMUNG.gesellig;
    if (hatEigenheit(d, 'einzelgaenger')) w += STIMMUNG.einzelgaengerVoll;
  }
  if (u.notunterbringung.has(d.id)) w += STIMMUNG.ueberbelegt;
  const jz = kalender(woche).jahreszeit;
  if (hatEigenheit(d, 'sonnenanbeter')) {
    if (jz === 'sommer') w += STIMMUNG.sonnenanbeterSommer;
    if (jz === 'winter') w += STIMMUNG.sonnenanbeterWinter;
  }
  if (hatEigenheit(d, 'winterkind')) {
    if (jz === 'winter') w += STIMMUNG.winterkindWinter;
    if (jz === 'sommer') w += STIMMUNG.winterkindSommer;
  }
  return w;
}

/** „1 Zuchttier“, „3 Zuchttiere“. */
function anzahlText(n: number, eins: string, mehr: string): string {
  return `${n} ${n === 1 ? eins : mehr}`;
}

/** Der Satz zum Höhepunkt einer Einladung: was in dieser Disziplin an diesem Festtag gilt (`EINLADUNG.hoehepunkt`). */
function hoehepunkt(fest: Festtag, d: Disziplin): string {
  const h = EINLADUNG.hoehepunkt;
  switch (d) {
    case 'schau': return h.schau;
    case 'rennen': return h.rennen[fest.strecke];
    case 'zielschiessen': return h.zielschiessen[fest.zielbahn];
    case 'kampf':
      switch (fest.kampf) {
        case 'spieltag': return h.kampf;
        case 'turnier': return h.kampfturnier;
        case 'frei': return '';
        default: return fest.kampf satisfies never;
      }
    default: return d satisfies never;
  }
}

/** Disziplinen, die an einem Fest ausgetragen werden (inkl. Kampfturnier zur Kampfmeisterschaft, ohne Kampf nur bei `kampf: 'frei'`). */
function disziplinenAm(def: FesttagDef): readonly Disziplin[] {
  let mitKampf: boolean;
  switch (def.kampf) {
    case 'spieltag':
    case 'turnier':
      mitKampf = true;
      break;
    case 'frei':
      mitKampf = false;
      break;
    default:
      mitKampf = def.kampf satisfies never;
  }
  return DISZIPLINEN.filter((d) => d !== 'kampf' || mitKampf);
}

/**
 * Die Disziplin, für die die Einladung zum `nr`-ten Fest des Jahres `jahr` wirbt: die in `DISZIPLINEN` nächste nach der
 * der vorigen Einladung, die an diesem Fest ausgetragen wird – über alle Feste seit Jahr 1 fortgezählt. So bewerben
 * zwei Einladungen hintereinander nie dieselbe Disziplin, auch wenn ein Fest eine auslässt; zu Jahresbeginn rückt die
 * Folge um eine weiter, damit dasselbe Fest über die Jahre für verschiedene Disziplinen wirbt.
 */
export function einladungsDisziplin(jahr: number, nr: number): Disziplin {
  let vorige = DISZIPLINEN.length - 1;
  const bis = (jahr - 1) * FESTTAGE.length + nr;
  for (let k = 0; k <= bis; k++) {
    const angeboten = disziplinenAm(FESTTAGE[k % FESTTAGE.length]!);
    // Zu Jahresbeginn eine überspringen: sonst wirbt dasselbe Fest jedes Jahr für dieselbe Disziplin.
    const erste = k > 0 && k % FESTTAGE.length === 0 ? 2 : 1;
    for (let schritt = erste; schritt <= DISZIPLINEN.length; schritt++) {
      const d = DISZIPLINEN[(vorige + schritt) % DISZIPLINEN.length]!;
      if (angeboten.includes(d)) { vorige = DISZIPLINEN.indexOf(d); break; }
    }
  }
  return DISZIPLINEN[vorige]!;
}

/**
 * Einladung zum Festtag (ADR 0016, Spieltest 2, Nr. 23): ein Brief des Festkomitees mit dem Anfang des Fests, einem
 * Höhepunkt (`einladungsDisziplin`), einem Schluss und Gruß. Keine Regeln und Zahlen (Startgebühr, Ligen, Ruf stehen
 * am Anschlagbrett).
 */
function einladung(fest: Festtag): BriefEntwurf {
  const nr = FESTTAGE.findIndex((d) => d.wocheImJahr === fest.wocheImJahr);
  const def = FESTTAGE[nr]!;
  const i = fest.jahr + nr;
  const komitee = `${ABSENDER.festkomitee} ${fest.name}`;
  const glanzpunkt = hoehepunkt(fest, einladungsDisziplin(fest.jahr, nr));
  const schluss = EINLADUNG.schluss[i % EINLADUNG.schluss.length]!;
  return {
    art: 'einladung', absender: komitee, betreff: `Einladung: ${fest.name}`, festtagId: fest.id,
    text: `${def.einladung}\n\n${glanzpunkt} ${schluss}`
      + `\n\n${briefschluss(EINLADUNG.gruss, `Das ${komitee}`)}`,
    aufnahmen: aufnahmen(sprichEinladung(def.einladung, glanzpunkt, schluss)),
  };
}

/** Summe zweier Finanzberichte (Kontostand vom zweiten). */
export function summeFinanzen(a: Finanzen | null, b: Finanzen): Finanzen {
  if (!a) return b;
  const r = (x: number) => Math.round(x * 10) / 10;
  return {
    futter: r(a.futter + b.futter), unterhalt: r(a.unterhalt + b.unterhalt), personal: r(a.personal + b.personal),
    notunterbringung: r(a.notunterbringung + b.notunterbringung), verbandsgebuehr: r(a.verbandsgebuehr + b.verbandsgebuehr),
    ausgaben: r(a.ausgaben + b.ausgaben), kontostand: b.kontostand,
  };
}

/** Rechnet eine Woche durch. Wirft `ausflugLaeuft`, solange ein begonnener Ausflug auf die Wahl wartet. */
export function beendeWoche(stand: Spielstand): { stand: Spielstand; bericht: Wochenbericht } {
  const ausflug = pruefeKeinAusflugOffen(stand);
  if (ausflug !== null) throw new Spielfehler('ausflugLaeuft', ausflug);
  const ereignisse: Ereignis[] = [];
  const datum = kalender(stand.woche);
  let s = stand;
  const erschlossenVorher = anzahlErschlossen(s);

  // 1. Nicht ausgewertete Starts dieser Woche führt das Personal (auch ein nicht gespielter selbst geführter Start);
  //    ein angetretener, nicht beendeter Lauf gilt als aufgegeben.
  for (const start of s.wettbewerb.offeneStarts.filter((x) => x.woche <= s.woche)) {
    const r = werteStartAus(s, start.id, start.angetreten ? 'aufgegeben' : 'coach');
    s = r.stand;
    ereignisse.push({
      art: 'wettbewerb',
      text: `${startAusgangText(r.ergebnis)} für ${s.drachen[start.drachenId]?.rufname} ${imWettbewerb(r.ergebnis.liga, r.ergebnis.disziplin, r.ergebnis.turnier ? 'turnier' : undefined)}`
        + (r.ergebnis.preisgeld > 0 ? `, ${r.ergebnis.preisgeld} Gold.` : '.'),
      drachenId: start.drachenId,
    });
  }

  // 1b. Jahreswertung: Ehrung der besten Gestüte am Ende der Woche 24.
  if (datum.wocheImJahr === JAHRESWERTUNG.ehrungWoche) {
    const e = ehreGestuete(s);
    s = e.stand;
    ereignisse.push(...e.ereignisse);
  }

  // 2. Zuwendung: Pflege durch das Personal, Vorhaben der Jahreszeit, besondere Tage dieser Woche (ADR 0061).
  const tw = werteZuwendungAus(s);
  s = tw.stand;
  ereignisse.push(...tw.ereignisse);

  // 3. Fütterung, Wachstum, Training, Bindung, Stimmung; Phasenwechsel und Eigenheiten.
  const lebensStrom = zufallsstrom(s);
  s = lebensStrom.stand;
  const zl = lebensStrom.zufall;
  const vorher = unterbringung(s);
  const drachen = eigeneDrachen(s).sort((a, b) => idNummer(a.id) - idNummer(b.id));
  const mentoren = drachen.filter((d) => d.status === 'ruhestand');
  const umfeld: Umfeld = {
    // Wer auf Expedition ist, ist keine Gesellschaft und kein Beschützer; er frisst aber weiter (Futterkosten, Stimmung).
    stallTiere: drachen.filter((d) => d.status === 'stall' && !istUnterwegs(s, d.id)).length,
    notunterbringung: new Set(vorher.notunterbringung),
    mentoren,
    beschuetzerImStall: drachen.filter((d) => d.status === 'stall' && !istUnterwegs(s, d.id) && hatEigenheit(d, 'beschuetzer')).map((d) => d.id),
  };
  const hatFach = (fach: 'talentspaeher' | 'tieraerztin' | 'farbkundler' | 'anatomin') =>
    s.personal.some((p) => p.rolle === 'wissenschaftler' && p.fach === fach && !personalAbwesend(s, p));
  const spaeherFaktor = hatFach('talentspaeher') ? WISSENSCHAFTLER_BONUS.talentspaeherTraining : 1;
  const erholungsFaktor = hatFach('tieraerztin') ? WISSENSCHAFTLER_BONUS.tieraerztinErholung : 1;
  const mitFarbkundler = hatFach('farbkundler');
  const mangelFaktor = hatFach('anatomin') ? WISSENSCHAFTLER_BONUS.anatominMangelFaktor : 1;
  const mentorFaktor = 1 + LEBEN.mentorTraining * Math.min(LEBEN.mentorMax, mentoren.length);
  let futter = 0;
  for (const alt of drachen) {
    const d0 = s.drachen[alt.id]!;
    const ph = phaenotypVon(d0);
    const phase = lebensphase(d0, s.woche, ph);
    const plan = planVon(s, d0, phase);
    // Training nur, wenn die Anlage der Disziplin steht (ADR 0039)
    const gewaehlt = trainingsDisziplin(d0);
    const training = gewaehlt && anlagenGrund(s, gewaehlt) === null ? gewaehlt : null;
    const coach = training ? besterCoach(s, training) : null;
    const imStall = d0.status === 'stall' && !istUnterwegs(s, d0.id);
    const r = entwickleDrache(d0, plan, phase, s.woche, ph, stellwerte(s), {
      trainingsFaktor: (1 + COACH_TRAINING_JE_SKILL * (coach?.stufe ?? 0)) * eigenheitTrainingsFaktor(d0) * vorhabenTrainingsFaktor(s, d0) * (JUNG.has(phase) ? mentorFaktor : 1)
        * (training ? anlagenTrainingsFaktor(s, training) : 1) * spaeherFaktor,
      erschoepfungsFaktor: eigenheitErschoepfungsFaktor(d0),
      erholungsFaktor,
      mangelFaktor,
      ...(mitFarbkundler && imStall ? { glanzBonus: WISSENSCHAFTLER_BONUS.farbkundlerGlanz, praesentationBonus: WISSENSCHAFTLER_BONUS.farbkundlerPraesentation } : {}),
      // Ruheständler und Drachen auf Expedition trainieren nicht.
      ohneTraining: d0.status === 'ruhestand' || einsatzGrund(s, d0.id) !== null || training === null,
    });
    futter += r.kosten;
    ereignisse.push(...r.ereignisse);
    let d = r.drache;
    const zuwendung = tw.stimmung.get(d.id) ?? 0;

    // Bindung: Sockel durch das Personal, Lieblingsfutter, Mentoren.
    let b = d.bindung;
    if (b < BINDUNG.sockel) b = Math.min(BINDUNG.sockel, b + BINDUNG.personalJeWoche);
    if ((plan.futter[d.vorlieben.lieblingsfutter] ?? 0) > 0) {
      b += bindungsZuwachs(d, phase, BINDUNG.lieblingsfutter * (hatEigenheit(d, 'naschkatze') ? 2 : 1));
    }
    if (JUNG.has(phase)) {
      let mentor = 0;
      for (const m of mentoren) mentor += BINDUNG.mentorJeWoche * (hatEigenheit(m, 'beschuetzer') ? 2 : 1);
      if (umfeld.beschuetzerImStall.some((id) => id !== d.id)) mentor += BINDUNG.beschuetzerJeWoche;
      if (mentor > 0) b += bindungsZuwachs(d, phase, mentor);
    }
    const gebunden = mitBindung(d, b, s.woche);
    d = gebunden.drache;
    if (gebunden.ereignis) ereignisse.push(gebunden.ereignis);

    // Stimmung der Woche.
    d = { ...d, stimmung: stimmungAusWert(stimmungsWert(d, plan.futter, r.zustand, ph.erkrankungen.length > 0, zuwendung, umfeld, s.woche)) };

    // Prägung in der Jugend (Abwechslung, Futter), Phasenwechsel, Zuchtreife, Eigenheiten und Lieblingsfutter ab dem Halbstarken.
    const alterNeu = alterInWochen(d, s.woche + 1);
    if (alterNeu <= EIGENHEITEN_AB_WOCHE) {
      const futter = { ...d.praegung.futter };
      for (const [f, n] of Object.entries(plan.futter) as [FutterId, number][]) if (n > 0) futter[f] = (futter[f] ?? 0) + n;
      d = { ...d, praegung: { ...d.praegung, futter, abwechslung: d.praegung.abwechslung + (r.zustand.abwechslung ? 1 : 0) } };
    }
    const neuePhase = lebensphase(d, s.woche + 1, ph);
    const kinderstube = kinderstubeImWochenwechsel(s, d, phase, neuePhase, s.woche + 1);
    d = kinderstube.drache;
    if (neuePhase !== phase) {
      ereignisse.push({ art: 'phasenwechsel', text: `${d.rufname} ${PHASEN_SATZ[neuePhase]}.`, drachenId: d.id });
      d = mitLebensbuch(d, { woche: s.woche + 1, art: 'phasenwechsel', text: kinderstube.lebensbuchText ?? PHASEN_LEBENSBUCH[neuePhase] });
    }
    if (kinderstube.ereignis) ereignisse.push(kinderstube.ereignis);
    if (!istGepraegt(d) && alterNeu >= EIGENHEITEN_AB_WOCHE) {
      d = praegeLieblingsfutter(d, festerZufall(s.zufall.seed, `praegung:${d.id}`));
      d = { ...d, eigenheiten: waehleEigenheiten(d, ph, festerZufall(s.zufall.seed, `eigenheiten:${d.id}`)) };
    }
    if (!istZuchtreif(d, s.woche) && istZuchtreif(d, s.woche + 1)) {
      ereignisse.push({ art: 'phasenwechsel', text: `${d.rufname} ist jetzt zuchtreif.`, drachenId: d.id });
      d = mitLebensbuch(d, { woche: s.woche + 1, art: 'zuchtreif', text: 'Ist zuchtreif.' });
    }

    // Zeit im Gestüt: Lieblingsfutter und Abneigung im Plan fallen schnell auf, sonst selten etwas anderes.
    const v = d.vorlieben;
    const futterImPlan = (f: FutterId) => (plan.futter[f] ?? 0) > 0;
    let entdeckung: Ereignis | null = null;
    if (!v.aufgedeckt.lieblingsfutter && istGepraegt(d) && futterImPlan(v.lieblingsfutter) && zl.chance(ZUWENDUNG.futterBeobachtung)) {
      ({ drache: d, ereignis: entdeckung } = deckeAuf(d, { art: 'vorliebe', vorliebe: 'lieblingsfutter' }, s.woche, 'beobachtung'));
    } else if (!v.aufgedeckt.abneigung && futterImPlan(v.abneigung) && zl.chance(ZUWENDUNG.futterBeobachtung)) {
      ({ drache: d, ereignis: entdeckung } = deckeAuf(d, { art: 'vorliebe', vorliebe: 'abneigung' }, s.woche, 'beobachtung'));
    } else {
      ({ drache: d, ereignis: entdeckung } = deckeZufaelligAuf(d, zl, ZUWENDUNG.beobachtungJeWoche, s.woche, 'beobachtung'));
    }
    if (entdeckung) ereignisse.push(entdeckung);
    s = mitDrache(s, d);
  }

  // 4. Laufende Kosten dieser Woche.
  const unterhalt = KOSTEN.unterhaltJeDrache * stallDrachen(s).length + KOSTEN.unterhaltRuhestand * mentoren.length;
  const personal = s.personal.reduce((summe, p) => summe + p.gehalt, 0);
  const ohneBox = unterbringung(s).notunterbringung.length;
  const notunterbringung = KOSTEN.notunterbringung * ohneBox;
  if (ohneBox > 0) {
    ereignisse.push({ art: 'warnung', text: ohneBox === 1 ? 'Im Stall fehlt eine Box.' : `Im Stall fehlen ${ohneBox} Boxen.` });
  }

  // 5. Neue Woche: Brut (Schlupf, Verfall), Abschied, Jahreszeit, Markt.
  s = { ...s, woche: s.woche + 1 };
  const neu = kalender(s.woche);
  const brutStrom = zufallsstrom(s);
  const brut = brutWoche(brutStrom.stand, brutStrom.zufall);
  s = brut.stand;
  ereignisse.push(...brut.ereignisse);

  // Halter: abgelaufene Eier gehen an einen Halter, Eier bei Haltern schlüpfen (Schlupfbriefe).
  const halterStrom = zufallsstrom(s);
  const halter = halterWoche(halterStrom.stand, halterStrom.zufall);
  s = halter.stand;
  ereignisse.push(...halter.ereignisse);

  if (!s.einstellungen.ohneAbschied) {
    for (const d of eigeneDrachen(s).sort((a, b) => idNummer(a.id) - idNummer(b.id))) {
      if (alterInWochen(d, s.woche) >= lebensendeAlter(d)) {
        const r = verabschiede(s, d.id);
        // Trophäenzimmer: Gedenktafel von selbst (Meister, Champion) bzw. aus dem aufgehängten Bildnis.
        const tafel = gedenktafelBeimAbschied(r.stand, d.id);
        s = tafel.stand;
        ereignisse.push(r.ereignis, ...tafel.ereignisse);
      }
    }
    const abschiede = abschiedBeiHaltern(s);
    s = abschiede.stand;
    ereignisse.push(...abschiede.ereignisse);
  }

  // Lehraufträge der Coaches (ADR 0022): beendet, wenn der Drache den Stall verlassen hat, sonst nach einer Jahreszeit gelernt.
  const lehre = lehrauftraegeImWochenwechsel(s);
  s = lehre.stand;
  ereignisse.push(...lehre.ereignisse);

  // Personal (Spieltest 2, Nr. 32): abgeschlossene Fortbildungen und wöchentliche Erfahrung der Wissenschaftler.
  const personalEntw = personalImWochenwechsel(s);
  s = personalEntw.stand;
  ereignisse.push(...personalEntw.ereignisse);

  // Blessuren aus dem Kampf heilen, sobald die Schonung vorbei ist.
  const heilung = heileBlessuren(s);
  s = heilung.stand;
  ereignisse.push(...heilung.ereignisse);

  // Expeditionen (Brief von unterwegs, Rückkehr).
  const expedition = expeditionenImWochenwechsel(s);
  s = expedition.stand;
  ereignisse.push(...expedition.ereignisse);

  // Lieferaufträge und Deckanfragen (ADR 0035): Rückkehr vom Deckdienst, Ablauf, neue Briefe (eigene Zufallsströme).
  const auftraege = auftraegeImWochenwechsel(s);
  s = auftraege.stand;
  ereignisse.push(...auftraege.ereignisse);

  let verbandsgebuehr = 0;
  if (neu.jahr !== datum.jahr) {
    const zuchttiere = stallDrachen(s).filter((d) => istZuchtreif(d, s.woche)).length;
    const eingetragen = s.zucht.zuchtbuch.length;
    verbandsgebuehr = KOSTEN.verbandsgebuehr * zuchttiere + zuchtbuchGebuehr(s);
    ereignisse.push({ art: 'neuesJahr', text: `Jahr ${neu.jahr} beginnt, der Jahresbeitrag kostet ${verbandsgebuehr} Gold.` });
    s = schreibeBrief(s, {
      art: 'verband', absender: ABSENDER.verband, betreff: `Jahresbeitrag für das Jahr ${neu.jahr}`, aufnahmen: aufnahmen(sprichVerband('jahresbeitrag')),
      text: `Mit dem Jahr ${neu.jahr} beginnt ein neues Zuchtjahr. Der Verband dankt Ihnen für Ihre Treue. `
        + `Wir wünschen Ihnen und Ihren Drachen ein gedeihliches Jahr.\n\n${briefschluss(AMTLICHER_GRUSS, ABSENDER.verband)}`,
      folgen: [
        `Jahresbeitrag ${verbandsgebuehr} Gold`,
        `${anzahlText(zuchttiere, 'Zuchttier', 'Zuchttiere')} im Stall${eingetragen > 0 ? `, ${anzahlText(eingetragen, 'Tier', 'Tiere')} im Zuchtbuch` : ''}`,
      ],
    });
  }
  const briefe = halterBriefe(s);
  s = briefe.stand;
  ereignisse.push(...briefe.ereignisse);
  if (neu.jahreszeit !== datum.jahreszeit) ereignisse.push({ art: 'jahreszeit', text: `Der ${JAHRESZEIT_NAMEN[neu.jahreszeit]} beginnt.` });

  const markt = marktWoche(s);
  s = markt.stand;
  if (markt.aufgefrischt) ereignisse.push({ art: 'markt', text: `Der Händler hat ${s.markt.angebot.length} neue Tiere.` });

  // 6. Abrechnung; weiche Insolvenz über den Gönner.
  futter = Math.round(futter);
  const ausgaben = futter + unterhalt + personal + notunterbringung + verbandsgebuehr;
  s = { ...s, gestuet: { ...s.gestuet, geld: Math.round((s.gestuet.geld - ausgaben) * 10) / 10 } };
  if (s.gestuet.geld < 0) {
    ereignisse.push({ art: 'insolvenz', text: `Ein Gönner zahlt ${Math.round(-s.gestuet.geld)} Gold Schulden, dein Ruf leidet.` });
    s = {
      ...s,
      gestuet: { ...s.gestuet, geld: 0, ruf: Math.max(0, s.gestuet.ruf - KOSTEN.goennerRufverlust), goennerHilfen: s.gestuet.goennerHilfen + 1 },
    };
  }

  // 7. Neue Erkenntnisse im Zuchtnotizbuch.
  const erschlossenNachher = anzahlErschlossen(s);
  for (const [id, n] of erschlossenNachher) {
    const d = s.drachen[id];
    if (n > (erschlossenVorher.get(id) ?? 0) && d && (d.status === 'stall' || d.status === 'ruhestand')) {
      ereignisse.push({ art: 'notizbuch', text: `Neues im Zuchtnotizbuch über ${d.benannt ? d.rufname : d.name}.`, drachenId: id });
    }
  }

  // 8. Bindungsmomente als Briefe; Einladung zum Festtag der neuen Woche.
  const momente = schreibeBindungsmomente(s);
  s = ladeEhrengaesteEin(momente.stand);
  const finanzen: Finanzen = { futter, unterhalt, personal, notunterbringung, verbandsgebuehr, ausgaben, kontostand: s.gestuet.geld };
  const fest = festtagInWoche(s.woche);
  if (fest) s = schreibeBrief(s, einladung(fest));
  s = meldeEigenesFest(s);
  // Briefe der Rivalen nach dem Festtag der beendeten Woche bzw. zum Jahreswechsel (eigener Zufallsstrom, ADR 0027).
  s = rivalenPost(s, stand.woche);
  // Nach dem eigenen Hoffest: Ruf, Verhältnis zu den Gästen, Dankesbrief (ADR 0049).
  s = beendeEigenesFest(s, stand.woche);
  // Vielleicht kündigt sich ein Besuch an (eigener Zufallsstrom, eigener Briefstapel, ADR 0054).
  s = besuchImWochenwechsel(s);

  // 9. Zuwendung: neue Jahreszeit – das Vorhaben schließt ab, neue besondere Tage.
  if (neu.jahreszeit !== datum.jahreszeit) {
    const r = schliesseVorhabenAb(s);
    s = r.stand;
    ereignisse.push(...r.ereignisse);
    s = { ...s, zuwendung: { ...s.zuwendung, tage: { saison: saisonSchluessel(s.woche), genutzt: [] } } };
  }

  // Gestütschronik (ADR 0052): Zahlen des alten Jahres festhalten, bevor das Archiv Tiere entfernt.
  s = mitChronikEintrag(s);

  // Szenario (ADR 0056): Ziel erreicht oder Frist vorbei? Vor dem Archiv, ohne Zufall.
  s = szenarioImWochenwechsel(s);

  // 10. Archiv (Speicherplatz): Ranglisten älter als ein Spieljahr kürzen, Einladungen zu lange vergangenen Festtagen entfernen, lange Lebensbücher und unreferenzierte verabschiedete Tiere bereinigen.
  s = archiviereDrachen(raeumeEinladungenAuf(archiviereWettbewerb(s)));

  // 11. Zeitraum seit dem letzten Halt fortschreiben (daraus wird beim Halt der Brief).
  const z = s.zeit.zeitraum;
  s = {
    ...s,
    zeit: {
      ...s.zeit,
      zeitraum: {
        von: z.wochen === 0 ? stand.woche : z.von,
        wochen: z.wochen + 1,
        ereignisse: [...z.ereignisse, ...ereignisse.map((e) => ({ ...e, woche: stand.woche }))],
        finanzen: summeFinanzen(z.wochen === 0 ? null : z.finanzen, finanzen),
      },
    },
  };

  return {
    stand: s,
    bericht: { woche: stand.woche, jahr: datum.jahr, wocheImJahr: datum.wocheImJahr, jahreszeit: datum.jahreszeit, ereignisse, finanzen },
  };
}
