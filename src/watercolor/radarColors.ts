// RainViewer "Universal Blue" colors, see https://www.rainviewer.com/api/color-schemes.html

// echoes from 0 to 14 dBZ are translucent, and their alpha alone identifies the value
const TRANSLUCENT_ALPHAS = [73, 78, 84, 89, 94, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190]

// echoes from 15 to 65 dBZ are opaque
const FIRST_OPAQUE_DBZ = 15
const OPAQUE_COLORS = [
  0x88ddee, 0x6cd1eb, 0x51c5e8, 0x36bae5, 0x1baee2, 0x00a3e0, 0x009ad5, 0x0091ca,
  0x0088bf, 0x007fb4, 0x0077aa, 0x0070a3, 0x00699c, 0x006295, 0x005b8e, 0x005588,
  0x005180, 0x004e78, 0x004a70, 0x004768, 0xffee00, 0xffe000, 0xffd200, 0xffc500,
  0xffb700, 0xffaa00, 0xff9f00, 0xff9500, 0xff8b00, 0xff8100, 0xff4400, 0xf23600,
  0xe62800, 0xd91b00, 0xcd0d00, 0xc10000, 0xa80000, 0x8f0000, 0x760000, 0x5d0000,
  0xffaaff, 0xff9fff, 0xff95ff, 0xff8bff, 0xff81ff, 0xff77ff, 0xff6cff, 0xff62ff,
  0xff58ff, 0xff4eff, 0xffffff,
]

const DBZ_BY_COLOR = new Map<number, number>()
OPAQUE_COLORS.forEach((color, i) => {
  // strong echoes share colors, the weakest matching value wins
  if (!DBZ_BY_COLOR.has(color)) DBZ_BY_COLOR.set(color, FIRST_OPAQUE_DBZ + i)
})

export const RADAR_MAX_ZOOM = 7

const DRY_DBZ = 5
const HEAVY_RAIN_DBZ = 45

/** Converts RGBA radar pixels to rain intensities, from 0 (dry) to 255 (heavy rain). */
export function decodeRain(rgba: Uint8ClampedArray): Uint8Array {
  const rain = new Uint8Array(rgba.length / 4)
  for (let i = 0; i < rain.length; i++) {
    const alpha = rgba[4 * i + 3]
    if (alpha === 0) continue

    const dbz = alpha === 255
      ? DBZ_BY_COLOR.get((rgba[4 * i] << 16) | (rgba[4 * i + 1] << 8) | rgba[4 * i + 2]) ?? DRY_DBZ
      : TRANSLUCENT_ALPHAS.findLastIndex((threshold) => alpha >= threshold)
    const intensity = (dbz - DRY_DBZ) / (HEAVY_RAIN_DBZ - DRY_DBZ)
    rain[i] = 255 * Math.min(Math.max(intensity, 0), 1)
  }
  return rain
}
