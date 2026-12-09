/**
 * GLSL-Quellen (WebGL2 / GLSL ES 3.00).
 *
 * Papiertheater (ADR 0015): Die Teile sind Federzeichnungen in Graustufen (dunkel = Tintenlinie, hell = blankes
 * Papier). Die Farbe liegt als Aquarell-Lasur über der Zeichnung (drei Stützfarben für Schatten, Mittelton, Licht):
 * Die Linie bleibt braune Tinte, in den Lichtern scheint das Papier durch. Darüber liegen Turing-Muster, Bauchfarbe,
 * Augenfarbe, ein Hauch Schattierung und Schillern. Rundung und Glanz sind zurückgenommen, Kanten sind hart wie
 * ausgeschnittenes Papier.
 */

export const VERTEX_SHADER = `#version 300 es
in vec2 aPos;
in vec2 aUV;
in float aQ;
in float aS;
in vec2 aMu;
in float aAl;
uniform vec2 uSkala;
uniform vec2 uVersatz;
out vec2 vUV;
out vec2 vWelt;
out float vQ;
out float vS;
out vec2 vMu;
out float vAl;
void main() {
  vUV = aUV; vWelt = aPos; vQ = aQ; vS = aS; vMu = aMu; vAl = aAl;
  gl_Position = vec4(aPos * uSkala + uVersatz, 0.0, 1.0);
}`;

export const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 vUV;
in vec2 vWelt;
in float vQ;
in float vS;
in vec2 vMu;
in float vAl;

uniform sampler2D uTex;
uniform sampler2D uMuster;
uniform sampler2D uTeilung;    // Teilungsmaske des Kopfes (Kiefergelenk)
uniform vec3 uTeilungKanal;    // Kanal des Stücks in der Maske; (0, 0, 0): ganzes Bild
uniform int uMitTextur;
uniform int uModus;            // 0 normal, 1 Schuppen (Körperstreifen), 2 Flügelfeld, 3 Glied

uniform vec3 uHaut[3];
uniform vec3 uBauch[3];
uniform vec3 uMusterF[3];
uniform vec3 uAugeF[3];

uniform float uBauchAb;        // < 0: kein Bauch
uniform float uMusterAn;
uniform float uMusterPapier;   // Stärke der zweiten Lasur auf den Musterflecken (0 = nur die Musterfarbe)
uniform vec2 uMusterSkala;
uniform vec2 uMusterKante;
uniform float uHell;
uniform float uDeckung;
uniform float uKontrast;
uniform vec2 uFadeS;
uniform vec2 uFadeQ;
uniform vec2 uFadeE;
uniform vec4 uFadeKreis;
uniform vec4 uFadeEbene;
uniform float uKante;
uniform float uRundung;
uniform float uSchillern;
uniform vec4 uAuge;            // Mitte (u, v), Radien (u, v); z <= 0: aus
uniform float uAugeZu;         // 1: geschlossenes Lid
uniform float uFeld;
uniform vec4 uSchuppenV;       // vStart, v0, v1, vEnde
uniform vec4 uSchuppenP;       // Perioden, Versatz, Überblendung, Bauch-q
uniform float uZylinder;
uniform vec4 uZahnBand;        // u0, v0, u1, v1; u1 <= u0: aus

out vec4 o;

const float PI = 3.14159265;

