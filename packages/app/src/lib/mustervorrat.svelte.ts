/**
 * Vorrat der Schuppenmuster: Im Leerlauf rechnen die Muster-Worker die Turing-Muster der Drachen vor, die der Spieler
 * wahrscheinlich bald sieht – zuerst die Drachen im Stall und das Angebot im Händlerhof (seltenste Arten vorn, wie im
 * Gehege), danach Partner im Paarungsbuch (eigene Männchen, Rückdecker, Deckrüden des Katalogs), die Linie des
 * Zuchtbuchs (lebende zuerst) und die Aushängeschilder der Rivalen (die der nächsten Festtage zuerst, ADR 0027).
 * Räume und Fenster mit vielen Drachen warteten sonst beim Öffnen Muster für Muster (je rund 0,3 s).
 *
 * Wann und wie viel gerechnet wird, regelt drachenbilder.ts (`musterVorrat`, `musterLeerlauf`): nur wenn nichts
 * Sichtbares wartet, mit wenigen Workern, höchstens `MUSTER_VORRAT` Muster je Stand. Hier steht nur, welche Drachen
 * zählen und wann der Leerlauf ruht: während „Weiter“ läuft und solange ein Minispiel spielt.
 */
import {
  type Aussehen, RIVALEN_MIT_GESICHT, aushaengeschild, aushaengeschilderImFeld, aussehenVon, festtagVorschau, kalender, stallDrachen, zuchtbuch,
} from '@drachen/kern';
import { spielschleifen } from '../minispiele/spielschleife.svelte.ts';
import { musterLeerlauf, musterVorrat } from './drachenbilder.ts';
import { oberflaeche } from './oberflaeche.svelte.ts';
import { spiel } from './spiel.svelte.ts';
import { partnerListe, seltenZuerst } from './zucht.ts';

/** Drachen des Stands, deren Muster bald gebraucht werden, wichtigste zuerst (Doppelte filtert `musterVorrat`). */
function* baldGesehen(): Generator<Aussehen> {
  const s = spiel.stand;
  for (const d of stallDrachen(s)) yield aussehenVon(d, s.woche);
  for (const a of seltenZuerst(s.markt.angebot, (x) => x.drache.artanteile)) yield aussehenVon(a.drache, s.woche);
  for (const p of partnerListe(s)) yield p.aussehen;
  const linie = zuchtbuch(s);
  for (const e of linie) if (e.lebt) yield e.aussehen;
  for (const f of festtagVorschau(s, 2)) for (const v of f.veranstaltungen) for (const a of aushaengeschilderImFeld(s.zufall.seed, v)) yield a.imJahr.aussehen;
  const jahr = kalender(s.woche).jahr;
  for (const id of RIVALEN_MIT_GESICHT) yield aushaengeschild(s.zufall.seed, id, jahr)!.aussehen;
  for (const e of linie) if (!e.lebt) yield e.aussehen;
}

const leerlauf = (f: () => void): void => {
  if ('requestIdleCallback' in globalThis) requestIdleCallback(f, { timeout: 5000 });
  else setTimeout(f, 500);
};

/** Nach dem Start (Stufe 2 des Vorladens) einmal aufrufen; folgt danach jedem neuen Stand. */
export function starteMustervorrat(): void {
  $effect.root(() => {
    $effect(() => {
      void spiel.stand;
      // die Liste selbst kostet einige Millisekunden: erst, wenn der Hauptthread ruht
      leerlauf(() => musterVorrat(baldGesehen()));
    });
    $effect(() => {
      musterLeerlauf(!oberflaeche.beschaeftigt && spielschleifen.laufend === 0);
    });
  });
}
