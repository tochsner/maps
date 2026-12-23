import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { FlyToInterpolator, LinearInterpolator, type MapViewState, type PickingInfo, type Viewport } from '@deck.gl/core'
import { TileLayer } from '@deck.gl/geo-layers'
import { BitmapLayer } from '@deck.gl/layers'
import { DeckGL, type DeckGLRef } from '@deck.gl/react'
import { setWorkerUrl } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { Layer, Map, type MapRef } from 'react-map-gl/maplibre'
import '@fontsource/fredoka/500.css'
import '@fontsource/inter/500.css'
import 'maplibre-gl/dist/maplibre-gl.css'
import { CITIES, findCity, type City } from './cities'
import type { Aircraft } from './city/aircraft'
import { BellLayer } from './city/BellLayer'
import { AircraftLayer } from './city/AircraftLayer'
import { CityPanel } from './city/CityPanel'
import type { Crowd } from './city/crowds'
import type { Position } from './city/geometry'
import { BirdLayer } from './city/BirdLayer'
import { CritterLayer, type Greeting } from './city/CritterLayer'
import type { Critter } from './city/critters'
import { getTooltip } from './city/getTooltip'
import { WARM_DEGREES, type Conditions } from './city/conditions'
import { formatTime } from './city/format'
import { createGuestScenes } from './city/guests'
import { HerePanel } from './city/HerePanel'
import { createHereLayer, createPlaceLayers, createReachLayer, createStopLayer } from './city/layers'
import { JourneyCard } from './city/JourneyCard'
import { MusicLayer } from './city/MusicLayer'
import { isSight, type Place } from './city/places'
import { createStopScenes, createVenueScenes } from './city/scenes'
import { RideCard } from './city/RideCard'
import { StopCard } from './city/StopCard'
import type { ReachedStreet, Stop, Transit } from './city/transit'
import { useCurrentWeather } from './city/useCurrentWeather'
import { useFootfall } from './city/useFootfall'
import { useJourney } from './city/useJourney'
import { useRide } from './city/useRide'
import { useNow } from './city/useNow'
import { createVisitScenes } from './city/visits'
import { VehicleLayer } from './city/VehicleLayer'
import { prepareVehicles, type PlacedVehicle } from './city/vehicles'
import { WalkerLayer } from './city/WalkerLayer'
import { createPredictedWalkers, createWalkers, DRAWN_SHARE, placeWalker, setPace } from './city/walkers'
import './city/city.css'
import type { VenueKind } from './events/program'
import { useListings } from './events/useListings'
import { VenueMarkers } from './events/VenueMarkers'
import { getCityName, t, useLanguage } from './i18n'
import { createPostcard } from './postcard/createPostcard'
import { PostcardDialog } from './postcard/PostcardDialog'
import { getTune, loadTunes } from './sound/tunes'
import { Leaving } from './Leaving'
import { useIsSmall } from './useIsSmall'
import { useSong } from './sound/useSong'
import { useSoundscape } from './sound/useSoundscape'
import { createLandmarkLayer, createStoryLayer } from './storybook/layers'
import { Hint } from './storybook/Hint'
import { LoadingScreen } from './storybook/LoadingScreen'
import { StoryCard } from './storybook/StoryCard'
import type { Story } from './storybook/stories'
import { useIdeas } from './storybook/useIdeas'
import { useLoading } from './storybook/useLoading'
import { MAP_STYLE, setLabelLanguage } from './style/mapStyle'
import { getPersonTint, TINTS } from './tints'
import { useRadarFrame } from './useRadarFrame'
import { usePolled } from './usePolled'
import { getSunAltitude, getSunDirection } from './watercolor/sun'
import { WatercolorRenderer } from './watercolor/WatercolorRenderer'
import { Credits } from './Credits'
import { ViewObserver } from './ViewObserver'
import { ZOOMS } from './zooms'

setWorkerUrl(maplibreWorkerUrl)

const FIRST_LABEL_LAYER_ID = 'waterway_line_label'

const CLOSE_VIEW = { zoom: 14.6, pitch: 25, bearing: 0 }
const FLIGHT_MS = 5000

// close enough to see a single place and its guests, and to hear its music
const SPOT_ZOOM = 18
const SHORT_FLIGHT_MS = 2000

// only the position and the zoom change, because turns make dizzy
const RIDE_INTERPOLATOR = new LinearInterpolator({ transitionProps: ['longitude', 'latitude', 'zoom'] })

