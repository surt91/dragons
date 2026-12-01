/**
 * Halle des Wächters (ADR 0032): eigener feierlicher Raum hinter dem Tor im Trophäenzimmer.
 *
 * Zeigt die sieben Steinsockel mit den geborgenen Bannstücken (in situ gemalt mit Kontaktschatten auf den Deckplatten)
 * und nach dem Finale Grauschwinges gewaltiges, freistehendes Drachenskelett auf dem Mittelpodest.
 */
import {
  BESONDERE_FUNDSTUECKE, type FundstueckDef, grauschwingeZurRuhe, trophaeenzimmer,
} from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { gibtBild } from './bilder.ts';
import {
  SOCKEL_BILD_LAGE, type SockelSchluessel, WAECHTERHALLE_LEER, WAECHTERHALLE_SKELETT, WAECHTERHALLE_VARIANTEN,
} from './daten/waechterhalle.ts';
import { flaeche, grundSzene } from './hilfen.ts';
import { stueckText } from './trophaeen.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Szene, Variante } from './typen.ts';

function sockelSchluessel(nr: number, geloest: boolean): SockelSchluessel | null {
  const k = `${nr}-${geloest ? 'geloest' : 'gebunden'}`;
  return k in SOCKEL_BILD_LAGE ? (k as SockelSchluessel) : null;
}

export function aufbauenWaechterhalle(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const z = trophaeenzimmer(s);
  const ruht = grauschwingeZurRuhe(s);
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const truheAuf = fenster({ art: 'truhe' });

  const bannInTruhe = z.truhe.filter(
    (st) => st.art === 'fundstueck' && (BESONDERE_FUNDSTUECKE[st.fundstueck.id] as FundstueckDef).bannstueck !== undefined,
  );

  for (let nr = 1; nr <= 7; nr++) {
    const id = `sockel-${nr}`;
    const st = bannInTruhe.find(
      (x) => x.art === 'fundstueck' && (BESONDERE_FUNDSTUECKE[x.fundstueck.id] as FundstueckDef).bannstueck?.nr === nr,
    );
    if (st && st.art === 'fundstueck') {
      const sk = sockelSchluessel(nr, Boolean(st.fundstueck.geloest));
      const bildId = sk ? `waechterhalle/sockel-${sk}` : null;
      if (sk && bildId && gibtBild(bildId)) {
        const lage = SOCKEL_BILD_LAGE[sk];
        objekte.push({
          art: 'bild',
          id: `stueck-${st.schluessel}`,
          anker: id,
          bild: bildId,
          x: lage.x,
          y: lage.y,
          h: lage.h,
          schatten: false,
          schattenEbene: false,
          hotspot: {
            text: `${stueckText(st)} – ansehen`,
            aktion: fenster({ art: 'stueck', schluessel: st.schluessel }),
            zeiger: 'ansehen',
          },
        });
      }
    }
    flaechen.push({
      id,
      punkte: flaeche(v, id),
      hotspot: st
        ? { text: `${stueckText(st)} – ansehen`, aktion: fenster({ art: 'stueck', schluessel: st.schluessel }), zeiger: 'ansehen' }
        : { text: `Sockel ${nr} der Bannstücke – noch leer`, aktion: truheAuf, zeiger: 'ansehen' },
    });
  }

  if (v.flaechen['skelett']) {
    flaechen.push({
      id: 'skelett',
      punkte: flaeche(v, 'skelett'),
      hotspot: {
        text: 'Grauschwinges Gebein – im Abenteuerbuch nachlesen',
        aktion: fenster({ art: 'abenteuerbuch', ziel: 'ruinen' }),
        zeiger: 'ansehen',
      },
    });
  }

  flaechen.push({
    id: 'ausgang',
    punkte: flaeche(v, 'ausgang'),
    hotspot: { text: 'Zurück ins Trophäenzimmer', aktion: zumRaum('trophaeenzimmer'), zeiger: 'gehen' },
  });

  const anzahlBann = bannInTruhe.length;
  const gruss = ruht
    ? 'Grauschwinge hat Ruhe gefunden. Alle sieben gelösten Bannstücke wachen vor seinem Gebein.'
    : anzahlBann > 0
      ? `${anzahlBann} von 7 Bannstücken auf den Sockeln. Löse sie an der Werkbank im Labor.`
      : 'Sieben leere Steinsockel warten auf die Bannstücke des Fahlen.';

  return { ...grundSzene('waechterhalle', v, s, 'Halle des Wächters', gruss), objekte, flaechen, schilder: [] };
}

export const WAECHTERHALLE_RAUM: RaumDef = {
  id: 'waechterhalle',
  name: 'Halle des Wächters',
  zurueck: () => 'trophaeenzimmer',
  leistenEintrag: 'kontor',
  varianten: WAECHTERHALLE_VARIANTEN,
  variante: (k) => (grauschwingeZurRuhe(k.stand) ? WAECHTERHALLE_SKELETT : WAECHTERHALLE_LEER),
  aufbauen: aufbauenWaechterhalle,
};
