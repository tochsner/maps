import type { Position } from '../city/geometry'
import type { Text } from '../i18n'

export type Story = {
  id: string
  /** Legends are handed down, history is documented. */
  kind: 'legend' | 'history'
  title: Text
  text: Text
  position: Position
  source: { name: Text; url: string }
}

export const STORIES: Story[] = [
  {
    id: 'felix-regula',
    kind: 'legend',
    title: ['The saints who carried their heads', 'Die Heiligen, die ihre Köpfe trugen'],
    text: [
      'Felix and his sister Regula were beheaded for their faith by the river. Then they stood up, took their heads in their hands and walked uphill to the place where they wanted to be buried. The Grossmünster stands there today.',
      'Felix und seine Schwester Regula wurden wegen ihres Glaubens am Fluss enthauptet. Da standen sie auf, nahmen ihre Köpfe in die Hände und gingen den Hügel hinauf bis zu dem Ort, an dem sie begraben werden wollten. Heute steht dort das Grossmünster.',
    ],
    position: [8.5432, 47.3696],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Felix_and_Regula' },
  },
  {
    id: 'charlemagne',
    kind: 'legend',
    title: ['The horse that stumbled', 'Das Pferd, das stolperte'],
    text: [
      'Charlemagne was out hunting when his horse stumbled, right above the forgotten graves of Felix and Regula. So the emperor had a church built on the spot. He still looks down from the southern tower.',
      'Karl der Grosse war auf der Jagd, als sein Pferd stolperte, genau über den vergessenen Gräbern von Felix und Regula. Also liess der Kaiser an dieser Stelle eine Kirche bauen. Noch heute schaut er vom Südturm herab.',
    ],
    position: [8.5441, 47.3701],
    source: { name: ['Swissinfo', 'Swissinfo'], url: 'https://www.swissinfo.ch/eng/culture/why-charlemagne-s-legacy-lives-on-in-zurich/37577796' },
  },
  {
    id: 'snake',
    kind: 'legend',
    title: ['The snake that rang for justice', 'Die Schlange, die nach Gerechtigkeit läutete'],
    text: [
      'Anyone who was wronged could ring a bell for the emperor. One day a snake pulled the rope: a toad was sitting on her eggs. Charlemagne ruled in her favor, and she thanked him with a magical gemstone.',
      'Wem Unrecht geschah, der konnte für den Kaiser eine Glocke läuten. Eines Tages zog eine Schlange am Seil: Eine Kröte sass auf ihren Eiern. Karl der Grosse gab der Schlange recht, und sie dankte ihm mit einem magischen Edelstein.',
    ],
    position: [8.5441, 47.3706],
    source: { name: ["Bechstein's book of legends", 'Bechsteins Deutsches Sagenbuch'], url: 'https://projekt-gutenberg.org/authors/ludwig-bechstein/books/deutsches-sagenbuch/chapter/125' },
  },
  {
    id: 'stag',
    kind: 'legend',
    title: ['The stag with glowing antlers', 'Der Hirsch mit dem leuchtenden Geweih'],
    text: [
      'A stag with shining antlers led the king’s daughters Hildegard and Bertha through the dark forest, down to a meadow by the Limmat. They took it as a sign to found their abbey here, the Fraumünster.',
      'Ein Hirsch mit leuchtendem Geweih führte die Königstöchter Hildegard und Bertha durch den dunklen Wald bis zu einer Wiese an der Limmat. Sie sahen darin ein Zeichen, hier ihre Abtei zu gründen, das Fraumünster.',
    ],
    position: [8.5413, 47.3696],
    source: { name: ['World History Encyclopedia', 'World History Encyclopedia'], url: 'https://www.worldhistory.org/Fraumunster' },
  },
  {
    id: 'lindenhof',
    kind: 'legend',
    title: ['The army of women', 'Das Heer der Frauen'],
    text: [
      'In 1292 the duke besieged a city with hardly any men left to defend it. So the women put on armor and lined up on the Lindenhof, led by Hedwig ab Burghalden. The duke saw a strong army and withdrew. A fountain remembers them.',
      '1292 belagerte der Herzog eine Stadt, in der kaum noch Männer waren, um sie zu verteidigen. Also zogen die Frauen Rüstungen an und stellten sich auf dem Lindenhof auf, angeführt von Hedwig ab Burghalden. Der Herzog sah ein starkes Heer und zog ab. Ein Brunnen erinnert an sie.',
    ],
    position: [8.5408, 47.373],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Lindenhof_hill' },
  },
  {
    id: 'platzspitz',
    kind: 'history',
    title: ['From national fair to Needle Park', 'Von der Landesausstellung zum Needle Park'],
    text: [
      'Switzerland held its first national exhibition here in 1883. A century later, the park was the largest open drug scene in the country, with up to 3,000 people a day. It was cleared in February 1992. Now it is a quiet place between two rivers again.',
      '1883 fand hier die erste Schweizerische Landesausstellung statt. Ein Jahrhundert später war der Park die grösste offene Drogenszene des Landes, mit bis zu 3000 Menschen am Tag. Im Februar 1992 wurde er geräumt. Heute ist er wieder ein ruhiger Ort zwischen zwei Flüssen.',
    ],
    position: [8.5397, 47.3809],
    source: { name: ['Swissinfo', 'Swissinfo'], url: 'https://www.swissinfo.ch/eng/aging-society/the-needle-park-_25-years-on-the-end-of-zurich-s-open-drugs-scene/42934308' },
  },
  {
    id: 'dada',
    kind: 'history',
    title: ['The birthplace of Dada', 'Der Geburtsort von Dada'],
    text: [
      'While war raged around Switzerland, Hugo Ball and Emmy Hennings opened the Cabaret Voltaire in a back room in February 1916. Costumes, noise and poems without words: Dada was born. It closed after a few months, but its nonsense went around the world.',
      'Während rund um die Schweiz der Krieg tobte, eröffneten Hugo Ball und Emmy Hennings im Februar 1916 in einem Hinterzimmer das Cabaret Voltaire. Kostüme, Lärm und Gedichte ohne Worte: Dada war geboren. Nach wenigen Monaten war Schluss, aber der Unsinn ging um die Welt.',
    ],
    position: [8.5441, 47.3717],
    source: { name: ['Zürich Tourism', 'Zürich Tourismus'], url: 'https://www.zuerich.com/en/visit/attractions/spiegelgasse' },
  },
  {
    id: 'lenin',
    kind: 'history',
    title: ['Lenin, the neighbor', 'Lenin, der Nachbar'],
    text: [
      'A few doors up from the Dadaists, Lenin rented a room with his wife Nadezhda Krupskaya for about a year. In 1917 he left for the revolution in Russia. Whether he ever visited the cabaret is still a mystery.',
      'Ein paar Türen oberhalb der Dadaisten mietete Lenin mit seiner Frau Nadeschda Krupskaja für rund ein Jahr ein Zimmer. 1917 reiste er zur Revolution nach Russland ab. Ob er das Cabaret je besuchte, ist bis heute ein Rätsel.',
    ],
    position: [8.5451, 47.3719],
    source: { name: ['Zürich Tourism', 'Zürich Tourismus'], url: 'https://www.zuerich.com/en/visit/lenin' },
  },
  {
    id: 'paradeplatz',
    kind: 'history',
    title: ['Banks on the pig market', 'Banken auf dem Schweinemarkt'],
    text: [
      'The square of the big banks was once the Säumärt, the pig market. In the 17th century, animals changed hands here. Today it is money.',
      'Der Platz der Grossbanken war einst der Säumärt, der Schweinemarkt. Im 17. Jahrhundert wechselten hier Tiere den Besitzer. Heute ist es Geld.',
    ],
    position: [8.5388, 47.3697],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Paradeplatz' },
  },
  {
    id: 'spanisch-broetli',
    kind: 'history',
    title: ['A railway named after a pastry', 'Eine Eisenbahn, benannt nach einem Gebäck'],
    text: [
      'The first railway line in Switzerland opened in August 1847, from here to Baden. It is said that rich families sent their servants on the train for fresh Spanisch Brötli, a pastry from Baden. That gave the railway its nickname.',
      'Die erste Bahnlinie der Schweiz wurde im August 1847 eröffnet, von hier nach Baden. Man sagt, reiche Familien hätten ihre Bediensteten mit dem Zug nach frischen Spanisch Brötli geschickt, einem Gebäck aus Baden. So kam die Bahn zu ihrem Spitznamen.',
    ],
    position: [8.5396, 47.3782],
    source: { name: ['Swiss Radio and Television', 'Schweizer Radio und Fernsehen'], url: 'https://www.srf.ch/kultur/gesellschaft-religion/die-spanisch-broetli-bahn-brachte-die-schweiz-in-fahrt' },
  },
  {
    id: 'basilisk',
    kind: 'legend',
    title: ['The basilisk in the spring', 'Der Basilisk in der Quelle'],
    text: [
      'Part rooster, part snake, with a look that kills: a basilisk is said to have lived in a cave below this lane. Only a mirror helped against it. Today it guards the fountains of the city, and it spits nothing but water.',
      'Halb Hahn, halb Schlange, mit einem Blick, der tötet: In einer Höhle unter dieser Gasse soll ein Basilisk gelebt haben. Nur ein Spiegel half gegen ihn. Heute bewacht er die Brunnen der Stadt und speit nichts als Wasser.',
    ],
    position: [7.5881, 47.5563],
    source: { name: ['Swiss Spectator', 'Swiss Spectator'], url: 'https://www.swiss-spectator.ch/basel-der-basilisk-seine-legende-und-die-wettsteinbruecke/' },
  },
  {
    id: 'laellekoenig',
    kind: 'history',
    title: ['The king who sticks out his tongue', 'Der König, der die Zunge herausstreckt'],
    text: [
      'A copper head on the gate at the bridge once rolled its eyes and showed its tongue to everyone who came across the Rhine. The gate was torn down in 1839, but a copy of the Lällekönig is still being rude nearby.',
      'Ein Kupferkopf am Tor bei der Brücke rollte einst die Augen und zeigte allen die Zunge, die über den Rhein kamen. Das Tor wurde 1839 abgerissen, aber eine Kopie des Lällekönigs ist in der Nähe noch immer unhöflich.',
    ],
    position: [7.5882, 47.5599],
    source: { name: ['Alpen-Guide', 'Alpen-Guide'], url: 'https://www.alpen-guide.de/reisefuehrer/poi/laellekoenig-basel' },
  },
  {
    id: 'basel-time',
    kind: 'history',
    title: ['One hour ahead of the world', 'Der Welt eine Stunde voraus'],
    text: [
      'For about four hundred years, the clocks of Basel ran one hour ahead of everyone else’s. Attempts to change that failed, until the revolution of 1798 put an end to Basel time.',
      'Rund vierhundert Jahre lang gingen die Uhren in Basel gegenüber allen anderen eine Stunde vor. Versuche, das zu ändern, scheiterten, bis die Revolution von 1798 der Basler Zeit ein Ende machte.',
    ],
    position: [7.5886, 47.5581],
    source: { name: ['Historical Museum Basel', 'Historisches Museum Basel'], url: 'https://www.hmb.ch/en/museums/eguides/a/e/basel-clock-and-revolutionary-time' },
  },
  {
    id: 'earthquake',
    kind: 'history',
    title: ['The great earthquake', 'Das grosse Erdbeben'],
    text: [
      'On 18 October 1356, a strong earthquake destroyed much of Basel. Towers of the Minster collapsed, and the two that stand today were only finished in 1428 and 1500.',
      'Am 18. Oktober 1356 zerstörte ein starkes Erdbeben grosse Teile von Basel. Türme des Münsters stürzten ein, und die beiden, die heute stehen, wurden erst 1428 und 1500 fertig.',
    ],
    position: [7.5925, 47.5565],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Basel_Minster' },
  },
  {
    id: 'mittlere-bruecke',
    kind: 'history',
    title: ['Eight centuries across the Rhine', 'Acht Jahrhunderte über den Rhein'],
    text: [
      'A bridge has crossed the Rhine here since about 1226. When the way over the Gotthard became important, traders from far away used it. The bridge of today is from 1905, because the old one could not carry trams.',
      'Seit etwa 1226 führt hier eine Brücke über den Rhein. Als der Weg über den Gotthard wichtig wurde, benutzten sie Händler von weit her. Die heutige Brücke ist von 1905, weil die alte keine Trams tragen konnte.',
    ],
    position: [7.5897, 47.5602],
    source: { name: ['Basel Tourism', 'Basel Tourismus'], url: 'https://www.basel.com/en/attractions/mittlere-bruecke-b37cf289fc' },
  },
  {
    id: 'bicycle-day',
    kind: 'history',
    title: ['The strangest bicycle ride', 'Die seltsamste Velofahrt'],
    text: [
      'On 19 April 1943, the chemist Albert Hofmann tested a substance on himself in the Sandoz laboratories: LSD. He felt odd and cycled home, as cars were restricted during the war. Fans still celebrate it as Bicycle Day.',
      'Am 19. April 1943 testete der Chemiker Albert Hofmann in den Labors von Sandoz eine Substanz an sich selbst: LSD. Ihm wurde sonderbar, und er fuhr mit dem Velo nach Hause, denn Autos waren im Krieg eingeschränkt. Fans feiern den Tag noch heute als Bicycle Day.',
    ],
    position: [7.5793, 47.5738],
    source: { name: ['Swissinfo', 'Swissinfo'], url: 'https://www.swissinfo.ch/eng/75-years-ago_the-first-trip-down-lsd-lane/44050456' },
  },
  {
    id: 'bern-bear',
    kind: 'legend',
    title: ['How Bern got its name', 'Wie Bern zu seinem Namen kam'],
    text: [
      'Duke Berchtold wanted to name his new city after the first animal he caught on a hunt. It was a bear. Bears have been the emblem of Bern ever since, and some still live just across the bridge.',
      'Herzog Berchtold wollte seine neue Stadt nach dem ersten Tier benennen, das er auf der Jagd erlegte. Es war ein Bär. Seither ist der Bär das Wappentier von Bern, und einige leben gleich auf der anderen Seite der Brücke.',
    ],
    position: [7.4574, 46.9488],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Old_City_(Bern)' },
  },
  {
    id: 'kindlifresser',
    kind: 'legend',
    title: ['The ogre who eats children', 'Der Oger, der Kinder frisst'],
    text: [
      'Since the 16th century, an ogre on this fountain has been stuffing a child into his mouth, with more waiting in his bag. Nobody knows for sure who he is or what he was meant to say.',
      'Seit dem 16. Jahrhundert stopft sich ein Oger auf diesem Brunnen ein Kind in den Mund, und in seinem Sack warten weitere. Niemand weiss sicher, wer er ist und was er sagen sollte.',
    ],
    position: [7.4475, 46.9485],
    source: { name: ['Swiss Radio and Television', 'Schweizer Radio und Fernsehen'], url: 'https://www.srf.ch/news/schweiz/neue-erklaertafel-wer-ist-der-kindlifresser-auf-dem-beruehmten-brunnen-in-bern' },
  },
  {
    id: 'ghost-house',
    kind: 'legend',
    title: ['The haunted house', 'Das Spukhaus'],
    text: [
      'Number 54 has long been known as the Gespensterhaus, the house of ghosts. The spooks were said to make it impossible to live there. That did not stop the state from looking for brave tenants.',
      'Die Nummer 54 ist seit Langem als Gespensterhaus bekannt. Der Spuk soll es unmöglich gemacht haben, dort zu wohnen. Das hielt den Bund nicht davon ab, mutige Mieter zu suchen.',
    ],
    position: [7.4528, 46.9476],
    source: { name: ['Blick', 'Blick'], url: 'https://www.blick.ch/politik/bund-sucht-mutige-mieter-bund-sucht-mutige-mieter-fuer-geisterhaus-id19913176.html' },
  },
  {
    id: 'einstein',
    kind: 'history',
    title: ['The flat where time became relative', 'Die Wohnung, in der die Zeit relativ wurde'],
    text: [
      'Albert Einstein lived here on the second floor with his wife Mileva Marić and their son from 1903 to 1905. In his miracle year of 1905, he completed the special theory of relativity in this flat.',
      'Albert Einstein lebte hier von 1903 bis 1905 im zweiten Stock mit seiner Frau Mileva Marić und ihrem Sohn. In seinem Wunderjahr 1905 vollendete er in dieser Wohnung die spezielle Relativitätstheorie.',
    ],
    position: [7.4498, 46.9479],
    source: { name: ['American Physical Society', 'American Physical Society'], url: 'https://aps.org/funding-recognition/historic-sites/einsteinhaus' },
  },
  {
    id: 'bern-fire',
    kind: 'history',
    title: ['The city that burned down', 'Die Stadt, die abbrannte'],
    text: [
      'In 1405, a fire destroyed most of Bern, including this tower. It had been the western gate of the first city, and was built up again as the clock tower that everyone knows.',
      '1405 zerstörte ein Brand den grössten Teil von Bern, auch diesen Turm. Er war das Westtor der ersten Stadt gewesen und wurde als der Uhrturm wieder aufgebaut, den alle kennen.',
    ],
    position: [7.4479, 46.948],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Zytglogge' },
  },
]
