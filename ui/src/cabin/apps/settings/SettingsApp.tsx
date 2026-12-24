import { type CSSProperties, type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { NoteGlyph, PauseGlyph, PlayGlyph } from '../music/glyphs'
import { useNowPlayingTrack } from '../../dashboard/useNowPlaying'
import { smoothThrough } from './curve'
import { useWallpapers } from '../../state/looks'
import { pickVariant, prepareWallpaper } from '../../wallpapers'
import { type Appearance, resolveAppearance } from '../../state/appearance'
import { REFRESH_RATES, type RefreshRate } from '../../state/refreshRate'
import { useAppIcon, useLook, useScreenProfile } from '../../state/hooks'
import { engineName, SEARCH_ENGINES } from '../safari/address'
import {
  CLEAR_TIMEFRAMES,
  type ClearTimeframe,
  clearHistory,
  setEngine,
  setPageColour,
  setTabBar,
  timeframeStart,
  useSafari,
} from '../safari/safari'
import { timeframeName } from '../safari/SafariApp'
import { DASHBOARD_WIDGETS, type DashboardWidget, useCabin, useLive } from '../../state/store'
import { useText } from '../../state/text'
import { TEXT_SIZES } from '../../state/textSize'
import { DEFAULT_ICON_SIZE, ICON_PERCENTAGES } from '../../state/iconSize'
import { AppearanceGlyph, CheckGlyph, ChevronGlyph, ClockGlyph, DashboardGlyph, DisplayGlyph, MapGlyph, NowPlayingGlyph, SoundGlyph, SunGlyph, WallpaperGlyph } from './glyphs'
import { type SettingsPage, useSettings } from './settings'
import { usePlugins } from '../../plugins/runtime'
import './settings.css'
import { cabClock, EQUALIZER_BANDS, EQUALIZER_MOST, type Equalizer, isInHost, postToHost } from '../../../shared/host'

/**
 * The Settings app, in iOS 26's Settings look: a large title, inset grouped cards, coloured tiles, chevrons
 * and pill switches, in Apple's colours (shell/apple.css). Only the player's own CarPlay choices live here;
 * WestPlay's management (the cab's sound, the companion's options) belongs to the companion window.
 *
 * Appearance (including text and icon sizes), Wallpaper, the Dashboard's widgets, Now Playing's album art, the Equalizer, and the
 * clock's 24-hour time.
 */
export function SettingsApp() {
  const text = useText()
  const page = useSettings((state) => state.page)
  const went = useSettings((state) => state.went)
  // Opened again, the page it was left on comes with the window, without a slide of its own.
  useEffect(() => () => useSettings.setState({ went: 'none' }), [])
  return (
    <section className="app-panel settings-app" aria-label={text.apps.settings}>
      <div key={page} className={`settings-page went-${went}`}>
        <PageContent page={page} />
      </div>
    </section>
  )
}

function PageContent({ page }: { page: SettingsPage }) {
  switch (page) {
    case 'list':
      return <ListPage />
    case 'appearance':
      return <AppearancePage />
    case 'wallpaper':
      return <WallpaperPage />
    case 'display':
      return <DisplayPage />
    case 'dashboard':
      return <DashboardPage />
    case 'maps':
      return <MapsPage />
    case 'nowPlaying':
      return <NowPlayingPage />
    case 'sound':
      return <SoundPage />
    case 'equalizer':
      return <EqualizerPage />
    case 'textSize':
      return <TextSizePage />
    case 'iconSize':
      return <IconSizePage />
    case 'dateTime':
      return <DateTimePage />
    case 'safari':
      return <SafariPage />
    case 'searchEngine':
      return <SearchEnginePage />
    case 'clearHistory':
      return <ClearHistoryPage />
  }
}

/** The appearance the mode asks for now (before a wallpaper with one variant only overrules it). */
function useWantedAppearance(): Appearance {
  const mode = useCabin((state) => state.appearanceMode)
  const gameTime = useLive((state) => (state.telemetry ? cabClock(state.telemetry, state.clockShift) : null))
  const lowBeam = useLive((state) => state.telemetry?.lowBeam ?? false)
  return resolveAppearance(mode, { gameTime, lowBeam })
}

function ListPage() {
  const text = useText()
  const open = useSettings((state) => state.open)
  const safariIcon = useAppIcon('safari')
  const mode = useCabin((state) => state.appearanceMode)
  const wanted = useWantedAppearance()
  return (
    <Page title={text.apps.settings} list>
      <Group>
        <NavRow
          tile="var(--apple-blue)"
          icon={<AppearanceGlyph />}
          label={text.settings.appearance}
          value={mode === 'auto' ? text.settings.automatic : text.settings[wanted]}
          onOpen={() => open('appearance')}
        />
        <NavRow
          tile="var(--apple-cyan)"
          icon={<WallpaperGlyph />}
          label={text.settings.wallpaper}
          onOpen={() => open('wallpaper')}
        />
        {/* Below Appearance and Wallpaper: the screen's own rate, and what it gives up to run lighter. */}
        <NavRow
          tile="var(--apple-purple)"
          icon={<DisplayGlyph />}
          label={text.settings.displayPerformance}
          onOpen={() => open('display')}
        />
      </Group>
      <Group>
        <NavRow
          tile="var(--apple-indigo)"
          icon={<DashboardGlyph />}
          label={text.settings.dashboard}
          onOpen={() => open('dashboard')}
        />
        <NavRow
          tile="var(--apple-pink)"
          icon={<NowPlayingGlyph />}
          label={text.nowPlaying}
          onOpen={() => open('nowPlaying')}
        />
        {/* The map's own: the traffic lights and the camera that follows the truck's speed. */}
        <NavRow
          tile="var(--apple-green)"
          icon={<MapGlyph />}
          label={text.settings.maps}
          onOpen={() => open('maps')}
        />
      </Group>
      <Group>
        <NavRow
          tile="var(--apple-red)"
          icon={<SoundGlyph />}
          label={text.settings.sound}
          onOpen={() => open('sound')}
        />
      </Group>
      <Group>
        <NavRow
          tile="var(--apple-gray)"
          icon={<ClockGlyph />}
          label={text.settings.dateTime}
          onOpen={() => open('dateTime')}
        />
      </Group>
      <Group>
        <NavRow
          tile="transparent"
          icon={<img className="settings-app-icon" src={safariIcon} alt="" />}
          label={text.apps.safari}
          onOpen={() => open('safari')}
        />
      </Group>
    </Page>
  )
}

/** Safari's settings, as iOS's Settings › Apps › Safari has them (those the cab's Safari has): its search engine,
 * the tab bar (Separate or Compact, and Show Color in Tab Bar), and History and Website Data. */
function SafariPage() {
  const text = useText()
  const open = useSettings((state) => state.open)
  const engine = useSafari((state) => state.engine)
  const tabBar = useSafari((state) => state.tabBar)
  const tinted = useSafari((state) => state.pageColour)
  return (
    <Page title={text.apps.safari}>
      <Group>
        <NavRow label={text.safari.searchEngine} value={engineName(engine)} onOpen={() => open('searchEngine')} />
      </Group>
      <Group header={text.safari.tabs}>
        <CheckRow label={text.safari.separateTabBar} on={tabBar === 'separate'} onPick={() => setTabBar('separate')} />
        <CheckRow label={text.safari.compactTabBar} on={tabBar === 'compact'} onPick={() => setTabBar('compact')} />
        <SwitchRow label={text.safari.showColor} on={tinted} onToggle={setPageColour} />
      </Group>
      <Group header={text.safari.historyAndData}>
        <button type="button" className="settings-row settings-action" onClick={() => open('clearHistory')}>
          {text.safari.clearData}
        </button>
      </Group>
    </Page>
  )
}

/** Clear History and Website Data, as Safari's sheet: how much (a timeframe), Close All Tabs, and Clear History. */
function ClearHistoryPage() {
  const text = useText()
  const back = useSettings((state) => state.back)
  const count = useSafari((state) => state.tabs.length)
  const [timeframe, setTimeframe] = useState<ClearTimeframe>('lastHour')
  const [closeTabs, setCloseTabs] = useState(false)
  return (
    <Page title={text.safari.clearHistory}>
      <Group header={text.safari.clearTimeframe}>
        {CLEAR_TIMEFRAMES.map((choice) => (
          <CheckRow
            key={choice}
            label={timeframeName(choice, text)}
            on={timeframe === choice}
            onPick={() => setTimeframe(choice)}
          />
        ))}
      </Group>
      <Group header={text.safari.additionalOptions} footer={text.safari.closesTabs(count)}>
        <SwitchRow label={text.safari.closeAllTabs} on={closeTabs} onToggle={setCloseTabs} />
      </Group>
      <Group>
        <button
          type="button"
          className="settings-row settings-action destructive"
          onClick={() => {
            clearHistory(timeframeStart(timeframe, Date.now()), closeTabs)
            back()
          }}
        >
          {text.safari.clearHistory}
        </button>
      </Group>
    </Page>
  )
}

/** Safari's search engine (owner 2026-11-07: the player picks; Google as an iPad's starts). */
function SearchEnginePage() {
  const text = useText()
  const engine = useSafari((state) => state.engine)
  return (
    <Page title={text.safari.searchEngine}>
      <Group>
        {SEARCH_ENGINES.map((choice) => (
          <CheckRow key={choice} label={engineName(choice)} on={engine === choice} onPick={() => setEngine(choice)} />
        ))}
      </Group>
    </Page>
  )
}

/** Date & Time: 24-Hour Time, as iOS's (owner 2026-10-28); off, every time WestPlay shows is 12-hour, with AM and
 * PM but in the sidebar. */
function DateTimePage() {
  const text = useText()
  const hours24 = useCabin((state) => state.hours24)
  const setHours24 = useCabin((state) => state.setHours24)
  return (
    <Page title={text.settings.dateTime}>
      <Group>
        <SwitchRow label={text.settings.hours24} on={hours24} onToggle={setHours24} />
      </Group>
    </Page>
  )
}

/** Light or Dark, each a little picture of the screen, and Automatic (iOS's Display & Brightness). */
function AppearancePage() {
  const text = useText()
  const mode = useCabin((state) => state.appearanceMode)
  const setMode = useCabin((state) => state.setAppearanceMode)
  const wanted = useWantedAppearance()
  // The Vehicle Bar: only on a screen that has one (the truck's own bar, beside WestPlay).
  const hasBar = useScreenProfile().oemStrip !== null
  const oemMode = useCabin((state) => state.oemMode)
  const chooseOemMode = useCabin((state) => state.chooseOemMode)
  const reduceTransparency = useCabin((state) => state.reduceTransparency)
  const setReduceTransparency = useCabin((state) => state.setReduceTransparency)
  // Performance Mode keeps the surfaces flat too (store.ts's choosePerformanceMode): the row reads on
  // while it is, and turning it off here leaves that mode — the switch would do nothing otherwise.
  const open = useSettings((state) => state.open)
  return (
    <Page title={text.settings.appearance}>
      <Group footer={text.settings.automaticFooter}>
        <div className="appearance-choices">
          {(['light', 'dark'] as const).map((appearance) => (
            <button
              key={appearance}
              type="button"
              className="appearance-choice"
              aria-pressed={wanted === appearance}
              onClick={() => setMode(appearance)}
            >
              <ScreenPicture appearance={appearance} />
              <span className="appearance-name">{text.settings[appearance]}</span>
              <span className={wanted === appearance ? 'settings-radio on' : 'settings-radio'}>
                {wanted === appearance && <CheckGlyph />}
              </span>
            </button>
          ))}
        </div>
        <SwitchRow
          label={text.settings.automatic}
          on={mode === 'auto'}
          // Off, it keeps what Automatic shows now.
          onToggle={(on) => setMode(on ? 'auto' : wanted)}
        />
      </Group>
      <Group header={text.settings.brightness}>
        <BrightnessSlider />
      </Group>
      <Group>
        <NavRow label={text.settings.textSize} onOpen={() => open('textSize')} />
        <NavRow label={text.settings.iconSize} onOpen={() => open('iconSize')} />
        <SwitchRow
          label={text.settings.reduceTransparency}
          on={reduceTransparency}
          onToggle={(on) => {
            setReduceTransparency(on)
            // Performance Mode keeps the surfaces flat too (store.ts): turning this off leaves it, or
            // the switch would do nothing while that mode is on.
            
          }}
        />
      </Group>
      {hasBar && (
        <Group footer={text.settings.vehicleBarFooter}>
          <SwitchRow
            label={text.settings.vehicleBar}
            on={oemMode === 'auto'}
            onToggle={(on) => chooseOemMode(on ? 'auto' : 'off')}
          />
        </Group>
      )}
    </Page>
  )
}

/**
 * The screen's brightness, as iOS's (Display & Brightness): a slider between a small and a large sun, dragged or
 * tapped, the screen following it at once. Its light is scaled by the host, for everything on the screen
 * (store.ts `brightness`).
 */
function BrightnessSlider() {
  const text = useText()
  const level = useCabin((state) => state.brightness)
  const setLevel = useCabin((state) => state.setBrightness)
  const track = useRef<HTMLDivElement>(null)
  const [held, setHeld] = useState(false)
  const follow = (event: PointerEvent) => {
    const box = track.current?.getBoundingClientRect()
    if (!box || box.width === 0) return
    setLevel(Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)))
  }
  const at = `${level * 100}%`
  return (
    <div className="text-size-row">
      <span className="brightness-sun">
        <SunGlyph />
      </span>
      <div
        ref={track}
        className={held ? 'text-size-track dragging' : 'text-size-track'}
        data-own-drag
        role="slider"
        aria-label={text.settings.brightness}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(level * 100)}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          setHeld(true)
          follow(event)
        }}
        onPointerMove={(event) => held && follow(event)}
        onPointerUp={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}
      >
        <span className="text-size-line" />
        <span className="brightness-fill" style={{ width: at }} />
        <span className="text-size-thumb" style={{ left: at }} />
      </div>
      <span className="brightness-sun">
        <SunGlyph large />
      </span>
    </div>
  )
}

