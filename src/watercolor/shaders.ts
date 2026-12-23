import { TEMPERATURE_RANGE, WIND_RANGE } from './WeatherField'

export const NOISE_SIZE = 256

/** The largest noise feature the shader uses, in paper pixels. All feature sizes are powers of two. */
export const MAX_NOISE_FEATURE = 256

export const VERTEX_SHADER = `#version 300 es
out vec2 vNdc;

void main() {
  // a single triangle that covers the whole screen
  vNdc = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(vNdc, 0.0, 1.0);
}`

export const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D uScene;
uniform sampler2D uRain;
uniform sampler2D uNoise;
uniform sampler2D uWeather;
uniform sampler2D uCityLights;
uniform sampler2D uLampLight;
uniform mat3 uNdcToRain;
uniform mat3 uNdcToPaper;
uniform mat3 uPaperToNdc;
uniform mat3 uNdcToWeather;
uniform mat3 uNdcToCityLights;
uniform mat3 uNdcToMercator;
uniform vec3 uSunDirection;
uniform float uLampWeight;
uniform bool uHasCityLights;
uniform float uZoom;
uniform vec2 uResolution;
uniform float uPixelRatio;
uniform float uZoomFraction;
uniform float uSimulatedRain;
uniform float uGustPhase;

in vec2 vNdc;
out vec4 fragColor;

const float PI = 3.141592653589793;
const vec3 LUMINANCE = vec3(0.299, 0.587, 0.114);
const vec3 PAPER = vec3(0.985, 0.975, 0.95);

// how strongly each pigment absorbs red, green and blue
const vec3 COLD_WASH = vec3(0.95, 0.5, 0.28);
const vec3 COLD_INK = vec3(1.7, 0.95, 0.4);
const vec3 WARM_WASH = vec3(1.0, 0.75, 0.25);
const vec3 WARM_INK = vec3(1.6, 1.3, 0.45);

// how far gusts push the map, in screen pixels at storm strength
// large or fast motion across the whole screen causes nausea
const float WIGGLE = 30.0;
const float STORM_SPEED = 16.0;

// bright and neutral enough to keep the colors of temperature and rain recognizable
const vec3 MOONLIGHT = vec3(0.40, 0.44, 0.62);
const vec3 DUSK = vec3(1.05, 0.84, 0.76);
const vec3 CITY_GLOW = vec3(1.0, 0.74, 0.46);

vec4 smoothNoise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = p - cell;
  return texture(uNoise, (cell + f * f * (3.0 - 2.0 * f) + 0.5) / ${NOISE_SIZE}.0);
}

// noise that sticks to the ground, but keeps its size on screen by fading between zoom levels
vec4 groundNoise(vec2 paper, float featureSize) {
  vec2 p = paper / featureSize;
  return mix(smoothNoise(p), smoothNoise(2.0 * p), uZoomFraction);
}

vec2 transform(mat3 matrix, vec2 point) {
  vec3 p = matrix * vec3(point, 1.0);
  return p.xy / p.z;
}

// reads a raster, which is empty beyond its edges
float readRaster(sampler2D raster, mat3 ndcToRaster) {
  vec2 uv = transform(ndcToRaster, vNdc);
  bool isCovered = all(greaterThanEqual(uv, vec2(0.0))) && all(lessThanEqual(uv, vec2(1.0)));
  return isCovered ? texture(raster, uv).r : 0.0;
}

float getSimulatedRain(vec2 paper) {
  if (uSimulatedRain <= 0.0) return 0.0;
  float clouds = 0.6 * groundNoise(paper, 256.0).r
    + 0.3 * groundNoise(paper, 128.0).g
    + 0.1 * groundNoise(paper, 64.0).b;
  float threshold = mix(0.8, -0.2, uSimulatedRain);
  return smoothstep(threshold, threshold + 0.35, clouds);
}

