import type { CityId } from '../cities'
import { untranslated, type Text } from '../i18n'

/** How people say hello in each city. */
export const HELLOS: Record<CityId, string> = { zurich: 'Grüezi', basel: 'Sali', bern: 'Grüessech' }

/** What two people say after they said hello. */
export const CONVERSATIONS: [Text, Text][] = [
  [
    ['How is your cat?', 'Wie geht es deiner Katze?'],
    ['She runs the house now', 'Sie führt jetzt den Haushalt'],
  ],
  [
    ['Are you coming on Friday?', 'Kommst du am Freitag?'],
    ['Only if there is cake', 'Nur, wenn es Kuchen gibt'],
  ],
  [
    ['You look rested!', 'Du siehst erholt aus!'],
    ['I missed my alarm', 'Ich habe verschlafen'],
  ],
  [
    ['Is that a new coat?', 'Ist der Mantel neu?'],
    ['It was my grandpa’s', 'Der war von meinem Opa'],
  ],
  [
    ['Did you hear the news?', 'Hast du die Neuigkeit gehört?'],
    ['Which one of the forty?', 'Welche der vierzig?'],
  ],
  [
    ['Still jogging?', 'Joggst du noch?'],
    ['Still talking about it', 'Redest du noch davon?'],
  ],
  [
    ['How was the vacation?', 'Wie waren die Ferien?'],
    ['Wet. But the soup was good', 'Nass. Aber die Suppe war gut'],
  ],
  [
    ['Coffee soon?', 'Bald mal Kaffee?'],
    ['Coffee now!', 'Jetzt Kaffee!'],
  ],
  [
    ['Have you eaten?', 'Hast du schon gegessen?'],
    ['Twice', 'Zweimal'],
  ],
  [
    ['I owe you five francs', 'Ich schulde dir fünf Franken'],
    ['With interest, please', 'Mit Zinsen, bitte'],
  ],
  [
    ['Your bike is blocking my door', 'Dein Velo blockiert meine Tür'],
    ['It likes your door', 'Es mag deine Tür'],
  ],
  [
    ['Did the kids sleep?', 'Haben die Kinder geschlafen?'],
    ['One of them did', 'Eines davon'],
  ],
  [
    ['I finally fixed the shelf', 'Das Regal ist endlich repariert'],
    ['Is it still a shelf?', 'Ist es noch ein Regal?'],
  ],
  [
    ['What a day!', 'Was für ein Tag!'],
    ['And it is not over yet', 'Und er ist noch nicht vorbei'],
  ],
  [
    ['Do you know the way?', 'Kennst du den Weg?'],
    ['I know several', 'Ich kenne mehrere'],
  ],
]

/** What two dogs say. */
export const DOG_CONVERSATION: [Text, Text] = [untranslated('Wuff!'), untranslated('Wuff wuff!')]