/**
 * The apps' text size, as iOS's Text Size (owner 2026-10-22): its own text at the size chosen, and a slider
 * of nine steps between a small and a large A, dragged or tapped (state/textSize.ts).
 */
function TextSizePage() {
  const text = useText()
  const step = useCabin((state) => state.textSize)
  const setStep = useCabin((state) => state.setTextSize)
  return (
    <Page title={text.settings.textSize}>
      <p className="text-size-about">{text.settings.textSizeAbout}</p>
      <Group>
        <SizeSlider
          label={text.settings.textSize}
          steps={TEXT_SIZES.length}
          step={step}
          setStep={setStep}
          small={<span className="text-size-a small">A</span>}
          large={<span className="text-size-a large">A</span>}
        />
      </Group>
    </Page>
  )
}

function IconSizePage() {
  const { settings } = useText()
  const mapIcon = useAppIcon('maps')
  const step = useCabin((state) => state.iconSize)
  const setStep = useCabin((state) => state.setIconSize)
  const percent = `${ICON_PERCENTAGES[step]}%`
  const vehicleDefault = `100% · ${settings.vehicleDefault}`
  return (
    <Page title={settings.iconSize}>
      <p className="text-size-about">{settings.iconSizeAbout}</p>
      <div className="icon-size-preview">
        <img src={mapIcon} alt="" />
        <output className="icon-size-value">{percent}</output>
      </div>
      <Group>
        <SizeSlider
          label={settings.iconSize}
          steps={ICON_PERCENTAGES.length}
          step={step}
          setStep={setStep}
          valueText={step === DEFAULT_ICON_SIZE ? vehicleDefault : percent}
          middleLabel={vehicleDefault}
          small={`${ICON_PERCENTAGES[0]}%`}
          large={`${ICON_PERCENTAGES[ICON_PERCENTAGES.length - 1]}%`}
        />
      </Group>
    </Page>
  )
}

