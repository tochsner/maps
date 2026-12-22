import type { Text } from '../i18n'

/** The weather as far as people care about it. */
export type Conditions = { temperature: number; isRaining: boolean; isSnowing: boolean; isNight: boolean }

export const COLD_DEGREES = 8
export const WARM_DEGREES = 22

const RAIN_THOUGHTS: Text[] = [
  ['Not my hair!', 'Meine Frisur!'],
  ['Puddle!', 'Pfütze!'],
  ['I knew it would rain', 'Ich wusste, dass es regnet'],
  ['Is this umbrella mine?', 'Ist das mein Schirm?'],
  ['Run!', 'Renn!'],
]
const SNOW_THOUGHTS: Text[] = [
  ['Snowball, anyone?', 'Schneeballschlacht?'],
  ['It is so quiet', 'Es ist so still'],
  ['My nose is frozen', 'Meine Nase ist gefroren'],
  ['Where is my sled?', 'Wo ist mein Schlitten?'],
]
const COLD_THOUGHTS: Text[] = [
  ['I need a hot chocolate', 'Ich brauche eine heisse Schoggi'],
  ['Two scarves next time', 'Nächstes Mal zwei Schals'],
  ['I can see my breath', 'Ich sehe meinen Atem'],
  ['Mulled wine?', 'Glühwein?'],
]
const WARM_THOUGHTS: Text[] = [
  ['It is melting!', 'Es schmilzt!'],
  ['To the lake!', 'Ab an den See!'],
  ['One more scoop', 'Noch eine Kugel'],
  ['I forgot the sunscreen', 'Ich habe die Sonnencreme vergessen'],
]

/** Returns what people think about the weather, which is nothing if there is nothing to complain about. */
export function getWeatherThoughts({ temperature, isRaining, isSnowing }: Conditions) {
  if (isSnowing) return SNOW_THOUGHTS
  if (isRaining) return RAIN_THOUGHTS
  if (temperature < COLD_DEGREES) return COLD_THOUGHTS
  if (temperature >= WARM_DEGREES) return WARM_THOUGHTS
  return []
}
