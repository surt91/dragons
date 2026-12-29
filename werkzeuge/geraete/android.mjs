#!/usr/bin/env node
/**
 * Steuert den Spiel-Tab in Chrome oder Firefox auf einem per USB verbundenen Android-Gerät (adb).
 *
 *   node werkzeuge/geraete/android.mjs chrome|firefox [--tab 5183] oeffnen=<Adresse> warte=<s> js=<Datei|Ausdruck> foto=<Datei.png> …
 *
 * Die Befehle laufen der Reihe nach. `js` wird im Tab ausgewertet, dessen Adresse den Text aus --tab enthält; andere Tabs
 * werden weder verändert noch ausgegeben. `foto` nimmt den ganzen Bildschirm auf: vorher mit `oeffnen` das Spiel nach vorn holen.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import net from 'node:net';

const BROWSER = {
  chrome: { paket: 'com.android.chrome', buchse: 'chrome_devtools_remote', port: 9333, auswerten: ueberChrome },
  firefox: { paket: 'org.mozilla.firefox', buchse: 'org.mozilla.firefox/firefox-debugger-socket', port: 16080, auswerten: ueberFirefox },
};
const [name, ...rest] = process.argv.slice(2);
const browser = BROWSER[name];
const tab = rest[0] === '--tab' ? rest.splice(0, 2)[1] : '5183';
if (!browser || rest.length === 0) {
  console.error(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]);
  process.exit(2);
}

const adb = (...a) => execFileSync('adb', a, { maxBuffer: 64 * 1024 * 1024 });
const mitFrist = (versprechen, s, was) => Promise.race([versprechen, new Promise((_, nein) => setTimeout(() => nein(new Error(`${was}: keine Antwort nach ${s} s`)), s * 1000).unref())]);

/** Chrome: DevTools-Protokoll über den weitergeleiteten Port. */
async function ueberChrome(code) {
  const seiten = await (await fetch(`http://127.0.0.1:${browser.port}/json/list`)).json();
  const seite = seiten.find((s) => s.type === 'page' && s.url.includes(tab));
  if (!seite) throw new Error(`kein Chrome-Tab mit „${tab}“`);
  const ws = new WebSocket(seite.webSocketDebuggerUrl);
  await new Promise((ok, nein) => { ws.onopen = ok; ws.onerror = nein; });
  const antwort = await new Promise((ok) => {
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id === 1) ok(m); };
    ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: code, awaitPromise: true, returnByValue: true } }));
  });
  ws.close();
  if (antwort.result?.exceptionDetails) throw new Error(antwort.result.exceptionDetails.exception?.description ?? 'Fehler im Tab');
  return antwort.result?.result?.value;
}

/** Firefox: eigenes Fernsteuerungs-Protokoll („Länge:JSON“); Chrome-Werkzeuge verstehen es nicht. */
async function ueberFirefox(code) {
  const s = net.connect(browser.port, '127.0.0.1');
  let puffer = Buffer.alloc(0);
  const wartend = [], offen = [];
  s.on('data', (d) => {
    puffer = Buffer.concat([puffer, d]);
    for (let i = puffer.indexOf(58); i >= 0; i = puffer.indexOf(58)) {
      const n = Number(puffer.subarray(0, i).toString());
      if (puffer.length < i + 1 + n) break;
      const m = JSON.parse(puffer.subarray(i + 1, i + 1 + n));
      puffer = puffer.subarray(i + 1 + n);
      const k = wartend.findIndex((w) => w.passt(m));
      if (k >= 0) wartend.splice(k, 1)[0].ok(m); else offen.push(m);
    }
  });
  const auf = (passt) => new Promise((ok) => {
    const k = offen.findIndex(passt);
    if (k >= 0) ok(offen.splice(k, 1)[0]); else wartend.push({ passt, ok });
  });
  const sende = (o) => { const b = Buffer.from(JSON.stringify(o)); s.write(`${b.length}:`); s.write(b); };
  try {
    await auf((m) => m.applicationType);
    sende({ to: 'root', type: 'listTabs' });
    // Firefox nennt die Tabs in der Reihenfolge ihres Öffnens: Gemeint ist der vordere, sonst der zuletzt geöffnete
    const passend = (await auf((m) => m.tabs)).tabs.filter((t) => (t.url ?? '').includes(tab));
    const seite = passend.find((t) => t.selected) ?? passend.at(-1);
    if (!seite) throw new Error(`kein Firefox-Tab mit „${tab}“`);
    sende({ to: seite.actor, type: 'getTarget' });
    const ziel = await auf((m) => m.frame || m.error);
    if (!ziel.frame) throw new Error(JSON.stringify(ziel));
    const konsole = ziel.frame.consoleActor;
    sende({ to: konsole, type: 'evaluateJSAsync', text: code, mapped: { await: true } });
    const { resultID } = await auf((m) => m.resultID && m.from === konsole && !m.type);
    const r = await auf((m) => m.type === 'evaluationResult' && m.resultID === resultID);
    if (r.exceptionMessage) throw new Error(r.exceptionMessage);
    if (r.result?.type !== 'longString') return r.result;
    sende({ to: r.result.actor, type: 'substring', start: 0, end: r.result.length });
    return (await auf((m) => m.from === r.result.actor && 'substring' in m)).substring;
  } finally { s.destroy(); }
}

if (!/\tdevice$/m.test(adb('devices').toString())) {
  console.error('Kein Gerät: Kabel, USB-Debugging und die Freigabe „USB-Debugging zulassen?“ am Handy prüfen (adb devices).');
  process.exit(1);
}
adb('forward', `tcp:${browser.port}`, `localabstract:${browser.buchse}`);
try {
  for (const befehl of rest) {
    const i = befehl.indexOf('='), was = befehl.slice(0, i), wert = befehl.slice(i + 1);
    switch (was) {
      // Die Adresse geht durch die Shell des Handys: in einfache Anführungszeichen, sonst endet sie am ersten &
      case 'oeffnen': adb('shell', `am start -a android.intent.action.VIEW -d '${wert.replaceAll("'", '%27')}' -p ${browser.paket}`); break;
      case 'warte': await new Promise((ok) => setTimeout(ok, Number(wert) * 1000)); break;
      case 'js': {
        const v = await mitFrist(browser.auswerten(existsSync(wert) ? readFileSync(wert, 'utf8') : wert), 60, 'js');
        console.log(typeof v === 'string' ? v : JSON.stringify(v));
        break;
      }
      case 'foto': writeFileSync(wert, adb('exec-out', 'screencap', '-p')); console.log(`Foto ${wert}`); break;
      default: throw new Error(`unbekannter Befehl: ${was}`);
    }
  }
} catch (f) {
  console.error(f.message);
  process.exitCode = 1;
} finally {
  adb('forward', '--remove', `tcp:${browser.port}`);
}