interface SizeSliderProps {
  label: string
  steps: number
  step: number
  setStep: (step: number) => void
  valueText?: string
  middleLabel?: string
  small: ReactNode
  large: ReactNode
}

/** While dragging, the thumb follows the pointer continuously and the preference follows its nearest tick. */
function SizeSlider({ label, steps, step, setStep, valueText, small, large, middleLabel }: SizeSliderProps) {
  const track = useRef<HTMLDivElement>(null)
  // Where along the track the finger is while it drags (0 to 1), `null` otherwise.
  const [held, setHeld] = useState<number | null>(null)
  const last = steps - 1
  const follow = (event: PointerEvent) => {
    const box = track.current?.getBoundingClientRect()
    if (!box || box.width === 0) return
    const along = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width))
    setHeld(along)
    const nearest = Math.round(along * last)
    if (nearest !== step) setStep(nearest)
  }
  const at = (index: number) => `${(index / last) * 100}%`
  return (
    <div className={middleLabel ? 'text-size-row with-caption' : 'text-size-row'}>
      <span aria-hidden>{small}</span>
      <div
        ref={track}
        className={held === null ? 'text-size-track' : 'text-size-track dragging'}
        data-own-drag
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={step}
        aria-valuetext={valueText}
        onKeyDown={(event) => {
          const next: Partial<Record<string, number>> = {
            ArrowLeft: step - 1, ArrowDown: step - 1, ArrowRight: step + 1, ArrowUp: step + 1, Home: 0, End: last,
          }
          const target = next[event.key]
          if (target === undefined) return
          event.preventDefault()
          setStep(Math.max(0, Math.min(last, target)))
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          follow(event)
        }}
        onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && follow(event)}
        onPointerUp={(event) => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
          follow(event)
          setHeld(null)
        }}
        onPointerCancel={() => setHeld(null)}
        onLostPointerCapture={() => setHeld(null)}
      >
        <span className="text-size-line" />
        {Array.from({ length: steps }, (_, index) => (
          <span key={index} className="text-size-tick" style={{ left: at(index) }} />
        ))}
        <span className="text-size-thumb" style={{ left: held === null ? at(step) : `${held * 100}%` }} />
        {middleLabel && <span className="icon-size-default" aria-hidden>{middleLabel}</span>}
      </div>
      <span aria-hidden>{large}</span>
    </div>
  )
}

