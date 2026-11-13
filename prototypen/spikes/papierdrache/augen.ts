/**
 * Prüfseite „Augen“: Kopf jeder Art (dazu Mischling und Schlüpfling) als Teil der Papierfigur, offen und geschlossen,
 * groß und in Raumgröße, dazu der gerenderte Kopf der Boxtür beim Dösen. Für Nahaufnahmen des Schlaflids.
 *
 * URL-Parameter: groesse=<Pixel je Welt-Einheit groß> (Standard 6), raum=<… in Raumgröße> (Standard 1.4),
 * einfaerbung=papier|gemalt. Wenn gezeichnet ist, steht data-fertig="1" am <body>.
 */
import { type Aussehen, type ArtId, REFERENZ_AUSSEHEN, berechneAussehen, erzeugeGruender, erzeugeNachkomme, erzeugeZufall } from '@drachen/kern';
import { type Einfaerbung, DrachenRenderer, papierfigur } from '../../../packages/darstellung/src/index.ts';

const param = new URLSearchParams(location.search);
const GROSS = Number(param.get('groesse') ?? 6), RAUM = Number(param.get('raum') ?? 1.4);
const einfaerbung = (param.get('einfaerbung') ?? 'papier') as Einfaerbung;

const gruender = (art: ArtId, seed: number, g: 'weiblich' | 'maennlich') => erzeugeGruender(art, erzeugeZufall(seed), { id: `augen-${art}-${seed}`, geschlecht: g });
const glutfunke = (): Aussehen => {
  const k = erzeugeNachkomme(gruender('glutdrache', 101, 'weiblich'), gruender('funkendrache', 202, 'maennlich'), erzeugeZufall(606));
  return berechneAussehen(k.genom, { musterSeed: k.musterSeed });
};
function jung(a: Aussehen, reife: number): Aussehen {
  const s = 0.35 + 0.65 * reife, l = (x: number): number => x * s;
  return {
    ...structuredClone(a), rumpfLaenge: l(a.rumpfLaenge), rumpfDicke: l(a.rumpfDicke), beinHoehe: l(a.beinHoehe), halsLaenge: l(a.halsLaenge),
    halsDicke: l(a.halsDicke), kopfLaenge: l(a.kopfLaenge), kopfHoehe: l(a.kopfHoehe), schwanzLaenge: l(a.schwanzLaenge), schwanzDicke: l(a.schwanzDicke),
    hornLaenge: l(a.hornLaenge * reife), hornBreite: l(a.hornBreite), rueckenGroesse: l(a.rueckenGroesse), spitzenGroesse: l(a.spitzenGroesse),
  };
}
const DRACHEN: [string, Aussehen][] = [
  ['Funkendrache', REFERENZ_AUSSEHEN.funkendrache], ['Glutdrache', REFERENZ_AUSSEHEN.glutdrache], ['Wyvern', REFERENZ_AUSSEHEN.wyvern],
  ['Lindwurm', REFERENZ_AUSSEHEN.lindwurm], ['Himmelsdrache', REFERENZ_AUSSEHEN.himmelsdrache], ['Glutfunke (Mischling)', glutfunke()],
  ['Funkendrache, Schlüpfling', jung(REFERENZ_AUSSEHEN.funkendrache, 0)], ['Glutdrache, Jungtier', jung(REFERENZ_AUSSEHEN.glutdrache, 0.4)],
];

function bild(quelle: HTMLCanvasElement, text: string, faktor = 1): HTMLElement {
  const f = document.createElement('figure');
  const c = document.createElement('canvas');
  c.width = Math.round(quelle.width * faktor);
  c.height = Math.round(quelle.height * faktor);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(quelle, 0, 0, c.width, c.height);
  f.append(c);
  const t = document.createElement('figcaption');
  t.textContent = text;
  f.append(t);
  return f;
}

const r = await DrachenRenderer.erzeugen();
const inhalt = document.getElementById('inhalt')!;
for (const [name, a] of DRACHEN) {
  const zeile = document.createElement('div');
  zeile.className = 'zeile';
  const gross = papierfigur(r, a, { aufloesung: GROSS, einfaerbung });
  const klein = papierfigur(r, a, { aufloesung: RAUM, einfaerbung });
  const kg = gross.bilder[gross.glieder.kopf]!.bild, kk = klein.bilder[klein.glieder.kopf]!.bild;
  // in Raumgröße zum Ansehen dreifach vergrößert (Pixel bleiben sichtbar)
  zeile.append(bild(kg, `${name}: offen, groß`), bild(gross.kopfZu, 'geschlossen, groß'));
  zeile.append(bild(kk, 'offen, Raumgröße (×3)', 3), bild(klein.kopfZu, 'geschlossen, Raumgröße (×3)', 3));
  const tuer = r.bild(a, { pose: 'boxtuer', variante: 'doesen', massstab: RAUM * 2, dichte: 1, rand: 2, einfaerbung });
  zeile.append(bild(tuer.canvas, 'Boxtür dösend (Renderer, ×1,5)', 1.5));
  inhalt.append(zeile);
}
document.body.dataset.fertig = '1';
