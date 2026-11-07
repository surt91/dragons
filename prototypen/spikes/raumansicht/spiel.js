/**
 * Spike „Raumansichten im Stil der 90er“ – Bühne, Ebenen, Hotspots, Fenster, Debug-Panel.
 *
 * Ablauf: Spielzustand → RAEUME[raum].aufbauen(zustand, ansicht) → DOM (Hintergrund, Requisiten mit Kontaktschatten,
 * Prioritätsmasken, Flächen-Hotspots, Namensschilder). Jede Zustandsänderung baut den Raum neu auf.
 * Treffertest über den Alphakanal der Sprites (Masken aus einem Canvas, deshalb über HTTP öffnen).
 *
 * URL-Parameter (für Bildschirmfotos): raum=hof|labor|stall · vorgabe=anfang|ausgebaut · jahreszeit=…
 * stall=1..3 · labor=1..2 · bruthaus=0..1 · geraete=alle|keine · wissenschaftler=alle|keine · debug=1 · dialog=art:id · hover=<objekt-id> · hotspots=1
 * blick=0..1 (Scrollstellung im Panorama) · ohne=licht,schatten,angleichen · masken=1 · selbsttest=1
 * verfahren=alt|insitu|projektion (Geräte und Figuren, siehe README)
 */
import { SPRITES } from './assets/sprites.js';
import { DRACHEN, FUTTER, GEBAEUDE, GERAETE, JAHRESZEITEN, RAEUME, VERFAHREN, VORGABEN, WISSENSCHAFTLER } from './raeume.js';

const $ = (id) => document.getElementById(id);
const param = new URLSearchParams(location.search);
const BUEHNE_B = 1600, BUEHNE_H = 900;

// ------------------------------------------------------------------ Zustand

let zustand = structuredClone(VORGABEN[param.get('vorgabe')] ?? VORGABEN.anfang);
if (param.get('jahreszeit') in JAHRESZEITEN) zustand.jahreszeit = param.get('jahreszeit');
for (const typ of Object.keys(GEBAEUDE)) if (param.has(typ)) zustand.ausbau[typ] = Number(param.get(typ));
for (const gruppe of ['geraete', 'wissenschaftler']) {
  if (param.has(gruppe)) for (const id of Object.keys(zustand[gruppe])) zustand[gruppe][id] = param.get(gruppe) === 'alle';
}

let raumId = RAEUME[param.get('raum')] ? param.get('raum') : 'hof';
let aufbau = null; // aktueller Raum: { breite, hotspots, flaechen }
let blick = 0; // waagrechte Scrollstellung in Pixeln
let aktiv = null; // Hotspot unter dem Mauszeiger
const ansicht = {
  licht: true, schatten: true, angleichen: true, hotspots: param.get('hotspots') === '1', masken: param.get('masken') === '1',
  verfahren: VERFAHREN[param.get('verfahren')] ? param.get('verfahren') : 'insitu',
};
for (const o of (param.get('ohne') ?? '').split(',')) if (o in ansicht) ansicht[o] = false;

const geld = (n) => Math.round(n).toLocaleString('de-DE');

// ------------------------------------------------------------------ Skalierung des Gehäuses

function skalieren() {
  const g = $('gehaeuse');
  const frei = innerWidth - ($('debug').hidden ? 0 : $('debug').offsetWidth + 16);
  const s = Math.min(frei / g.offsetWidth, innerHeight / g.offsetHeight);
  g.style.setProperty('--skala', String(s));
  g.style.left = `${frei / 2}px`;
}

// ------------------------------------------------------------------ Alpha-Masken für den Treffertest

const masken = new Map();
function maske(datei) {
  if (!masken.has(datei)) {
    masken.set(datei, new Promise((ok) => {
      const bild = new Image();
      bild.onload = () => {
        try {
          const w = Math.max(1, Math.round(bild.naturalWidth / 2)), h = Math.max(1, Math.round(bild.naturalHeight / 2));
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(bild, 0, 0, w, h);
          const d = ctx.getImageData(0, 0, w, h).data;
          const a = new Uint8Array(w * h);
          for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
          ok({ w, h, a });
        } catch {
          ok(null); // z. B. file:// – dann gilt der Rahmen des Sprites
        }
      };
      bild.onerror = () => ok(null);
      bild.src = datei;
    }));
  }
  return masken.get(datei);
}