/** A little picture of the screen in an appearance: a wallpaper, the sidebar and the Dashboard's widgets. */
function ScreenPicture({ appearance }: { appearance: Appearance }) {
  return (
    <span className={`screen-picture ${appearance}`} aria-hidden>
      <span className="screen-picture-sidebar" />
      <span className="screen-picture-widget large" />
      <span className="screen-picture-widget" />
      <span className="screen-picture-widget" />
    </span>
  )
}

function WallpaperPage() {
  const text = useText()
  const wallpaperId = useCabin((state) => state.wallpaperId)
  const setWallpaper = useCabin((state) => state.setWallpaper)
  const wallpapers = useWallpapers()
  const { appearance } = useLook()
  const rotate = useCabin((state) => state.rotateWallpaper)
  const setRotate = useCabin((state) => state.setRotateWallpaper)
  const pair = useCabin((state) => state.wallpapersByAppearance)
  const setPair = useCabin((state) => state.setWallpapersByAppearance)
  const light = useCabin((state) => state.wallpaperLight)
  const dark = useCabin((state) => state.wallpaperDark)
  const setFor = useCabin((state) => state.setWallpaperFor)
  return (
    <Page title={text.settings.wallpaper}>
      {/* Above the wallpapers, as a choice of its own (owner 2026-10-30). The two switches are exclusive: the
          store switches one off when the other comes on. */}
      <Group footer={text.settings.wallpaperRotationNote}>
        <SwitchRow label={text.settings.wallpaperRotation} on={rotate} onToggle={setRotate} />
      </Group>
      <Group footer={text.settings.wallpapersByAppearanceNote}>
        <SwitchRow label={text.settings.wallpapersByAppearance} on={pair} onToggle={setPair} />
      </Group>
      {pair ? (
        <>
          <WallpaperChoices
            header={text.settings.wallpaperLight}
            look="light"
            chosen={light}
            onChoose={(id) => setFor('light', id)}
          />
          <WallpaperChoices
            header={text.settings.wallpaperDark}
            look="dark"
            chosen={dark}
            onChoose={(id) => setFor('dark', id)}
          />
        </>
      ) : (
        <Group>
          <div className="wallpaper-choices">
            {wallpapers.map((wallpaper) => (
              <button
                key={wallpaper.id}
                type="button"
                className="wallpaper-choice"
                aria-pressed={wallpaper.id === wallpaperId}
                onClick={() => setWallpaper(wallpaper.id)}
              >
                <WallpaperThumbnail src={pickVariant(wallpaper, appearance).src} />
                <span className="wallpaper-name">{wallpaper.name}</span>
              </button>
            ))}
          </div>
        </Group>
      )}
    </Page>
  )
}

/** Thumbnails, each drawn once from its wallpaper: the files are up to 4000 px wide. */
const thumbnails = new Map<string, Promise<string>>()

