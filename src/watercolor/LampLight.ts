import type { Map as MapLibreMap, MapSourceDataEvent } from 'maplibre-gl'
import { createProgram, createTexture } from './gl'
import { invert, multiply, translateAndScale, type Mat3 } from './mat3'
import { FLOATS_PER_LAMP, placeLamps, type Lamps } from './placeLamps'
import type { MercatorBounds } from './RasterField'

/** Below this zoom level, streets are too small to show individual lamps. */
export const MIN_LAMP_ZOOM = 14

const PLACEMENT_DELAY_MS = 250

const VERTEX_SHADER = `#version 300 es
uniform mat3 uMetersToNdc;
layout(location = 0) in vec3 aLamp;
layout(location = 1) in vec2 aLight;
out vec2 vOffset;
out vec3 vLight;

void main() {
  vOffset = vec2((gl_VertexID & 1) * 2 - 1, (gl_VertexID >> 1) * 2 - 1);
  vLight = aLight.x * mix(vec3(1.0, 0.73, 0.4), vec3(1.0, 0.81, 0.56), aLight.y);
  vec3 position = uMetersToNdc * vec3(aLamp.xy + vOffset * aLamp.z, 1.0);
  gl_Position = vec4(position.xy, 0.0, position.z);
}`

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 vOffset;
in vec3 vLight;
out vec4 fragColor;

void main() {
  float distanceSquared = dot(vOffset, vOffset);
  float pool = max(1.0 - distanceSquared, 0.0);
  fragColor = vec4(vLight * 0.3 * pool * pool * pool, 1.0);
}`

type Resources = {
  program: WebGLProgram
  vertexArray: WebGLVertexArrayObject
  buffer: WebGLBuffer
  framebuffer: WebGLFramebuffer
  texture: WebGLTexture
}

/** Renders the light that street lamps cast on the ground into a texture that covers the screen. */
export class LampLight {
  private readonly map: MapLibreMap
  private readonly resources: Resources
  private lamps: Lamps | null = null
  private uploadedLamps: Lamps | null = null
  private roadsVersion = 0
  private requestedKey = ''
  private placementTimer: ReturnType<typeof setTimeout> | undefined
  private size = [0, 0]

  constructor(map: MapLibreMap, gl: WebGL2RenderingContext) {
    this.map = map
    this.resources = {
      program: createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER),
      vertexArray: gl.createVertexArray()!,
      buffer: gl.createBuffer()!,
      framebuffer: gl.createFramebuffer()!,
      texture: createTexture(gl, gl.CLAMP_TO_EDGE),
    }

    gl.bindVertexArray(this.resources.vertexArray)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.resources.buffer)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 4 * FLOATS_PER_LAMP, 0)
    gl.vertexAttribDivisor(0, 1)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 4 * FLOATS_PER_LAMP, 12)
    gl.vertexAttribDivisor(1, 1)
    gl.bindVertexArray(null)

    map.on('sourcedata', this.handleSourceData)
  }

  get texture(): WebGLTexture {
    return this.resources.texture
  }

  private readonly handleSourceData = (event: MapSourceDataEvent) => {
    if (event.sourceId === 'openmaptiles' && event.tile) this.roadsVersion++
  }

  /** Renders the lamps around the viewport. Leaves the default framebuffer bound. */
  render(gl: WebGL2RenderingContext, viewport: MercatorBounds, mercatorToNdc: Mat3) {
    this.requestLamps(viewport)

    // light is soft, so half the resolution is enough
    const width = Math.ceil(gl.drawingBufferWidth / 2)
    const height = Math.ceil(gl.drawingBufferHeight / 2)
    const { program, vertexArray, buffer, framebuffer, texture } = this.resources
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    if (width !== this.size[0] || height !== this.size[1]) {
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
      this.size = [width, height]
    }

    gl.viewport(0, 0, width, height)
    gl.disable(gl.SCISSOR_TEST)
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.STENCIL_TEST)
    gl.disable(gl.CULL_FACE)
    gl.colorMask(true, true, true, true)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)

    if (this.lamps && this.lamps.count > 0) {
      const { data, count, origin, meter } = this.lamps
      gl.bindVertexArray(vertexArray)
      if (this.lamps !== this.uploadedLamps) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
        this.uploadedLamps = this.lamps
      }

      const metersToMercator = invert(translateAndScale(origin, [1 / meter, 1 / meter]))
      gl.useProgram(program)
      gl.uniformMatrix3fv(
        gl.getUniformLocation(program, 'uMetersToNdc'), false, multiply(mercatorToNdc, metersToMercator),
      )
      gl.enable(gl.BLEND)
      gl.blendEquation(gl.FUNC_ADD)
      gl.blendFunc(gl.ONE, gl.ONE)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)
      gl.bindVertexArray(null)
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
  }

  private requestLamps({ west, north, east, south }: MercatorBounds) {
    // cover half a viewport more on each side, in steps, so that panning rarely places lamps anew
    const step = 2 ** Math.ceil(Math.log2(Math.max(east - west, south - north) / 2))
    const bounds = {
      west: (Math.floor(west / step) - 0.5) * step,
      north: (Math.floor(north / step) - 0.5) * step,
      east: (Math.ceil(east / step) + 0.5) * step,
      south: (Math.ceil(south / step) + 0.5) * step,
    }
    const key = [this.roadsVersion, ...Object.values(bounds)].join('/')
    if (key === this.requestedKey) return

    this.requestedKey = key
    clearTimeout(this.placementTimer)
    this.placementTimer = setTimeout(() => {
      this.lamps = placeLamps(this.map, bounds)
      this.map.triggerRepaint()
    }, PLACEMENT_DELAY_MS)
  }

  dispose(gl: WebGL2RenderingContext) {
    clearTimeout(this.placementTimer)
    this.map.off('sourcedata', this.handleSourceData)
    gl.deleteProgram(this.resources.program)
    gl.deleteVertexArray(this.resources.vertexArray)
    gl.deleteBuffer(this.resources.buffer)
    gl.deleteFramebuffer(this.resources.framebuffer)
    gl.deleteTexture(this.resources.texture)
  }
}
