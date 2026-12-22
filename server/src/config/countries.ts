export interface Country {
  id: string;
  name: string;
  /** Lower case, without accents: country names, regions and cities. */
  words: string;
  /** For "DE-Berlin". Only codes that are not also words: "IT-Support" is not in Italy. */
  code?: string;
}

/** The countries a user can pick, and how we recognise them in a job's location. */
export const countries: Country[] = [
  { id: 'latvia', name: 'Latvia', words: 'latvia, latvija, baltics, riga, daugavpils, liepaja, ventspils, jelgava, jurmala, valmiera' },
  { id: 'lithuania', name: 'Lithuania', words: 'lithuania, lietuva, baltics, vilnius, kaunas, klaipeda' },
  { id: 'estonia', name: 'Estonia', words: 'estonia, eesti, baltics, tallinn, tartu' },
  { id: 'austria', name: 'Austria', words: 'austria, osterreich, dach, vienna, wien, graz, linz, salzburg, innsbruck' },
  { id: 'belgium', name: 'Belgium', words: 'belgium, belgie, belgique, benelux, brussels, antwerp, ghent, leuven' },
  { id: 'bulgaria', name: 'Bulgaria', words: 'bulgaria, sofia, plovdiv, varna' },
  { id: 'croatia', name: 'Croatia', words: 'croatia, zagreb, split' },
  { id: 'cyprus', name: 'Cyprus', words: 'cyprus, nicosia, limassol' },
  { id: 'czechia', name: 'Czechia', words: 'czechia, czech republic, prague, praha, brno, ostrava' },
  { id: 'denmark', name: 'Denmark', words: 'denmark, danmark, nordics, copenhagen, kobenhavn, aarhus, odense' },
  { id: 'finland', name: 'Finland', words: 'finland, suomi, nordics, helsinki, espoo, tampere, turku' },
  { id: 'france', name: 'France', words: 'france, frankreich, paris, lyon, marseille, toulouse, lille, nantes, bordeaux, nice, grenoble', code: 'FR' },
  {
    id: 'germany',
    name: 'Germany',
    words:
      'germany, deutschland, duitsland, allemagne, dach, berlin, berlijn, munich, munchen, muenchen, hamburg, cologne, koln, koeln, frankfurt, ' +
      'stuttgart, dusseldorf, duesseldorf, leipzig, dresden, essen, dortmund, bremen, hannover, nuremberg, nurnberg, karlsruhe, bonn, mannheim',
    code: 'DE',
  },
  { id: 'greece', name: 'Greece', words: 'greece, athens, thessaloniki' },
  { id: 'hungary', name: 'Hungary', words: 'hungary, budapest' },
  { id: 'iceland', name: 'Iceland', words: 'iceland, nordics, reykjavik' },
  { id: 'ireland', name: 'Ireland', words: 'ireland, dublin, cork, galway', code: 'IE' },
  { id: 'italy', name: 'Italy', words: 'italy, italia, milan, milano, rome, roma, turin, torino, bologna' },
  { id: 'luxembourg', name: 'Luxembourg', words: 'luxembourg, benelux' },
  { id: 'malta', name: 'Malta', words: 'malta, valletta' },
  {
    id: 'netherlands',
    name: 'Netherlands',
    words: 'netherlands, nederland, niederlande, benelux, amsterdam, rotterdam, utrecht, the hague, den haag, eindhoven, groningen, zwolle, gouda, delft',
    code: 'NL',
  },
  { id: 'norway', name: 'Norway', words: 'norway, norge, nordics, oslo, bergen, trondheim' },
  { id: 'poland', name: 'Poland', words: 'poland, polska, warsaw, warszawa, krakow, wroclaw, gdansk, poznan, lodz', code: 'PL' },
  { id: 'portugal', name: 'Portugal', words: 'portugal, lisbon, lisboa, porto, braga' },
  { id: 'romania', name: 'Romania', words: 'romania, bucharest, cluj, iasi, timisoara' },
  { id: 'serbia', name: 'Serbia', words: 'serbia, belgrade, novi sad' },
  { id: 'slovakia', name: 'Slovakia', words: 'slovakia, bratislava, kosice' },
  { id: 'slovenia', name: 'Slovenia', words: 'slovenia, ljubljana' },
  { id: 'spain', name: 'Spain', words: 'spain, espana, spanien, madrid, barcelona, valencia, malaga, sevilla, seville, bilbao', code: 'ES' },
  { id: 'sweden', name: 'Sweden', words: 'sweden, sverige, nordics, stockholm, gothenburg, goteborg, malmo, uppsala', code: 'SE' },
  { id: 'switzerland', name: 'Switzerland', words: 'switzerland, schweiz, suisse, dach, zurich, geneva, geneve, lausanne, basel, bern, zug', code: 'CH' },
  { id: 'ukraine', name: 'Ukraine', words: 'ukraine, kyiv, lviv' },
  {
    id: 'uk',
    name: 'United Kingdom',
    words: 'united kingdom, uk, england, scotland, wales, london, manchester, bristol, edinburgh, cambridge, oxford, birmingham, leeds, glasgow',
    code: 'UK',
  },
];
