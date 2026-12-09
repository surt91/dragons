/**
 * Demo: Baukasten mit Reglern, Galerie der Referenzarten, Gelege aus sechs Geschwistern.
 *
 * URL-Parameter für Bildschirmfotos:
 * - `?nur=galerie` / `?nur=gelege&art=glutdrache` / `?nur=baukasten&art=…`
 * - `?nur=art&art=funkendrache` – eine Art groß
 * - `&massstab=1` – Galerie im einheitlichen Maßstab
 * Wenn alles gezeichnet ist, steht `data-fertig="1"` am <body>.
 */
import { type Aussehen, type ArtId, REFERENZ_AUSSEHEN } from '@drachen/kern';
import {
  DrachenRenderer, figurAufloesung, figurBild, figurSchnappschuss, loese, papierfigur, posenFigur, schnappschussMassstab, standStellung, zeichenplan,
} from '../src/index.ts';
import { gelege, kopie, variiere } from './variation.ts';

/**
 * Drache als Schnappschuss der Papierfigur in Ruhestellung (wie die festen Bilder im Spiel), mittig in ein Canvas
 * `breite × hoehe` eingepasst bzw. im festen Maßstab.
 */
function zeichne(r: DrachenRenderer, a: Aussehen, o: { ziel?: HTMLCanvasElement; breite: number; hoehe: number; rand?: number; massstab?: number }): HTMLCanvasElement {
  const ziel = o.ziel ?? document.createElement('canvas');
  ziel.width = o.breite;
  ziel.height = o.hoehe;
  const passend = { breite: o.breite, hoehe: o.hoehe }, rand = o.rand ?? 24;
  const massstab = o.massstab ?? schnappschussMassstab(a, { ausschnitt: 'ganz', passend, rand });
  const figur = papierfigur(r, a, { aufloesung: figurAufloesung(massstab, 1, 'bild') });
  const l = loese(figur.glieder, standStellung(figur.glieder, posenFigur('stehend')!));
  const bild = o.massstab !== undefined
    ? figurBild(figur, l, { massstab, dichte: 1, bodenschatten: true })
    : figurSchnappschuss(figur, l, { ausschnitt: 'ganz', passend, rand });
  const ctx = ziel.getContext('2d')!;
  ctx.clearRect(0, 0, ziel.width, ziel.height);
  ctx.drawImage(bild.canvas, (o.breite - bild.breite) / 2, (o.hoehe - bild.hoehe) / 2, bild.breite, bild.hoehe);
  return ziel;
}

const ARTEN: { id: ArtId; name: string; text: string }[] = [
  { id: 'glutdrache', name: 'Glutdrache', text: 'vierbeinig, geflügelt, Feuer' },
  { id: 'wyvern', name: 'Wyvern', text: 'zweibeinig, Flügel als Arme, Giftstachel' },
  { id: 'funkendrache', name: 'Funkendrache', text: 'klein, schillernd, vier Flügelfinger' },
  { id: 'lindwurm', name: 'Lindwurm', text: 'flügellos, Schlangenleib, gepanzert, Rückenplatten' },
  { id: 'himmelsdrache', name: 'Himmelsdrache', text: 'schwebend, Geweih, Mähne, Barthaare und Quaste' },
];

const param = new URLSearchParams(location.search);
const nur = param.get('nur');
const artParam = (param.get('art') ?? 'glutdrache') as ArtId;
const startArt: ArtId = artParam in REFERENZ_AUSSEHEN ? artParam : 'glutdrache';

const $ = <T extends HTMLElement>(id: string): T => {
  const e = document.getElementById(id);
  if (!e) throw new Error(`Element #${id} fehlt`);
  return e as T;
};

function karte(text: string): { figur: HTMLElement; canvas: HTMLCanvasElement } {
  const figur = document.createElement('figure');
  const canvas = document.createElement('canvas');
  const cap = document.createElement('figcaption');
  cap.innerHTML = text;
  figur.append(canvas, cap);
  return { figur, canvas };
}

// ------------------------------------------------------------------ Baukasten

type Pfad = string;
type Regler = [name: string, pfad: Pfad, min: number, max: number, schritt: number];
type Auswahl = [name: string, pfad: Pfad, werte: readonly (string | number)[]];

