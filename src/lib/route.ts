import { useCallback, useEffect, useState } from 'react'
import { theatres } from '../data/theatres'

export type Route =
  | { page: 'list' }
  | { page: 'theatre'; theatreId: string; hallId: string; seatId: string | null }
  | { page: 'preview'; theatreId: string; hallId: string; seatId: string }

export function parseRoute(hash: string): Route {
  const parts = hash
    .replace(/^#\/?/, '')
    .split('/')
    .filter(Boolean)
    .map((part) => decodeURIComponent(part))
  if (parts[0] !== 't' || !parts[1]) return { page: 'list' }

  const theatre = theatres.find((item) => item.id === parts[1])
  if (!theatre) return { page: 'list' }
  const hall = theatre.halls.find((item) => item.id === parts[2]) ?? theatre.halls[0]
  const seat = parts[3] ? hall.seats.find((item) => item.id === parts[3]) : undefined

  if (seat && parts[4] === 'view') {
    return { page: 'preview', theatreId: theatre.id, hallId: hall.id, seatId: seat.id }
  }
  return { page: 'theatre', theatreId: theatre.id, hallId: hall.id, seatId: seat?.id ?? null }
}

export function routeHash(route: Route): string {
  if (route.page === 'list') return '#/'
  const base = `#/t/${encodeURIComponent(route.theatreId)}/${encodeURIComponent(route.hallId)}`
  if (route.page === 'preview') return `${base}/${encodeURIComponent(route.seatId)}/view`
  return route.seatId ? `${base}/${encodeURIComponent(route.seatId)}` : base
}

type HistoryState = { inApp?: boolean } | null

export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))

  useEffect(() => {
    const sync = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])

  const go = useCallback((next: Route, mode: 'push' | 'replace' = 'push') => {
    const hash = routeHash(next)
    if (mode === 'push') window.history.pushState({ inApp: true }, '', hash)
    else window.history.replaceState(window.history.state, '', hash)
    setRoute(parseRoute(hash))
  }, [])

  // A page opened from a shared link has no in-app entry behind it, so going
  // "back" would leave the site. Step up to the parent page instead.
  const back = useCallback(
    (parent: Route) => {
      if ((window.history.state as HistoryState)?.inApp) window.history.back()
      else go(parent, 'replace')
    },
    [go],
  )

  return { route, go, back }
}