function WallpaperThumbnail({ src }: { src: string }) {
  const [thumbnail, setThumbnail] = useState<string | null>(null)
  useEffect(() => {
    let current = true
    let made = thumbnails.get(src)
    if (!made) {
      made = prepareWallpaper(src, THUMBNAIL_WIDTH, (THUMBNAIL_WIDTH * 9) / 16).catch(() => src)
      thumbnails.set(src, made)
    }
    void made.then((url) => current && setThumbnail(url))
    return () => {
      current = false
    }
  }, [src])
  return thumbnail ? <img src={thumbnail} alt="" /> : <span className="wallpaper-thumbnail-empty" />
}

/** Twice a thumbnail's width on the screen, so it stays sharp. */
const THUMBNAIL_WIDTH = 600

/** Which widgets the Dashboard shows (turn-by-turn always does while there's a route), and whether its map fills
 * it while driving (dashboard/idle.ts). */
function DashboardPage() {
  const text = useText()
  const widgets = useCabin((state) => state.dashboardWidgets)
  const setWidget = useCabin((state) => state.setDashboardWidget)
  const photo = useCabin((state) => state.dashboardPhoto)
  const setPhoto = useCabin((state) => state.setDashboardPhoto)
  const wallpapers = useWallpapers()
  const { appearance } = useLook()
  const mapGrows = useCabin((state) => state.mapGrows)
  const setMapGrows = useCabin((state) => state.setMapGrows)
  const names: Record<DashboardWidget, string> = {
    nowPlaying: text.nowPlaying,
    destination: text.destination,
    weather: text.apps.weather,
    photo: text.settings.photoWidget,
    vehicle: text.vehicleApp.condition,
  }
  return (
    <Page title={text.settings.dashboard}>
      <Group header={text.settings.widgets}>
        {DASHBOARD_WIDGETS.map((widget) => (
          <SwitchRow key={widget} label={names[widget]} on={widgets[widget]} onToggle={(on) => setWidget(widget, on)} />
        ))}
      </Group>
      {/* The photo widget's picture: the gallery's own wallpapers, or the one on screen (owner 2026-11-03: it
          picks from the wallpaper gallery once the widget is on). */}
      {widgets.photo && (
        <Group header={text.settings.photoChoose} footer={text.settings.photoWidgetNote}>
          <div className="wallpaper-choices">
            <button type="button" className="wallpaper-choice" aria-pressed={photo === ''} onClick={() => setPhoto('')}>
              <span className="wallpaper-thumbnail-empty photo-follow">{text.settings.photoFollow}</span>
              <span className="wallpaper-name">{text.settings.wallpaper}</span>
            </button>
            {wallpapers.map((wallpaper) => (
              <button
                key={wallpaper.id}
                type="button"
                className="wallpaper-choice"
                aria-pressed={wallpaper.id === photo}
                onClick={() => setPhoto(wallpaper.id)}
              >
                <WallpaperThumbnail src={pickVariant(wallpaper, appearance).src} />
                <span className="wallpaper-name">{wallpaper.name}</span>
              </button>
            ))}
          </div>
        </Group>
      )}
      <Group footer={text.settings.mapWhileDrivingFooter}>
        <SwitchRow label={text.settings.mapWhileDriving} on={mapGrows} onToggle={setMapGrows} />
      </Group>
    </Page>
  )
}

/** The album art on Now Playing and in Music. */
function NowPlayingPage() {
  const text = useText()
  const albumArt = useCabin((state) => state.albumArt)
  const setAlbumArt = useCabin((state) => state.setAlbumArt)
  return (
    <Page title={text.nowPlaying}>
      <Group>
        <SwitchRow label={text.settings.showAlbumArt} on={albumArt} onToggle={setAlbumArt} />
      </Group>
    </Page>
  )
}

/** Sound: the Equalizer (more of the sound's settings may come here). */
function SoundPage() {
  const text = useText()
  const open = useSettings((state) => state.open)
  const custom = useCabin((state) => state.equalizerCustom)
  const spatial = useCabin((state) => state.spatial)
  const setSpatial = useCabin((state) => state.setSpatial)
  const outsideCut = useCabin((state) => state.outsideCut)
  const setOutsideCut = useCabin((state) => state.setOutsideCut)
  return (
    <Page title={text.settings.sound}>
      {/* The truck's own speakers, placed in its cab: off, the sound plays as it is (Settings › Sound). */}
      <Group footer={text.settings.spatialFooter}>
        <SwitchRow label={text.settings.spatial} on={spatial} onToggle={setSpatial} />
        {/* 车外视角的音量削减（owner 2026-12-24）：只在空间音效打开时可点——关掉空间音效时
            声音本来就按原样播放，这条没有意义。 */}
        <SwitchRow
          label={text.settings.outsideCut}
          on={outsideCut}
          onToggle={setOutsideCut}
          disabled={!spatial}
        />
      </Group>
      <Group>
        <NavRow
          label={text.settings.equalizer}
          value={custom ? text.settings.custom : text.settings.recommended}
          onOpen={() => open('equalizer')}
        />
      </Group>
    </Page>
  )
}

/**
 * The players' tone, as iOS 27's AirPods Equalizer (owner 2026-10-22): Recommended (the speakers as tuned) or
 * Custom (the player's own curve, kept while Recommended plays); the track playing, to hear it by; and the
 * curve over its three bands, Low, Mid and High, each dragged up or down (one for every truck, ±6 dB).
 */
