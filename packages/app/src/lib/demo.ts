/**
 * Vorführstände für Aufnahmen, Tests und das Ausprobieren der Räume (`?demo=…`), deterministisch aus dem Kern
 * gebaut. Sie werden nie gespeichert.
 *
 * - `start`: neues Spiel (Paar und Ei, Lehrgen)
 * - `schlupf`: zwei Wochen später – der erste Schlüpfling liegt unbenannt im Nest
 * - `ausgebaut`: etwa ein Vierteljahr später – ausgebaute Gebäude, alle Geräte, Personal, Händlerkauf,
 *   Wettbewerbe mit Pokalen, ein neues Gelege (ein Ei im Nest, eines in der Eierkiste), ungelesene Post und ein
 *   offener Start am Anschlagbrett
 */
import {
  type Spielstand, type Wochenbericht, baueAus, beendeWoche, benenneDrache, bereiteStartVor, bruteAus, kaufeDrache,
  kaufeGeraet, istZuchtreif, lebensphase, markiereGelesen, neuesSpiel, planeTagewerk, pruefeKauf, pruefeStart,
  pruefeVerpaarung, stallDrachen, stellePersonalEin, veranstaltungenInWoche, verpaareDrachen, werteStartAus,
} from '@drachen/kern';

export type DemoName = 'start' | 'schlupf' | 'ausgebaut';

export const DEMO_SEED = 4711;

export function istDemo(name: string): name is DemoName {
  return name === 'start' || name === 'schlupf' || name === 'ausgebaut';
}

const reich = (s: Spielstand, geld: number): Spielstand => ({ ...s, gestuet: { ...s.gestuet, geld: Math.max(s.gestuet.geld, geld) } });

/** Aktion versuchen; was nicht geht (Seed, Zufall), lässt den Stand unverändert. */
function versuche(s: Spielstand, f: (s: Spielstand) => Spielstand): Spielstand {
  try {
    return f(s);
  } catch {
    return s;
  }
}

interface Demo {
  stand: Spielstand;
  bericht: Wochenbericht | null;
}

function woche(s: Spielstand): { stand: Spielstand; bericht: Wochenbericht } {
  return beendeWoche(s);
}

function start(): Demo {
  return { stand: neuesSpiel(DEMO_SEED), bericht: null };
}

function schlupf(): Demo {
  let s = neuesSpiel(DEMO_SEED);
  const ei = Object.keys(s.eier)[0];
  if (ei) s = versuche(s, (x) => planeTagewerk(x, { taetigkeit: 'brutpflege', ziel: ei }));
  let r = woche(s);
  r = woche(r.stand);
  return { stand: r.stand, bericht: r.bericht };
}

/** Wettbewerbe der Woche: die stärksten startberechtigten Drachen nennen, gut spielen. */
function wettbewerbe(s0: Spielstand): Spielstand {
  let s = s0;
  for (const v of veranstaltungenInWoche(s.woche)) {
    for (const d of stallDrachen(s).filter((x) => pruefeStart(s, v.id, x.id) === null).slice(0, 2)) {
      const r = (() => {
        try {
          return bereiteStartVor(s, v.id, d.id);
        } catch {
          return null;
        }
      })();
      if (!r) continue;
      s = versuche(r.stand, (x) => werteStartAus(x, r.vorbereitung.start.id, 0.92).stand);
    }
  }
  return s;
}

function ausgebaut(): Demo {
  let { stand: s, bericht } = schlupf();
  for (const d of stallDrachen(s)) if (!d.benannt) s = versuche(s, (x) => benenneDrache(x, d.id, 'Funkel'));
  s = reich(s, 12000);
  for (const g of ['stall', 'labor', 'bruthaus', 'kontor', 'stall'] as const) s = versuche(s, (x) => baueAus(x, g));
  for (const g of ['messstand', 'pigmentprisma', 'erbfolgeAbakus', 'blutprobenkasten', 'schierlampe'] as const) s = versuche(s, (x) => kaufeGeraet(x, g));
  for (const p of ['tieraerztin-hella', 'talentspaeher-rudi', 'flugjockey-wendel']) s = versuche(s, (x) => stellePersonalEin(x, p));
  for (const a of s.markt.angebot.slice(0, 2)) if (pruefeKauf(s, a.id) === null) s = versuche(s, (x) => kaufeDrache(x, a.id));

  // Bis die Legepause der Mutter vorbei ist: Wochen mit Zuwendung und Wettbewerben
  for (let i = 0; i < 40 && s.woche < 14; i++) {
    s = reich(s, 4000);
    s = wettbewerbe(s);
    const jung = stallDrachen(s).find((d) => lebensphase(d, s.woche) !== 'adult');
    if (jung) s = versuche(s, (x) => planeTagewerk(x, { taetigkeit: 'spielen', ziel: jung.id }));
    const r = woche(s);
    s = r.stand;
    bericht = r.bericht;
  }

  // Eine zuchtreife Stute vom Händler dazu, dann das neue Gelege: ein Ei ins Nest, eines bleibt in der Eierkiste
  const stute = s.markt.angebot.find((a) => a.drache.geschlecht === 'weiblich' && istZuchtreif(a.drache, s.woche) && pruefeKauf(s, a.id) === null);
  if (stute) s = versuche(s, (x) => kaufeDrache(x, stute.id));
  const weibchen = stallDrachen(s).filter((d) => d.geschlecht === 'weiblich' && istZuchtreif(d, s.woche));
  const maennchen = stallDrachen(s).filter((d) => d.geschlecht === 'maennlich' && istZuchtreif(d, s.woche));
  // Ein Gelege mit mindestens zwei Eiern (für die Aufnahme: eines ins Nest, eines in die Eierkiste). Der Zufall
  // hängt am Zähler im Spielstand; weitere Versuche verschieben ihn deterministisch.
  const vorGelege = s;
  for (let versuch = 0; versuch < 24; versuch++) {
    let t: Spielstand = { ...vorGelege, zufall: { ...vorGelege.zufall, zaehler: vorGelege.zufall.zaehler + versuch } };
    for (const m of weibchen) {
      const v = maennchen.find((x) => pruefeVerpaarung(t, m.id, x.id) === null);
      if (v) t = versuche(t, (x) => verpaareDrachen(x, m.id, v.id).stand);
    }
    s = t;
    if (Object.values(t.eier).length >= 2) break;
  }
  const gelagert = Object.values(s.eier).filter((e) => e.zustand === 'gelagert');
  if (gelagert.length > 1) s = versuche(s, (x) => bruteAus(x, gelagert[0]!.id));

  // Tagewerke dieser Woche, Post: nur die letzten Briefe ungelesen
  const [erster, zweiter] = stallDrachen(s);
  if (erster) s = versuche(s, (x) => planeTagewerk(x, { taetigkeit: 'pflegen', ziel: erster.id }));
  if (zweiter) s = versuche(s, (x) => planeTagewerk(x, { taetigkeit: 'spielen', ziel: zweiter.id }));
  for (const b of s.post.slice(0, -3)) if (!b.gelesen) s = markiereGelesen(s, b.id);
  // ein offener Start für das Anschlagbrett (selbst spielen oder Coach)
  for (const v of veranstaltungenInWoche(s.woche)) {
    const d = stallDrachen(s).find((x) => pruefeStart(s, v.id, x.id) === null);
    if (d) s = versuche(s, (x) => bereiteStartVor(x, v.id, d.id).stand);
  }
  return { stand: s, bericht };
}

export const DEMOS: Readonly<Record<DemoName, () => Demo>> = { start, schlupf, ausgebaut };
