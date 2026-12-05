import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { SeatMap } from './components/SeatMap'
import { FilmReel } from './components/Reel'
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Search,
  Shuffle,
} from './components/Icons'
import { theatres, type Hall, type Seat, type Theatre } from './data/theatres'
import { nextTrailer, randomTrailer, trailers, type Trailer } from './data/trailers'
import { describeView, offsetLabel } from './lib/describe'
import { useRoute } from './lib/route'

// Three.js only loads with the preview page, and again as soon as a seat is picked.
const ScreenView = lazy(() => import('./components/ScreenView').then((module) => ({ default: module.ScreenView })))

const FILTERS = [
  ['all', 'All'],
  ['multiplex', 'Multiplex'],
  ['single', 'Single screen'],
] as const

type Filter = (typeof FILTERS)[number][0]

function preloadScreen() {
  void import('./components/ScreenView')
}

export function App() {
  const { route, go, back } = useRoute()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [trailer, setTrailer] = useState<Trailer>(() => randomTrailer())

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return theatres.filter((theatre) => {
      if (filter !== 'all' && theatre.format !== filter) return false
      if (!q) return true
      return `${theatre.name} ${theatre.area} ${theatre.address}`.toLowerCase().includes(q)
    })
  }, [query, filter])

  const theatre = route.page === 'list' ? null : (theatres.find((item) => item.id === route.theatreId) ?? null)
  const hall =
    theatre && route.page !== 'list'
      ? (theatre.halls.find((item) => item.id === route.hallId) ?? theatre.halls[0])
      : null
  const seat =
    hall && route.page !== 'list' && route.seatId
      ? (hall.seats.find((item) => item.id === route.seatId) ?? null)
      : null

  const openTheatre = useCallback(
    (next: Theatre) => {
      go({ page: 'theatre', theatreId: next.id, hallId: next.halls[0].id, seatId: null })
    },
    [go],
  )
  const backToList = useCallback(() => back({ page: 'list' }), [back])
  const changeHall = useCallback(
    (id: string) => {
      if (!theatre) return
      go({ page: 'theatre', theatreId: theatre.id, hallId: id, seatId: null }, 'replace')
    },
    [go, theatre],
  )
  const selectSeat = useCallback(
    (next: Seat) => {
      if (!theatre || !hall) return
      preloadScreen()
      go({ page: 'theatre', theatreId: theatre.id, hallId: hall.id, seatId: next.id }, 'replace')
    },
    [go, theatre, hall],
  )
  const openPreview = useCallback(() => {
    if (!theatre || !hall || !seat) return
    setTrailer(randomTrailer())
    go({ page: 'preview', theatreId: theatre.id, hallId: hall.id, seatId: seat.id })
  }, [go, theatre, hall, seat])
  const backToSeats = useCallback(() => {
    if (!theatre || !hall || !seat) return
    back({ page: 'theatre', theatreId: theatre.id, hallId: hall.id, seatId: seat.id })
  }, [back, theatre, hall, seat])
  const switchTrailer = useCallback(() => setTrailer((current) => nextTrailer(current)), [])
  const resetList = useCallback(() => {
    setQuery('')
    setFilter('all')
  }, [])

  const pageKey = route.page === 'list' ? 'list' : `${route.page}:${route.theatreId}`
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pageKey])

  useEffect(() => {
    if (route.page === 'preview' && theatre && seat) {
      document.title = `${seat.row}${seat.number} · ${theatre.name} · From your seat`
    } else if (theatre) {
      document.title = `${theatre.name} · From your seat`
    } else {
      document.title = 'From your seat · Mysuru'
    }
  }, [route.page, theatre, seat])

  if (route.page === 'preview' && theatre && hall && seat) {
    return (
      <PreviewPage
        theatre={theatre}
        hall={hall}
        seat={seat}
        trailer={trailer}
        onBack={backToSeats}
        onSwitchTrailer={switchTrailer}
      />
    )
  }

  if (route.page === 'theatre' && theatre && hall) {
    return (
      <TheatrePage
        theatre={theatre}
        hall={hall}
        seat={seat}
        onBack={backToList}
        onHall={changeHall}
        onSeat={selectSeat}
        onPreview={openPreview}
      />
    )
  }

  return (
    <ListPage
      query={query}
      filter={filter}
      theatres={shown}
      onQuery={setQuery}
      onFilter={setFilter}
      onOpen={openTheatre}
      onReset={resetList}
    />
  )
}