function EqualizerPage() {
  const text = useText()
  const custom = useCabin((state) => state.equalizerCustom)
  const curve = useCabin((state) => state.equalizer)
  const choose = useCabin((state) => state.chooseEqualizer)
  const reset = useCabin((state) => state.resetEqualizer)
  const flat = EQUALIZER_BANDS.every((band) => curve[band] === 0)
  // The music's spectrum, for the graph's waveform, while the page is open.
  useEffect(() => {
    if (!isInHost()) return
    postToHost({ type: 'spectrum', on: true })
    return () => postToHost({ type: 'spectrum', on: false })
  }, [])
  return (
    <Page title={text.settings.equalizer}>
      <Group footer={text.settings.equalizerFooter}>
        <CheckRow label={text.settings.recommended} on={!custom} onPick={() => choose(false)} />
        <CheckRow label={text.settings.custom} on={custom} onPick={() => choose(true)} />
      </Group>
      <Group>
        <TrackRow />
        {/* In a box of its own: the card's separator lines are drawn before its rows, which an svg can't take. */}
        <div>
          <EqualizerGraph />
        </div>
      </Group>
      <Group>
        <button type="button" className="settings-row settings-action" disabled={!custom || flat} onClick={reset}>
          {text.settings.resetEqualizer}
        </button>
      </Group>
    </Page>
  )
}

/** A row picked from those in its card, a blue tick on the one picked. */
function CheckRow({ label, on, onPick }: { label: string; on: boolean; onPick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} className="settings-row" onClick={onPick}>
      <span className="settings-label">{label}</span>
      {on && (
        <span className="settings-check">
          <CheckGlyph />
        </span>
      )}
    </button>
  )
}

/** The track Now Playing shows (the Dashboard's), to hear the tone by: its cover, title and artist, and a
 * button to play or pause it; none, an empty cover and the button greyed. */
function TrackRow() {
  const text = useText()
  const track = useNowPlayingTrack()
  const albumArt = useCabin((state) => state.albumArt)
  const cover = albumArt ? (track?.artwork ?? null) : null
  return (
    <div className="eq-track">
      <span className="eq-track-art">{cover ? <img src={cover} alt="" /> : track && <NoteGlyph size={32} />}</span>
      <span className="eq-track-lines">
        {track && <span className="eq-track-title">{track.title}</span>}
        {track && <span className="eq-track-by">{track.by}</span>}
      </span>
      <button
        type="button"
        className="eq-track-play"
        aria-label={track?.playing ? text.pause : text.play}
        disabled={!track?.playPause}
        onClick={() => track?.playPause?.()}
      >
        {track?.playing ? <PauseGlyph size={34} /> : <PlayGlyph size={34} />}
      </button>
    </div>
  )
}

/** The graph's drawing, in its own units: its width and height, where the three bands stand across it, and
 * how high a band is from its dB (flat in the middle, ±EQUALIZER_MOST at the top and bottom margins). */
const GRAPH = { width: 600, height: 300, top: 24, bottom: 236 }
const BAND_AT: Record<keyof Equalizer, number> = { bass: 100, mid: 300, treble: 500 }
const heightOf = (db: number) =>
  (GRAPH.top + GRAPH.bottom) / 2 - (db / EQUALIZER_MOST) * ((GRAPH.bottom - GRAPH.top) / 2)

/**
 * The curve over the three bands (Low, Mid, High: each a dashed line down the graph, the middle one's column
 * shaded), as iOS draws it: the music's waveform along the middle and, Custom, a smooth line through each
 * band's point over it. A band follows the finger up and down anywhere in its third of the graph, in whole
 * dB; moving one picks Custom.
 */