// smooth (cubic B-spline) interpolation, which hides the coarse grid
vec4 getWeather() {
  vec2 size = vec2(textureSize(uWeather, 0));
  vec2 texel = transform(uNdcToWeather, vNdc) * size - 0.5;
  vec2 f = fract(texel);
  vec2 cell = texel - f;

  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  vec2 w3 = f * f * f / 6.0;
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 low = w0 + w1;
  vec2 high = w2 + w3;
  vec2 uvLow = (cell - 0.5 + w1 / low) / size;
  vec2 uvHigh = (cell + 1.5 + w3 / high) / size;

  return low.y * (low.x * texture(uWeather, uvLow) + high.x * texture(uWeather, vec2(uvHigh.x, uvLow.y)))
    + high.y * (low.x * texture(uWeather, vec2(uvLow.x, uvHigh.y)) + high.x * texture(uWeather, uvHigh));
}

vec3 getTemperatureTint(float celsius) {
  vec3 tint = mix(vec3(0.66, 0.66, 0.95), vec3(0.7, 0.85, 1.0), smoothstep(-15.0, 0.0, celsius));
  tint = mix(tint, vec3(0.96, 0.98, 0.93), smoothstep(0.0, 12.0, celsius));
  tint = mix(tint, vec3(1.0, 0.89, 0.64), smoothstep(12.0, 22.0, celsius));
  tint = mix(tint, vec3(1.0, 0.71, 0.47), smoothstep(22.0, 32.0, celsius));
  return mix(tint, vec3(0.93, 0.5, 0.42), smoothstep(32.0, 42.0, celsius));
}

// how little of the tint streets and houses take on by day
const float GRAYNESS = 0.8;

// keeps gray surfaces gray by day, while plants and water show the temperature
vec3 calmTint(vec3 tint, vec3 color, float night) {
  float saturation = max(color.r, max(color.g, color.b)) - min(color.r, min(color.g, color.b));
  float neutral = 1.0 - smoothstep(0.05, 0.16, saturation);
  // white stays almost white
  vec3 gray = vec3(mix(dot(tint, LUMINANCE), 1.0, 0.7));
  return mix(tint, gray, GRAYNESS * neutral * (1.0 - night));
}

// how far the wind displaces the map at this pixel, in device pixels
vec2 getWiggle(vec2 paper, vec2 wind) {
  float speed = length(wind);
  if (speed < 0.1) return vec2(0.0);
  vec2 direction = wind / speed;
  // the square root keeps light winds visible
  float force = sqrt(min(speed / STORM_SPEED, 1.0));

  // carry the gusts downwind in two overlapping cycles, each of which restarts while it is invisible
  vec2 travel = direction * 64.0 * force;
  float otherPhase = fract(uGustPhase + 0.5);
  vec2 gust = mix(
    groundNoise(paper - travel * uGustPhase, 32.0).rg,
    groundNoise(paper - travel * otherPhase + 1000.0, 32.0).rg,
    abs(2.0 * uGustPhase - 1.0)
  ) - 0.5;

  // sway mostly sideways to the wind
  vec2 sideways = vec2(-direction.y, direction.x);
  vec2 shift = (sideways * gust.x + 0.5 * direction * gust.y) * WIGGLE * force / exp2(uZoomFraction);
  return (transform(uPaperToNdc, paper + shift) - vNdc) * 0.5 * uResolution;
}

