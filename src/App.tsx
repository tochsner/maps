import { useEffect, useState, type CSSProperties } from 'react'
import type { MapViewState, Viewport } from '@deck.gl/core'
import { TileLayer } from '@deck.gl/geo-layers'
import { BitmapLayer } from '@deck.gl/layers'
import { DeckGL } from '@deck.gl/react'
import { setWorkerUrl } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { Layer, Map } from 'react-map-gl/maplibre'
import '@fontsource/fredoka/500.css'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useListings } from './events/useListings'
import { VenueMarkers } from './events/VenueMarkers'
import { MAP_STYLE } from './style/mapStyle'
import { useRadarFrame } from './useRadarFrame'
import { WatercolorRenderer } from './watercolor/WatercolorRenderer'

setWorkerUrl(maplibreWorkerUrl)

const FIRST_LABEL_LAYER_ID = 'waterway_line_label'

const INITIAL_VIEW_STATE: MapViewState = {
  // Zurich
  longitude: 8.5417,
  latitude: 47.3769,
  zoom: 15,
}

const NO_PADDING = { top: 0, bottom: 0, left: 0, right: 0 }
const BASE_MAP_CSS: CSSProperties = { position: 'absolute', zIndex: -1 }

function App() {
  const radarFrameUrl = useRadarFrame()
  const cinemas = useListings('cinema')
  const concerts = useListings('concert')
  const [showCinemas, setShowCinemas] = useState(true)
  const [showConcerts, setShowConcerts] = useState(true)
  const [simulatedRain, setSimulatedRain] = useState(0)
  const [isWeatherLive, setIsWeatherLive] = useState(true)
  const [temperature, setTemperature] = useState(15)
  const [windSpeed, setWindSpeed] = useState(8)
  const [timeOffset, setTimeOffset] = useState(0)
  const [showRadar, setShowRadar] = useState(false)
  const [watercolor] = useState(() => new WatercolorRenderer())

  useEffect(() => watercolor.setRadarFrame(radarFrameUrl), [watercolor, radarFrameUrl])
  useEffect(() => watercolor.setSimulatedRain(simulatedRain), [watercolor, simulatedRain])
  useEffect(() => watercolor.setTimeOffset(timeOffset), [watercolor, timeOffset])
  useEffect(() => {
    watercolor.setSimulatedWeather(isWeatherLive ? null : { temperature, windEast: windSpeed, windSouth: 0 })
  }, [watercolor, isWeatherLive, temperature, windSpeed])

  const listings = [
    // venues whose concerts are over have nothing left to show
    ...((showConcerts && concerts) || []).filter(({ entries }) => entries.length > 0),
    ...((showCinemas && cinemas) || []),
  ]

  const layers = [
    new TileLayer<ImageBitmap>({
      id: 'radar-layer',
      // 512 px tiles, color scheme 2, smoothed (1) with snow shown separately (1)
      data: radarFrameUrl && `${radarFrameUrl}/512/{z}/{x}/{y}/2/1_1.png`,
      visible: showRadar,
      tileSize: 512,
      // RainViewer serves no tiles beyond zoom 7, deeper zooms stretch these
      maxZoom: 7,
      opacity: 0.6,
      renderSubLayers: ({ data, tile, ...props }) => {
        const [[west, south], [east, north]] = tile.boundingBox
        return new BitmapLayer(props, { image: data, bounds: [west, south, east, north] })
      },
    }),
  ]

  return (
    <>
      <DeckGL initialViewState={INITIAL_VIEW_STATE} controller layers={layers}>
        {({ viewport, viewState }: { viewport: Viewport; viewState: MapViewState }) => (
          <>
            {/* the map lies beneath the canvas of deck.gl, the markers above it */}
            <Map mapStyle={MAP_STYLE} viewState={getMapViewState(viewState, viewport)} style={BASE_MAP_CSS}>
              <Layer {...watercolor.layer} beforeId={FIRST_LABEL_LAYER_ID} />
            </Map>
            <VenueMarkers listings={listings} viewport={viewport} />
          </>
        )}
      </DeckGL>
      <div className="controls">
        <label>
          Time
          <input
            type="range"
            min={-12}
            max={12}
            step={0.25}
            value={timeOffset}
            onChange={(event) => setTimeOffset(event.target.valueAsNumber)}
          />
          {timeOffset === 0 ? 'now' : `${timeOffset > 0 ? '+' : ''}${timeOffset} h`}
        </label>
        <label>
          Simulated rain
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={simulatedRain}
            onChange={(event) => setSimulatedRain(event.target.valueAsNumber)}
          />
        </label>
        <label>
          <input type="checkbox" checked={isWeatherLive} onChange={(event) => setIsWeatherLive(event.target.checked)} />
          Live temperature and wind
        </label>
        {!isWeatherLive && (
          <>
            <label>
              Temperature
              <input
                type="range"
                min={-20}
                max={45}
                value={temperature}
                onChange={(event) => setTemperature(event.target.valueAsNumber)}
              />
              {temperature} °C
            </label>
            <label>
              Wind
              <input
                type="range"
                min={0}
                max={30}
                value={windSpeed}
                onChange={(event) => setWindSpeed(event.target.valueAsNumber)}
              />
              {windSpeed} m/s
            </label>
          </>
        )}
        <label>
          <input type="checkbox" checked={showRadar} onChange={(event) => setShowRadar(event.target.checked)} />
          Show radar colors
        </label>
        <label>
          <input type="checkbox" checked={showCinemas} onChange={(event) => setShowCinemas(event.target.checked)} />
          Show cinemas{!cinemas && ' (no program loaded)'}
        </label>
        <label>
          <input type="checkbox" checked={showConcerts} onChange={(event) => setShowConcerts(event.target.checked)} />
          Show concerts{!concerts && ' (no program loaded)'}
        </label>
      </div>
      <div className="weather-attribution">
        Weather data by{' '}
        <a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">RainViewer</a>
        {' and '}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a>
        {', night lights by '}
        <a href="https://earthdata.nasa.gov/gibs" target="_blank" rel="noreferrer">NASA GIBS</a>
        {', cinema program by '}
        <a href="https://search.ch/kino/Zuerich" target="_blank" rel="noreferrer">search.ch</a>
        {', concerts by '}
        <a href="https://kulturzueri.ch/" target="_blank" rel="noreferrer">kulturzüri</a>
        {', trailers by '}
        <a href="https://kinocheck.com/" target="_blank" rel="noreferrer">KinoCheck</a>
      </div>
    </>
  )
}

function getMapViewState({ longitude, latitude, zoom, pitch = 0, bearing = 0 }: MapViewState, { width, height }: Viewport) {
  return { longitude, latitude, zoom, pitch, bearing, padding: NO_PADDING, width, height }
}

export default App
