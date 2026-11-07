/**
 * Wochenabschluss (ADR 0003, ADR 0007): offene Starts auflösen, Tagewerke auswerten, füttern, wachsen,
 * trainieren, Bindung und Stimmung, Eigenheiten beim Halbstarken, Entdeckungen, Kosten, Brut (Schlupf,
 * Verfall), Abschied am Lebensende, Jahreswechsel, Markt, Wochenbericht und Post.
 */
import { LEBENSPHASEN } from './daten/aufzucht.ts';
import { BINDUNG, COACH_TRAINING_JE_SKILL, EIGENHEIT_WIRKUNG, LEBEN, STIMMUNG, ZUWENDUNG } from './daten/drachenleben.ts';
import { KOSTEN } from './daten/wirtschaft.ts';
import { entwickleDrache } from './aufzucht.ts';
import {
  bindungsZuwachs, deckeAuf, deckeZufaelligAuf, hatEigenheit, istGepraegt, mitBindung, mitLebensbuch, praegeLieblingsfutter,
  stimmungAusWert, verabschiede, waehleEigenheiten,
} from './drachenleben.ts';
import { EIGENHEITEN_AB_WOCHE } from './erzeugung.ts';
import {
  JAHRESZEIT_NAMEN, alterInWochen, eigeneDrachen, festerZufall, gebaeudeStufe, idNummer, istZuchtreif, kalender,
  kapazitaet, lebensendeAlter, lebensphase, mitDrache, phaenotypVon, planVon, stallDrachen, unterbringung, zufallsstrom,
} from './grundlagen.ts';
import { marktWoche } from './markt.ts';
import { ABSENDER, schreibeBrief } from './post.ts';
import { type Zuwendung, eigenheitTrainingsFaktor, werteTagewerkeAus } from './tagewerke.ts';
import { LIGEN } from './daten/wettbewerb.ts';
import { besterCoach, veranstaltung, veranstaltungenInWoche, werteStartAus } from './wettbewerb.ts';
import { zuchtnotizbuch } from './wissen.ts';
import { brutWoche } from './zucht.ts';
import type { Drache, Ereignis, FutterId, Lebensphase, Plan, Spielstand, Wochenbericht } from './typen.ts';

const PHASEN_NAMEN = Object.fromEntries(LEBENSPHASEN.map((p) => [p.phase, p.name])) as Record<string, string>;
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
  readonly stallStufe: number;
}

/** Stimmungswert der Woche (siehe STIMMUNG) – daraus die Stimmungsstufe. */
function stimmungsWert(
  d: Drache, phase: Lebensphase, planFutter: Plan['futter'], zustand: { uebertrainiert: boolean; verdauung: boolean },
  krank: boolean, z: Zuwendung | undefined, u: Umfeld, woche: number,
): number {
  let w = 0;
  const imPlan = (f: FutterId) => (planFutter[f] ?? 0) > 0;
  if (imPlan(d.vorlieben.lieblingsfutter)) w += STIMMUNG.lieblingsfutter * (hatEigenheit(d, 'naschkatze') ? 2 : 1);
  if (imPlan(d.vorlieben.abneigung)) w += STIMMUNG.abneigung;
  if (z) w += Math.min(STIMMUNG.zuwendungMax, z.stimmung * STIMMUNG.zuwendung);
  if (zustand.uebertrainiert) w += STIMMUNG.uebertrainiert;
  else if (d.erschoepfung >= 0.6) w += STIMMUNG.erschoepft;
  if (krank) w += STIMMUNG.krank;
  if (zustand.verdauung) w += STIMMUNG.verdauung;
  const andere = d.status === 'ruhestand' ? u.mentoren.length - 1 + u.stallTiere : u.stallTiere - 1;
  if (andere <= 0) w += STIMMUNG.allein * (hatEigenheit(d, 'gesellig') ? 2 : 1);
  else if (hatEigenheit(d, 'gesellig') && andere >= STIMMUNG.geselligAb) w += STIMMUNG.gesellig;
  if (u.notunterbringung.has(d.id)) w += STIMMUNG.ueberbelegt;
  if (d.status === 'stall' && phase !== 'schluepfling') w += STIMMUNG.stallStufe[u.stallStufe] ?? 0;
  if (d.status === 'ruhestand') w += 0.5;
  if (hatEigenheit(d, 'sonnenanbeter')) {
    const jz = kalender(woche).jahreszeit;
    if (jz === 'sommer') w += STIMMUNG.sonnenanbeterSommer;
    if (jz === 'winter') w += STIMMUNG.sonnenanbeterWinter;
  }
  return w;
}