// a soft Kuwahara filter: flattens the map into washes while keeping their outlines
// returns the color, and in alpha the contrast around the pixel
vec4 paint(vec2 pixel, float radius) {
  vec3 colorSum = vec3(0.0);
  float weightSum = 0.0;
  float darkest = 1.0;
  float brightest = 0.0;

  for (int sector = 0; sector < 4; sector++) {
    vec2 direction = vec2((sector & 1) == 0 ? -1.0 : 1.0, (sector & 2) == 0 ? -1.0 : 1.0);
    vec3 mean = vec3(0.0);
    float squares = 0.0;
    for (int x = 0; x < 3; x++) {
      for (int y = 0; y < 3; y++) {
        vec2 offset = direction * vec2(x, y) * 0.5 * radius;
        vec3 color = texture(uScene, (pixel + offset) / uResolution).rgb;
        float luminance = dot(color, LUMINANCE);
        mean += color / 9.0;
        squares += luminance * luminance / 9.0;
      }
    }

    float luminance = dot(mean, LUMINANCE);
    float variance = max(squares - luminance * luminance, 0.0);
    float weight = 1.0 / (0.0001 + variance);
    colorSum += mean * weight;
    weightSum += weight;
    darkest = min(darkest, luminance);
    brightest = max(brightest, luminance);
  }

  return vec4(colorSum / weightSum, brightest - darkest);
}

// paints the wet parts of the map as a watercolor and shifts the pixel by how far it bleeds
vec3 paintRain(vec3 dryColor, vec3 tint, float warmth, vec2 paper, inout vec2 pixel, out float wet) {
  wet = 0.0;
  float rain = max(readRaster(uRain, uNdcToRain), getSimulatedRain(paper));
  if (rain <= 0.0) return dryColor;

  // fray the outline of the wet area
  float fray = 0.6 * groundNoise(paper, 32.0).a + 0.4 * groundNoise(paper, 8.0).r - 0.5;
  float moisture = rain + 0.3 * fray * smoothstep(0.0, 0.15, rain);
  wet = smoothstep(0.08, 0.2, moisture);
  if (wet <= 0.0) return dryColor;

  // let the map bleed
  float strength = wet * (0.4 + 0.6 * rain);
  vec2 bleed = 14.0 * (groundNoise(paper, 16.0).rg - 0.5) + 5.0 * (groundNoise(paper, 4.0).ba - 0.5);
  pixel += bleed * strength * uPixelRatio;
  vec4 painted = paint(pixel, (1.0 + 4.0 * strength) * uPixelRatio);

  // collect pigment in dark map areas, along outlines and at the rim of the wet area
  float brightness = max(painted.r, max(painted.g, painted.b));
  // blue counts as dark, so that water takes on more pigment than forests
  float ink = clamp(2.2 * (0.96 - max(painted.r, painted.g)), 0.0, 1.0);
  float outline = smoothstep(0.02, 0.15, painted.a);
  float rim = wet * (1.0 - smoothstep(0.2, 0.38, moisture));
  float blotches = 0.6 * groundNoise(paper, 64.0).g + 0.4 * groundNoise(paper, 16.0).b;
  float grain = groundNoise(paper, 2.0).r;

  float density = 1.5 * ink + 0.3 * outline * strength + 0.2 * rim + (0.1 + 0.9 * rain) * blotches;
  density *= mix(0.8, 1.2, grain);
  vec3 pigment = mix(mix(COLD_WASH, WARM_WASH, warmth), mix(COLD_INK, WARM_INK, warmth), smoothstep(0.1, 0.4, ink));

  // water cools the paper, so that rain still reads as wet in the heat
  vec3 wetPaper = PAPER * mix(tint, vec3(1.0), 0.6);

  // keep the hue of the map, such as the green of forests
  wetPaper *= painted.rgb / max(brightness, 0.001);
  return mix(dryColor, wetPaper * exp(-pigment * density), wet);
}

// makes colors richer without changing their brightness
vec3 enrich(vec3 color, float amount) {
  return max(mix(vec3(dot(color, LUMINANCE)), color, amount), 0.0);
}

// the height of the sun above the horizon in degrees
float getSunAltitude() {
  vec2 mercator = transform(uNdcToMercator, vNdc);
  float longitude = (2.0 * mercator.x - 1.0) * PI;
  float latitude = atan(sinh(PI * (1.0 - 2.0 * mercator.y)));
  vec3 zenith = vec3(cos(latitude) * vec2(cos(longitude), sin(longitude)), sin(latitude));
  return degrees(asin(clamp(dot(zenith, uSunDirection), -1.0, 1.0)));
}

