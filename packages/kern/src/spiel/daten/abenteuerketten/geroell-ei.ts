import type { AbenteuerDef } from '../abenteuerketten.ts';

export const geroellEi = {
  name: 'Das Ei unter dem Geröll',
  ziel: 'bergsee',
  geruecht: 'geroellEi',
  stationen: [
    {
      id: 'geroell-rutsch',
      ziel: 'bergsee',
      titel: 'Der frische Rutsch',
      text: 'Am Geröllhang hat ein frischer Steinschlag einen Bau verschüttet. Zwischen den Blöcken gräbt eine erschöpfte graue wilde Lindwurmmutter unermüdlich weiter.',
      passtZu: { wesen: ['gelassen', 'mutig'], eigenheiten: ['fuersorglich'] },
      wahl: [
        {
          text: 'Abstand halten und mitgraben',
          ergebnis: {
            text: 'Behutsam räumt ihr Stein um Stein beiseite, bis der schmale Eingang der Höhle wieder frei liegt. Die Wilde lässt euch ruhig arbeiten.',
            bindung: 1.5, erschoepfung: 0.04, schliesstAb: true,
          },
        },
        {
          text: 'Erst nur zusehen',
          ergebnis: {
            text: 'Du willst das scheue Tier nicht erschrecken und ziehst dich für heute zurück. Morgen seid ihr wieder da.',
            bindung: 0.5, stimmung: 1,
          },
        },
        {
          text: 'Den Block wegrollen',
          oeffnetDurch: { art: 'wert', attribut: 'staerke', ab: 55 },
          ergebnis: {
            text: '{name} stemmt die Schulter gegen den schwersten Felsblock und rollt ihn mit einem Ruck beiseite. Der Bau ist sofort frei.',
            bindung: 2.5, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: '{name} hinlegen lassen',
          oeffnetDurch: { art: 'wesen', zug: 'gelassen' },
          ergebnis: {
            text: '{name} legt sich flach und ruhig in den Kies. Die Wilde verliert ihre Scheu, und gemeinsam räumt ihr den Eingang zur Höhle frei.',
            bindung: 2.5, stimmung: 2, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'geroell-hoehle',
      ziel: 'bergsee',
      titel: 'Die verschüttete Höhle',
      text: 'Im kühlen Sand der Höhle liegen zwei grau gesprenkelte Eier, das zweite deutlich kleiner. Die erschöpfte Mutter rollt sich zitternd um das größere und sieht euch an.',
      amSelbenTag: true,
      passtZu: { eigenheiten: ['fuersorglich'], wesen: ['gelassen'] },
      wahl: [
        {
          text: 'Das Ei im Mantel wärmen',
          ergebnis: {
            text: 'Bis die Sterne kommen, wärmst du die kalten Schalen unter deinem Mantel. Die Wilde legt den Kopf ruhig neben dein Knie.',
            bindung: 2.5, stimmung: 2, schliesstAb: true,
          },
        },
        {
          text: 'Ein Feuer entzünden',
          ergebnis: {
            text: 'Du schichtest trockene Äste vor dem Eingang auf. Der Fels wird warm, und {name} legt sacht Holz nach.',
            bindung: 2, stimmung: 1, schliesstAb: true,
          },
        },
        {
          text: '{name} den Sand wärmen',
          oeffnetDurch: { art: 'wert', attribut: 'odemKraft', ab: 40 },
          ergebnis: {
            text: '{name} haucht sacht im Kreis in den Sand. Die Wilde atmet im gleichen Takt. Unter der Schale klopft es leise!',
            bindung: 3, stimmung: 2, beiname: 'nesthueter', schliesstAb: true,
          },
        },
        {
          text: '{name} dazulegen lassen',
          oeffnetDurch: { art: 'eigenheit', eigenheit: 'fuersorglich' },
          ergebnis: {
            text: 'Behutsam legt sich {name} neben die Wilde und wärmt den ganzen Bau mit eigener Körperwärme, bis beide ruhig schlafen.',
            bindung: 3.5, stimmung: 2, schliesstAb: true,
          },
        },
      ],
    },
    {
      id: 'geroell-spuren',
      ziel: 'bergsee',
      titel: 'Spuren bergauf',
      text: 'Im Morgenlicht ist die Höhle leer. Zwei Spuren führen den Hang hinauf, eine große und eine winzige. Im Sand liegen Schalenreste und das kleine, noch ungeschlüpfte zweite Ei.',
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Zum Gebirgshüter bringen',
          ergebnis: {
            text: 'Du hebst eine Schalenhälfte auf und bringst das verwaiste Ei warm zum Gebirgshüter ins Tal. Auf dem Rückweg blinkt am Nordufer des Bergsees eine vereiste Felsspalte, in der dunkles Leder steckt.',
            bindung: 2, stimmung: 2, fundstueck: 'eischale', geruecht: 'handschuh', schliesstAb: true,
          },
        },
        {
          text: 'Spuren folgen, Ei abgeben',
          ergebnis: {
            text: 'Warm im Mantel nehmt ihr das Ei mit und gebt es bei der Talzüchterin ab. Auf dem Grat seht ihr Mutter und Junges. Am Nordufer entdeckt ihr einen gefrorenen Reiterhandschuh im Eis.',
            bindung: 3, stimmung: 2, erschoepfung: 0.03, fundstueck: 'eischale', geruecht: 'handschuh', schliesstAb: true,
          },
        },
        {
          text: 'Das zweite Ei bergen',
          ergebnis: {
            text: 'Die Mutter ist mit dem Erstgeschlüpften weitergezogen. Behutsam bettest du das verwaiste Lindwurm-Ei warm für euer Bruthaus. Am Nordufer merkst du dir die vereiste Felsspalte mit dem alten Reiterhandschuh.',
            bindung: 3, stimmung: 2, fundstueck: 'eischale', wildesEi: 'lindwurm', geruecht: 'handschuh', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