const GRUPPEN: { titel: string; regler: (Regler | Auswahl)[] }[] = [
  {
    titel: 'Bauplan und Körper',
    regler: [
      ['Bauplan', 'bauplan', ['vierbeiner', 'wyvern', 'wurm', 'himmel']],
      ['Rumpflänge', 'rumpfLaenge', 60, 340, 1], ['Rumpfdicke', 'rumpfDicke', 12, 56, 1],
      ['Rumpfwelle', 'rumpfWelle', 0, 45, 1], ['Beinhöhe', 'beinHoehe', 24, 170, 1], ['Beindicke', 'beinDicke', 0.5, 1.5, 0.01],
      ['Halslänge', 'halsLaenge', 40, 180, 1], ['Halsdicke', 'halsDicke', 8, 32, 1], ['Halswinkel', 'halsWinkel', 20, 80, 1],
      ['Schwanzlänge', 'schwanzLaenge', 120, 380, 1], ['Schwanzsenkung', 'schwanzSenkung', 0, 70, 1],
      ['Schwanzrollung', 'schwanzRollung', 0, 1, 0.01],
    ],
  },
  {
    titel: 'Kopf',
    regler: [
      ['Kopftyp', 'kopfTyp', ['kraeftig', 'schlank', 'funke', 'wurm', 'himmel']],
      ['Kopflänge', 'kopfLaenge', 36, 92, 1], ['Kopfhöhe', 'kopfHoehe', 18, 52, 1], ['Schnauze', 'schnauze', 0.7, 1.5, 0.01],
      ['Kopfwinkel', 'kopfWinkel', -30, 10, 1],
      ['Horntyp', 'hornTyp', ['gebogen', 'gerade', 'geweih', 'stummel']],
      ['Hornlänge', 'hornLaenge', 0, 100, 1], ['Hornkrümmung', 'hornKruemmung', 0, 1.6, 0.05], ['Hornbreite', 'hornBreite', 2, 16, 0.5],
      ['Kammstacheln', 'kamm', 0, 6, 1], ['Wangenstacheln', 'wangenStacheln', 0, 4, 1], ['Barthaare', 'barthaare', 0, 3, 0.05],
    ],
  },
  {
    titel: 'Anhänge',
    regler: [
      ['Flügel', 'fluegel', 0, 1.6, 0.01], ['Flügelhebung', 'fluegelHebung', -10, 30, 1],
      ['Flügelfinger', 'fluegelFinger', [3, 4]],
      ['Rücken', 'rueckenTyp', ['stacheln', 'platten', 'maehne', 'keine']],
      ['Rückengröße', 'rueckenGroesse', 0, 26, 1],
      ['Schwanzspitze', 'schwanzSpitze', ['spaten', 'stachel', 'keule', 'quaste', 'keine']],
      ['Spitzengröße', 'spitzenGroesse', 0, 50, 1],
    ],
  },
  {
    titel: 'Farben',
    regler: [
      ['Farbton', 'farbe.h', 0, 360, 1], ['Sättigung', 'farbe.s', 0, 1, 0.01], ['Helligkeit', 'farbe.l', 0.1, 0.92, 0.01],
      ['Bauch-Farbton', 'bauch.h', 0, 360, 1], ['Bauch-Helligkeit', 'bauch.l', 0.1, 0.95, 0.01],
      ['Flughaut-Farbton', 'haut.h', 0, 360, 1], ['Flughaut-Hellig.', 'haut.l', 0.1, 0.95, 0.01],
      ['Horn-Helligkeit', 'horn.l', 0.1, 0.95, 0.01], ['Augenfarbe', 'auge.h', 0, 360, 1],
      ['Schillern', 'schillern', 0, 0.5, 0.01],
    ],
  },
  {
    titel: 'Muster',
    regler: [
      ['Mustertyp', 'muster.typ', ['flecken', 'streifen', 'netz']],
      ['Kontrast', 'muster.kontrast', 0, 0.9, 0.01], ['Größe', 'muster.groesse', 0.4, 2.2, 0.05],
      ['Muster-Farbton', 'muster.farbe.h', 0, 360, 1], ['Muster-Hellig.', 'muster.farbe.l', 0.05, 0.9, 0.01],
      ['Seed', 'muster.seed', 1, 60, 1],
    ],
  },
];

