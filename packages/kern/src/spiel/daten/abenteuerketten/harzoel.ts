import type { AbenteuerDef } from '../abenteuerketten.ts';

// Bannstück 2 – Materialbeschaffung (entschieden 2026-12-12): Bernstein-Harzöl über Kapitänin Wiebke.
export const harzoel = {
  name: 'Das Bernstein-Harzöl',
  ziel: 'kueste',
  geruecht: 'harzoel',
  stationen: [
    {
      id: 'laterne-wiebke',
      ziel: 'kueste',
      nachStationen: ['odila-stube'],
      titel: 'Bei Kapitänin Wiebke am Kai',
      text: 'Am Hafensteg von Salzhafen dreht Kapitänin Wiebke Strand die kühle Laterne in den Händen. „Das Zeichen der alten Küstenwache“, murmelt sie. „Gewöhnliches Öl gefriert darin. Nur goldenes Harzöl mit echtem Küstenbernstein brennt selbst im Sturm.“',
      passtZu: { wesen: ['neugierig', 'mutig'] },
      wahl: [
        {
          text: 'Bei Ebbe zur Bernsteinbank',
          ergebnis: {
            text: 'Wiebke zeigt dir auf der Seekarte die schmale Basaltbank draußen vor der Bucht. „Ich siede euch das Öl gleich hier am Hafen im Kupferkessel – wenn ihr den Bernstein vor der Flut heraufholt.“',
            bindung: 1.5, schliesstAb: true,
          },
        },
        {
          text: 'Die Strömung der Bank lesen',
          oeffnetDurch: { art: 'eigenheit', eigenheit: 'wasserratte' },
          ergebnis: {
            text: '{name} mustert die Gischt draußen an den Klippen wie ein alter Seebär. Wiebke grinst anerkennend und gibt dir ihren großen Sammelbeutel für die Bernsteinbank mit.',
            bindung: 2.5, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: 'Nach der Küstenwache fragen',
          ergebnis: {
            text: 'Wiebke erzählt von Winternächten, in denen nur diese Laternen brannten. Dann zeigt sie zur Basaltbank: „Holt mir den Bernstein vor der Flut, dann siede ich euch das Öl.“',
            bindung: 2, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'laterne-bernstein',
      ziel: 'kueste',
      titel: 'Die Bernsteinbank bei Ebbe',
      text: 'Zwischen dunklen Basaltrippen und nassem Tang schimmern goldene Bernsteinstücke im Morgenlicht. Schon rollen die ersten größeren Wellen der wiederkehrenden Flut heran.',
      amSelbenTag: true,
      passtZu: { wesen: ['ehrgeizig', 'mutig'] },
      ausklang: {
        id: 'laterne-bernstein-ausklang',
        titel: 'Nasse Stiefel am Kai',
        bild: 'laterne-wiebke',
        misslungen: 'Am Kai reicht Wiebke dir ein trockenes Tuch. „Die Flut wartet auf niemanden“, sagt sie. „Aber die nächste Ebbe kommt bestimmt. Am oberen Saum liegt auch Bernstein.“',
        wahl: [
          {
            text: 'Wiebke danken',
            ergebnis: { text: 'Sie winkt euch nach, bis ihr hinter den Fischerhütten verschwindet.', bindung: 0.5 },
          },
          {
            text: '{name} trockenreiben',
            ergebnis: { text: 'Du reibst {name|deinem Drachen} den Tang aus den Schuppen, und Wiebke lacht über das zufriedene Brummen.', bindung: 0.5, stimmung: 1 },
          },
        ],
      },
      wahl: [
        {
          text: 'Am oberen Saum sicher sammeln',
          ergebnis: {
            text: 'Mit nassen Stiefeln lest ihr genug goldene Bernsteinstücke auf, ehe die Flut steigt, und bringt euren Beutel zurück an den Hafensteg.',
            bindung: 2, erschoepfung: 0.03, schliesstAb: true,
          },
        },
        {
          text: 'Durch die Brandung stürmen',
          probe: { art: 'disziplin', kulisse: 'brandung', schwierigkeit: 38 },
          ergebnis: {
            text: '{name} sprintet trocken über die nassen Basaltrippen und trägt eine ganze Handvoll reiner Bernsteinstücke zusammen, ehe ihr zurück zum Kai eilt.',
            bindung: 3, stimmung: 1, erfahrung: { disziplin: 'rennen', wert: 1.5 }, schliesstAb: true,
          },
          misslungen: {
            text: 'Eine hohe Welle schwappt über die Bank und spült den Tang fort. Ihr zieht euch ans Ufer zurück und versucht es bei der nächsten Ebbe erneut.',
            bindung: 0.5, erschoepfung: 0.04,
          },
        },
        {
          text: 'Rasch vor der Flut einsammeln',
          oeffnetDurch: { art: 'wert', attribut: 'geschwindigkeit', ab: 52 },
          ergebnis: {
            text: '{name} streicht pfeilschnell über die nassen Felsen und trägt die schönsten Bernsteinstücke zusammen, noch bevor die Brandung heranschwappt.',
            bindung: 3, stimmung: 1, erfahrung: { disziplin: 'rennen', wert: 1 }, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'laterne-kessel',
      ziel: 'kueste',
      titel: 'Wiebkes Kupferkessel',
      text: 'Am windgeschützten Kai lässt Kapitänin Wiebke Harz und Bernsteinsplitter über ruhiger Glut schmelzen. Ein warmer, harziger Duft steigt in die kühle Seeluft.',
      amSelbenTag: true,
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Das Harzöl abfüllen',
          ergebnis: {
            text: 'Wiebke gießt das goldene Bernstein-Harzöl in ein festes Fläschchen. „Damit brennt deine alte Laterne selbst im tiefsten Frost“, sagt sie zum Abschied.',
            bindung: 1.5, gegenstand: 'bernsteinoel', schliesstAb: true,
          },
        },
        {
          text: 'Am Kessel noch kurz wärmen',
          ergebnis: {
            text: '{name} schnuppert neugierig am warmen Harzduft, während Wiebke das Fläschchen verkorkt. Mit dem goldenen Bernstein-Harzöl in der Tasche macht ihr euch auf den Heimweg.',
            bindung: 2, stimmung: 1, gegenstand: 'bernsteinoel', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
