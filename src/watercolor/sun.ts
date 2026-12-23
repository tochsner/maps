const RADIANS = Math.PI / 180

/**
 * Returns the unit vector from the center of the earth to the sun.
 * The x axis points to 0°N 0°E, the y axis to 0°N 90°E and the z axis to the north pole.
 * Follows the low-precision formulas of the Astronomical Almanac, which are accurate to about 0.01°.
 */
export function getSunDirection(time: number): [number, number, number] {
  const days = time / 86_400_000 - 10_957.5
  const anomaly = (357.529 + 0.98560028 * days) * RADIANS
  const meanLongitude = 280.459 + 0.98564736 * days
  const longitude = (meanLongitude + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RADIANS
  const obliquity = 23.439 * RADIANS

  const declination = Math.asin(Math.sin(obliquity) * Math.sin(longitude))
  const rightAscension = Math.atan2(Math.cos(obliquity) * Math.sin(longitude), Math.cos(longitude))
  const siderealTime = (18.697374558 + 24.06570982441908 * days) * 15 * RADIANS
  const hourLongitude = rightAscension - siderealTime

  return [
    Math.cos(declination) * Math.cos(hourLongitude),
    Math.cos(declination) * Math.sin(hourLongitude),
    Math.sin(declination),
  ]
}

/** Returns the height of the sun above the horizon in degrees, at a web mercator position (0 to 1). */
export function getSunAltitude([x, y]: [number, number], sun: [number, number, number]): number {
  const longitude = (2 * x - 1) * Math.PI
  const latitude = Math.atan(Math.sinh(Math.PI * (1 - 2 * y)))
  const sine = Math.cos(latitude) * (Math.cos(longitude) * sun[0] + Math.sin(longitude) * sun[1])
    + Math.sin(latitude) * sun[2]
  return Math.asin(Math.min(Math.max(sine, -1), 1)) / RADIANS
}

/** Returns the direction of the sun in degrees clockwise from north, at a web mercator position (0 to 1). */
export function getSunAzimuth([x, y]: [number, number], sun: [number, number, number]): number {
  const longitude = (2 * x - 1) * Math.PI
  const latitude = Math.atan(Math.sinh(Math.PI * (1 - 2 * y)))
  const east = -Math.sin(longitude) * sun[0] + Math.cos(longitude) * sun[1]
  const north = Math.cos(latitude) * sun[2]
    - Math.sin(latitude) * (Math.cos(longitude) * sun[0] + Math.sin(longitude) * sun[1])
  return (Math.atan2(east, north) / RADIANS + 360) % 360
}