/** Anzeigenamen für Auswahlwerte. */
const ANZEIGE: Record<string, string> = {
  vierbeiner: 'Vierbeiner', wyvern: 'Wyvern', wurm: 'Wurm', himmel: 'Himmel', kraeftig: 'kräftig', schlank: 'schlank', funke: 'Funke',
  gebogen: 'gebogen', gerade: 'gerade', geweih: 'Geweih', stummel: 'Stummel', stacheln: 'Stacheln', platten: 'Platten',
  maehne: 'Mähne', keine: 'keine', spaten: 'Spaten', stachel: 'Giftstachel', keule: 'Keule', quaste: 'Quaste',
  flecken: 'Flecken', streifen: 'Streifen', netz: 'Netz',
};

const lesen = (o: Aussehen, pfad: Pfad): unknown => pfad.split('.').reduce<unknown>((x, k) => (x as Record<string, unknown>)[k], o);
function setzen(o: Aussehen, pfad: Pfad, wert: unknown): void {
  const teile = pfad.split('.');
  const letzter = teile.pop()!;
  const ziel = teile.reduce<Record<string, unknown>>((x, k) => x[k] as Record<string, unknown>, o as unknown as Record<string, unknown>);
  ziel[letzter] = wert;
}
const rund = (x: number): string => String(Math.round(x * 100) / 100);

async function baukasten(r: DrachenRenderer, art: ArtId): Promise<void> {
  let g = kopie(REFERENZ_AUSSEHEN[art]);
  const canvas = $<HTMLCanvasElement>('bk-bild');
  const box = $('regler');
  const aktualisierer: (() => void)[] = [];

  let geplant = false;
  const zeichnen = (): void => {
    if (geplant) return;
    geplant = true;
    requestAnimationFrame(() => {
      geplant = false;
      zeichne(r, g, { ziel: canvas, breite: 1100, hoehe: 700 });
    });
  };

  const knoepfe = document.createElement('div');
  knoepfe.className = 'knoepfe';
  const artWahl = document.createElement('select');
  artWahl.innerHTML = ARTEN.map((a) => `<option value="${a.id}" ${a.id === art ? 'selected' : ''}>${a.name}</option>`).join('');
  const wuerfeln = document.createElement('button');
  wuerfeln.type = 'button';
  wuerfeln.textContent = 'Geschwister würfeln';
  knoepfe.append(artWahl, wuerfeln);
  box.append(knoepfe);
  const alleAktualisieren = (): void => {
    for (const f of aktualisierer) f();
    zeichnen();
  };
  artWahl.addEventListener('change', () => {
    g = kopie(REFERENZ_AUSSEHEN[artWahl.value as ArtId]);
    alleAktualisieren();
  });
  let wurf = 1;
  wuerfeln.addEventListener('click', () => {
    g = variiere(REFERENZ_AUSSEHEN[artWahl.value as ArtId], 1000 + wurf++, 1.2);
    alleAktualisieren();
  });

  for (const gruppe of GRUPPEN) {
    const fs = document.createElement('fieldset');
    fs.innerHTML = `<legend>${gruppe.titel}</legend>`;
    for (const eintrag of gruppe.regler) {
      const l = document.createElement('label');
      if (eintrag.length === 3) {
        const [name, pfad, werte] = eintrag;
        l.className = 'wahl';
        const sel = document.createElement('select');
        sel.innerHTML = werte.map((w) => `<option value="${w}">${ANZEIGE[String(w)] ?? w}</option>`).join('');
        l.append(Object.assign(document.createElement('span'), { textContent: name }), sel);
        sel.addEventListener('change', () => {
          const roh = sel.value;
          setzen(g, pfad, typeof werte[0] === 'number' ? Number(roh) : roh);
          zeichnen();
        });
        aktualisierer.push(() => (sel.value = String(lesen(g, pfad))));
      } else {
        const [name, pfad, min, max, schritt] = eintrag;
        const inp = Object.assign(document.createElement('input'), { type: 'range', min: String(min), max: String(max), step: String(schritt) });
        const out = document.createElement('output');
        l.append(Object.assign(document.createElement('span'), { textContent: name }), inp, out);
        inp.addEventListener('input', () => {
          setzen(g, pfad, Number(inp.value));
          out.textContent = rund(Number(inp.value));
          zeichnen();
        });
        aktualisierer.push(() => {
          const w = Number(lesen(g, pfad));
          inp.value = String(w);
          out.textContent = rund(w);
        });
      }
      fs.append(l);
    }
    box.append(fs);
  }
  for (const f of aktualisierer) f();
  zeichne(r, g, { ziel: canvas, breite: 1100, hoehe: 700 });
}

