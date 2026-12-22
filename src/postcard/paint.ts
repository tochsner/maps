const RADIUS = 3

/**
 * Turns a picture into brush strokes: every pixel takes the mean color of the calmest of the four squares around it
 * (the Kuwahara filter), which flattens areas but keeps their edges.
 */
export function paintPicture(context: CanvasRenderingContext2D) {
  const { width, height } = context.canvas
  const image = context.getImageData(0, 0, width, height)
  const { data } = image
  const stride = width + 1

  // sums over all pixels above and to the left make the mean of any square cheap
  const sums = [0, 1, 2, 3].map(() => new Float64Array(stride * (height + 1)))
  const squares = new Float64Array(stride * (height + 1))
  for (let y = 0; y < height; y++) {
    const row = [0, 0, 0, 0, 0]
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const light = 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]
      const values = [data[i], data[i + 1], data[i + 2], light]
      const target = (y + 1) * stride + x + 1
      for (let channel = 0; channel < 4; channel++) {
        row[channel] += values[channel]
        sums[channel][target] = sums[channel][target - stride] + row[channel]
      }
      row[4] += light * light
      squares[target] = squares[target - stride] + row[4]
    }
  }

  const sumSquare = (table: Float64Array, left: number, top: number, right: number, bottom: number) => {
    return table[bottom * stride + right] - table[top * stride + right] - table[bottom * stride + left] + table[top * stride + left]
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let calmest = Infinity
      let best = [0, 0, 0, 0, 1]
      for (const [dx, dy] of [[-RADIUS, -RADIUS], [0, -RADIUS], [-RADIUS, 0], [0, 0]]) {
        const left = Math.max(x + dx, 0)
        const top = Math.max(y + dy, 0)
        const right = Math.min(x + dx + RADIUS + 1, width)
        const bottom = Math.min(y + dy + RADIUS + 1, height)
        const count = (right - left) * (bottom - top)
        const mean = sumSquare(sums[3], left, top, right, bottom) / count
        const variance = sumSquare(squares, left, top, right, bottom) / count - mean * mean
        if (variance < calmest) {
          calmest = variance
          best = [left, top, right, bottom, count]
        }
      }
      const [left, top, right, bottom, count] = best
      const i = (y * width + x) * 4
      for (let channel = 0; channel < 3; channel++) data[i + channel] = sumSquare(sums[channel], left, top, right, bottom) / count
    }
  }
  context.putImageData(image, 0, 0)
}

/** Lets pigment gather unevenly, and the grain of the paper show through. */
export function addPaper(context: CanvasRenderingContext2D) {
  const { width, height } = context.canvas
  context.save()
  context.globalCompositeOperation = 'soft-light'
  // the same noise at several sizes makes clouds
  for (const [cell, opacity] of [[190, 0.5], [70, 0.35], [2, 0.3]]) {
    const noise = createNoise(Math.ceil(width / cell) + 1, Math.ceil(height / cell) + 1)
    context.globalAlpha = opacity
    context.imageSmoothingQuality = 'high'
    context.drawImage(noise, 0, 0, noise.width * cell, noise.height * cell)
  }
  context.restore()
}

function createNoise(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  const image = context.createImageData(width, height)
  for (let i = 0; i < image.data.length; i += 4) {
    image.data.fill(70 + Math.random() * 150, i, i + 3)
    image.data[i + 3] = 255
  }
  context.putImageData(image, 0, 0)
  return canvas
}
