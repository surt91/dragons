/**
 * Stimmen der Sprachausgabe (ADR 0059): je Figur eine. Vorlagen und Herkunft liegen in `werkzeuge/stimmen/`
 * (`stimmen.json` hat dieselben Kennungen; ein Test vergleicht sie).
 */
export const STIMMEN = [
  'erzaehler', 'jost', 'adelheid', 'bertram', 'ricarda', 'ottilie', 'jakob', 'odila', 'merle',
  'wendel', 'ilka', 'handlerin', 'konrad', 'bruno', 'rudi', 'marga', 'hella', 'lorenz', 'verena',
  'rieke', 'kaspar', 'zahnrad', 'agathe', 'siegelmann', 'malerin',
  'hollerbusch', 'bode', 'gerda', 'anselm', 'moosgrund', 'wiebke', 'ole', 'mathilde', 'fritz',
  'koehler', 'fischerin', 'lene',
  'hildegard', 'ruprecht', 'salome', 'hannes', 'berta', 'tobias', 'gunther', 'gundula',
  'alma', 'dietrich', 'klara', 'lambert', 'mechthild',
] as const;
export type StimmeId = (typeof STIMMEN)[number];

/**
 * Was die Aufnahme anstelle eines Platzhalters sagt, wenn die Vorlage nichts anderes angibt. Passt das Wort an einer
 * Stelle nicht, steht es dort im Platzhalter: `{name|deinem Drachen}`. „Dein Drache … er“ stimmt auch für Weibchen.
 */
export const SPRECHWORTE: Readonly<Record<string, string>> = {
  name: 'dein Drache', er: 'er', Er: 'Er', ihn: 'ihn', ihm: 'ihm',
  unser: 'Drache', gegner: 'Drachen', drache: 'Drachen', gestuet: 'deinem Gestüt', liga: 'Liga', wunsch: 'einen deiner Drachen',
  beimFest: 'beim Fest', imWettbewerb: 'im Wettbewerb', dieVeranstaltung: 'den Wettbewerb', beiWettbewerb: 'beim Wettbewerb',
};

/**
 * Sprechfassungen der Briefe, die der Code zusammensetzt: Zahlen, Namen und Wertungen stehen nur im Brief. Jeder
 * Eintrag ist ein Absatz und wird für sich aufgenommen; Grußformeln kommen dazu.
 */
export const BRIEF_SPRECHFASSUNG = {
  willkommen: {
    klassisch: [
      'Willkommen auf deinem Gestüt! Unsere beiden Funkendrachen stehen schon im Stall. Im Bruthaus liegt ihr erstes Ei, bald schlüpft es.',
      'Die beiden sind golden, ihre Eltern waren es nicht. Welche Farbe die Jungen wohl bekommen? Der Händler meint, in der Linie gab es einmal einen weißen Drachen.',
    ],
    werkstatt: ['Willkommen auf deinem Gestüt! Deine Drachen stehen schon im Stall, genau so, wie du sie dir gedacht hast.'],
    markt: ['Willkommen auf deinem Gestüt! Deine Drachen sind vom Gründungsmarkt gut angekommen und stehen im Stall.'],
    szenario: ['Willkommen auf deinem Gestüt! Deine Drachen stehen schon im Stall.'],
    mitEi: 'Im Bruthaus liegt ihr erstes Ei, bald schlüpft es.',
    mitPaar: 'Das Bruthaus ist noch leer, aber deine Gründer sind zuchtreif. Wenn du magst, kannst du gleich diese Woche zwei von ihnen verpaaren.',
    stroh: 'Ich habe frisches Stroh eingestreut. Sag mir, womit wir anfangen.',
    vorhaben: 'Du hast dir viel vorgenommen. Was genau, steht hier im Brief.',
  },
  halter: {
    schlupf: 'Das Ei ist geschlüpft, und dem Kleinen geht es gut! {akzent} Ein Bild liegt bei.',
    taub: 'Leider ist das Ei nicht geschlüpft. Ich habe es zwei Wochen gewärmt und gewendet. Es sollte wohl nicht sein.',
    erfolg: 'Gute Nachrichten vom Wettbewerb! {akzent}',
    abschied: 'Dein Drache ist zur Drachenruh geflogen. Es waren gute Jahre. Danke, dass er bei uns sein durfte.',
  },
  abschied: [
    'Dein Drache ist heute früh ein letztes Mal aufgestiegen. Er fliegt nach Westen, zur Drachenruh in den Bergen der Legenden.',
    'In der Ahnengalerie hängt jetzt sein Porträt.',
  ],
  hoffest: 'Die Girlanden hängen, und in der Küche dampfen die Töpfe. Die ersten Gäste sind schon da. Auf dem Hof ist alles bereit. Such dir aus, welche von unseren Drachen antreten.',
  verband: {
    eintragung: 'Der Verband beglückwünscht Sie zum Nachwuchs. Das Jungtier ist im Zuchtbuch eingetragen. Den Namen des Tieres erwarten wir mit Interesse.',
    jahresbeitrag: 'Ein neues Zuchtjahr beginnt. Der Verband dankt Ihnen für Ihre Treue. Wir wünschen Ihnen und Ihren Drachen ein gedeihliches Jahr.',
    farbschlagAbgelehnt: 'Der Verband hat den von Ihnen angemeldeten Farbschlag am Erbgut der Tiere geprüft. Zu unserem Bedauern kann er derzeit nicht anerkannt werden. '
      + 'Den Grund entnehmen Sie bitte diesem Schreiben. Eine erneute Anmeldung steht Ihnen jederzeit offen.',
    farbschlag: 'Hiermit erkennt der Verband der Drachenzüchter Ihren Farbschlag an. Er wird fortan auf der Standardtafel geführt. Der Verband beglückwünscht Sie herzlich.',
    ehrung: 'Das Zuchtjahr ist beendet. Der Verband beehrt sich, Ihnen eine Auszeichnung mitzuteilen. Wir gratulieren herzlich.',
    ohneEhrung: 'Das Zuchtjahr ist beendet. Der Verband ehrt die besten Gestüte des Jahres. Ihr Gestüt ist diesmal nicht unter den Geehrten. Für das neue Jahr wünschen wir Ihnen viel Erfolg.',
  },
  vorhabenEntdeckt: 'Dabei hast du etwas über deinen Drachen entdeckt. Was es ist, steht hier im Brief.',
  siegerurkunde: 'Hiermit wird beurkundet: Ihr Drache hat den Wettbewerb gewonnen. Das Festkomitee gratuliert Ihnen herzlich.',
  auftragWunsch: 'Was ich mir genau wünsche und was ich dafür biete, steht hier im Brief.',
  einladungGruss: 'Herzliche Grüße, das Festkomitee.',
} as const;