const TopBar = memo(function TopBar({
  title,
  subtitle,
  onBack,
  backLabel,
  dark,
}: {
  title: string
  subtitle?: string
  onBack?: () => void
  backLabel?: string
  dark?: boolean
}) {
  return (
    <header className={dark ? 'topbar dark' : 'topbar'}>
      <div className="topbar-inner">
        {onBack ? (
          <button type="button" className="back-btn" onClick={onBack} aria-label={backLabel}>
            <ArrowLeft />
            <span>{backLabel}</span>
          </button>
        ) : (
          <img className="brand-mark" src="/favicon.svg" alt="" width={30} height={30} />
        )}
        <div className="topbar-title">
          <strong>{title}</strong>
          {subtitle ? <span>{subtitle}</span> : null}
        </div>
      </div>
    </header>
  )
})

const Segmented = memo(function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: ReadonlyArray<readonly [T, ReactNode]>
  onChange: (value: T) => void
}) {
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          className={value === id ? 'on' : undefined}
          onClick={() => onChange(id)}
        >
          {text}
        </button>
      ))}
    </div>
  )
}) as <T extends string>(props: {
  label: string
  value: T
  options: ReadonlyArray<readonly [T, ReactNode]>
  onChange: (value: T) => void
}) => ReactNode

const HomeHero = memo(function HomeHero() {
  return (
    <section className="hero">
      <div className="hero-inner">
        <div className="hero-copy">
          <p className="kicker">Now showing in Mysuru</p>
          <h1>
            See the screen <span>before</span> you pick a seat
          </h1>
          <p className="lede">
            Choose a theatre, tap any seat, and watch a trailer from that exact spot. Nothing is booked here.
          </p>
          <ol className="steps">
            <li>
              <b>1</b> Pick a theatre
            </li>
            <li>
              <b>2</b> Tap a seat
            </li>
            <li>
              <b>3</b> Watch from there
            </li>
          </ol>
        </div>
        <div className="hero-art">
          <FilmReel size={220} className="reel big" />
          <FilmReel size={120} className="reel small" />
        </div>
      </div>
    </section>
  )
})

function ListPage({
  query,
  filter,
  theatres: list,
  onQuery,
  onFilter,
  onOpen,
  onReset,
}: {
  query: string
  filter: Filter
  theatres: Theatre[]
  onQuery: (value: string) => void
  onFilter: (value: Filter) => void
  onOpen: (theatre: Theatre) => void
  onReset: () => void
}) {
  const groups = useMemo(
    () =>
      filter === 'all'
        ? [
            { title: 'Multiplexes', items: list.filter((item) => item.format === 'multiplex') },
            { title: 'Single screens', items: list.filter((item) => item.format === 'single') },
          ].filter((group) => group.items.length > 0)
        : [{ title: null, items: list }],
    [list, filter],
  )

  return (
    <>
      <TopBar title="From your seat" subtitle="Mysuru theatres" />
      <HomeHero />

      <main className="page list-page">
        <div className="tools">
          <label className="search-box">
            <Search size={18} />
            <input
              value={query}
              onChange={(event) => onQuery(event.target.value)}
              placeholder="Search by theatre or area"
              aria-label="Search theatres"
              autoComplete="off"
            />
          </label>
          <Segmented
            label="Theatre type"
            value={filter}
            onChange={onFilter}
            options={FILTERS}
          />
        </div>

        <p className="result-count">
          {list.length} {list.length === 1 ? 'theatre' : 'theatres'}
        </p>

        {list.length === 0 ? (
          <div className="empty">
            <p>No theatre matches that.</p>
            <button type="button" className="btn ghost" onClick={onReset}>
              Show all theatres
            </button>
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.title ?? 'all'} className="group">
              {group.title ? (
                <h2 className="group-title">
                  {group.title} <span>{group.items.length}</span>
                </h2>
              ) : null}
              <div className="cards">
                {group.items.map((theatre) => (
                  <TicketCard key={theatre.id} theatre={theatre} onOpen={onOpen} />
                ))}
              </div>
            </section>
          ))
        )}
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <p>
            These 14 theatres were selling tickets online in Mysuru in September 2026. A hall can close or renovate
            after that. Seat plans are typical layouts for comparing front, middle, side and balcony, not the
            theatre’s official chart.
          </p>
          <p className="site-footer-brand">From your seat · Not linked to any theatre or booking site</p>
        </div>
      </footer>
    </>
  )
}

const TicketCard = memo(function TicketCard({
  theatre,
  onOpen,
}: {
  theatre: Theatre
  onOpen: (theatre: Theatre) => void
}) {
  const halls = theatre.halls.length
  return (
    <button type="button" className="ticket" onClick={() => onOpen(theatre)}>
      <span className="ticket-body">
        <span className="ticket-main">
          <span className="ticket-kicker">{theatre.area}</span>
          <strong className="ticket-name">{theatre.name}</strong>
          <span className="ticket-place">{theatre.address}</span>
          <span className="ticket-halls">{theatre.halls.map((item) => item.name).join(' · ')}</span>
        </span>
        <span className="ticket-stub">
          <b>{halls}</b>
          <small>{halls === 1 ? 'hall' : 'halls'}</small>
          <span className="ticket-go">
            Seats <ChevronRight size={14} />
          </span>
        </span>
      </span>
    </button>
  )
})

