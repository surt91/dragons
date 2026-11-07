/**
 * Rauchtest der Interaktion (index.html?selbsttest=1): löst echte Pointer-Events auf der Bühne aus und prüft
 * Treffertest (Alpha-Maske), Statuszeile, Raumwechsel, Dialog, Kauf eines Geräts und Neuaufbau des Raums.
 * Ergebnis als Konsolenausgabe „SELBSTTEST …“ und in <body data-selbsttest="ok|fehler">.
 */
const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
const $ = (id) => document.getElementById(id);

function punkt(wx, wy) {
  const r = $('buehne').getBoundingClientRect();
  return { clientX: r.left + (wx / 1600) * r.width, clientY: r.top + (wy / 900) * r.height, bubbles: true };
}
function zeige(wx, wy) {
  $('buehne').dispatchEvent(new PointerEvent('pointermove', punkt(wx, wy)));
}
function klicke(wx, wy) {
  zeige(wx, wy);
  $('buehne').dispatchEvent(new MouseEvent('click', punkt(wx, wy)));
}
/** Mitte eines Objekts (Bühnenkoordinaten) aus seinem DOM-Element. */
function mitte(id, dy = 0.5) {
  const el = document.querySelector(`.objekt[data-id="${id}"]`);
  if (!el) return null;
  return [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight * dy];
}

export async function selbsttest() {
  const fehler = [];
  const pruefe = (bed, text) => {
    console.log(`SELBSTTEST ${bed ? 'ok    ' : 'FEHLER'} ${text}`);
    if (!bed) fehler.push(text);
  };
  await warte(600); // Masken laden
  // 1. Hof: Hover über dem Stall-Sprite (Alpha) → Statuszeile; daneben auf Gras → kein Hotspot
  const [sx, sy] = mitte('stall', 0.6);
  zeige(sx, sy);
  pruefe($('status').textContent.startsWith('Stall betreten'), `Hover über dem Stall zeigt „${$('status').textContent}“`);
  pruefe(document.querySelector('.objekt[data-id="stall"]').classList.contains('aktiv'), 'Stall ist hervorgehoben');
  zeige(1450, 820);
  pruefe(!document.querySelector('.objekt.aktiv'), 'Wald unten rechts ist kein Hotspot');
  // transparente Ecke des Stall-Rahmens: kein Treffer (Alpha-Treffertest)
  const st = document.querySelector('.objekt[data-id="stall"]');
  zeige(st.offsetLeft + 4, st.offsetTop + 4);
  pruefe(!st.classList.contains('aktiv'), 'transparente Ecke des Stall-Sprites trifft nicht (Alpha-Maske)');
  // 2. Labor betreten
  const [lx, ly] = mitte('labor', 0.6);
  klicke(lx, ly);
  await warte(700);
  pruefe($('raumtitel').textContent.startsWith('Labor'), `Klick auf das Labor wechselt den Raum („${$('raumtitel').textContent}“)`);
  // 3. freier Platz der Schierlampe → Dialog → kaufen
  pruefe(!document.querySelector('.objekt[data-id="schierlampe"]'), 'Schierlampe ist anfangs nicht im Bild');
  klicke(232, 440);
  pruefe(!$('dialog').hidden && $('dialog-titel').textContent === 'Schierlampe', 'Klick auf den freien Platz öffnet den Gerätedialog');
  const gold = $('gold').textContent;
  $('dialog').querySelector('[data-befehl="kaufen:schierlampe"]').click();
  await warte(300);
  pruefe($('dialog').hidden, 'Dialog schließt nach dem Kauf');
  pruefe(Boolean(document.querySelector('.objekt[data-id="schierlampe"]')), 'Schierlampe steht jetzt auf dem Tisch');
  pruefe($('gold').textContent !== gold, `Gold geändert: ${gold} → ${$('gold').textContent}`);
  // 4. zurück zum Hof, Stall betreten, Futter wechseln
  $('zurueck').click();
  await warte(700);
  const [s2x, s2y] = mitte('stall', 0.6);
  klicke(s2x, s2y);
  await warte(700);
  const [tx, ty] = mitte('trog-0', 0.5);
  klicke(tx, ty);
  pruefe($('dialog-titel').textContent.startsWith('Trog'), 'Klick auf den Trog öffnet die Futterwahl');
  $('dialog').querySelector('[data-befehl="futter:0:fisch"]').click();
  await warte(300);
  const trog = document.querySelector('.objekt[data-id="trog-0"] img');
  pruefe(trog.src.endsWith('trog-fisch.webp'), `Trog zeigt jetzt Fisch (${trog.src.split('/').pop()})`);
  // 5. Drache: Hover zeigt Namen
  const [dx, dy] = mitte('drache-0', 0.6);
  zeige(dx, dy);
  pruefe($('status').textContent.startsWith('Aschherz'), `Hover über dem Drachen zeigt „${$('status').textContent}“`);
  // 6. Panorama (nur bei Stall-Stufe 3): Maus an den rechten Rand → Ansicht scrollt
  if ($('buehne').classList.contains('scrollbar')) {
    zeige(1590, 450);
    await warte(800);
    const verschoben = $('welt').style.transform;
    pruefe(verschoben !== 'translateX(0px)', `Rand-Scrollen verschiebt die Ansicht (${verschoben})`);
    zeige(800, 450);
  }
  document.body.dataset.selbsttest = fehler.length ? 'fehler' : 'ok';
  console.log(`SELBSTTEST ${fehler.length ? `${fehler.length} Fehler` : 'alles ok'}`);
}