function trifft(h, x, y) {
  if (x < h.x0 || y < h.y0 || x >= h.x0 + h.b || y >= h.y0 + h.h) return false;
  if (!h.maske) return true;
  const mx = Math.floor(((x - h.x0) / h.b) * h.maske.w), my = Math.floor(((y - h.y0) / h.h) * h.maske.h);
  return h.maske.a[my * h.maske.w + mx] > 60;
}

function imPolygon(punkte, x, y) {
  let drin = false;
  for (let i = 0, j = punkte.length - 1; i < punkte.length; j = i++) {
    const [xi, yi] = punkte[i], [xj, yj] = punkte[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}

// ------------------------------------------------------------------ Raum aufbauen

const svgNs = 'http://www.w3.org/2000/svg';

function aufbauen() {
  const raum = RAEUME[raumId];
  const r = raum.aufbauen(zustand, ansicht);
  const hg = SPRITES[r.hintergrund];
  const breite = r.breite ?? BUEHNE_B;
  const welt = $('welt');
  welt.style.width = `${breite}px`;
  $('hintergrund').src = hg.datei;
  const szene = $('szene'), flaechen = $('flaechen'), schilder = $('schilder');
  szene.replaceChildren();
  flaechen.replaceChildren();
  schilder.replaceChildren();
  flaechen.setAttribute('viewBox', `0 0 ${breite} ${BUEHNE_H}`);

  const hotspots = [];
  for (const o of r.objekte) {
    // zwei Arten: Sprite mit Fußpunkt auf dem Anker, oder fester Ausschnitt mit Lage (Verfahren A, `bild`)
    const spr = o.bild ? null : SPRITES[o.sprite];
    if (!o.bild && !spr) {
      console.warn(`Sprite fehlt: ${o.sprite}`);
      continue;
    }
    const datei = o.bild ?? spr.datei;
    const b = o.b, h = o.bild ? o.h : (b * spr.hoehe) / spr.breite;
    const u = o.bild ? 0.5 : (o.ankerU ?? spr.fuss[0]), v = o.bild ? 1 : spr.fuss[1];
    const x0 = o.bild ? o.x0 : o.x - u * b, y0 = o.bild ? o.y0 : o.y - v * h;
    const tiefe = Math.round(o.z ?? o.y);
    const el = document.createElement('div');
    el.className = ['objekt', ...(o.bild ? ['fest'] : []), ...(o.klassen ?? [])].join(' ');
    el.dataset.id = o.id;
    Object.assign(el.style, { left: `${x0}px`, top: `${y0}px`, width: `${b}px`, height: `${h}px`, zIndex: String(tiefe) });
    if (o.schlag) {
      // projizierter Schlagschatten (Verfahren B): Silhouette des Sprites als Maske, am Fußpunkt nach unten geklappt,
      // gestaucht und nach rechts geschert (Licht von oben links), weich und multiplikativ auf dem Hintergrund.
      // Eigenes Element direkt in der Szene, damit mix-blend-mode mit dem Hintergrundbild mischt.
      const s = o.schlag;
      const sch = document.createElement('div');
      sch.className = 'schlag';
      const maske = `url("${datei}")`;
      Object.assign(sch.style, {
        left: `${x0}px`, top: `${y0}px`, width: `${b}px`, height: `${h}px`, zIndex: String(tiefe - 1),
        transformOrigin: `${u * 100}% ${v * 100}%`,
        // nach vorn (Standard): nach unten geklappt; nach hinten: aufrecht gestaucht, nach rechts geneigt
        transform: s.hinten ? `skewX(${-s.scher}deg) scaleY(${s.stauchung})` : `skewX(${s.scher}deg) scaleY(${-s.stauchung})`,
        maskImage: maske, webkitMaskImage: maske, filter: `blur(${s.weich}px)`, opacity: String(s.deckung),
      });
      szene.append(sch);
    }
    if (o.schatten && spr) {
      // weicher Kontaktschatten: Ellipse unter der Standfläche (Licht von oben links → leicht nach rechts versetzt)
      const s = o.schatten;
      const sw = s.w * b * (s.mitte ? 1 : spr.stand[1] - spr.stand[0]);
      const sh = s.h * sw;
      const mitteX = s.mitte ? o.x : x0 + ((spr.stand[0] + spr.stand[1]) / 2) * b;
      const cx = mitteX + (s.dx ?? 0.03) * b, cy = o.y + (s.dy ?? -0.02) * b;
      const sch = document.createElement('div');
      sch.className = 'schatten';
      Object.assign(sch.style, { left: `${cx - sw / 2 - x0}px`, top: `${cy - sh / 2 - y0}px`, width: `${sw}px`, height: `${sh}px` });
      sch.style.setProperty('--deckung', String(s.deckung ?? 0.5));
      el.append(sch);
    }
    const img = document.createElement('img');
    img.className = 'bild';
    img.src = datei;
    img.alt = '';
    img.draggable = false;
    el.append(img);
    if (o.glanz) {
      // vorberechneter Glanzring (Verfahren A): sitzt am Gerät, nicht am Rand des Ausschnitts
      const g = Object.assign(document.createElement('img'), { className: 'glanz', src: o.glanz, alt: '' });
      el.append(g);
    }
    szene.append(el);
    if (o.hotspot) {
      const eintrag = { ...o.hotspot, id: o.id, el, x0, y0, b, h, z: tiefe, maske: undefined };
      maske(o.umriss ?? datei).then((m) => (eintrag.maske = m));
      hotspots.push(eintrag);
    }
  }
  // Prioritätsmasken: Ausschnitte des Hintergrunds über die Figuren legen
  for (const vg of r.vordergrund ?? []) {
    const el = document.createElement('div');
    el.className = 'vordergrund';
    Object.assign(el.style, {
      width: `${breite}px`, height: `${BUEHNE_H}px`, zIndex: String(vg.z), backgroundImage: `url("${hg.datei}")`,
      backgroundSize: `${breite}px ${BUEHNE_H}px`, clipPath: `polygon(${vg.punkte.map(([x, y]) => `${x}px ${y}px`).join(',')})`,
    });
    szene.append(el);
  }
  const fl = [];
  for (const f of r.flaechen ?? []) {
    const poly = document.createElementNS(svgNs, 'polygon');
    poly.setAttribute('points', f.punkte.map((p) => p.join(',')).join(' '));
    poly.setAttribute('class', 'flaeche');
    flaechen.append(poly);
    fl.push({ ...f, el: poly });
  }
  for (const s of r.schilder ?? []) {
    const el = document.createElement('div');
    el.className = `schild${s.leer ? ' leer' : ''}`;
    Object.assign(el.style, { left: `${s.x}px`, top: `${s.y}px` });
    el.textContent = s.text;
    if (s.klein) el.append(Object.assign(document.createElement('small'), { textContent: s.klein }));
    schilder.append(el);
  }
  aufbau = { breite, hotspots, flaechen: fl };
  blick = Math.min(Math.max(0, blick), breite - BUEHNE_B);
  welt.style.transform = `translateX(${-blick}px)`;
  $('buehne').classList.toggle('scrollbar', breite > BUEHNE_B);
  pfeileAktualisieren();

  const stufe = zustand.ausbau[raumId];
  $('raumtitel').textContent = raumId === 'hof' ? raum.titel : `${raum.titel} · Stufe ${stufe}`;
  $('buehne').classList.toggle('winter', zustand.jahreszeit === 'winter');
  leisteAktualisieren();
  setzeAktiv(null);
  $('status').textContent = GRUSS[raumId];
}

function leisteAktualisieren() {
  $('gold').innerHTML = `<span class="muenze"></span>${geld(zustand.gold)}`;
  $('datum').textContent = `Woche ${zustand.woche} · ${JAHRESZEITEN[zustand.jahreszeit]} · Jahr ${zustand.jahr}`;
  $('zurueck').hidden = raumId === 'hof';
  const b = $('buehne');
  b.classList.toggle('ohne-licht', !ansicht.licht);
  b.classList.toggle('ohne-schatten', !ansicht.schatten);
  b.classList.toggle('angleichen', ansicht.angleichen);
  b.classList.toggle('hotspots-zeigen', ansicht.hotspots);
  b.classList.toggle('masken-zeigen', ansicht.masken);
  for (const h of aufbau?.hotspots ?? []) h.el.classList.toggle('alle-zeigen', ansicht.hotspots);
}

const GRUSS = {
  hof: 'Willkommen auf Gestüt Drachenfels. Klicke auf ein Gebäude, um es zu betreten.',
  labor: 'Das Labor: Jedes Gerät deckt genau einen Informationsbereich ab.',
  stall: 'Der Stall: Klicke auf einen Drachen, einen Trog oder eine freie Box.',
};

function setzeAktiv(h) {
  if (aktiv === h) return;
  aktiv?.el.classList.remove('aktiv');
  aktiv = h;
  h?.el.classList.add('aktiv');
  $('buehne').classList.toggle('ueber-hotspot', Boolean(h));
  $('status').textContent = h ? h.text : GRUSS[raumId];
}

// ------------------------------------------------------------------ Maus: Hotspots und Scrollen

let scrollRichtung = 0;
function pfeileAktualisieren() {
  const max = (aufbau?.breite ?? BUEHNE_B) - BUEHNE_B;
  const [l, r] = document.querySelectorAll('.pfeil');
  l.classList.toggle('ende', blick <= 0);
  r.classList.toggle('ende', blick >= max);
  l.classList.toggle('aktiv', scrollRichtung < 0);
  r.classList.toggle('aktiv', scrollRichtung > 0);
}
let scrollTakt = 0;
function scrollen() {
  const max = aufbau.breite - BUEHNE_B;
  blick = Math.min(Math.max(0, blick + scrollRichtung * 18), max);
  $('welt').style.transform = `translateX(${-blick}px)`;
  pfeileAktualisieren();
  if (!scrollRichtung || blick <= 0 || blick >= max) {
    clearInterval(scrollTakt);
    scrollTakt = 0;
  }
}

function buehnenPunkt(e) {
  const r = $('buehne').getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * BUEHNE_B, ((e.clientY - r.top) / r.height) * BUEHNE_H];
}

function suche(wx, wy) {
  const objekte = aufbau.hotspots.filter((h) => trifft(h, wx, wy)).sort((a, b) => b.z - a.z);
  if (objekte.length) return objekte[0];
  for (let i = aufbau.flaechen.length - 1; i >= 0; i--) if (imPolygon(aufbau.flaechen[i].punkte, wx, wy)) return aufbau.flaechen[i];
  return null;
}

$('buehne').addEventListener('pointermove', (e) => {
  if (!aufbau || !$('dialog').hidden) return;
  const [x, y] = buehnenPunkt(e);
  // Rand eines Panoramas: waagrecht scrollen
  const vorher = scrollRichtung;
  scrollRichtung = aufbau.breite > BUEHNE_B ? (x < 70 ? -1 : x > BUEHNE_B - 70 ? 1 : 0) : 0;
  if (scrollRichtung && (!vorher || !scrollTakt)) {
    clearInterval(scrollTakt);
    scrollTakt = setInterval(scrollen, 16);
  }
  pfeileAktualisieren();
  if (scrollRichtung) {
    setzeAktiv(null);
    $('status').textContent = scrollRichtung < 0 ? 'Nach links blicken' : 'Nach rechts blicken';
    return;
  }
  setzeAktiv(suche(x + blick, y));
});
$('buehne').addEventListener('pointerleave', () => {
  scrollRichtung = 0;
  pfeileAktualisieren();
  if ($('dialog').hidden) setzeAktiv(null);
});
$('buehne').addEventListener('click', (e) => {
  if (!$('dialog').hidden || !aktiv || e.target.closest('#dialog')) return;
  ausfuehren(aktiv.aktion);
});

function ausfuehren(aktion) {
  if (!aktion) return;
  if (aktion.betreten) wechseln(aktion.betreten);
  else if (aktion.dialog) dialog(aktion.dialog, aktion);
}

async function wechseln(ziel) {
  if (ziel === raumId) return;
  dialogSchliessen();
  $('ueberblendung').classList.add('an');
  await new Promise((ok) => setTimeout(ok, 220));
  raumId = ziel;
  blick = 0;
  aufbauen();
  await $('hintergrund').decode().catch(() => {});
  $('ueberblendung').classList.remove('an');
  debugAktualisieren();
}

// ------------------------------------------------------------------ Fenster (Holz + Pergament)

const knopf = (text, befehl, extra = '') => `<button type="button" class="knopf" data-befehl="${befehl}" ${extra}>${text}</button>`;
const bild = (sprite) => (SPRITES[sprite] ? `<img class="bild" src="${SPRITES[sprite].datei}" alt="">` : '');

const DIALOGE = {
  geraet({ id }) {
    const g = GERAETE[id];
    const hat = zustand.geraete[id];
    return [g.name, `${bild(`labor/${id}`)}
      <h3>Informationsebene ${g.ebene}</h3>
      <p>Zeigt ${g.zeigt}.</p>
      <p class="klein">Geräte untersuchen jedes neue Tier automatisch beim Zugang; ein Einzelscannen gibt es nicht.</p>
      <p>${hat ? 'Dieses Gerät steht in deinem Labor.' : `Preis: <b>${geld(g.preis)} Gold</b>`}</p>
      <div class="knoepfe">${hat ? knopf(`Verkaufen (+${geld(g.preis / 2)})`, `verkaufen:${id}`, 'class="knopf schlicht"') : knopf('Kaufen', `kaufen:${id}`, zustand.gold < g.preis ? 'disabled' : '')}${knopf('Schließen', 'schliessen')}</div>`];
  },
  wissenschaftler({ id }) {
    const w = WISSENSCHAFTLER[id];
    return [w.name, `${bild(`labor/${id}`)}
      <h3>Fachgebiet: ${w.fach}</h3>
      <p>Deckt ab: ${w.deckt}.</p>
      <p class="klein">„Beide tragen das Albino-Allel, also wird etwa jedes vierte Ei ein Albino.“ – Wissenschaftler erklären,
        statt nur Zahlen zu liefern. Anfänger geben Spannen an, Experten exakte Werte.</p>
      <p>Gehalt: <b>${w.gehalt} Gold</b> je Woche</p>
      <div class="knoepfe">${knopf('Entlassen', `entlassen:${id}`, 'class="knopf schlicht"')}${knopf('Schließen', 'schliessen')}</div>`];
  },
  personal() {
    const zeilen = Object.entries(WISSENSCHAFTLER).map(([id, w]) => `<li><b>${w.name}</b> – ${w.fach}<br>
      ${zustand.wissenschaftler[id] ? knopf('Entlassen', `entlassen:${id}`, 'class="knopf schlicht"') : knopf(`Einstellen (${w.gehalt}/Woche)`, `einstellen:${id}`)}</li>`).join('');
    return ['Stellenaushang', `<p>Am Regal hängen Zettel von Gelehrten, die eine Anstellung suchen:</p><ul class="wahl">${zeilen}</ul>
      <div class="knoepfe">${knopf('Schließen', 'schliessen')}</div>`];
  },
  drache({ box }) {
    const b = zustand.boxen[box];
    const d = DRACHEN[b.drache];
    const futter = b.futter ? FUTTER[b.futter].name : 'nichts';
    return [d.name, `<img class="bild" src="${SPRITES[d.sprite].datei}" alt="" style="width:260px">
      <h3>${d.art}</h3>
      <p>Box ${box + 1}. Im Trog: ${futter}.</p>
      <p class="klein">Ohne Messstand zeigt das Spiel Attribute nur in fünf Stufen; ein Klick hier würde die Drachenakte öffnen.</p>
      <div class="knoepfe">${knopf('Futter wechseln', `dialog:futter:${box}`)}${knopf('Ausstallen', `ausstallen:${box}`, 'class="knopf schlicht"')}${knopf('Schließen', 'schliessen')}</div>`];
  },
  einstellen({ box }) {
    const belegt = new Set(zustand.boxen.map((b) => b.drache));
    const frei = Object.entries(DRACHEN).filter(([id]) => !belegt.has(id));
    const zeilen = frei.map(([id, d]) => `<li>${knopf(d.name, `einstallen:${box}:${id}`)} <span class="klein">${d.art}</span></li>`).join('');
    return [`Box ${box + 1} belegen`, `<p>Welcher Drache soll in diese Box?</p><ul class="wahl">${zeilen || '<li>Alle Drachen sind untergebracht.</li>'}</ul>
      <div class="knoepfe">${knopf('Schließen', 'schliessen')}</div>`];
  },
  futter({ box }) {
    const aktuell = zustand.boxen[box].futter;
    const zeilen = Object.entries(FUTTER).map(([id, f]) => `<li>${knopf(f.name, `futter:${box}:${id}`, id === aktuell ? 'disabled' : '')}
      <span class="klein">${f.wirkt}, ${String(f.preis).replace('.', ',')} Gold je Portion</span></li>`).join('');
    return [`Trog an Box ${box + 1}`, `<p>Was soll in den Trog?</p><ul class="wahl">${zeilen}</ul>
      <div class="knoepfe">${knopf('Trog leeren', `futter:${box}:leer`, 'class="knopf schlicht"')}${knopf('Schließen', 'schliessen')}</div>`];
  },
  gebaeude({ id }) {
    const g = GEBAEUDE[id];
    return [g.name, `${bild(`hof/${id}-${zustand.ausbau[id]}`)}<p>Die Innenansicht dieses Gebäudes ist nicht Teil des Spikes.</p>
      <div class="knoepfe">${knopf('Schließen', 'schliessen')}</div>`];
  },
  bauen({ id }) {
    const g = GEBAEUDE[id];
    return [`${g.name} bauen`, `${bild(`hof/${id}-1`)}<p>Auf diesem Bauplatz kann ein ${g.name} entstehen.</p><p>Preis: <b>${geld(g.preis[1])} Gold</b></p>
      <div class="knoepfe">${knopf('Bauen', `bauen:${id}`, zustand.gold < g.preis[1] ? 'disabled' : '')}${knopf('Schließen', 'schliessen')}</div>`];
  },
  bauplatz() {
    return ['Freier Bauplatz', `${bild('hof/bauplatz')}<p>Hier könnten Trainingsanlagen, Habitate oder eine Futterproduktion entstehen.</p>
      <p class="klein">Im Spike nicht ausgestaltet – es geht um die Darstellung.</p><div class="knoepfe">${knopf('Schließen', 'schliessen')}</div>`];
  },
  markt() {
    return ['Weg zum Markt', `<p>Der Weg führt hinunter ins Dorf zum Markt und zum Verbandshaus.</p>
      <p class="klein">Nicht Teil des Spikes.</p><div class="knoepfe">${knopf('Schließen', 'schliessen')}</div>`];
  },
};

let offenerDialog = null;
function dialog(art, daten = {}) {
  const [titel, inhalt] = DIALOGE[art](daten);
  offenerDialog = { art, daten };
  $('dialog-titel').textContent = titel;
  $('dialog-inhalt').innerHTML = inhalt;
  $('dialog').hidden = false;
  setzeAktiv(null);
  $('status').textContent = titel;
}
function dialogSchliessen() {
  $('dialog').hidden = true;
  offenerDialog = null;
}

/** Ausbau eines Gebäudes über den Kontor-Dialog wäre der Spielweg; im Spike genügt der Debug-Schalter. */
function befehl(text) {
  const [was, a, b] = text.split(':');
  const z = zustand;
  switch (was) {
    case 'schliessen': dialogSchliessen(); return;
    case 'kaufen': z.gold -= GERAETE[a].preis; z.geraete[a] = true; break;
    case 'verkaufen': z.gold += GERAETE[a].preis / 2; z.geraete[a] = false; break;
    case 'einstellen': z.wissenschaftler[a] = true; break;
    case 'entlassen': z.wissenschaftler[a] = false; break;
    case 'futter': z.boxen[Number(a)].futter = b === 'leer' ? null : b; break;
    case 'einstallen': z.boxen[Number(a)].drache = b; break;
    case 'ausstallen': z.boxen[Number(a)].drache = null; break;
    case 'bauen': z.gold -= GEBAEUDE[a].preis[1]; z.ausbau[a] = 1; break;
    case 'dialog': dialog(a, { box: Number(b) }); return;
    default: console.warn('Unbekannter Befehl', text);
  }
  dialogSchliessen();
  aufbauen();
  debugAktualisieren();
}
$('dialog').addEventListener('click', (e) => {
  const k = e.target.closest('[data-befehl], [data-aktion]');
  if (k && !k.disabled) befehl(k.dataset.befehl ?? k.dataset.aktion);
});
$('zurueck').addEventListener('click', () => wechseln('hof'));

// ------------------------------------------------------------------ Debug-Panel

function debugAufbauen() {
  const z = zustand;
  const wahl = (pfad, werte, aktuell) => `<select data-pfad="${pfad}">${werte.map(([w, t]) => `<option value="${w}" ${String(w) === String(aktuell) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const haken = (pfad, wert, text) => `<label><input type="checkbox" data-pfad="${pfad}" ${wert ? 'checked' : ''}> ${text}</label>`;
  const drachen = [['', '– leer –'], ...Object.entries(DRACHEN).map(([id, d]) => [id, `${d.name} (${d.art})`])];
  const futter = [['', '– leer –'], ...Object.entries(FUTTER).map(([id, f]) => [id, f.name])];
  const boxenZahl = { 1: 3, 2: 3, 3: 5 }[z.ausbau.stall];
  $('debug-inhalt').innerHTML = `
    <fieldset><legend>Ansicht</legend>
      <label>Raum ${wahl('raum', Object.entries(RAEUME).map(([id, r]) => [id, r.titel]), raumId)}</label>
      <label>Jahreszeit ${wahl('jahreszeit', Object.entries(JAHRESZEITEN), z.jahreszeit)}</label>
      <label>Geräte, Figuren ${wahl('ansicht.verfahren', Object.entries(VERFAHREN), ansicht.verfahren)}</label>
      <div class="knoepfe"><button type="button" data-vorgabe="anfang">Vorgabe: Anfang</button><button type="button" data-vorgabe="ausgebaut">Vorgabe: ausgebaut</button></div>
      ${haken('ansicht.hotspots', ansicht.hotspots, 'Hotspots zeigen (Taste H)')}
      ${haken('ansicht.masken', ansicht.masken, 'Prioritätsmasken zeigen')}
      ${haken('ansicht.schatten', ansicht.schatten, 'Kontaktschatten')}
      ${haken('ansicht.licht', ansicht.licht, 'Licht und Vignette')}
      ${haken('ansicht.angleichen', ansicht.angleichen, 'Farbangleichung der Sprites')}
    </fieldset>
    <fieldset><legend>Ausbaustufen</legend>
      ${Object.entries(GEBAEUDE).map(([id, g]) => `<label>${g.name} ${wahl(`ausbau.${id}`, Array.from({ length: g.stufen + 1 }, (_, i) => [i, i === 0 ? 'nicht gebaut' : `Stufe ${i}`]).filter(([i]) => id === 'bruthaus' || i > 0), z.ausbau[id])}</label>`).join('')}
    </fieldset>
    <fieldset><legend>Labor: Geräte</legend>${Object.entries(GERAETE).map(([id, g]) => haken(`geraete.${id}`, z.geraete[id], g.name)).join('')}</fieldset>
    <fieldset><legend>Labor: Wissenschaftler</legend>${Object.entries(WISSENSCHAFTLER).map(([id, w]) => haken(`wissenschaftler.${id}`, z.wissenschaftler[id], w.name)).join('')}</fieldset>
    <fieldset><legend>Stall: Boxen (${boxenZahl} bei Stufe ${z.ausbau.stall})</legend>
      ${z.boxen.slice(0, boxenZahl).map((b, i) => `<label>Box ${i + 1} ${wahl(`boxen.${i}.drache`, drachen, b.drache ?? '')}</label><label>&nbsp;&nbsp;Trog ${wahl(`boxen.${i}.futter`, futter, b.futter ?? '')}</label>`).join('')}
    </fieldset>
    <fieldset><legend>Kasse</legend><label>Gold <input type="number" data-pfad="gold" value="${z.gold}" step="500" style="margin-left:auto;width:110px"></label></fieldset>`;
}
function debugAktualisieren() {
  if (!$('debug').hidden) debugAufbauen();
}
function setzePfad(pfad, wert) {
  const teile = pfad.split('.');
  const letzter = teile.pop();
  let ziel = teile[0] === 'ansicht' ? ansicht : zustand;
  for (const t of teile[0] === 'ansicht' ? teile.slice(1) : teile) ziel = ziel[t];
  ziel[letzter] = wert;
}
$('debug').addEventListener('change', (e) => {
  const el = e.target;
  const pfad = el.dataset.pfad;
  if (!pfad) return;
  if (pfad === 'raum') return void wechseln(el.value);
  let wert = el.type === 'checkbox' ? el.checked : el.value;
  if (pfad.startsWith('ausbau.') || pfad === 'gold') wert = Number(wert);
  if (pfad.startsWith('boxen.')) wert = wert || null;
  setzePfad(pfad, wert);
  aufbauen();
  debugAufbauen();
});
$('debug').addEventListener('click', (e) => {
  const v = e.target.closest('[data-vorgabe]')?.dataset.vorgabe;
  if (!v) return;
  zustand = structuredClone(VORGABEN[v]);
  aufbauen();
  debugAufbauen();
});
function debugUmschalten(an = $('debug').hidden) {
  $('debug').hidden = !an;
  if (an) debugAufbauen();
  skalieren();
}
$('debug-knopf').addEventListener('click', () => debugUmschalten());
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, select')) return;
  if (e.key === 'd' || e.key === 'D') debugUmschalten();
  else if (e.key === 'h' || e.key === 'H') {
    ansicht.hotspots = !ansicht.hotspots;
    leisteAktualisieren();
    debugAktualisieren();
  } else if (e.key === 'Escape') {
    if (!$('dialog').hidden) dialogSchliessen();
    else wechseln('hof');
  }
});

// ------------------------------------------------------------------ Start

addEventListener('resize', skalieren);
skalieren();
aufbauen();
if (param.has('blick')) {
  blick = Number(param.get('blick')) * (aufbau.breite - BUEHNE_B);
  $('welt').style.transform = `translateX(${-blick}px)`;
  pfeileAktualisieren();
}
if (param.get('debug') === '1') debugUmschalten(true);
if (param.get('dialog')) {
  const [art, wert] = param.get('dialog').split(':');
  dialog(art, { id: wert, box: Number(wert) });
}
if (param.get('hover')) {
  const h = aufbau.hotspots.find((x) => x.id === param.get('hover')) ?? aufbau.flaechen.find((x) => x.id === param.get('hover'));
  if (h) setzeAktiv(h);
}
Promise.all([...document.images].map((b) => b.decode().catch(() => {}))).then(() => (document.body.dataset.fertig = '1'));
if (param.get('selbsttest') === '1') import('./selbsttest.js').then((m) => m.selbsttest());
