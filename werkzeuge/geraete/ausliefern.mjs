#!/usr/bin/env node
/**
 * Liefert eine gebaute App im Heimnetz über https aus, damit echte Handys sie laden können.
 *
 *   node werkzeuge/geraete/ausliefern.mjs <gebaute App> [--port 5183] [--usb]
 *
 * `--usb` (nur Android): Das Handy holt die Seite über das Kabel als http://localhost (`adb reverse`), ohne WLAN und ohne
 * Zertifikatswarnung. Der Dienst ist dann nur auf diesem Rechner erreichbar.
 *
 * https im Heimnetz, weil Safari ab iOS 27 JavaScript auf http-Seiten ohne JIT ausführt (Leistung sagt dort nichts) und der
 * Bildschirm nur über https anbleibt. Das Zertifikat ist selbst ausgestellt und liegt außerhalb des Repos; es wird
 * wiederverwendet, damit man es am Handy nur einmal annehmen muss.
 */
import { execFileSync } from 'node:child_process';
import { chmodSync, createReadStream, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { homedir, networkInterfaces } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';

const argv = process.argv.slice(2);
const port = argv.includes('--port') ? Number(argv[argv.indexOf('--port') + 1]) : 5183;
const usb = argv.includes('--usb');
const app = argv[0] && !argv[0].startsWith('--') ? resolve(argv[0]) : null;
if (!app || !existsSync(join(app, 'index.html'))) {
  console.error('Aufruf: ausliefern.mjs <gebaute App mit index.html> [--port 5183] [--usb]');
  process.exit(2);
}
/** Adresse im Heimnetz mit selbst ausgestelltem Zertifikat (angelegt, falls es noch keins gibt). */
function imHeimnetz() {
  const ip = Object.values(networkInterfaces()).flat().find((n) => n.family === 'IPv4' && !n.internal)?.address;
  if (!ip) throw new Error('keine Adresse im Heimnetz');
  const ablage = join(homedir(), '.local/share/drachen-geraete'), schluessel = join(ablage, `${ip}.key.pem`), zertifikat = join(ablage, `${ip}.crt.pem`);
  if (!existsSync(zertifikat)) {
    mkdirSync(ablage, { recursive: true, mode: 0o700 });
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', schluessel, '-out', zertifikat, '-days', '90',
      '-subj', '/CN=Drachengestuet Test', '-addext', `subjectAltName=IP:${ip}`, '-addext', 'extendedKeyUsage=serverAuth'], { stdio: 'ignore' });
    chmodSync(schluessel, 0o600);
  }
  return { ip, key: readFileSync(schluessel), cert: readFileSync(zertifikat) };
}

const ART = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4',
};
function ausliefern(anfrage, antwort) {
  let datei;
  try { datei = join(app, normalize(decodeURIComponent(new URL(anfrage.url, 'https://x').pathname))); } catch { return antwort.writeHead(400).end(); }
  if (datei.endsWith('/')) datei += 'index.html';
  if (!datei.startsWith(`${app}/`) || !statSync(datei, { throwIfNoEntry: false })?.isFile()) return antwort.writeHead(404).end();
  const groesse = statSync(datei).size, kopf = { 'content-type': ART[extname(datei)] ?? 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'no-cache' };
  // Safari spielt Ton nur mit Teilabrufen
  const teil = /^bytes=(\d+)-(\d*)$/.exec(anfrage.headers.range ?? '');
  if (!teil) { antwort.writeHead(200, { ...kopf, 'content-length': groesse }); return createReadStream(datei).pipe(antwort); }
  const von = Number(teil[1]), bis = Math.min(teil[2] ? Number(teil[2]) : groesse - 1, groesse - 1);
  if (von > bis) return antwort.writeHead(416).end();
  antwort.writeHead(206, { ...kopf, 'content-range': `bytes ${von}-${bis}/${groesse}`, 'content-length': bis - von + 1 });
  createReadStream(datei, { start: von, end: bis }).pipe(antwort);
}

if (usb) {
  http.createServer(ausliefern).listen(port, '127.0.0.1', () => {
    execFileSync('adb', ['reverse', `tcp:${port}`, `tcp:${port}`]);
    console.log(`http://localhost:${port}/ (am Handy, über das Kabel)`);
  });
} else {
  const { ip, ...ausweis } = imHeimnetz();
  https.createServer(ausweis, ausliefern).listen(port, '0.0.0.0', () => console.log(`https://${ip}:${port}/`));
}