function EqualizerGraph() {
  const text = useText()
  const custom = useCabin((state) => state.equalizerCustom)
  const curve = useCabin((state) => state.equalizer)
  const setBand = useCabin((state) => state.setEqualizerBand)
  const svg = useRef<SVGSVGElement>(null)
  const [dragging, setDragging] = useState<keyof Equalizer | null>(null)
  const inGraph = (event: PointerEvent) => {
    const matrix = svg.current?.getScreenCTM()?.inverse()
    if (!matrix) return null
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix)
  }
  const drag = (band: keyof Equalizer, event: PointerEvent) => {
    const at = inGraph(event)
    if (!at) return
    const middle = (GRAPH.top + GRAPH.bottom) / 2
    const db = Math.round(((middle - at.y) / ((GRAPH.bottom - GRAPH.top) / 2)) * EQUALIZER_MOST)
    const kept = Math.max(-EQUALIZER_MOST, Math.min(EQUALIZER_MOST, db))
    if (kept !== curve[band] || !custom) setBand(band, kept)
  }
  const shown = custom ? curve : { bass: 0, mid: 0, treble: 0 }
  const points: [number, number][] = [
    [0, heightOf(shown.bass)],
    ...EQUALIZER_BANDS.map((band): [number, number] => [BAND_AT[band], heightOf(shown[band])]),
    [GRAPH.width, heightOf(shown.treble)],
  ]
  const names: Record<keyof Equalizer, string> = {
    bass: text.settings.low,
    mid: text.settings.mid,
    treble: text.settings.high,
  }
  return (
    <svg
      ref={svg}
      className={dragging ? 'eq-graph dragging' : 'eq-graph'}
      viewBox={`0 0 ${GRAPH.width} ${GRAPH.height}`}
      role="group"
      aria-label={text.settings.equalizer}
      // Its own drags (the page's drag to scroll leaves them: shell/dragScroll.ts).
      data-own-drag
      onPointerDown={(event) => {
        const at = inGraph(event)
        if (!at) return
        const band: keyof Equalizer = at.x < GRAPH.width / 3 ? 'bass' : at.x < (2 * GRAPH.width) / 3 ? 'mid' : 'treble'
        event.currentTarget.setPointerCapture(event.pointerId)
        setDragging(band)
        drag(band, event)
      }}
      onPointerMove={(event) => dragging && drag(dragging, event)}
      onPointerUp={() => setDragging(null)}
      onPointerCancel={() => setDragging(null)}
    >
      <defs>
        <linearGradient id="eq-middle-column" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="eq-column-edge" />
          <stop offset="0.5" className="eq-column-middle" />
          <stop offset="1" className="eq-column-edge" />
        </linearGradient>
      </defs>
      <rect x={200} y={0} width={200} height={GRAPH.bottom + 14} fill="url(#eq-middle-column)" />
      {EQUALIZER_BANDS.map((band) => (
        <line key={band} className="eq-band-line" x1={BAND_AT[band]} x2={BAND_AT[band]} y1={8} y2={GRAPH.bottom + 6} />
      ))}
      <Waveform />
      {custom && (
        <>
          <path className="eq-curve" d={smoothThrough(points)} />
          {EQUALIZER_BANDS.map((band) => (
            <circle
              key={band}
              className={dragging === band ? 'eq-point dragged' : 'eq-point'}
              cx={BAND_AT[band]}
              cy={heightOf(curve[band])}
              r={14}
              role="slider"
              aria-label={names[band]}
              aria-valuemin={-EQUALIZER_MOST}
              aria-valuemax={EQUALIZER_MOST}
              aria-valuenow={curve[band]}
            />
          ))}
        </>
      )}
      {EQUALIZER_BANDS.map((band) => (
        <text key={band} className="eq-band-name" x={BAND_AT[band]} y={GRAPH.height - 16}>
          {names[band]}
        </text>
      ))}
    </svg>
  )
}

/** How many of the waveform's bars there are, and how far up and down from the middle the loudest reaches. */
const WAVEFORM = { bars: 48, reach: 84, thick: 6 }

/**
 * The music's waveform, as iOS draws it under the curve: a row of dots along the middle, each a part of the
 * music's spectrum (the lows on the left, the highs on the right, as the bands stand), growing up and down
 * with its loudness as it plays; stopped, or nothing playing, the dots at rest.
 */
function Waveform() {
  const bars = useLive((state) => state.spectrum)
  const step = (GRAPH.width - 2 * WAVEFORM.thick) / (WAVEFORM.bars - 1)
  return (
    <g className="eq-waveform">
      {Array.from({ length: WAVEFORM.bars }, (_, i) => {
        const loud = Math.min(1, Math.max(0, (bars[i] ?? 0) / 255))
        const tall = WAVEFORM.thick + loud * 2 * WAVEFORM.reach
        return (
          <rect
            key={i}
            x={WAVEFORM.thick / 2 + i * step}
            y={heightOf(0) - tall / 2}
            width={WAVEFORM.thick}
            height={tall}
            rx={WAVEFORM.thick / 2}
          />
        )
      })}
    </g>
  )
}

/**
 * A page: its content scrolling under a bar that holds the back button and the page's title. On the list,
 * the title is large at the top of the content, and the bar's small one takes over once it scrolls under.
 * Content scrolled under the bar fades and blurs away, iOS 26's edge.
 */
function Page({ title, list = false, children }: { title: string; list?: boolean; children: ReactNode }) {
  const text = useText()
  const back = useSettings((state) => state.back)
  const [scrolled, setScrolled] = useState(false)
  const [largeTitleGone, setLargeTitleGone] = useState(false)
  return (
    <>
      <div
        className={list ? 'settings-scroll list' : 'settings-scroll'}
        onScroll={(event) => {
          const top = event.currentTarget.scrollTop
          setScrolled(top > 0)
          setLargeTitleGone(top > LARGE_TITLE_HEIGHT)
        }}
      >
        {list && <h1 className="settings-large-title">{title}</h1>}
        {children}
      </div>
      <header className={scrolled ? 'settings-bar scrolled' : 'settings-bar'}>
        {!list && (
          <button type="button" className="settings-back" aria-label={text.settings.back} onClick={back}>
            <ChevronGlyph back />
          </button>
        )}
        <div className={!list || largeTitleGone ? 'settings-bar-title shown' : 'settings-bar-title'}>{title}</div>
      </header>
    </>
  )
}

/** How far the list scrolls before its large title is under the bar (settings.css: .settings-large-title). */
const LARGE_TITLE_HEIGHT = 56

function Group({ header, footer, children }: { header?: string; footer?: string; children: ReactNode }) {
  return (
    <div className="settings-group">
      {header && <h2 className="settings-group-header">{header}</h2>}
      <div className="settings-card">{children}</div>
      {footer && <p className="settings-group-footer">{footer}</p>}
    </div>
  )
}

interface RowLabel {
  label: string
  /** A coloured tile with a white glyph before the label (rows on the list have one). */
  tile?: string
  icon?: ReactNode
}

function RowStart({ label, tile, icon }: RowLabel) {
  return (
    <>
      {tile && (
        <span className="settings-tile" style={{ background: tile } as CSSProperties}>
          {icon}
        </span>
      )}
      <span className="settings-label">{label}</span>
    </>
  )
}