// twilight lasts until the sun is well below the horizon
float getNight(float altitude) {
  return 1.0 - smoothstep(-10.0, 3.0, altitude);
}

// lights the map by the sun, the moon, city lights and street lamps
vec3 illuminate(vec3 color, vec2 pixel, float wet, float altitude) {
  float night = getNight(altitude);
  float dusk = exp(-pow((altitude + 1.0) / 4.0, 2.0));
  vec3 ambient = mix(vec3(1.0), MOONLIGHT, night) * mix(vec3(1.0), DUSK, dusk);

  float lampsOn = 1.0 - smoothstep(-5.0, -1.0, altitude);
  if (lampsOn <= 0.0) return color * ambient;

  // seen from afar, cities glow along their roads, which are the brightest parts of the map
  float city = readRaster(uCityLights, uNdcToCityLights);
  // closer in, the ground between them stays dark, and so does the water that the blurry imagery spills onto
  float brightness = dot(texture(uScene, pixel / uResolution).rgb, LUMINANCE);
  float road = smoothstep(0.955, 0.99, brightness);
  float closeness = smoothstep(7.0, 11.0, uZoom);
  float ground = mix(0.6, 0.13 * smoothstep(0.8, 0.9, brightness), closeness);
  vec3 glow = CITY_GLOW * city * mix(ground, mix(0.9, 0.35, closeness), road) * (1.0 - 0.85 * uLampWeight);

  // up close, individual lamps take over, which are dimmer outside of cities
  float activity = uHasCityLights ? mix(0.4, 1.0, smoothstep(0.05, 0.3, city)) : 1.0;
  vec3 lamps = texture(uLampLight, pixel / uResolution).rgb * activity * uLampWeight;

  // level off where many lamps overlap, so that wide roads do not burn out
  lamps = 0.5 * (1.0 - exp(-1.5 * lamps));

  // replace the blue of the night instead of adding to it, which would turn orange light gray
  vec3 light = lampsOn * (glow + lamps);
  float strength = light.r;
  vec3 hue = mix(light / max(strength, 0.001), vec3(1.0), 0.1);
  vec3 lit = dot(color, LUMINANCE) * hue * (0.95 + 0.4 * strength);
  vec3 haze = 0.1 * light * (1.0 + 2.0 * wet);
  return mix(color * ambient, lit, min(1.8 * strength, 0.7)) + haze;
}

void main() {
  vec2 paper = transform(uNdcToPaper, vNdc);

  // the weather is only valid once loaded
  vec4 weather = getWeather();
  float celsius = mix(${TEMPERATURE_RANGE[0]}.0, ${TEMPERATURE_RANGE[1]}.0, weather.r);
  vec2 wind = mix(vec2(${WIND_RANGE[0]}.0), vec2(${WIND_RANGE[1]}.0), weather.gb) * weather.a;
  vec3 tint = mix(vec3(1.0), getTemperatureTint(celsius), weather.a);

  vec2 pixel = gl_FragCoord.xy + getWiggle(paper, wind);
  vec3 scene = texture(uScene, pixel / uResolution).rgb;
  float altitude = getSunAltitude();
  vec3 dryColor = enrich(scene, 1.25) * calmTint(tint, scene, getNight(altitude));

  float warmth = smoothstep(5.0, 30.0, celsius) * weather.a;
  float wet;
  vec3 color = paintRain(dryColor, tint, warmth, paper, pixel, wet);
  color = illuminate(color, pixel, wet, altitude);

  // darken the edges a bit, which draws the eye to the center
  color *= 1.0 - 0.16 * smoothstep(0.5, 1.5, length(vNdc));
  fragColor = vec4(color, 1.0);
}`