// ------------------------------------------------------------------ Galerie

function galerie(r: DrachenRenderer): void {
  const ziel = $('galerie');
  const schalter = $<HTMLInputElement>('massstab');
  schalter.checked = param.get('massstab') === '1';
  const karten = ARTEN.map((a) => {
    const k = karte(`<b>${a.name}</b> · ${a.text}`);
    ziel.append(k.figur);
    return { ...a, ...k };
  });
  const B = 900, H = 580, RAND = 24;
  const zeichnen = (): void => {
    let massstab: number | undefined;
    if (schalter.checked) {
      // gemeinsamer Maßstab: der größte Drache passt gerade hinein
      massstab = Math.min(
        ...karten.map((k) => {
          const bb = zeichenplan(REFERENZ_AUSSEHEN[k.id]).bbox;
          return Math.min((B - 2 * RAND) / (bb.maxX - bb.minX), (H - 2 * RAND) / (bb.maxY - bb.minY));
        }),
      );
    }
    for (const k of karten) zeichne(r, REFERENZ_AUSSEHEN[k.id], { ziel: k.canvas, breite: B, hoehe: H, rand: RAND, massstab });
  };
  schalter.addEventListener('change', zeichnen);
  zeichnen();
}

// ------------------------------------------------------------------ Gelege

function gelegeAnzeigen(r: DrachenRenderer, art: ArtId): void {
  const ziel = $('gelege');
  const wahl = $<HTMLSelectElement>('gelege-art');
  wahl.innerHTML = ARTEN.map((a) => `<option value="${a.id}" ${a.id === art ? 'selected' : ''}>${a.name}</option>`).join('');
  let seed = 200;
  const zeichnen = (): void => {
    ziel.innerHTML = '';
    const basis = REFERENZ_AUSSEHEN[wahl.value as ArtId];
    for (const e of gelege(basis, seed)) {
      const k = karte(e.text);
      ziel.append(k.figur);
      zeichne(r, e.aussehen, { ziel: k.canvas, breite: 900, hoehe: 580 });
    }
  };
  wahl.addEventListener('change', zeichnen);
  $('gelege-neu').addEventListener('click', () => {
    seed += 6;
    zeichnen();
  });
  zeichnen();
}

// ------------------------------------------------------------------ Grenzfälle

