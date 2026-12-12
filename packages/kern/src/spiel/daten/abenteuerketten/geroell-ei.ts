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
      text: 'Am Geröllhang hat die Schneeschmelze einen Bau verschüttet. Zwischen den Blöcken gräbt eine erschöpfte graue wilde Lindwurmmutter unermüdlich weiter.',
      passtZu: { wesen: ['gelassen', 'mutig'], eigenheiten: ['fuersorglich'] },
      wahl: [
        {
          text: 'Abstand halten und mitgraben',
          ergebnis: {
            text: 'Behutsam räumt ihr Stein um Stein beiseite, bis der schmale Eingang der Höhle wieder frei liegt. Die Wilde lässt euch gewähren.',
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
            text: '{name} haucht sacht im Kreis in den Sand. Die Wilde atmet im gleichen Takt – unter der Schale klopft es leise!',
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
      text: 'Im Morgenlicht ist die Höhle leer. Zwei Spuren führen den Hang hinauf – eine große und eine winzige. Im Sand liegen Schalenreste und das kleine, noch ungeschlüpfte zweite Ei.',
      passtZu: { wesen: ['gelassen', 'neugierig'] },
      wahl: [
        {
          text: 'Die Eischale mitnehmen',
          ergebnis: {
            text: 'Du hebst eine sauber gesprenkelte Schalenhälfte für den Hort auf. Unten am kalten Nordufer des Bergsees blinkt dir im Rückblick eine tief vereiste Felsspalte entgegen, in der dunkles Leder steckt.',
            bindung: 2, stimmung: 2, fundstueck: 'eischale', geruecht: 'handschuh', schliesstAb: true,
          },
        },
        {
          text: 'Den Spuren folgen',
          ergebnis: {
            text: 'Auf dem sonnigen Grat erspäht ihr beide noch einmal kurz zwischen den Latschen. Beim Abstieg am Nordufer des Bergsees entdeckt ihr in einer engen Eisspalte einen steif gefrorenen Reiterhandschuh.',
            bindung: 3, stimmung: 2, erschoepfung: 0.03, fundstueck: 'eischale', geruecht: 'handschuh', schliesstAb: true,
          },
        },
        {
          text: 'Das zweite Ei bergen',
          ergebnis: {
            text: 'Die Mutter ist mit dem Erstgeschlüpften weitergezogen. Behutsam bettest du das verwaiste wilde Lindwurm-Ei warm für euer Bruthaus – und merkst dir die vereiste Felsspalte am Nordufer, aus der ein alter Reiterhandschuh ragt.',
            bindung: 3, stimmung: 2, fundstueck: 'eischale', wildesEi: 'lindwurm', geruecht: 'handschuh', schliesstAb: true,
          },
        },
      ],
    },
  ],
} as const satisfies AbenteuerDef;
