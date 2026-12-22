/** A 3x3 matrix in column-major order, as expected by WebGL. */
export type Mat3 = number[]

export function multiply(a: Mat3, b: Mat3): Mat3 {
  return Array.from({ length: 9 }, (_, i) => {
    const row = i % 3
    const column = i - row
    return a[row] * b[column] + a[row + 3] * b[column + 1] + a[row + 6] * b[column + 2]
  })
}

export function invert([a, b, c, d, e, f, g, h, i]: Mat3): Mat3 {
  const determinant = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e)
  return [
    e * i - f * h, c * h - b * i, b * f - c * e,
    f * g - d * i, a * i - c * g, c * d - a * f,
    d * h - e * g, b * g - a * h, a * e - b * d,
  ].map((cofactor) => cofactor / determinant)
}

/** Maps `origin` to (0, 0) and then scales both axes. */
export function translateAndScale(origin: [number, number], scale: [number, number]): Mat3 {
  return [scale[0], 0, 0, 0, scale[1], 0, -origin[0] * scale[0], -origin[1] * scale[1], 1]
}

/** Applies a projective transform to a 2D point. */
export function project(m: Mat3, [x, y]: [number, number]): [number, number] {
  const w = m[2] * x + m[5] * y + m[8]
  return [(m[0] * x + m[3] * y + m[6]) / w, (m[1] * x + m[4] * y + m[7]) / w]
}