float glatt01(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
float einblenden(vec2 ab, float x) { return ab.x == ab.y ? 1.0 : glatt01((x - ab.x) / (ab.y - ab.x)); }

// Braune Tinte und cremefarbenes Papier
const vec3 TINTE = vec3(0.25, 0.16, 0.09);
const vec3 BOGEN = vec3(0.97, 0.93, 0.84);

// Lasur über der Zeichnung: L = 0 ist die Tintenlinie, L = 1 blankes Papier. Dazwischen liegt die Aquarellfarbe –
// in den Lichtern dünn (das Papier scheint durch), in den Schraffuren ein zweites Mal aufgetragen. Die Tinte setzt früh
// ein: Auch bleistiftgraue Linien der Teile werden braun, statt nur die Körperfarbe abzudunkeln.
vec3 lasur(float L, vec3 r[3]) {
  vec3 duenn = mix(mix(r[1], r[2], 0.7), BOGEN, 0.3);
  vec3 dicht = mix(r[1], r[0], 0.3);
  vec3 c = L > 0.66 ? mix(r[1], duenn, glatt01((L - 0.66) / 0.3)) : mix(dicht, r[1], glatt01((L - 0.4) / 0.26));
  float linie = 1.0 - glatt01((L - 0.28) / 0.44);
  return mix(c, TINTE, linie * 0.92);
}

// Pastellfarben des Schillerns (rosa, himmelblau, flieder, mint), zyklisch
vec3 schillerFarbe(float t) {
  vec3 c0 = vec3(1.0, 0.70, 0.90), c1 = vec3(0.62, 0.91, 1.0), c2 = vec3(0.78, 0.70, 1.0), c3 = vec3(0.70, 1.0, 0.85);
  float x = fract(t) * 4.0;
  if (x < 1.0) return mix(c0, c1, glatt01(x));
  if (x < 2.0) return mix(c1, c2, glatt01(x - 1.0));
  if (x < 3.0) return mix(c2, c3, glatt01(x - 2.0));
  return mix(c3, c0, glatt01(x - 3.0));
}

void main() {
  // Die Flügelhaut ist deckend und läuft nicht weich in den Körper aus (eigenes Papierteil)
  float alpha = uModus == 2 ? 1.0 : uDeckung * vAl;
  alpha *= einblenden(uFadeS, vS) * einblenden(uFadeQ, vQ);
  if (uFadeE.y > uFadeE.x) alpha *= 1.0 - glatt01((vS - uFadeE.x) / (uFadeE.y - uFadeE.x));
  if (uFadeKreis.w > 0.0) alpha *= glatt01((length(vWelt - uFadeKreis.xy) - uFadeKreis.z) / (uFadeKreis.w - uFadeKreis.z));
  if (uFadeEbene.w != uFadeEbene.z) alpha *= 1.0 - glatt01((dot(vWelt, uFadeEbene.xy) - uFadeEbene.z) / (uFadeEbene.w - uFadeEbene.z));
  if (uKante > 0.0) {
    // nur eine schmale Kantenglättung statt eines weichen Saums
    float k = uKante * 0.3;
    alpha *= glatt01(vQ / k) * glatt01((1.0 - vQ) / k);
  }

  // Querkoordinate (Zylinderabbildung) – stetig, daher Ableitungen vor jeder Verzweigung
  float a = mix(vQ, 0.5 - asin(clamp(1.0 - 2.0 * vQ, -1.0, 1.0)) / PI, uZylinder);
  float dax = dFdx(a), day = dFdy(a);
  float dux = dFdx(vUV.x), duy = dFdy(vUV.x);
  // Glied: Zahl der Schuppenreihen quer steckt in vUV.y (Weltgröße der Schuppen konstant)
  float reihen = a * vUV.y;
  float drx = dFdx(reihen), dry = dFdy(reihen);

  vec4 t = vec4(1.0);
  float texV = vUV.y;
  // Schuppenreihen pro Pixel: sind die Schuppen auf dem Bildschirm winzig, wird die Malerei
  // ruhiger (sonst wirken die dunklen Schuppenränder in kleinen Bildern wie ein Netz)
  float reihenProPixel = 0.0;
  // Texel der Malerei je Bildpixel (Verkleinerung): bestimmt, wie weit die Alpha-Schwelle ausläuft
  float texelJePixel = 1.0;
  if (uMitTextur == 1) {
    if (uModus == 1) {
      float vStart = uSchuppenV.x, v0 = uSchuppenV.y, v1 = uSchuppenV.z, vEnde = uSchuppenV.w;
      float n = uSchuppenP.x, versatz = uSchuppenP.y, ueber = uSchuppenP.z, aB = uSchuppenP.w;
      float P = v1 - v0;
      float oben = v0 - vStart;
      float flanke = oben + n * P + (vEnde - v1);
      float zeile, schub = 0.0, zeile2 = -1.0, schub2 = 0.0, wMisch = 0.0, skala;
      if (a >= aB) {
        // Bauchplatten: restliche Bildzeilen unter der Flanke
        skala = (1.0 - vEnde) / max(1e-4, 1.0 - aB);
        zeile = vEnde + (a - aB) * skala;
      } else {
        skala = flanke / aB;
        float pos = a * skala;
        if (pos < oben) {
          zeile = vStart + pos;
          schub = (n - 1.0) * versatz;
        } else if (pos < oben + n * P) {
          float f = (pos - oben) / P;
          float k = floor(f);
          float j = (f - k) * P;
          zeile = v0 + j;
          schub = (n - 1.0 - k) * versatz;
          if (k > 0.5 && j < ueber * P) {
            // Naht zur vorigen Scheibe überblenden: deren Fortsetzung unterhalb v1
            wMisch = 1.0 - glatt01(j / (ueber * P));
            zeile2 = v1 + j;
            schub2 = schub + versatz;
          }
        } else {
          zeile = v1 + (pos - oben - n * P);
        }
      }
      vec2 gx = vec2(dux, dax * skala), gy = vec2(duy, day * skala);
      reihenProPixel = length(vec2(dax, day)) * skala / P;
      t = textureGrad(uTex, vec2(vUV.x + schub, zeile), gx, gy);
      if (wMisch > 0.0) t = mix(t, textureGrad(uTex, vec2(vUV.x + schub2, zeile2), gx, gy), wMisch);
      texV = zeile;
    } else if (uModus == 3) {
      float v0 = uSchuppenV.y, P = uSchuppenV.z - uSchuppenV.y;
      float versatz = uSchuppenP.y, ueber = uSchuppenP.z;
      float k = floor(reihen);
      float j = (reihen - k) * P;
      float schub = -k * versatz;
      vec2 gx = vec2(dux, drx * P), gy = vec2(duy, dry * P);
      reihenProPixel = length(vec2(drx, dry));
      t = textureGrad(uTex, vec2(vUV.x + schub, v0 + j), gx, gy);
      if (j < ueber * P) {
        float wMisch = 1.0 - glatt01(j / (ueber * P));
        t = mix(t, textureGrad(uTex, vec2(vUV.x + schub + versatz, uSchuppenV.z + j), gx, gy), wMisch);
      }
    } else {
      t = texture(uTex, vUV);
      texelJePixel = max(length(dFdx(vUV) * vec2(textureSize(uTex, 0))), length(dFdy(vUV) * vec2(textureSize(uTex, 0))));
    }
    // Die Teile liegen vormultipliziert in der Textur (sonst mitteln die Mip-Stufen das Grau unter den
    // durchsichtigen Pixeln in den Rand): Helligkeit der Malerei zurückgewinnen
    t.r = t.a > 0.004 ? clamp(t.r / t.a, 0.0, 1.0) : 1.0;
    // Stück des Kopfes (Oberkopf, Unterkiefer, Kehle): Alpha der Malerei mal Maske, vor der Schnittkante unten
    if (uModus != 1 && uModus != 3 && uTeilungKanal != vec3(0.0)) t.a *= dot(texture(uTeilung, vUV).rgb, uTeilungKanal);
  }
  // Weiche Ränder der Teile (Mähne, Quaste, Kopf) werden zur Schnittkante. Stark verkleinert ist das Alpha der
  // Mip-Stufe die Deckung feiner Striche (Barthaare, Spitzen): Dort läuft die Schwelle nach unten aus, statt sie zu kappen.
  float klein = glatt01(log2(max(texelJePixel, 1.0)) - 1.0);
  float schwelle = 0.3 * (1.0 - 0.85 * klein);
  alpha *= glatt01((t.a - schwelle) / (0.6 - schwelle));
  if (alpha < 0.002) discard;

  float detail = 1.0 - glatt01((reihenProPixel - 0.1) / 0.25);
  // Der Kontrast wird vom Papierweiß aus gerechnet – blankes Papier bleibt Papier, nur die Linien werden
  // zarter (kleine Schuppen, zurückgenommene Teile wie die Mähne)
  // Die Flügelhaut bleibt ruhig: ihre Adern sind nur angedeutet.
  // Bleistiftgraue Linien der Teile werden dabei zur Tintenlinie (Exponent < 1 hebt mittlere Dunkelheit an).
  float L = clamp(1.0 - pow(1.0 - t.r, 0.72) * (0.6 + 0.4 * uKontrast) * mix(0.8, 1.0, detail) * (uModus == 2 ? 0.6 : 1.0), 0.0, 1.0);
  if (uZahnBand.z > uZahnBand.x) {
    // gemalte Zähne dämpfen: Lichter im Maulband auf Hauthelligkeit begrenzen
    vec2 rand = min(vUV - uZahnBand.xy, uZahnBand.zw - vUV);
    float maske = glatt01(rand.x / 0.02) * glatt01(rand.y / 0.015);
    L = mix(L, min(L, 0.58), maske);
  }

  vec3 haut = lasur(L, uHaut);
  if (uMusterAn > 0.0) {
    float m = texture(uMuster, vMu * uMusterSkala).r;
    float mm = glatt01((m - uMusterKante.x) / (uMusterKante.y - uMusterKante.x));
    vec3 mf = lasur(L, uMusterF);
    float an = uMusterAn;
    if (uMusterPapier > 0.0) {
      // Die Musterflecken bekommen eine zweite, kräftigere Lasur – die Musterfarbe als Tönung (auf ihren hellsten
      // Kanal bezogen, Farbton bleibt) multipliziert, etwas dunkler. Die Grundlasur der Haut bleibt, wie sie ist.
      vec3 ton = uMusterF[1] / max(0.2, max(uMusterF[1].r, max(uMusterF[1].g, uMusterF[1].b)));
      mf *= mix(vec3(1.0), ton * (1.0 - 0.18 * uMusterPapier), 0.75 * uMusterPapier);
      an = min(1.0, an * (1.0 + 0.6 * uMusterPapier));
    }
    haut = mix(haut, mf, mm * an);
  }
  vec3 c = haut;
  if (uBauchAb >= 0.0) {
    float b = uModus == 1 ? glatt01((texV - (uBauchAb - 0.012)) / 0.024) : glatt01((vQ - (uBauchAb - 0.05)) / 0.1);
    c = mix(c, lasur(L, uBauch), b);
  }
  if (uAuge.z > 0.0) {
    vec2 pa = (vUV - uAuge.xy) / uAuge.zw;
    float d = length(pa);
    if (uAugeZu > 0.5) {
      // Geschlossenes Lid: Augapfel deckend mit Haut überdecken (gewölbt, Licht von oben; vom gemalten offenen Auge
      // bleibt nichts), darunter die Lidfalte als dunkler, nach unten gebogener Strich mit leichtem Wimpernschatten.
      // Das Lid ist blankes Papier unter der Hautlasur, die Falte ein Strich brauner Tinte.
      float lid = 1.0 - glatt01((d - 1.08) / 0.3);
      float lidL = clamp(0.9 - 0.08 * pa.y - 0.06 * d * d, 0.0, 1.0);
      c = mix(c, lasur(lidL, uHaut), lid);
      // was danach noch von der Helligkeit der Malerei abhängt (Schillern), sieht unter dem Lid nur das Lid
      L = mix(L, lidL, lid);
      float bahn = 0.28 - 0.32 * pa.x * pa.x;
      float falte = (1.0 - glatt01(abs(pa.y - bahn) / 0.13)) * (1.0 - glatt01((abs(pa.x) - 0.9) / 0.2));
      float schatten = (1.0 - glatt01(abs(pa.y - bahn - 0.18) / 0.2)) * (1.0 - glatt01((abs(pa.x) - 0.8) / 0.3));
      c = mix(c * (1.0 - 0.12 * schatten), vec3(0.29, 0.19, 0.1), 0.75 * falte);
    } else {
      float e = 1.0 - glatt01((d - 0.75) / 0.35);
      c = mix(c, lasur(L, uAugeF), e);
    }
  }
  if (uRundung > 0.0) {
    // Licht von oben: Oberseite leicht aufgehellt, Unterseite abgedunkelt, Silhouette etwas dunkler
    float s = 1.0 + 0.10 * (1.0 - glatt01(a / 0.35)) - 0.22 * glatt01((a - 0.55) / 0.45) - 0.12 * (1.0 - glatt01(a / 0.06));
    // Papier ist flach: von der Rundung bleibt nur ein Hauch Schatten an der Unterseite (zweite Lasur)
    c *= mix(1.0, s, uRundung * 0.3);
  }
  if (uModus == 2 && uFeld > 0.0) {
    // Flughaut: an den Fingern dunkler (Falten), Feldmitte durchscheinend hell, Rand kräftiger
    float zuFinger = min(vQ, 1.0 - vQ);
    float falte = glatt01(zuFinger / 0.16);
    float s = mix(0.72, 1.07, falte) * mix(1.0, 0.86, glatt01((vS - 0.72) / 0.28)) * mix(0.9, 1.0, glatt01(vS / 0.3));
    c *= mix(1.0, s, uFeld * 0.45);
  }
  if (uSchillern > 0.0) {
    // Dünnschicht-Schillern als Überlagerung: der Farbton wandert mit der Helligkeit der Malerei
    // (jede Schuppe bekommt einen eigenen Verlauf) und langsam entlang des Körpers.
    vec3 iri = schillerFarbe(vMu.x * 0.007 + vQ * 0.35 + L * 1.1);
    float w = min(1.0, uSchillern * 2.0) * glatt01((L - 0.15) / 0.7);
    // Farbton wandert bei gleicher Helligkeit (kein Ausbleichen) …
    vec3 lumGewicht = vec3(0.299, 0.587, 0.114);
    vec3 iriGleich = iri * (dot(c, lumGewicht) / max(0.05, dot(iri, lumGewicht)));
    // Papier glänzt nicht: Schillern bleibt als zarter Farbwechsel der Lasur
    c = mix(c, iriGleich, w * 0.45);
  }
  // ferne Seite nur leicht abgedunkelt, die Tiefe kommt vom Schatten zwischen den Teilen
  c *= mix(1.0, uHell, 0.55);
  o = vec4(c * alpha, alpha);
}`;
