import type { MapViewState } from '@deck.gl/core'
import { LineLayer } from '@deck.gl/layers'
import { DeckGL } from '@deck.gl/react'
import { setWorkerUrl } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { Map } from 'react-map-gl/maplibre'
import 'maplibre-gl/dist/maplibre-gl.css'

setWorkerUrl(maplibreWorkerUrl)

const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'

const INITIAL_VIEW_STATE: MapViewState = {
  longitude: -122.41669,
  latitude: 37.7853,
  zoom: 13,
}

type Line = {
  from: [longitude: number, latitude: number]
  to: [longitude: number, latitude: number]
}

const LINES: Line[] = [
  { from: [-122.41669, 37.7853], to: [-122.41669, 37.781] },
  { from: [-122.41669, 37.781], to: [-122.3937, 37.7955] },
]

function App() {
  const layers = [
    new LineLayer<Line>({
      id: 'line-layer',
      data: LINES,
      getSourcePosition: (d) => d.from,
      getTargetPosition: (d) => d.to,
      getColor: [220, 40, 80],
      getWidth: 5,
    }),
  ]

  return (
    <DeckGL initialViewState={INITIAL_VIEW_STATE} controller layers={layers}>
      <Map mapStyle={MAP_STYLE} />
    </DeckGL>
  )
}

export default App
