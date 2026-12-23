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
  {
    id: 'sausages',
    kind: 'history',
    title: ['The sausages that split the church', 'Die Würste, die die Kirche spalteten'],
    text: [
      'During Lent in 1522, the printer Christoph Froschauer served smoked sausage to his tired workers, with the priest Zwingli at the table. Zwingli himself did not eat, but he defended the meal from the pulpit of the Grossmünster. It was a first step of the Reformation in Zurich.',
      'In der Fastenzeit 1522 tischte der Drucker Christoph Froschauer seinen müden Arbeitern Rauchwurst auf, und der Pfarrer Zwingli sass dabei. Zwingli ass selbst nicht mit, verteidigte das Essen aber von der Kanzel des Grossmünsters. Es war ein erster Schritt der Reformation in Zürich.',
    ],
    position: [8.5447, 47.3706],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Affair_of_the_Sausages' },
  },
  {
    id: 'abbess',
    kind: 'history',
    title: ['The abbess who gave a city away', 'Die Äbtissin, die eine Stadt übergab'],
    text: [
      'Katharina von Zimmern became abbess here at 18 and was, at least on paper, the mistress of Zurich. In December 1524 she handed her abbey over to the city. Two of her carved rooms can still be seen in the National Museum.',
      'Katharina von Zimmern wurde hier mit 18 Jahren Äbtissin und war, zumindest auf dem Papier, die Stadtherrin von Zürich. Im Dezember 1524 übergab sie ihre Abtei der Stadt. Zwei ihrer geschnitzten Zimmer sind heute im Landesmuseum zu sehen.',
    ],
    position: [8.5409, 47.3692],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Katharina_von_Zimmern' },
  },
  {
    id: 'wasserkirche',
    kind: 'history',
    title: ['A church on an island', 'Eine Kirche auf einer Insel'],
    text: [
      'The Wasserkirche, the water church, once stood on a small island in the Limmat. In 1634 it became the first public library of Zurich. It only lost its water in 1839, when the Limmatquai was built.',
      'Die Wasserkirche stand einst auf einer kleinen Insel in der Limmat. 1634 wurde sie zur ersten öffentlichen Bibliothek von Zürich. Ihr Wasser verlor sie erst 1839, als der Limmatquai gebaut wurde.',
    ],
    position: [8.5433, 47.3691],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Wasserkirche' },
  },
  {
    id: 'suslova',
    kind: 'history',
    title: ['The doctor from Russia', 'Die Ärztin aus Russland'],
    text: [
      'Nadezhda Suslova first only listened in on medical lectures at the University of Zurich. When women were allowed to enroll, she did. In 1867 she defended her work in front of a large audience and became the first Russian woman with a doctorate in medicine.',
      'Nadeschda Suslowa durfte bei den Medizinvorlesungen an der Universität Zürich zuerst nur zuhören. Als sich Frauen einschreiben konnten, tat sie es. 1867 verteidigte sie ihre Arbeit vor grossem Publikum und wurde die erste Russin mit einem Doktortitel in Medizin.',
    ],
    position: [8.5484, 47.3745],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Nadezhda_Suslova' },
  },
  {
    id: 'globus',
    kind: 'history',
    title: ['The summer of 1968', 'Der Sommer 1968'],
    text: [
      'Young people wanted an empty department store building here as a youth center of their own. On 29 June 1968 the protest ended in a street battle with the police. The Globus riot became the key moment of 1968 in Switzerland.',
      'Junge Leute wollten hier im leeren Provisorium eines Warenhauses ein eigenes Jugendzentrum. Am 29. Juni 1968 endete der Protest in einer Strassenschlacht mit der Polizei. Der Globuskrawall wurde zum Schlüsselmoment der 68er-Bewegung in der Schweiz.',
    ],
    position: [8.5422, 47.3767],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://de.wikipedia.org/wiki/Globuskrawall' },
  },
  {
    id: 'opera-riots',
    kind: 'history',
    title: ['Riots at the opera', 'Krawall vor der Oper'],
    text: [
      'In May 1980 the city approved 60 million francs to renovate the opera, while young people had been asking for a place of their own for years. The protest at the opera house turned into riots that spread to other Swiss cities.',
      'Im Mai 1980 bewilligte die Stadt 60 Millionen Franken für die Renovation der Oper, während die Jugend seit Jahren auf eigene Räume wartete. Aus dem Protest vor dem Opernhaus wurden Krawalle, die auf andere Schweizer Städte übergriffen.',
    ],
    position: [8.5464, 47.3656],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://de.wikipedia.org/wiki/Jugendunruhen_in_der_Schweiz' },
  },
  {
    id: 'rote-fabrik',
    kind: 'history',
    title: ['From silk to concerts', 'Von der Seide zum Konzert'],
    text: [
      'This red brick factory was built for a silk company in 1892. In 1973 a petition was started to save it and turn it into a cultural center. Today it is full of concerts, theater and studios.',
      'Diese rote Backsteinfabrik wurde 1892 für eine Seidenfirma gebaut. 1973 wurde eine Volksinitiative gestartet, um sie zu erhalten und in ein Kulturzentrum zu verwandeln. Heute ist sie voller Konzerte, Theater und Ateliers.',
    ],
    position: [8.5367, 47.3433],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://de.wikipedia.org/wiki/Rote_Fabrik' },
  },
  {
    id: 'letten',
    kind: 'history',
    title: ['The station without trains', 'Der Bahnhof ohne Züge'],
    text: [
      'Trains stopped at Letten from 1894 until May 1989. After the Platzspitz was cleared in 1992, the drug scene moved onto the empty tracks for about three years. Today people come here to swim in the river.',
      'Von 1894 bis Mai 1989 hielten am Letten Züge. Nach der Räumung des Platzspitz zog die Drogenszene 1992 für rund drei Jahre auf die leeren Gleise. Heute kommt man hierher, um im Fluss zu baden.',
    ],
    position: [8.5333, 47.3872],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://de.wikipedia.org/wiki/Bahnhof_Zürich_Letten' },
  },
  {
    id: 'quays',
    kind: 'history',
    title: ['A shore made by hand', 'Ein Ufer von Menschenhand'],
    text: [
      'You are standing on what used to be lake. Between 1881 and 1887, the engineer Arnold Bürkli had more than 21 hectares of land filled up for quays, squares and parks. This square is named after him.',
      'Hier war früher See. Zwischen 1881 und 1887 liess der Ingenieur Arnold Bürkli mehr als 21 Hektar Land für Quais, Plätze und Parks aufschütten. Der Platz trägt seinen Namen.',
    ],
    position: [8.5414, 47.3663],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://de.wikipedia.org/wiki/Quaianlagen_(Zürich)' },
  },
  {
    id: 'cats',
    kind: 'history',
    title: ['Cannons called cats', 'Kanonen namens Katzen'],
    text: [
      'This garden sits on a bastion of the old city wall. The cannons up here were known as cats, and the place is still called “zur Katz”. In 1837 the plants of the university moved in.',
      'Dieser Garten liegt auf einem Bollwerk der alten Stadtbefestigung. Die Geschütze hier oben nannte man Katzen, und der Ort heisst noch immer «zur Katz». 1837 zogen die Pflanzen der Universität ein.',
    ],
    position: [8.5337, 47.3712],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://de.wikipedia.org/wiki/Alter_Botanischer_Garten_Zürich' },
  },
  {
    id: 'joyce',
    kind: 'history',
    title: ['The last chapter of James Joyce', 'Das letzte Kapitel von James Joyce'],
    text: [
      'The author of “Ulysses” knew Zurich well and fled back here from the war. He died in January 1941 after an operation, at the age of 58, and lies in the Fluntern cemetery.',
      'Der Autor von «Ulysses» kannte Zürich gut und flüchtete vor dem Krieg hierher zurück. Er starb im Januar 1941 nach einer Operation, mit 58 Jahren, und liegt auf dem Friedhof Fluntern.',
    ],
    position: [8.5709, 47.383],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/James_Joyce' },
  },
  {
    id: 'pope',
    kind: 'history',
    title: ['The pope elected in Basel', 'Der Papst, der in Basel gewählt wurde'],
    text: [
      'The Council of Basel had fallen out with the pope in Rome. So in November 1439 it held a conclave of its own, in the house that stood here, and elected a duke: Amadeus of Savoy became Pope Felix V. He was crowned on the Münsterplatz.',
      'Das Konzil von Basel hatte sich mit dem Papst in Rom überworfen. Also hielt es im November 1439 im Haus, das hier stand, sein eigenes Konklave ab und wählte einen Herzog: Amadeus von Savoyen wurde Papst Felix V. Gekrönt wurde er auf dem Münsterplatz.',
    ],
    position: [7.5903, 47.5567],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://de.wikipedia.org/wiki/Haus_zur_Mücke' },
  },
  {
    id: 'joris',
    kind: 'history',
    title: ['Condemned after death', 'Verurteilt nach dem Tod'],
    text: [
      'A wealthy refugee called Johann van Brugge lived in Basel for years and was buried in this church. Then it came out that he was David Joris, a wanted heretic. In May 1559 the city dug him up and burned him.',
      'Ein wohlhabender Flüchtling namens Johann van Brugge lebte jahrelang in Basel und wurde in dieser Kirche begraben. Dann kam heraus, dass er David Joris war, ein gesuchter Ketzer. Im Mai 1559 grub ihn die Stadt aus und verbrannte ihn.',
    ],
    position: [7.5879, 47.555],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/David_Joris' },
  },
  {
    id: 'first-museum',
    kind: 'history',
    title: ['Art for everyone', 'Kunst für alle'],
    text: [
      'In 1661 Basel bought the Amerbach collection with its works by Hans Holbein, so that it would stay in the city. Ten years later, the city decided to open it to the public. It is considered the first public art collection owned by a city.',
      '1661 kaufte Basel das Amerbach-Kabinett mit seinen Werken von Hans Holbein, damit es in der Stadt blieb. Zehn Jahre später beschloss die Stadt, es der Öffentlichkeit zugänglich zu machen. Es gilt als erste öffentliche Kunstsammlung im Besitz einer Stadt.',
    ],
    position: [7.5942, 47.5542],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Kunstmuseum_Basel' },
  },
  {
    id: 'paper-mill',
    kind: 'history',
    title: ['Paper from the canal', 'Papier vom Kanal'],
    text: [
      'The canal beside this mill was converted for making paper as early as 1453. Basel became a city of printers and books. In the museum you can still scoop a sheet of paper yourself.',
      'Der Kanal neben dieser Mühle wurde schon 1453 für die Papierherstellung umgebaut. Basel wurde eine Stadt der Drucker und Bücher. Im Museum kann man noch heute selbst ein Blatt Papier schöpfen.',
    ],
    position: [7.6036, 47.5549],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://de.wikipedia.org/wiki/Basler_Papiermühle' },
  },
  {
    id: 'miracle-of-bern',
    kind: 'history',
    title: ['The Miracle of Bern', 'Das Wunder von Bern'],
    text: [
      'On 4 July 1954, West Germany played the World Cup final here against Hungary, the big favorite, and won 3–2. In Germany it is still called the Miracle of Bern.',
      'Am 4. Juli 1954 spielte Deutschland hier den WM-Final gegen das hoch favorisierte Ungarn und gewann 3:2. Man nennt es noch heute das Wunder von Bern.',
    ],
    position: [7.4649, 46.9631],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/1954_FIFA_World_Cup_final' },
  },
  {
    id: 'post-union',
    kind: 'history',
    title: ['How letters learned to travel', 'Wie Briefe reisen lernten'],
    text: [
      'Sending a letter abroad used to need a treaty between each pair of countries. On 9 October 1874, delegates in Bern signed one for all of them. The Universal Postal Union still has its seat in the city, and this monument celebrates it.',
      'Für Briefe ins Ausland brauchte es früher Verträge zwischen einzelnen Ländern. Am 9. Oktober 1874 wurde in Bern einer für alle unterschrieben. Der Weltpostverein hat seinen Sitz noch heute in der Stadt, und dieses Denkmal feiert ihn.',
    ],
    position: [7.4403, 46.9459],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Universal_Postal_Union' },
  },
  {
    id: 'tumarkin',
    kind: 'history',
    title: ['The professor who came first', 'Die Professorin, die die Erste war'],
    text: [
      'Anna Tumarkin taught philosophy at the University of Bern. She was the first woman in Europe who was allowed to examine doctoral candidates, and the first to sit in the senate of a university.',
      'Anna Tumarkin lehrte an der Universität Bern Philosophie. Sie war die erste Frau in Europa, die Doktoranden prüfen durfte, und die erste im Senat einer Universität.',
    ],
    position: [7.4386, 46.9504],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Anna_Tumarkin' },
  },
  {
    id: 'minster-tower',
    kind: 'history',
    title: ['The tower that took 472 years', 'Der Turm, der 472 Jahre brauchte'],
    text: [
      'The first stone of the Bern Minster was laid in 1421. The tower was only finished in 1893. At just over 100 meters, it makes this the tallest cathedral in Switzerland.',
      'Der Bau des Berner Münsters begann 1421. Der Turm wurde erst 1893 fertig. Mit gut 100 Metern macht er es zur höchsten Kirche dieser Art in der Schweiz.',
    ],
    position: [7.4513, 46.9471],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://en.wikipedia.org/wiki/Bern_Minster' },
  },
  {
    id: 'jetzer',
    kind: 'history',
    title: ['The monk who saw the Virgin', 'Der Mönch, der Maria sah'],
    text: [
      'In this monastery, the tailor Johann Jetzer claimed that ghosts and even the Virgin Mary appeared to him at night. It ended badly: four Dominicans were blamed, tortured and burned at the stake in May 1509.',
      'Der Schneider Johann Jetzer behauptete in diesem Kloster, nachts erschienen ihm Geister und sogar die Jungfrau Maria. Es endete schlimm: Vier Dominikaner wurden beschuldigt, gefoltert und im Mai 1509 auf dem Scheiterhaufen verbrannt.',
    ],
    position: [7.4464, 46.949],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://de.wikipedia.org/wiki/Johann_Jetzer' },
  },
  {
    id: 'prison-tower',
    kind: 'history',
    title: ['Prisoners above the street', 'Gefangene über der Strasse'],
    text: [
      'This tower from 1644 was a gate, a lookout and a prison. The last seventy or so prisoners only moved out in 1897.',
      'Dieser Turm von 1644 war Tor, Hochwacht und Gefängnis. Erst 1897 zogen die letzten rund siebzig Gefangenen aus.',
    ],
    position: [7.4439, 46.9482],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://de.wikipedia.org/wiki/Käfigturm' },
  },
  {
    id: 'fountains',
    kind: 'history',
    title: ['Twenty-six fountains', 'Sechsundzwanzig Fontänen'],
    text: [
      'Each of the 26 jets of water in front of the parliament stands for one canton. The square was redesigned and opened in 2004. In summer it belongs to the children.',
      'Jede der 26 Wasserfontänen vor dem Bundeshaus steht für einen Kanton. Der umgestaltete Platz wurde 2004 eröffnet. Im Sommer gehört er den Kindern.',
    ],
    position: [7.4442, 46.9471],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://de.wikipedia.org/wiki/Bundesplatz_(Bern)' },
  },
  {
    id: 'matte',
    kind: 'history',
    title: ['The secret language by the river', 'Die Geheimsprache am Fluss'],
    text: [
      'Down here by the Aare, people had their own dialect and even a secret language, Mattenenglisch. In it, its own name is “Itteme-Inglische”. Strangers did not understand a word.',
      'Hier unten an der Aare hatten die Leute ihren eigenen Dialekt und sogar eine Geheimsprache, das Mattenenglisch. Darin heisst sie selbst «Itteme-Inglische». Fremde verstanden kein Wort.',
    ],
    position: [7.4553, 46.9468],
    source: { name: ['Wikipedia', 'Wikipedia'], url: 'https://de.wikipedia.org/wiki/Mattenenglisch' },
  },
]
