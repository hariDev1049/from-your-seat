import type { Hall, Seat } from '../data/theatres'

export type ViewFacts = {
  distanceM: number
  widthDeg: number
  offsetM: number
  lookDeg: number
  sentence: string
}

export function describeView(hall: Hall, seat: Seat): ViewFacts {
  const distanceM = seat.z
  const halfW = hall.screenWidth / 2
  const left = Math.atan2(-halfW - seat.x, distanceM)
  const right = Math.atan2(halfW - seat.x, distanceM)
  const widthDeg = ((right - left) * 180) / Math.PI
  const screenCentreY = hall.screenBottom + hall.screenHeight / 2
  const lookDeg = (Math.atan2(screenCentreY - seat.eyeY, distanceM) * 180) / Math.PI

  const size =
    widthDeg >= 68
      ? 'fills your view. You would turn your head to see both corners'
      : widthDeg >= 50
        ? 'looks large and immersive'
        : widthDeg >= 34
          ? 'looks a comfortable size'
          : 'looks modest, and you can take the whole picture in without moving your head'

  const side =
    Math.abs(seat.x) < 0.4
      ? 'You are on the centre line, so the picture stays rectangular.'
      : Math.abs(seat.x) < hall.screenWidth * 0.12
        ? `You are just ${seat.x < 0 ? 'left' : 'right'} of centre. Any skew is small.`
        : `You are ${Math.abs(seat.x).toFixed(1)} m ${seat.x < 0 ? 'left' : 'right'} of centre, so the nearer edge looks bigger and the picture skews.`

  const neck =
    lookDeg > 15
      ? ' You look up at the screen from here.'
      : lookDeg < -6
        ? ' You look slightly down, which is what a balcony seat does.'
        : ''

  return {
    distanceM,
    widthDeg,
    offsetM: seat.x,
    lookDeg,
    sentence: `The screen ${size}. ${side}${neck}`,
  }
}

export function offsetLabel(offsetM: number): string {
  const amount = Math.abs(offsetM)
  if (amount < 0.35) return 'Centred'
  return `${amount.toFixed(1)} m ${offsetM < 0 ? 'left' : 'right'}`
}

export function backCentreSeat(hall: Hall): Seat {
  const maxZ = Math.max(...hall.seats.map((seat) => seat.z))
  const back = hall.seats.filter((seat) => Math.abs(seat.z - maxZ) < 0.15)
  return back.reduce((best, seat) => (Math.abs(seat.x) < Math.abs(best.x) ? seat : best))
}