function proben(r: DrachenRenderer): void {
  const ziel = $('proben');
  const R = REFERENZ_AUSSEHEN;
  const faelle: [string, Aussehen][] = [
    ['Glutdrache ohne Flügel, ohne Hörner, ohne Schwanzspitze', { ...kopie(R.glutdrache), fluegel: 0, hornLaenge: 0, schwanzSpitze: 'keine' }],
    ['Glutdrache mit Stachelkeule und Rückenplatten', { ...kopie(R.glutdrache), schwanzSpitze: 'keule', rueckenTyp: 'platten', spitzenGroesse: 30 }],
    ['Wyvern mit Mähne, Barthaaren und Quaste', { ...kopie(R.wyvern), rueckenTyp: 'maehne', rueckenGroesse: 12, barthaare: 1.4, schwanzSpitze: 'quaste', spitzenGroesse: 34 }],
    ['Lindwurm mit Stummelflügeln und Geweih', { ...kopie(R.lindwurm), fluegel: 0.45, fluegelFinger: 4, hornTyp: 'geweih', hornLaenge: 40 }],
    ['Himmelsdrache mit schlankem Kopf, Stacheln und Spaten', { ...kopie(R.himmelsdrache), kopfTyp: 'schlank', rueckenTyp: 'stacheln', schwanzSpitze: 'spaten', spitzenGroesse: 30 }],
    ['Funkendrache, Schillern 0,5, Streifen', { ...kopie(R.funkendrache), schillern: 0.5, muster: { ...R.funkendrache.muster, typ: 'streifen', kontrast: 0.5 } }],
    ['Glutdrache mit Wurmkopf, Stummelhörnern und Giftstachel', { ...kopie(R.glutdrache), kopfTyp: 'wurm', schwanzSpitze: 'stachel', hornTyp: 'stummel', hornLaenge: 20 }],
    ['Wyvern mit Himmelskopf (gemalte Barthaare) und Geweih', { ...kopie(R.wyvern), kopfTyp: 'himmel', hornTyp: 'geweih', hornLaenge: 34, barthaare: 1 }],
    ['Lindwurm mit Funkenkopf und Keule', { ...kopie(R.lindwurm), kopfTyp: 'funke', schwanzSpitze: 'keule', spitzenGroesse: 36 }],
  ];
  for (const [text, a] of faelle) {
    const k = karte(text);
    ziel.append(k.figur);
    zeichne(r, a, { ziel: k.canvas, breite: 900, hoehe: 580 });
  }
}

// ------------------------------------------------------------------ Prüfung

/** Determinismus im Browser: jede Art zweimal rendern (mit anderen Drachen dazwischen) und Pixel vergleichen. */
function pruefung(r: DrachenRenderer): void {
  const zeilen: string[] = [];
  const pixel = (a: Aussehen): Uint8ClampedArray => {
    const c = zeichne(r, a, { breite: 600, hoehe: 400 });
    return c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  };
  for (const art of ARTEN) {
    const erst = pixel(REFERENZ_AUSSEHEN[art.id]);
    pixel(variiere(REFERENZ_AUSSEHEN.wyvern, 99));
    const dann = pixel(structuredClone(REFERENZ_AUSSEHEN[art.id]));
    let abweichend = 0;
    for (let i = 0; i < erst.length; i++) if (erst[i] !== dann[i]) abweichend++;
    zeilen.push(`${art.name}: ${abweichend === 0 ? 'bitgleich' : `${abweichend} Bytes verschieden`}`);
  }
  const pre = document.createElement('pre');
  pre.id = 'pruefung';
  pre.textContent = zeilen.join('\n');
  document.body.prepend(pre);
}

// ------------------------------------------------------------------ Start

async function start(): Promise<void> {
  const r = await DrachenRenderer.erzeugen();
  if (nur) {
    document.body.classList.add('einzeln');
    const bereich = { galerie: 'galerie-bereich', gelege: 'gelege-bereich', baukasten: 'baukasten-bereich', art: 'galerie-bereich', proben: 'proben-bereich' }[nur];
    if (bereich) $(bereich).classList.add('zeigen');
  }
  if (nur === 'pruefung') {
    pruefung(r);
  } else if (nur === 'art') {
    document.body.classList.add('zwei');
    const ziel = $('galerie');
    ziel.style.gridTemplateColumns = '1fr';
    const a = ARTEN.find((x) => x.id === startArt)!;
    const k = karte(`<b>${a.name}</b> · ${a.text}`);
    ziel.append(k.figur);
    zeichne(r, REFERENZ_AUSSEHEN[startArt], { ziel: k.canvas, breite: Number(param.get('breite') ?? 1300), hoehe: Number(param.get('hoehe') ?? 820) });
  } else {
    if (!nur || nur === 'baukasten') await baukasten(r, startArt);
    if (!nur || nur === 'galerie') galerie(r);
    if (!nur || nur === 'gelege') gelegeAnzeigen(r, startArt);
    if (!nur || nur === 'proben') proben(r);
  }
  document.body.dataset.fertig = '1';
}

start().catch((f: unknown) => {
  const pre = document.createElement('pre');
  pre.className = 'fehler';
  pre.textContent = f instanceof Error ? (f.stack ?? f.message) : String(f);
  document.body.prepend(pre);
  console.error(f);
});
