import { memoizeShared } from './sharedCache.ts'

const LOOKUP_URL = 'https://itunes.apple.com/lookup'
const DAY_MS = 86_400_000
const TIMEOUT_MS = 10_000

/** Songs from many countries and times that people on the street listen to, by their number in the iTunes Store. */
const TRACK_IDS = [
  1443329871, // Patent Ochsner: W. Nuss vo Bümpliz
  80998655, // ZüriWest: I schänke dir mis Härz
  1600252747, // Mani Matter: Hemmige
  1268608342, // Polo Hofer & Die Schmetterband: Alperose
  1442491700, // Stephan Eicher: Déjeuner En Paix
  357721151, // Sophie Hunger: Le vent nous portera
  1440884819, // Faber: Wem du's heute kannst besorgen
  1445722483, // Yello: Oh Yeah
  1355613521, // Lo & Leduc: 079
  1824168123, // Hecht: Kawasaki
  1377081063, // Black Sea Dahu: In Case I Fall for You
  1730730673, // Nemo: The Code
  1170171247, // Zeal & Ardor: Devil Is Fine
  1440816837, // ABBA: Dancing Queen
  6781079522, // Queen: Don't Stop Me Now
  926949979, // David Bowie: Heroes
  594061856, // Fleetwood Mac: Dreams
  1675560578, // Kate Bush: Running Up That Hill
  124923201, // Talking Heads: This Must Be the Place
  1441164589, // The Beatles: Here Comes the Sun
  1469585983, // Nina Simone: Feeling Good
  578034458, // Aretha Franklin: Respect
  1440808985, // Stevie Wonder: Superstition
  989376634, // Bill Withers: Lovely Day
  1538081594, // Marvin Gaye: What's Going On
  268443097, // Miles Davis: So What
  1471583614, // Ella Fitzgerald: Summertime
  1625213809, // Bob Marley & The Wailers: Three Little Birds
  1442877127, // Toots & The Maytals: 54-46 Was My Number
  739004068, // Fela Kuti: Water No Get Enemy
  1472550501, // Miriam Makeba: Pata Pata
  1623677811, // Burna Boy: Last Last
  1165023301, // Tinariwen: Sastanàqqàm
  294836948, // Amadou & Mariam: Sabali
  1716598344, // Buena Vista Social Club: Chan Chan
  1445663595, // Celia Cruz: La Vida Es un Carnaval
  1386337708, // ROSALÍA: MALAMENTE
  1487073130, // Shakira: Hips Don't Lie
  464558434, // João Gilberto: Garota De Ipanema
  1443845526, // Jorge Ben Jor: Mas, Que Nada!
  1397955896, // Cesária Evora & Bonga: Sodade
  726380514, // Édith Piaf: Non, je ne regrette rien
  1444872841, // Stromae: Alors on danse
  1503710322, // Christine and the Queens: Tilted
  697240265, // Air: La femme d'argent
  696886431, // Daft Punk: Around the World
  693113326, // Kraftwerk: Das Modell
  1446013598, // Nena: 99 Luftballons
  291805245, // Peter Fox: Haus am See
  925818000, // Domenico Modugno: Nel Blu Dipinto Di Blu
  1558504599, // Måneskin: ZITTI E BUONI
  1775198614, // Adriano Celentano: Azzurro
  499332705, // Tarkan: Şımarık
  1355691877, // Altın Gün: Goca Dünya
  1438214618, // Fairouz: Nassam Alayna El Hawa
  1445277970, // A. R. Rahman & The Pussycat Dolls: Jai Ho!
  1653379095, // Nusrat Fateh Ali Khan: Mustt Mustt
  1591437487, // Mariya Takeuchi: Plastic Love
  1596532400, // BTS: Dynamite
  1440871886, // Kendrick Lamar: Alright
  1774799818, // OutKast: Hey Ya!
  1276760748, // Lauryn Hill: Doo Wop
  444480441, // A Tribe Called Quest: Can I Kick It?
  1035416862, // Beyoncé: Crazy in Love
  1450695739, // Billie Eilish: bad guy
  1551800727, // Dua Lipa: Levitating
  481628023, // Robyn: Dancing On My Own
  1726667877, // Björk: Hyperballad
  1097861842, // Radiohead: No Surprises
  1440783636, // Nirvana: Come As You Are
  663097965, // Arctic Monkeys: Do I Wanna Know?
  1571983951, // Metallica: Enter Sandman
  979938033, // Iron Maiden: The Trooper
  251002253, // Johnny Cash: Ring of Fire
  1062400330, // Dolly Parton: Jolene
  1767464033, // Khruangbin: Maria También
  1668862649, // Aphex Twin: Xtal
  594521563, // Glenn Gould: Goldberg Variations, BWV 988
  1398581234, // Yo-Yo Ma: Cello Suite No. 1 in G Major, BWV 1007: I. Prélude
  1452250401, // Martha Argerich: 24 Préludes, Op. 28: No. 6 in B Minor
  1775801115, // Maria Callas: Casta diva
  1440762319, // Ludovico Einaudi: Nuvole Bianche
  1775432333, // Max Richter: On the Nature of Daylight
]

type Track = {
  wrapperType: string
  trackName: string
  artistName: string
  previewUrl?: string
  trackViewUrl: string
}

/** Finds the previews of all songs with a single request. */
const lookUpTunes = memoizeShared('tunes', DAY_MS, async (ids: string) => {
  const response = await fetch(`${LOOKUP_URL}?country=CH&entity=song&id=${ids}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`HTTP ${response.status} for the songs`)
  const { results } = (await response.json()) as { results: Track[] }
  return results.flatMap(({ wrapperType, trackName, artistName, previewUrl, trackViewUrl }) =>
    wrapperType === 'track' && previewUrl
      ? [{ title: shortenTitle(trackName), artist: artistName, previewUrl, url: trackViewUrl }]
      : [],
  )
})

export function getTunes() {
  return lookUpTunes(TRACK_IDS.join())
}

/** Leaves out which version of a song it is. */
function shortenTitle(title: string) {
  return title.replace(/\s*[([][^)\]]*(version|remaster|recording|feat\.|remix|live|guitars|cap\.)[^)\]]*[)\]]/gi, '')
}
