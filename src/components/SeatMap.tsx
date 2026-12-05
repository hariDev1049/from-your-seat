import { memo, useEffect, useMemo, useRef, type ReactNode } from 'react'
import type { Hall, Seat } from '../data/theatres'

type RowGroup = {
  letter: string
  section: string
  seats: Seat[]
}

function rowsOf(hall: Hall): RowGroup[] {
  const groups: RowGroup[] = []
  for (const seat of hall.seats) {
    const last = groups[groups.length - 1]
    if (!last || last.letter !== seat.row) {
      groups.push({ letter: seat.row, section: seat.section, seats: [seat] })
    } else {
      last.seats.push(seat)
    }
  }
  return groups
}

type Props = {
  hall: Hall
  selectedId: string | null
  onSelect: (seat: Seat) => void
}

const SeatButton = memo(function SeatButton({
  seat,
  selected,
  onSelect,
}: {
  seat: Seat
  selected: boolean
  onSelect: (seat: Seat) => void
}) {
  return (
    <button
      type="button"
      role="gridcell"
      className={`seat ${seat.kind}${selected ? ' selected' : ''}`}
      aria-label={`Row ${seat.row}, seat ${seat.number}, ${seat.section}. Show the screen from here.`}
      aria-pressed={selected}
      title={`${seat.row}${seat.number}`}
      onClick={() => onSelect(seat)}
    >
      {selected ? seat.number : ''}
    </button>
  )
})

export const SeatMap = memo(function SeatMap({ hall, selectedId, onSelect }: Props) {
  const rows = useMemo(() => rowsOf(hall), [hall])
  const kinds = useMemo(() => new Set(hall.seats.map((seat) => seat.kind)), [hall])
  const mapRef = useRef<HTMLDivElement>(null)
  let lastSection = ''

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const selected = map.querySelector<HTMLElement>('.seat.selected')
    if (selected) {
      const target = selected.offsetLeft - map.clientWidth / 2 + selected.offsetWidth / 2
      map.scrollLeft = Math.max(0, target)
    } else {
      map.scrollLeft = (map.scrollWidth - map.clientWidth) / 2
    }
    // Only on opening a hall; tapping a seat should not shift the map under the finger.
  }, [hall.id])

  return (
    <div className="map-wrap">
      <div className="screen-arch" aria-hidden="true">
        <i />
        <span>{hall.screenLabel}</span>
      </div>
      <div className="map" ref={mapRef} role="grid" aria-label="Seat map. Every seat can be previewed.">
        <div className="map-inner">
          {rows.map((row) => {
            const showSection = row.section !== lastSection
            lastSection = row.section
            const cells: ReactNode[] = []
            row.seats.forEach((seat, index) => {
              const previous = row.seats[index - 1]
              if (previous && seat.x - previous.x > 0.95) {
                cells.push(<span className="aisle" key={`gap-${seat.id}`} />)
              }
              cells.push(
                <SeatButton
                  key={seat.id}
                  seat={seat}
                  selected={seat.id === selectedId}
                  onSelect={onSelect}
                />,
              )
            })
            return (
              <div key={row.letter}>
                {showSection && rows.length > 1 && row.section !== 'Stalls' ? (
                  <p className="section-label">{row.section}</p>
                ) : null}
                <div className="row" role="row">
                  <span className="row-letter">{row.letter}</span>
                  <div className="row-seats">{cells}</div>
                  <span className="row-letter">{row.letter}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <ul className="legend">
        {kinds.has('stall') ? (
          <li>
            <i className="swatch stall" /> Stalls
          </li>
        ) : null}
        {kinds.has('balcony') ? (
          <li>
            <i className="swatch balcony" /> Balcony
          </li>
        ) : null}
        {kinds.has('recliner') ? (
          <li>
            <i className="swatch recliner" /> Recliner
          </li>
        ) : null}
        <li>
          <i className="swatch selected" /> Selected
        </li>
      </ul>
    </div>
  )
})