/** A row that opens a page: its value in grey, and a chevron. */
function NavRow({ value, onOpen, ...start }: RowLabel & { value?: string; onOpen: () => void }) {
  return (
    <button type="button" className={start.tile ? 'settings-row with-tile' : 'settings-row'} onClick={onOpen}>
      <RowStart {...start} />
      {value && <span className="settings-value">{value}</span>}
      <span className="settings-chevron">
        <ChevronGlyph />
      </span>
    </button>
  )
}

/** A row with a switch; the whole row flips it (a big target on a truck's screen). */
function SwitchRow({
  on,
  onToggle,
  disabled,
  ...start
}: RowLabel & { on: boolean; onToggle: (on: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      className={[start.tile ? 'settings-row with-tile' : 'settings-row', disabled ? 'dimmed' : '']
        .filter(Boolean)
        .join(' ')}
      onClick={() => onToggle(!on)}
    >
      <RowStart {...start} />
      <span className={on ? 'apple-switch on' : 'apple-switch'} aria-hidden>
        <span className="apple-switch-thumb" />
      </span>
    </button>
  )
}

/**
 * Display & Performance (owner 2026-11-01): the two settings about what the screen costs. The refresh rate is
 * how often WestPlay hands the game a new frame (the host publishes at it: 30, 60, or every frame the page
 * draws, the display's own rate — 3.0.0-beta.1's scheme); the Performance Mode is what the page gives up for a
 * lesser machine — the map's 3D buildings, the frosted glass and the animations (cabin/performance.css).
 */

function rateLabel(text: ReturnType<typeof useText>, rate: RefreshRate): string {
  switch (rate) {
    case '60':
      return text.settings.hz60
    case '30':
      return text.settings.hz30
    case 'display':
      return text.settings.hzDisplay
  }
}

function DisplayPage() {
  const text = useText()
  const refreshRate = useCabin((state) => state.refreshRate)
  const chooseRefreshRate = useCabin((state) => state.chooseRefreshRate)
  const cluster = useCabin((state) => state.cluster)
  const chooseCluster = useCabin((state) => state.chooseCluster)
  const pluginCluster = useCabin((state) => state.pluginCluster)
  const chooseClusterPlugin = useCabin((state) => state.chooseClusterPlugin)
  // A plugin's card on the cluster: only there while one declares it (`plugin.json`'s `clusterCard`; 百步
  // 2026-12-07). The switch says the plugin's own words, and the cluster's key turns through it while it's on.
  const cards = usePlugins((state) => state.cards)
  return (
    <Page title={text.settings.displayPerformance}>
      <Group footer={text.settings.refreshRateFooter}>
        <div className="refresh-rate-row">
          <span className="settings-label">{text.settings.refreshRate}</span>
          <div className="refresh-rate-choices" role="group" aria-label={text.settings.refreshRate}>
            {REFRESH_RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                className={rate === refreshRate ? 'refresh-rate-choice on' : 'refresh-rate-choice'}
                aria-pressed={rate === refreshRate}
                onClick={() => chooseRefreshRate(rate)}
              >
                {rateLabel(text, rate)}
              </button>
            ))}
          </div>
        </div>
      </Group>
      {/* WestPlay's page on the truck's own instrument cluster (the original's 仪表盘): read-only, the game's own
          cluster back as it is when it's off. */}
      <Group footer={text.settings.instrumentClusterFooter}>
        <SwitchRow label={text.settings.instrumentCluster} on={cluster} onToggle={chooseCluster} />
      </Group>
      {cards.length > 0 && (
        <Group footer={text.settings.instrumentClusterPluginFooter}>
          <SwitchRow label={cards[0].setting} on={pluginCluster} onToggle={chooseClusterPlugin} />
        </Group>
      )}
    </Page>
  )
}

export function WallpaperChoices({
  header,
  look,
  chosen,
  onChoose,
}: {
  header: string
  look: Appearance
  chosen: string
  onChoose: (id: string) => void
}) {
  const wallpapers = useWallpapers()
  return (
    <Group header={header}>
      <div className="wallpaper-choices">
        {wallpapers.map((wallpaper) => (
          <button
            key={wallpaper.id}
            type="button"
            className="wallpaper-choice"
            aria-pressed={wallpaper.id === chosen}
            onClick={() => onChoose(wallpaper.id)}
          >
            <WallpaperThumbnail src={pickVariant(wallpaper, look).src} />
            <span className="wallpaper-name">{wallpaper.name}</span>
          </button>
        ))}
      </div>
    </Group>
  )
}

function MapsPage() {
  const text = useText()
  const trafficLights = useCabin((state) => state.trafficLights)
  const setTrafficLights = useCabin((state) => state.setTrafficLights)
  const withSpeed = useCabin((state) => state.zoomWithSpeed)
  const setWithSpeed = useCabin((state) => state.setZoomWithSpeed)
  return (
    <Page title={text.settings.maps}>
      <Group footer={text.settings.trafficLightsFooter}>
        <SwitchRow label={text.settings.trafficLights} on={trafficLights} onToggle={setTrafficLights} />
      </Group>
      <Group footer={text.settings.zoomWithSpeedFooter}>
        <SwitchRow label={text.settings.zoomWithSpeed} on={withSpeed} onToggle={setWithSpeed} />
      </Group>
    </Page>
  )
}