const ShowLink = memo(function ShowLink({ href, label }: { href: string; label: string }) {
  return (
    <a className="show-link" href={href} target="_blank" rel="noopener noreferrer">
      {label}
      <ExternalLink size={15} />
    </a>
  )
})

function TheatrePage({
  theatre,
  hall,
  seat,
  onBack,
  onHall,
  onSeat,
  onPreview,
}: {
  theatre: Theatre
  hall: Hall
  seat: Seat | null
  onBack: () => void
  onHall: (id: string) => void
  onSeat: (seat: Seat) => void
  onPreview: () => void
}) {
  const facts = useMemo(() => (seat ? describeView(hall, seat) : null), [hall, seat])
  const hallOptions = useMemo(
    () => theatre.halls.map((item) => [item.id, item.name] as const),
    [theatre.halls],
  )

  return (
    <>
      <TopBar
        title={theatre.name}
        subtitle={`${theatre.area} · ${theatre.address}`}
        onBack={onBack}
        backLabel="All theatres"
      />
      <main className="page with-dock">
        <div className="hall-head">
          {theatre.halls.length > 1 ? (
            <Segmented
              label="Hall"
              value={hall.id}
              onChange={onHall}
              options={hallOptions}
            />
          ) : (
            <span className="hall-name">{hall.name}</span>
          )}
          <p className="hall-blurb">{hall.blurb}</p>
        </div>
        <section className="shows" aria-label="Shows and timings">
          <span className="shows-label">Today’s shows</span>
          <ShowLink href={theatre.showtimes.bookmyshow} label="BookMyShow" />
          {theatre.showtimes.district ? <ShowLink href={theatre.showtimes.district} label="District" /> : null}
        </section>
        <SeatMap hall={hall} selectedId={seat?.id ?? null} onSelect={onSeat} />
        <p className="fine">
          Distances are estimates for a hall of this kind, so you can judge the view before you book somewhere
          else. Confirm the real seat on the theatre’s own chart.
        </p>
      </main>

      <div className="dock" role="region" aria-label="Selected seat">
        <div className="dock-text">
          {seat && facts ? (
            <>
              <strong>
                Row {seat.row}, seat {seat.number}
              </strong>
              <span>
                {seat.section} · {facts.distanceM.toFixed(1)} m from the screen
              </span>
            </>
          ) : (
            <>
              <strong>Pick a seat</strong>
              <span>Tap any seat on the map</span>
            </>
          )}
        </div>
        <button type="button" className="btn primary" disabled={!seat} onClick={onPreview}>
          <Eye size={18} />
          Preview 3D
        </button>
      </div>
    </>
  )
}

function PreviewPage({
  theatre,
  hall,
  seat,
  trailer,
  onBack,
  onSwitchTrailer,
}: {
  theatre: Theatre
  hall: Hall
  seat: Seat
  trailer: Trailer
  onBack: () => void
  onSwitchTrailer: () => void
}) {
  const facts = useMemo(() => describeView(hall, seat), [hall, seat])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onBack])

  return (
    <div className="preview-page">
      <TopBar
        dark
        title={`Row ${seat.row}, seat ${seat.number}`}
        subtitle={`${theatre.name} · ${hall.name}`}
        onBack={onBack}
        backLabel="Seats"
      />
      <main className="preview-main">
        <Suspense fallback={<div className="stage"><p className="stage-fallback">Loading the screen…</p></div>}>
          <ScreenView key={`${theatre.id}-${hall.id}-${trailer.src}`} hall={hall} seat={seat} trailer={trailer} />
        </Suspense>
        <div className="readout">
          <dl className="stats">
            <div>
              <dt>Distance</dt>
              <dd>{facts.distanceM.toFixed(1)} m</dd>
            </div>
            <div>
              <dt>How wide it looks</dt>
              <dd>{Math.round(facts.widthDeg)}°</dd>
            </div>
            <div>
              <dt>Off centre</dt>
              <dd>{offsetLabel(facts.offsetM)}</dd>
            </div>
          </dl>
          <p className="verdict">{facts.sentence}</p>
          <div className="actions">
            <button type="button" className="btn ghost" onClick={onBack}>
              <ArrowLeft size={18} />
              Change seat
            </button>
            {trailers.length > 1 ? (
              <button type="button" className="btn ghost" onClick={onSwitchTrailer}>
                <Shuffle size={18} />
                Another trailer
              </button>
            ) : null}
            <a className="btn ghost" href={theatre.showtimes.bookmyshow} target="_blank" rel="noopener noreferrer">
              <Clock size={18} />
              Shows &amp; timings
            </a>
          </div>
          <p className="fine">{trailer.credit}</p>
        </div>
      </main>
    </div>
  )
}