// people hurry when it rains
const RAIN_PACE = 1.35

const CENTER_MERCATOR = toMercator(CITIES[0].mainStation)

// the height of the sun in degrees below which the panels turn dark
const DARK_ALTITUDE = -4

const MINUTE = 60_000

// keeps its identity, so that nothing is computed again while data is missing
const NOTHING: never[] = []

// everything lies on the ground, later layers go on top of earlier ones
const FLAT_PARAMETERS = { depthCompare: 'always' } as const

const NO_PADDING = { top: 0, bottom: 0, left: 0, right: 0 }
const BASE_MAP_CSS: CSSProperties = { position: 'absolute', zIndex: -1 }

// where 1 is the usual volume
const LOW_VOLUME = 0.5

function App() {
  const language = useLanguage()
  const radarFrameUrl = useRadarFrame()
  const cinemas = useListings('cinema')
  const concerts = useListings('concert')
  const stages = useListings('stage')
  const [showCinemas, setShowCinemas] = useState(true)
  const [showConcerts, setShowConcerts] = useState(true)
  const [showStages, setShowStages] = useState(true)
  const now = useNow()
  const [city, setCity] = useState(CITIES[0])
  const [startView, setStartView] = useState<MapViewState>(() => getCloseView(CITIES[0]))
  const isSmall = useIsSmall()
  const [zoom, setZoom] = useState(CLOSE_VIEW.zoom)
  const [here, setHere] = useState(CITIES[0].mainStation)
  const [hoveredStop, setHoveredStop] = useState<Stop | null>(null)
  const [story, setStory] = useState<Story | null>(null)
  const [viewport, setViewport] = useState<Viewport | null>(null)
  const latestView = useRef(startView)
  const map = useRef<MapRef>(null)
  const deck = useRef<DeckGLRef>(null)
  const [isMapLoaded, setIsMapLoaded] = useState(false)
  const [greeting, setGreeting] = useState<Greeting | null>(null)
  const [postcard, setPostcard] = useState<Blob | null>(null)
  const [isPainting, setIsPainting] = useState(false)
  const [hasExplored, setHasExplored] = useState(false)
  const [showIdeas, setShowIdeas] = useState(true)

  useEffect(() => {
    if (isMapLoaded) setLabelLanguage(map.current!.getMap(), language)
  }, [language, isMapLoaded])

  const transit = usePolled<Transit>(`/api/transit?city=${city.id}`, MINUTE)
  const places = usePolled<Place[]>(`/api/places?city=${city.id}`, 5 * MINUTE) ?? NOTHING
  const aircraft = usePolled<Aircraft[]>(`/api/aircraft?city=${city.id}`, MINUTE / 4) ?? NOTHING
  const crowds = usePolled<Crowd[]>(city.id === 'zurich' ? '/api/crowds' : null, 5 * MINUTE)
  const reach =
    usePolled<ReachedStreet[]>(`/api/reach?longitude=${here[0].toFixed(5)}&latitude=${here[1].toFixed(5)}`, 60 * MINUTE) ??
    NOTHING
  const vehicles = useMemo(() => (transit ? prepareVehicles(transit) : []), [transit])
  const footfall = useFootfall(viewport, zoom >= ZOOMS.icons)
  const countedWalkers = useMemo(() => (crowds ? createWalkers(crowds) : []), [crowds])
  const walkers = useMemo(() => [...countedWalkers, ...createPredictedWalkers(footfall)], [countedWalkers, footfall])
  const walkerCount = useMemo(() => {
    if (!viewport || zoom < ZOOMS.icons) return 0
    const [west, south, east, north] = viewport.getBounds()
    const drawnCount = walkers.filter((walker) => {
      // where they started is close enough to where they are
      const [longitude, latitude] = placeWalker(walker, 0)
      return longitude > west && longitude < east && latitude > south && latitude < north
    }).length
    return drawnCount / DRAWN_SHARE
  }, [walkers, viewport, zoom])
  const weather = useCurrentWeather(city)
  const openPlaceCount = useMemo(() => places.filter((place) => place.isOpen && !isSight(place)).length, [places])

  const [simulatedRain, setSimulatedRain] = useState(0)
  const [isWeatherLive, setIsWeatherLive] = useState(true)
  const [temperature, setTemperature] = useState(15)
  const [windSpeed, setWindSpeed] = useState(8)
  const [timeOffset, setTimeOffset] = useState(0)
  const [showRadar, setShowRadar] = useState(false)
  const [hasSounds, setHasSounds] = useState(true)
  const [volume, setVolume] = useState(1)
  const [musicPlace, setMusicPlace] = useState<Place | null>(null)
  const [activeVenueKind, setActiveVenueKind] = useState<VenueKind | null>(null)
  const [isVideoPlaying, setIsVideoPlaying] = useState(false)
  const [watercolor] = useState(() => new WatercolorRenderer())

  useEffect(() => watercolor.setRadarFrame(radarFrameUrl), [watercolor, radarFrameUrl])
  useEffect(() => watercolor.setSimulatedRain(simulatedRain), [watercolor, simulatedRain])
  useEffect(() => watercolor.setTimeOffset(timeOffset), [watercolor, timeOffset])
  useEffect(() => {
    watercolor.setSimulatedWeather(isWeatherLive ? null : { temperature, windEast: windSpeed, windSouth: 0 })
  }, [watercolor, isWeatherLive, temperature, windSpeed])

  const listings = useMemo(
    () => [
      // venues whose events are over have nothing left to show
      ...[...((showConcerts && concerts) || []), ...((showStages && stages) || [])].filter(({ entries }) => entries.length > 0),
      ...((showCinemas && cinemas) || []),
    ],
    [showConcerts, concerts, showStages, stages, showCinemas, cinemas],
  )

  const isNight = getSunAltitude(CENTER_MERCATOR, getSunDirection(now + timeOffset * 60 * MINUTE)) < DARK_ALTITUDE
  const currentTemperature = isWeatherLive ? (weather?.temperature ?? temperature) : temperature
  const isWet = simulatedRain > 0.1 || Boolean(weather?.isRaining)
  const conditions = useMemo((): Conditions => {
    const isSnowing = isWet && currentTemperature <= 1
    return { temperature: currentTemperature, isRaining: isWet && !isSnowing, isSnowing, isNight }
  }, [currentTemperature, isWet, isNight])
  useEffect(() => setPace(conditions.isRaining ? RAIN_PACE : 1), [conditions.isRaining])

  const stopScenes = useMemo(() => createStopScenes(vehicles), [vehicles])
  const currentMinute = Math.floor(now / MINUTE) * MINUTE
  const venueScenes = useMemo(
    () => createVenueScenes([...(cinemas ?? []), ...(concerts ?? []), ...(stages ?? [])], currentMinute),
    [cinemas, concerts, stages, currentMinute],
  )
  const guestScenes = useMemo(() => createGuestScenes(places), [places])
  const visitScenes = useMemo(
    () => createVisitScenes(places, [...(cinemas ?? []), ...(concerts ?? []), ...(stages ?? [])]),
    [places, cinemas, concerts, stages],
  )
  const scenes = useMemo(() => [...stopScenes, ...venueScenes, ...guestScenes, ...visitScenes], [stopScenes, venueScenes, guestScenes, visitScenes])

  const { journey, start: startJourney, stop: stopJourney } = useJourney(places, listings)

  const moveCamera = useCallback(([longitude, latitude]: Position, duration: number, isBoarding: boolean) => {
    const { zoom, pitch, bearing } = latestView.current
    setStartView({
      longitude,
      latitude,
      zoom: isBoarding ? Math.max(zoom, SPOT_ZOOM) : zoom,
      pitch,
      bearing,
      transitionInterpolator: RIDE_INTERPOLATOR,
      transitionDuration: duration,
      transitionEasing: isBoarding ? smooth : linear,
    })
  }, [])
  const { ride, start: startRide, stop: stopRide, lookAround, lookBack } = useRide(vehicles, moveCamera)

  useEffect(() => void loadTunes(), [])

  // whoever is followed shares their headphones, except while a trailer or concert was opened
  const tune = hasSounds ? getTune(journey?.walker.taste) : undefined
  useSong({ song: tune, isPaused: isVideoPlaying, volume })

  const stations = useMemo(() => {
    const trainStops = new Set(
      (transit?.trips ?? []).filter(({ type }) => type === 'train').flatMap(({ legs }) => legs.map(({ stop }) => stop)),
    )
    return [...trainStops].map((i): Position => [transit!.stops[i].longitude, transit!.stops[i].latitude])
  }, [transit])
  useSoundscape({
    isEnabled: hasSounds,
    onMusic: setMusicPlace,
    volume,
    isHushed: isVideoPlaying || tune !== undefined,
    viewport,
    map,
    places,
    vehicles,
    stations,
    rain: Math.max(simulatedRain, weather?.isRaining ? 0.6 : 0),
    windSpeed: isWeatherLive ? (weather?.windSpeed ?? 0) : windSpeed,
  })

  const enterCity = (next: City) => {
    setCity(next)
    setHere(next.mainStation)
  }
  const visitCity = (next: City) => {
    stopJourney()
    stopRide()
    enterCity(next)
    flyTo(getCloseView(next), FLIGHT_MS)
  }
  const showPosition = ([longitude, latitude]: Position) => {
    flyTo({ ...CLOSE_VIEW, longitude, latitude, zoom: Math.max(zoom, SPOT_ZOOM) }, SHORT_FLIGHT_MS)
  }
  const flyTo = (view: MapViewState, duration: number) => {
    const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches
    setStartView({ ...view, transitionInterpolator: new FlyToInterpolator(), transitionDuration: isStill ? 0 : duration })
  }
  const followView = ({ longitude, latitude, zoom, transitionDuration }: MapViewState) => {
    setZoom(zoom)
    // a flight already leads to its city
    const next = transitionDuration ? undefined : findCity([longitude, latitude])
    if (next && next !== city) enterCity(next)
  }
  const locate = (position: Position) => {
    const next = findCity(position)
    if (next) visitCity(next)
    setHere(position)
  }

  const loading = useLoading([isMapLoaded, transit !== null, places.length > 0, weather !== null, cinemas !== null, concerts !== null])

  const sendPostcard = async () => {
    const base = map.current?.getMap()
    if (!base || !deck.current?.deck) return
    setIsPainting(true)
    try {
      const time = now + timeOffset * 60 * MINUTE
      const weatherName = conditions.isSnowing ? t('snow', 'Schnee') : conditions.isRaining ? t('rain', 'Regen') : t('dry', 'trocken')
      const note = `${formatTime(time)} · ${Math.round(conditions.temperature)} °C · ${weatherName}`
      const date = new Date(time).toLocaleDateString('de-CH', { timeZone: 'Europe/Zurich' })
      setPostcard(await createPostcard({ map: base, deck: deck.current.deck, city, note, date }))
    } catch (error) {
      console.warn('Could not paint the postcard:', error)
    }
    setIsPainting(false)
  }

  const isBusy = Boolean(journey || ride || story || postcard)
  const { idea, finishIdea } = useIdeas({
    isActive: showIdeas && hasExplored && !isBusy,
    isSmall,
    isQuiet: !hasSounds || volume < LOW_VOLUME,
  })
  useEffect(() => {
    if (activeVenueKind === 'cinema' || activeVenueKind === 'concert') finishIdea(activeVenueKind)
  }, [activeVenueKind, finishIdea])
  useEffect(() => {
    if (musicPlace) finishIdea('music')
  }, [musicPlace, finishIdea])
  useEffect(() => {
    if (tune) finishIdea('headphones')
  }, [tune, finishIdea])

  const showStop = ({ layer, object }: PickingInfo) => setHoveredStop(layer?.id === 'stops' ? object : null)
  const selectSpot = ({ layer, object, coordinate }: PickingInfo, event: { srcEvent: Event }) => {
    const isOnMarker = event.srcEvent.target instanceof Element && event.srcEvent.target.closest('.venue, .story-card, .journey-card')
    if (isOnMarker) return
    const nextStory: Story | null = layer?.id === 'stories' ? object : null
    setStory(nextStory)
    if (nextStory) finishIdea(nextStory.kind)

    if (layer?.id === 'walkers' && object) {
      stopRide()
      void startJourney(object)
      finishIdea('person')
    }
    if (layer?.id === 'vehicles' && object) {
      const { vehicle } = object as PlacedVehicle
      if (vehicle.trip.type === 'tram') {
        stopJourney()
        startRide(vehicle)
        finishIdea('tram')
      }
    }

    if (layer?.id === 'critters' && object) {
      setGreeting({ critter: (object as { critter: Critter }).critter, at: Date.now() })
      finishIdea('animal')
    }

    // drawings are part of the ground
    const isGround = !layer || layer.id === 'landmarks'
    if (coordinate && isGround) setHere([coordinate[0], coordinate[1]])
  }

  const missingProgram = t(' (no program loaded)', ' (kein Programm geladen)')

  // the panels take on the color of what is open
  const getActiveTint = () => {
    if (ride) return ride.vehicle.trip.color
    if (journey) return getPersonTint(journey.walker.character.name)
    if (story && zoom >= ZOOMS.icons) return TINTS[story.kind]
    if (activeVenueKind) return TINTS[activeVenueKind]
    return hoveredStop && zoom >= ZOOMS.icons ? TINTS.stop : undefined
  }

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
    createReachLayer(reach, zoom),
    new BellLayer({ id: 'bells', visible: zoom >= ZOOMS.landmarks }),
    createLandmarkLayer(zoom, isNight),
    new CritterLayer({ id: 'critters', isNight, isWarm: conditions.temperature >= WARM_DEGREES, greeting, pickable: true, visible: zoom >= ZOOMS.landmarks }),
    createStopLayer(transit?.stops ?? NOTHING, zoom >= ZOOMS.icons),
    new MusicLayer({ id: 'music', place: musicPlace }),
    ...createPlaceLayers(places, zoom),
    new WalkerLayer({ id: 'walkers', walkers, scenes, conditions, journey, pickable: true, visible: zoom >= ZOOMS.walkers }),
    new VehicleLayer({ id: 'vehicles', vehicles, pickable: true }),
    createStoryLayer(zoom),
    createHereLayer(here),
    new BirdLayer({ id: 'birds', visible: !isNight && zoom >= ZOOMS.landmarks }),
    new AircraftLayer({ id: 'aircraft', aircraft, pickable: true }),
  ]

  return (
    <div className={['app', isNight && 'night', isSmall && 'small'].filter(Boolean).join(' ')} style={{ '--tint': getActiveTint() } as CSSProperties}>
      <DeckGL
        ref={deck}
        initialViewState={startView}
        controller
        layers={layers}
        parameters={FLAT_PARAMETERS}
        pickingRadius={6}
        getTooltip={(info) => (isSmall && opensCard(info) ? null : getTooltip(info, places, listings, ride?.vehicle.trip.id))}
        // a flight starts while deck.gl renders, when no state may change
        onViewStateChange={({ viewState, interactionState }) => {
          latestView.current = viewState as MapViewState
          const { isDragging, isPanning, isRotating, isZooming } = interactionState
          queueMicrotask(() => {
            followView(viewState as MapViewState)
            if (isDragging) lookAround()
            if (isDragging || isPanning || isRotating || isZooming) setHasExplored(true)
          })
        }}
        onHover={showStop}
        onClick={selectSpot}
      >
        {({ viewport, viewState }: { viewport: Viewport; viewState: MapViewState }) => (
          <>
            {/* the map lies beneath the canvas of deck.gl, the markers above it */}
            <Map ref={map} onLoad={() => setIsMapLoaded(true)} mapStyle={MAP_STYLE} viewState={getMapViewState(viewState, viewport)} style={BASE_MAP_CSS}>
              <Layer {...watercolor.layer} beforeId={FIRST_LABEL_LAYER_ID} />
            </Map>
            <ViewObserver viewport={viewport} isRiding={Boolean(ride)} onSettle={setViewport} />
            <VenueMarkers listings={listings} viewport={viewport} isHushed={tune !== undefined} onPlay={setIsVideoPlaying} onActivate={setActiveVenueKind} />
            <Leaving value={zoom >= ZOOMS.icons ? story : null}>
              {(story) => <StoryCard key={story.id} story={story} viewport={viewport} onClose={() => setStory(null)} />}
            </Leaving>
            <Leaving value={zoom >= ZOOMS.icons ? hoveredStop : null}>
              {(stop) => <StopCard key={stop.id} stop={stop} viewport={viewport} now={now} />}
            </Leaving>
          </>
        )}
      </DeckGL>
      <Leaving value={journey}>
        {(journey) => <JourneyCard key={journey.walker.character.name} journey={journey} onClose={stopJourney} onShow={showPosition} />}
      </Leaving>
      <Leaving value={ride}>
        {(ride) => <RideCard key={ride.vehicle.trip.id} ride={ride} onLookBack={lookBack} onClose={stopRide} />}
      </Leaving>
      {!isSmall && <HerePanel
        reach={reach}
        stops={transit?.stops ?? NOTHING}
        places={places}
        listings={listings}
        now={now}
        onLocate={locate}
      />}
      <CityPanel
        city={city}
        isSmall={isSmall}
        weather={weather}
        now={now}
        vehicles={vehicles}
        walkerCount={walkerCount}
        openPlaceCount={openPlaceCount}
        aircraftCount={aircraft.length}
        onVisit={visitCity}
        idea={showIdeas ? idea : null}
        isPainting={isPainting}
        onSendPostcard={() => {
          finishIdea('postcard')
          void sendPostcard()
        }}
      >
        <label>
          {t('Time', 'Zeit')}
          <input
            type="range"
            min={-12}
            max={12}
            step={0.25}
            value={timeOffset}
            onChange={(event) => {
              setTimeOffset(event.target.valueAsNumber)
              finishIdea('time')
            }}
          />
          {timeOffset === 0 ? t('now', 'jetzt') : `${timeOffset > 0 ? '+' : ''}${timeOffset} h`}
        </label>
        <label>
          {t('Simulated rain', 'Simulierter Regen')}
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
          {t('Live temperature and wind', 'Aktuelle Temperatur und Wind')}
        </label>
        {!isWeatherLive && (
          <>
            <label>
              {t('Temperature', 'Temperatur')}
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
          <input type="checkbox" checked={hasSounds} onChange={(event) => setHasSounds(event.target.checked)} />
          {t('Sounds of the city', 'Klänge der Stadt')}
        </label>
        {hasSounds && (
          <label>
            {t('Volume', 'Lautstärke')}
            <input
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={volume}
              onChange={(event) => {
                const next = event.target.valueAsNumber
                setVolume(next)
                if (next > volume && next >= LOW_VOLUME) finishIdea('volume')
              }}
            />
          </label>
        )}
        <label>
          <input type="checkbox" checked={showIdeas} onChange={(event) => setShowIdeas(event.target.checked)} />
          {t('Show ideas', 'Ideen anzeigen')}
        </label>
        <label>
          <input type="checkbox" checked={showRadar} onChange={(event) => setShowRadar(event.target.checked)} />
          {t('Show radar colors', 'Radarfarben anzeigen')}
        </label>
        <label>
          <input type="checkbox" checked={showCinemas} onChange={(event) => setShowCinemas(event.target.checked)} />
          {t('Show cinemas', 'Kinos anzeigen')}
          {!cinemas && missingProgram}
        </label>
        <label>
          <input type="checkbox" checked={showConcerts} onChange={(event) => setShowConcerts(event.target.checked)} />
          {t('Show concerts', 'Konzerte anzeigen')}
          {!concerts && missingProgram}
        </label>
        <label>
          <input type="checkbox" checked={showStages} onChange={(event) => setShowStages(event.target.checked)} />
          {t('Show theaters', 'Theater anzeigen')}
          {!stages && missingProgram}
        </label>
      </CityPanel>
      <Leaving value={postcard}>
        {(postcard) => <PostcardDialog postcard={postcard} cityName={getCityName(city)} onClose={() => setPostcard(null)} />}
      </Leaving>
      {loading.progress >= 1 && (
        <Hint text={t('Move around and zoom in to explore!', 'Beweg dich umher und zoom hinein, um die Stadt zu entdecken!')} isVisible={!hasExplored} />
      )}
      <Hint key={idea.id} text={t(...idea.text)} isVisible={idea.isVisible} />
      {loading.isVisible && <LoadingScreen progress={loading.progress} isNight={isNight} />}
      <Credits />
    </div>
  )
}

function linear(t: number) {
  return t
}

function smooth(t: number) {
  return t * t * (3 - 2 * t)
}

/** Whether a tap shows a card, next to which a tooltip would say the same. */
function opensCard({ layer, object }: PickingInfo) {
  return layer?.id === 'walkers' || (layer?.id === 'vehicles' && (object as PlacedVehicle | undefined)?.vehicle.trip.type === 'tram')
}

function getCloseView({ mainStation: [longitude, latitude] }: City): MapViewState {
  return { longitude, latitude, ...CLOSE_VIEW }
}

/** Converts a position to mercator coordinates from 0 to 1, from the northwest. */
function toMercator([longitude, latitude]: Position): Position {
  const sine = Math.sin((latitude * Math.PI) / 180)
  return [longitude / 360 + 0.5, 0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)]
}

function getMapViewState({ longitude, latitude, zoom, pitch = 0, bearing = 0 }: MapViewState, { width, height }: Viewport) {
  return { longitude, latitude, zoom, pitch, bearing, padding: NO_PADDING, width, height }
}

export default App
