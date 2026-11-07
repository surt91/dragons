/**
 * Drachen-Export für den Spike „Raumansichten“: rendert Referenzarten und einige gezüchtete Individuen
 * (Gründer aus den Allelfrequenzen der Art, ein Mischling als echter Nachkomme) mit dem WebGL-Renderer
 * aus packages/darstellung – in einem gemeinsamen Maßstab, ohne Bodenschatten, mit transparentem Hintergrund.
 *
 * Ergebnis: je Drache ein <textarea data-id="…" data-meta="…"> mit der PNG-Data-URL; fertig, wenn
 * <body data-fertig="1">. Ausgelesen wird das von drachen_exportieren.py (chromium --dump-dom).
 */
import {
  type Aussehen, type ArtId, type Individuum, REFERENZ_AUSSEHEN, berechneAussehen, erzeugeGruender, erzeugeNachkomme,
  erzeugeZufall,
} from '@drachen/kern';
import { DrachenRenderer, zeichenplan } from '@drachen/darstellung';

/** Pixel je Welteinheit – für alle Drachen gleich, damit die Größenverhältnisse im Raum stimmen. */
const MASSSTAB = 1.6;
const RAND = 16;

interface Eintrag {
  id: string;
  name: string;
  art: string;
  aussehen: Aussehen;
}

const ARTNAME: Record<ArtId, string> = {
  glutdrache: 'Glutdrache', wyvern: 'Wyvern', funkendrache: 'Funkendrache', lindwurm: 'Lindwurm',
  himmelsdrache: 'Himmelsdrache',
};

function gruender(art: ArtId, seed: number, geschlecht: 'weiblich' | 'maennlich'): Individuum {
  return erzeugeGruender(art, erzeugeZufall(seed), { id: `spike-${art}-${seed}`, geschlecht });
}

const aussehen = (t: Individuum): Aussehen => berechneAussehen(t.genom, { musterSeed: t.musterSeed });

function eintraege(): Eintrag[] {
  const liste: Eintrag[] = [];
  for (const art of Object.keys(REFERENZ_AUSSEHEN) as ArtId[]) {
    liste.push({ id: `referenz-${art}`, name: ARTNAME[art], art: ARTNAME[art], aussehen: REFERENZ_AUSSEHEN[art] });
  }
  // Gezüchtete Individuen: Namen nach dem Silbenschema aus packages/kern/src/spiel/daten/namen.ts
  const asche = gruender('glutdrache', 101, 'weiblich');
  const funke = gruender('funkendrache', 202, 'maennlich');
  const tiere: [string, string, string, Individuum][] = [
    ['aschherz', 'Aschherz', 'Glutdrache', asche],
    ['funkenfeder', 'Funkenfeder', 'Funkendrache', funke],
    ['moosschwinge', 'Moosschwinge', 'Wyvern', gruender('wyvern', 303, 'weiblich')],
    ['steinklaue', 'Steinklaue', 'Lindwurm', gruender('lindwurm', 404, 'maennlich')],
    ['wolkensang', 'Wolkensang', 'Himmelsdrache', gruender('himmelsdrache', 505, 'weiblich')],
    ['glutfunke', 'Glutfunke', 'Mischling (Glut × Funken)', erzeugeNachkomme(asche, funke, erzeugeZufall(606))],
    ['kupferglanz', 'Kupferglanz', 'Mischling (Glut × Funken)', erzeugeNachkomme(asche, funke, erzeugeZufall(707))],
  ];
  for (const [id, name, art, tier] of tiere) liste.push({ id, name, art, aussehen: aussehen(tier) });
  return liste;
}

async function start(): Promise<void> {
  const r = await DrachenRenderer.erzeugen();
  const ausgabe = document.getElementById('ausgabe')!;
  for (const e of eintraege()) {
    const bb = zeichenplan(e.aussehen).bbox;
    const breite = Math.ceil((bb.maxX - bb.minX) * MASSSTAB + 2 * RAND);
    const hoehe = Math.ceil((bb.maxY - bb.minY) * MASSSTAB + 2 * RAND);
    const canvas = r.zeichne(e.aussehen, { breite, hoehe, massstab: MASSSTAB, bodenschatten: false });
    const figur = document.createElement('figure');
    figur.append(canvas, Object.assign(document.createElement('figcaption'), { textContent: `${e.name} · ${e.art}` }));
    const feld = document.createElement('textarea');
    feld.dataset.id = e.id;
    feld.dataset.meta = JSON.stringify({
      name: e.name, art: e.art, massstab: MASSSTAB, bauplan: e.aussehen.bauplan, breite, hoehe,
    });
    feld.textContent = canvas.toDataURL('image/png');
    ausgabe.append(figur, feld);
  }
  document.body.dataset.fertig = '1';
}

start().catch((f: unknown) => {
  const pre = document.createElement('pre');
  pre.id = 'fehler';
  pre.textContent = f instanceof Error ? (f.stack ?? f.message) : String(f);
  document.body.prepend(pre);
  console.error(f);
});
