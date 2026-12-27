/**
 * Versionsnummer und Änderungsliste eines Releases (ADR 0057). Die Nummer steht nur in `packages/app/package.json`.
 *
 *   node werkzeuge/release/release.mjs pruefe        Ist die Nummer gültig, neu und höher als das letzte Release?
 *   node werkzeuge/release/release.mjs aenderungen   Änderungen seit dem letzten Release als Markdown
 *
 * `pruefe` schreibt `version`, `tag` und `release` nach `$GITHUB_OUTPUT`. Unter 1.0.0 ist `release` immer `false`: So
 * bleibt die Release-Action bis zur ersten Veröffentlichung ohne Wirkung. Beides braucht die Tags im Klon.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** `[major, minor, patch]` oder `null`; Zusätze wie `-beta` gibt es nicht. */
export function zerlege(version) {
  const m = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(version);
  return m ? m.slice(1).map(Number) : null;
}

/** Negativ, 0 oder positiv, je nachdem, ob `a` kleiner, gleich oder größer als `b` ist. */
export function vergleiche(a, b) {
  const [x, y] = [zerlege(a), zerlege(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/** Die Versionen aller Release-Tags (`v1.2.3`), die höchste zuerst; andere Tags zählen nicht. */
export function versionenAusTags(tags) {
  return tags.filter((t) => t.startsWith('v') && zerlege(t.slice(1))).map((t) => t.slice(1)).sort((a, b) => vergleiche(b, a));
}

/**
 * Darf aus diesem Commit ein Release werden? `tagsAmCommit`: Tags, die schon auf ihm liegen; ein zweiter Lauf nach einem
 * Abbruch ist erlaubt. Liefert `{ release, tag }` oder `{ fehler }`.
 */
export function beurteile(version, tags, tagsAmCommit) {
  if (!zerlege(version)) return { fehler: `„${version}“ ist keine Versionsnummer der Form 1.2.3.` };
  const tag = `v${version}`;
  if (vergleiche(version, '1.0.0') < 0) return { release: false, tag };
  if (tagsAmCommit.includes(tag)) return { release: true, tag };
  const letzte = versionenAusTags(tags)[0];
  if (letzte && vergleiche(version, letzte) <= 0) return { fehler: `Version ${version} ist nicht höher als das letzte Release ${letzte}. Nummer in packages/app/package.json erhöhen.` };
  return { release: true, tag };
}

const ABSCHNITTE = [['feat', 'Neu'], ['fix', 'Behoben'], ['perf', 'Schneller']];

/** Markdown aus den Betreffzeilen der Commits: was Spieler merken; Doku, Umbauten und Tests bleiben weg. */
export function aenderungsliste(betreffzeilen) {
  const teile = ABSCHNITTE.flatMap(([art, titel]) => {
    const zeilen = betreffzeilen.flatMap((b) => {
      const m = new RegExp(`^${art}(?:\\([^)]*\\))?!?: (.+)$`).exec(b);
      return m ? [`- ${m[1]}`] : [];
    });
    return zeilen.length ? [`## ${titel}\n\n${[...new Set(zeilen)].join('\n')}`] : [];
  });
  return teile.length ? `${teile.join('\n\n')}\n` : 'Kleine Verbesserungen.\n';
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\n').filter(Boolean);
}

function main(befehl) {
  const { version } = JSON.parse(readFileSync(new URL('../../packages/app/package.json', import.meta.url), 'utf8'));
  const tags = git('tag', '--list', 'v*');
  switch (befehl) {
    case 'pruefe': {
      const u = beurteile(version, tags, git('tag', '--points-at', 'HEAD'));
      if (u.fehler) {
        console.error(u.fehler);
        process.exitCode = 1;
        return;
      }
      console.log(u.release ? `Release ${u.tag}` : `Version ${version}: vor 1.0 gibt es kein Release.`);
      if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\ntag=${u.tag}\nrelease=${u.release}\n`);
      return;
    }
    case 'aenderungen': {
      const vorher = versionenAusTags(tags).find((v) => vergleiche(v, version) < 0);
      process.stdout.write(vorher ? aenderungsliste(git('log', '--no-merges', '--format=%s', `v${vorher}..HEAD`)) : 'Erste Veröffentlichung.\n');
      return;
    }
    default:
      console.error('Aufruf: release.mjs pruefe | aenderungen');
      process.exitCode = 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv[2]);
