import { t } from '../i18n'

// in the dative, as they follow "aus"
const GERMAN: Record<string, string> = {
  Afghanistan: 'Afghanistan',
  Algeria: 'Algerien',
  Argentina: 'Argentinien',
  Australia: 'Australien',
  Austria: 'Österreich',
  Brazil: 'Brasilien',
  Bulgaria: 'Bulgarien',
  Chile: 'Chile',
  China: 'China',
  Croatia: 'Kroatien',
  Czechia: 'Tschechien',
  Denmark: 'Dänemark',
  Eritrea: 'Eritrea',
  France: 'Frankreich',
  Germany: 'Deutschland',
  Ghana: 'Ghana',
  Hungary: 'Ungarn',
  India: 'Indien',
  Iran: 'dem Iran',
  Israel: 'Israel',
  Italy: 'Italien',
  'Ivory Coast': 'der Elfenbeinküste',
  Japan: 'Japan',
  Kenya: 'Kenia',
  Kosovo: 'dem Kosovo',
  Lebanon: 'dem Libanon',
  Netherlands: 'den Niederlanden',
  Nigeria: 'Nigeria',
  'North Macedonia': 'Nordmazedonien',
  Norway: 'Norwegen',
  Oman: 'dem Oman',
  Poland: 'Polen',
  Portugal: 'Portugal',
  Romania: 'Rumänien',
  Senegal: 'dem Senegal',
  Serbia: 'Serbien',
  Somalia: 'Somalia',
  'South Africa': 'Südafrika',
  'South Korea': 'Südkorea',
  Spain: 'Spanien',
  Sudan: 'dem Sudan',
  Sweden: 'Schweden',
  Switzerland: 'der Schweiz',
  Syria: 'Syrien',
  Tibet: 'Tibet',
  Turkey: 'der Türkei',
  Ukraine: 'der Ukraine',
  'United Arab Emirates': 'den Vereinigten Arabischen Emiraten',
  'United Kingdom': 'Grossbritannien',
  'United States': 'den USA',
}

// these need an article in English
const WITH_ARTICLE = ['Netherlands', 'Ivory Coast', 'United Arab Emirates', 'United Kingdom', 'United States']

export function describeOrigin(country: string) {
  return t(`From ${WITH_ARTICLE.includes(country) ? 'the ' : ''}${country}`, `Aus ${GERMAN[country] ?? country}`)
}
