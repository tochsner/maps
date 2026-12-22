type CinemaLocation = { name: string; longitude: number; latitude: number }

/** Cinemas by city, both named as in the program of search.ch. */
export const CINEMAS: Record<string, CinemaLocation[]> = {
  Zuerich: [
    { name: 'Riffraff', longitude: 8.52935, latitude: 47.38263 },
    { name: 'Arthouse Movie', longitude: 8.54346, latitude: 47.37077 },
    { name: 'blue Cinema Capitol', longitude: 8.54418, latitude: 47.37783 },
    { name: 'Houdini', longitude: 8.52049, latitude: 47.37453 },
    { name: 'blue Cinema Corso', longitude: 8.54663, latitude: 47.36637 },
    { name: 'Filmpodium', longitude: 8.53694, latitude: 47.37149 },
    { name: 'Arena Cinemas', longitude: 8.52265, latitude: 47.35847 },
    { name: 'blue Cinema Abaton', longitude: 8.52145, latitude: 47.38921 },
    { name: 'KINOKONI', longitude: 8.52914, latitude: 47.38 },
    { name: 'Arthouse Piccadilly', longitude: 8.54898, latitude: 47.36594 },
    { name: 'blue Cinema Metropol', longitude: 8.53067, latitude: 47.37378 },
    { name: 'Arthouse Le Paris', longitude: 8.54752, latitude: 47.36636 },
    { name: 'Xenix', longitude: 8.52581, latitude: 47.37551 },
  ],
  Basel: [
    { name: 'Arena Cinemas', longitude: 7.59558, latitude: 47.57943 },
    { name: 'kult.kino atelier', longitude: 7.59027, latitude: 47.55319 },
    { name: 'kinopalast', longitude: 7.59244, latitude: 47.59016 },
    { name: 'Sputnik', longitude: 7.73181, latitude: 47.4843 },
    { name: 'Cinemont', longitude: 7.35781, latitude: 47.36049 },
    { name: 'kult.kino camera', longitude: 7.59408, latitude: 47.56102 },
    { name: 'KinoKoni', longitude: 7.58826, latitude: 47.55257 },
    { name: 'Palace', longitude: 7.81049, latitude: 47.4627 },
  ],
  Bern: [
    { name: 'Pathé Westside', longitude: 7.37437, latitude: 46.9444 },
    { name: 'CineMovie', longitude: 7.43534, latitude: 46.94687 },
    { name: 'Rex', longitude: 7.43921, latitude: 46.94661 },
    { name: 'CineABC', longitude: 7.4528, latitude: 46.95696 },
    { name: 'CineCamera', longitude: 7.43491, latitude: 46.94659 },
    { name: 'CineClub', longitude: 7.43511, latitude: 46.94713 },
    { name: 'CineBubenberg', longitude: 7.437, latitude: 46.94735 },
    { name: 'Kellerkino', longitude: 7.45085, latitude: 46.94809 },
  ],
}