/** Text einer Veranstaltung für Briefe: Name und Liga. */
function terminText(woche: number): string[] {
  return veranstaltungenInWoche(woche).map((v) => `${v.name}${v.liga === 'regional' ? ` (Regionalliga, ab Ruf ${LIGEN.regional.rufMindestens})` : ''}`);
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

  // 2. Tagewerke (persönliche Zuwendung).
  const tagewerkStrom = zufallsstrom(s);
  const tw = werteTagewerkeAus(tagewerkStrom.stand, tagewerkStrom.zufall);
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
    stallTiere: drachen.filter((d) => d.status === 'stall').length,
    notunterbringung: new Set(vorher.notunterbringung),
    mentoren,
    beschuetzerImStall: drachen.filter((d) => d.status === 'stall' && hatEigenheit(d, 'beschuetzer')).map((d) => d.id),
    stallStufe: gebaeudeStufe(s, 'stall'),
  };
  const mentorFaktor = 1 + LEBEN.mentorTraining * Math.min(LEBEN.mentorMax, mentoren.length);
  let futter = 0;
  for (const alt of drachen) {
    const d0 = s.drachen[alt.id]!;
    const ph = phaenotypVon(d0);
    const phase = lebensphase(d0, s.woche, ph);
    const plan = planVon(s, d0, phase);
    const coach = plan.training ? besterCoach(s, plan.training) : null;
    const r = entwickleDrache(d0, plan, phase, s.woche, ph, {
      trainingsFaktor: (1 + COACH_TRAINING_JE_SKILL * (coach?.stufe ?? 0)) * eigenheitTrainingsFaktor(d0) * (JUNG.has(phase) ? mentorFaktor : 1),
      erschoepfungsFaktor: hatEigenheit(d0, 'faulpelz') ? EIGENHEIT_WIRKUNG.faulpelzErschoepfung : 1,
      ohneTraining: d0.status === 'ruhestand',
    });
    futter += r.kosten;
    ereignisse.push(...r.ereignisse);
    let d = r.drache;
    const z = tw.zuwendung.get(d.id);

    // Bindung: Sockel durch das Personal, langsamer Rückgang ohne Zuwendung, Lieblingsfutter, Mentoren.
    let b = d.bindung;
    if (b < BINDUNG.sockel) b = Math.min(BINDUNG.sockel, b + BINDUNG.personalJeWoche);
    else if (!z && (phase === 'adult' || phase === 'alt')) b = Math.max(BINDUNG.sockel, b - BINDUNG.verfallJeWoche);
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
    d = { ...d, stimmung: stimmungAusWert(stimmungsWert(d, phase, plan.futter, r.zustand, ph.erkrankungen.length > 0, z, umfeld, s.woche)) };

    // Prägung in der Jugend (Abwechslung, Futter), Phasenwechsel, Zuchtreife, Eigenheiten und Lieblingsfutter ab dem Halbstarken.
    const alterNeu = alterInWochen(d, s.woche + 1);
    if (alterNeu <= EIGENHEITEN_AB_WOCHE) {
      const futter = { ...d.praegung.futter };
      for (const [f, n] of Object.entries(plan.futter) as [FutterId, number][]) if (n > 0) futter[f] = (futter[f] ?? 0) + n;
      d = { ...d, praegung: { ...d.praegung, futter, abwechslung: d.praegung.abwechslung + (r.zustand.abwechslung ? 1 : 0) } };
    }
    const neuePhase = lebensphase(d, s.woche + 1, ph);
    if (neuePhase !== phase) {
      const name = PHASEN_NAMEN[neuePhase] ?? 'alt';
      ereignisse.push({ art: 'phasenwechsel', text: `${d.name} ist jetzt ${neuePhase === 'alt' ? 'alt' : name}.`, drachenId: d.id });
      d = mitLebensbuch(d, { woche: s.woche + 1, art: 'phasenwechsel', text: PHASEN_LEBENSBUCH[neuePhase] });
    }
    if (!istGepraegt(d) && alterNeu >= EIGENHEITEN_AB_WOCHE) {
      d = praegeLieblingsfutter(d, festerZufall(s.zufall.seed, `praegung:${d.id}`));
      d = { ...d, eigenheiten: waehleEigenheiten(d, ph, festerZufall(s.zufall.seed, `eigenheiten:${d.id}`)) };
    }
    if (!istZuchtreif(d, s.woche) && istZuchtreif(d, s.woche + 1)) {
      ereignisse.push({ art: 'phasenwechsel', text: `${d.name} ist jetzt zuchtreif.`, drachenId: d.id });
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
    ereignisse.push({ art: 'warnung', text: `Im Stall fehlen ${ohneBox} ${ohneBox === 1 ? 'Box' : 'Boxen'} (Notunterbringung, ${KOSTEN.notunterbringung} Gold je Tier).` });
  }

  // 5. Neue Woche: Brut (Schlupf, Verfall), Abschied, Jahreszeit, Markt.
  s = { ...s, woche: s.woche + 1 };
  const neu = kalender(s.woche);
  const brutStrom = zufallsstrom(s);
  const brut = brutWoche(brutStrom.stand, brutStrom.zufall);
  s = brut.stand;
  ereignisse.push(...brut.ereignisse);

  for (const d of eigeneDrachen(s).sort((a, b) => idNummer(a.id) - idNummer(b.id))) {
    if (alterInWochen(d, s.woche) >= lebensendeAlter(d)) {
      const r = verabschiede(s, d.id);
      s = r.stand;
      ereignisse.push(r.ereignis);
    }
  }

  let verbandsgebuehr = 0;
  if (neu.jahr !== datum.jahr) {
    const zuchttiere = stallDrachen(s).filter((d) => istZuchtreif(d, s.woche)).length;
    verbandsgebuehr = KOSTEN.verbandsgebuehr * zuchttiere;
    ereignisse.push({ art: 'neuesJahr', text: `Jahr ${neu.jahr} beginnt. Verbandsgebühr für ${zuchttiere} Zuchttiere: ${verbandsgebuehr} Gold.` });
    s = schreibeBrief(s, {
      art: 'verband', absender: ABSENDER.verband, betreff: `Jahresbeitrag für Jahr ${neu.jahr}`,
      text: `Für ${zuchttiere} eingetragene Zuchttiere berechnen wir ${verbandsgebuehr} Gold (${KOSTEN.verbandsgebuehr} Gold je Tier). `
        + 'Ruheständler sind beitragsfrei.\n\nMit züchterischem Gruß, der Verband.',
    });
  }
  if (neu.jahreszeit !== datum.jahreszeit) ereignisse.push({ art: 'jahreszeit', text: `Der ${JAHRESZEIT_NAMEN[neu.jahreszeit]} beginnt.` });

  const markt = marktWoche(s);
  s = markt.stand;
  if (markt.aufgefrischt) ereignisse.push({ art: 'markt', text: `Der Händler bietet ${s.markt.angebot.length} neue Tiere an.` });

  // 6. Abrechnung; weiche Insolvenz über den Gönner.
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

  // 7. Neue Erkenntnisse im Zuchtnotizbuch.
  const erschlossenNachher = anzahlErschlossen(s);
  for (const [id, n] of erschlossenNachher) {
    const d = s.drachen[id];
    if (n > (erschlossenVorher.get(id) ?? 0) && d && (d.status === 'stall' || d.status === 'ruhestand')) {
      ereignisse.push({ art: 'notizbuch', text: `Zuchtnotizbuch: neuer Genotyp für ${d.name} erschlossen.`, drachenId: id });
    }
  }

  // 8. Post: Wochenbrief des Stallburschen, Einladungen zu Regionalturnieren.
  const finanzen = { futter, unterhalt, personal, notunterbringung, verbandsgebuehr, ausgaben, kontostand: s.gestuet.geld };
  const termine = terminText(s.woche);
  const zeilen = ereignisse.filter((e) => e.art !== 'jahreszeit').map((e) => `– ${e.text}`);
  s = schreibeBrief(s, {
    art: 'wochenbrief', absender: ABSENDER.stallbursche, betreff: `Bericht zur Woche ${datum.wocheImJahr}, Jahr ${datum.jahr}`,
    text: [
      zeilen.length > 0 ? `Das ist passiert:\n${zeilen.join('\n')}` : 'Eine ruhige Woche, nichts Besonderes.',
      `Ausgaben: ${ausgaben} Gold (Futter ${futter}, Unterhalt ${unterhalt}, Personal ${personal}`
        + `${notunterbringung > 0 ? `, Notunterbringung ${notunterbringung}` : ''}${verbandsgebuehr > 0 ? `, Verband ${verbandsgebuehr}` : ''}). `
        + `In der Truhe: ${s.gestuet.geld} Gold.`,
      termine.length > 0 ? `Diese Woche: ${termine.join('; ')}.` : 'Diese Woche gibt es keine Veranstaltung.',
      `Im Stall: ${unterbringung(s).boxen.filter((x) => x !== null).length} von ${kapazitaet(s, 'stall')} Boxen belegt.`,
    ].join('\n\n'),
  });
  for (const v of veranstaltungenInWoche(s.woche).filter((x) => x.liga === 'regional')) {
    s = schreibeBrief(s, {
      art: 'einladung', absender: `${ABSENDER.festkomitee} ${v.name}`, betreff: `Einladung: ${v.name}`, veranstaltungId: v.id,
      text: `Diese Woche findet „${v.name}“ statt. Startgebühr ${v.startgebuehr} Gold, Preisgelder ${v.preisgeld.join(' / ')} Gold.`
        + (s.gestuet.ruf >= v.rufMindestens ? ' Ihr Gestüt ist herzlich eingeladen.' : ` Startberechtigt sind Gestüte ab Ruf ${v.rufMindestens}.`),
    });
  }

  // 9. Tagewerke: die Verteilung merken („wie letzte Woche“), neue Woche beginnt leer.
  s = { ...s, tagewerke: { geplant: [], vorwoche: stand.tagewerke.geplant } };

  return {
    stand: s,
    bericht: { woche: stand.woche, jahr: datum.jahr, wocheImJahr: datum.wocheImJahr, jahreszeit: datum.jahreszeit, ereignisse, finanzen },
  };
}
