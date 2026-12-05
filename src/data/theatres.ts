export type SeatKind = 'stall' | 'balcony' | 'recliner'

export type Seat = {
  id: string
  row: string
  number: number
  x: number
  z: number
  eyeY: number
  floorY: number
  kind: SeatKind
  section: string
}

export type Hall = {
  id: string
  name: string
  blurb: string
  screenLabel: string
  screenWidth: number
  screenHeight: number
  screenBottom: number
  seats: Seat[]
}

export type Theatre = {
  id: string
  name: string
  area: string
  address: string
  format: 'multiplex' | 'single'
  summary: string
  showtimes: { bookmyshow: string; district?: string }
  halls: Hall[]
}

// BookMyShow venue pages without a date open on today's shows.
const bms = (path: string) => `https://in.bookmyshow.com/cinemas/mysuru-mysore/${path}/`
const district = (slug: string) => `https://www.district.in/movies/${slug}`

type Band = {
  section: string
  kind: SeatKind
  rows: number
  seatsPerRow: number
  aisleAfter: number
  pitch: number
  aisleSpan: number
  z0: number
  rowGap: number
  floor0: number
  rise: number
  eye: number
  letterStart: number
}

function rowLetter(index: number): string {
  if (index < 0 || index > 25) throw new Error(`Row index ${index} is outside A–Z`)
  return String.fromCharCode(65 + index)
}

function seatXs(count: number, aisleAfter: number, pitch: number, aisleSpan: number): number[] {
  const left = aisleAfter
  const right = count - left
  const span = (left - 1) * pitch + aisleSpan + (right - 1) * pitch
  const xs: number[] = []
  let x = -span / 2
  for (let i = 0; i < left; i++) {
    xs.push(x)
    x += pitch
  }
  x += aisleSpan - pitch
  for (let i = 0; i < right; i++) {
    xs.push(x)
    x += pitch
  }
  return xs
}

function buildHall(
  id: string,
  name: string,
  blurb: string,
  screenLabel: string,
  screenWidth: number,
  screenHeight: number,
  screenBottom: number,
  bands: Band[],
): Hall {
  const seats: Seat[] = []
  for (const band of bands) {
    const xs = seatXs(band.seatsPerRow, band.aisleAfter, band.pitch, band.aisleSpan)
    for (let row = 0; row < band.rows; row++) {
      const letter = rowLetter(band.letterStart + row)
      const z = band.z0 + row * band.rowGap
      const floorY = band.floor0 + row * band.rise
      xs.forEach((x, index) => {
        const number = index + 1
        seats.push({
          id: `${letter}${number}`,
          row: letter,
          number,
          x,
          z,
          floorY,
          eyeY: floorY + band.eye,
          kind: band.kind,
          section: band.section,
        })
      })
    }
  }
  return { id, name, blurb, screenLabel, screenWidth, screenHeight, screenBottom, seats }
}

function largeSingle(id: string, name: string, blurb: string): Hall {
  return buildHall(id, name, blurb, 'SCREEN', 17.5, 7.3, 1.15, [
    {
      section: 'Stalls',
      kind: 'stall',
      rows: 14,
      seatsPerRow: 18,
      aisleAfter: 9,
      pitch: 0.5,
      aisleSpan: 1.35,
      z0: 8.2,
      rowGap: 0.92,
      floor0: 0.3,
      rise: 0.05,
      eye: 1.15,
      letterStart: 0,
    },
    {
      section: 'Balcony',
      kind: 'balcony',
      rows: 5,
      seatsPerRow: 16,
      aisleAfter: 8,
      pitch: 0.54,
      aisleSpan: 1.3,
      z0: 23.3,
      rowGap: 1.05,
      floor0: 6.8,
      rise: 0.36,
      eye: 1.12,
      letterStart: 14,
    },
  ])
}

function mediumSingle(id: string, name: string, blurb: string): Hall {
  return buildHall(id, name, blurb, 'SCREEN', 13.5, 5.65, 1.05, [
    {
      section: 'Stalls',
      kind: 'stall',
      rows: 12,
      seatsPerRow: 16,
      aisleAfter: 8,
      pitch: 0.52,
      aisleSpan: 1.25,
      z0: 7.4,
      rowGap: 0.9,
      floor0: 0.25,
      rise: 0.06,
      eye: 1.15,
      letterStart: 0,
    },
    {
      section: 'Balcony',
      kind: 'balcony',
      rows: 4,
      seatsPerRow: 14,
      aisleAfter: 7,
      pitch: 0.54,
      aisleSpan: 1.2,
      z0: 20,
      rowGap: 1.02,
      floor0: 6.2,
      rise: 0.34,
      eye: 1.12,
      letterStart: 12,
    },
  ])
}

function largeMulti(id: string, name: string, blurb: string): Hall {
  return buildHall(id, name, blurb, 'MAIN SCREEN', 14.2, 5.95, 1.25, [
    {
      section: 'Stalls',
      kind: 'stall',
      rows: 12,
      seatsPerRow: 16,
      aisleAfter: 8,
      pitch: 0.55,
      aisleSpan: 1.2,
      z0: 6,
      rowGap: 1.08,
      floor0: 0.2,
      rise: 0.28,
      eye: 1.15,
      letterStart: 0,
    },
  ])
}

function standardMulti(id: string, name: string, blurb: string): Hall {
  return buildHall(id, name, blurb, 'SCREEN', 11.2, 4.7, 1.15, [
    {
      section: 'Stalls',
      kind: 'stall',
      rows: 10,
      seatsPerRow: 14,
      aisleAfter: 7,
      pitch: 0.54,
      aisleSpan: 1.15,
      z0: 5.6,
      rowGap: 1.02,
      floor0: 0.15,
      rise: 0.25,
      eye: 1.15,
      letterStart: 0,
    },
  ])
}

function smallMulti(id: string, name: string, blurb: string): Hall {
  return buildHall(id, name, blurb, 'SCREEN', 8.6, 3.6, 1.05, [
    {
      section: 'Stalls',
      kind: 'stall',
      rows: 8,
      seatsPerRow: 12,
      aisleAfter: 6,
      pitch: 0.52,
      aisleSpan: 1.05,
      z0: 5,
      rowGap: 0.98,
      floor0: 0.1,
      rise: 0.22,
      eye: 1.15,
      letterStart: 0,
    },
  ])
}

function reclinerHall(id: string, name: string, blurb: string): Hall {
  return buildHall(id, name, blurb, 'SCREEN', 12.4, 5.2, 1.15, [
    {
      section: 'Recliners',
      kind: 'recliner',
      rows: 6,
      seatsPerRow: 10,
      aisleAfter: 5,
      pitch: 0.8,
      aisleSpan: 1.55,
      z0: 7.4,
      rowGap: 1.38,
      floor0: 0.2,
      rise: 0.32,
      eye: 1.08,
      letterStart: 0,
    },
  ])
}

const bigSingleBlurb = 'Flat stalls and a raised balcony. Front rows look up; the balcony looks slightly down.'
const mediumSingleBlurb = 'A smaller single screen, still with stalls and a balcony.'
const largeHallBlurb = 'A bigger stadium hall. The floor steps up, so you see over the row in front.'
const standardHallBlurb = 'A mid-size hall. The middle, near the centre, is the easy view.'
const smallHallBlurb = 'A shorter room and a smaller screen. The back row is still fairly close.'
const reclinerBlurb = 'Wider seats and more space between rows. You start further from the screen.'

export const theatres: Theatre[] = [
  {
    id: 'drc',
    name: 'DRC Cinemas',
    area: 'Jayalakshmipuram',
    address: 'BM Habitat Mall, Gokulam Road',
    format: 'multiplex',
    summary: 'Four screens at BM Habitat Mall.',
    showtimes: { bookmyshow: bms('drc-cinemas-bm-habitat-mall/buytickets/DRMY') },
    halls: [
      largeMulti('large', 'Large hall', largeHallBlurb),
      smallMulti('small', 'Smaller hall', smallHallBlurb),
    ],
  },
  {
    id: 'gayathri',
    name: 'Gayathri Talkies',
    area: 'K.R. Mohalla',
    address: 'Chamaraja Double Road, Agrahara',
    format: 'single',
    summary: 'Single screen. Christie Solaria projection.',
    showtimes: { bookmyshow: bms('gayathri-talkies-mysuru-christie-solaria-2k/buytickets/GATM') },
    halls: [largeSingle('main', 'Main hall', bigSingleBlurb)],
  },
  {
    id: 'inox-centro',
    name: 'INOX Centro',
    area: 'Bangalore–Nilgiri Road',
    address: '3rd floor, Centro mall',
    format: 'multiplex',
    summary: 'Four screens on Bangalore–Nilgiri Road.',
    showtimes: {
      bookmyshow: bms('inox-centro-mysore/buytickets/ICCM'),
      district: district('inox-centro-bangalore-nilgiri-road-mysore-CD1023554'),
    },
    halls: [
      largeMulti('large', 'Large hall', largeHallBlurb),
      smallMulti('small', 'Smaller hall', smallHallBlurb),
    ],
  },
  {
    id: 'inox-mall',
    name: 'INOX Mall of Mysore',
    area: 'Nazarbad',
    address: '3rd floor, Mall of Mysore, MG Road',
    format: 'multiplex',
    summary: 'Four screens opposite the golf club.',
    showtimes: {
      bookmyshow: bms('inox-mall-of-mysuru/buytickets/SCMY'),
      district: district('inox-mall-of-mysore-mg-road-mysuru-CD1023556'),
    },
    halls: [
      largeMulti('large', 'Large hall', largeHallBlurb),
      smallMulti('small', 'Smaller hall', smallHallBlurb),
    ],
  },
  {
    id: 'lido',
    name: 'Lido Theatre',
    area: 'Mandi Mohalla',
    address: 'Bangalore–Nilgiri Road',
    format: 'single',
    summary: 'Single screen near K.R. Circle.',
    showtimes: { bookmyshow: bms('lido-theatre-mysuru/buytickets/LYMS') },
    halls: [mediumSingle('main', 'Main hall', mediumSingleBlurb)],
  },
  {
    id: 'vision',
    name: 'Mysuru Vision Cinemas',
    area: 'Metagalli',
    address: 'Behind GRS Fantasy Park, Metagalli Industrial Area',
    format: 'multiplex',
    summary: 'Screen count is not published, so these are two typical hall sizes.',
    showtimes: { bookmyshow: bms('mysuru-vision-cinemas-behind-grs-fantasy-park/buytickets/CCMU') },
    halls: [
      standardMulti('standard', 'Standard hall', standardHallBlurb),
      smallMulti('small', 'Smaller hall', smallHallBlurb),
    ],
  },
  {
    id: 'padma',
    name: 'Padma Talkies',
    area: 'Ramachandra Agrahara',
    address: 'Near 101 Ganapathi Temple',
    format: 'single',
    summary: 'Single screen in the fort area.',
    showtimes: {
      bookmyshow: bms('padma-talkies-mysuru/buytickets/PMTY'),
      district: district('padma-talkies-ramachandra-agrahara-mysuru-CD11941'),
    },
    halls: [mediumSingle('main', 'Main hall', mediumSingleBlurb)],
  },
  {
    id: 'prabha',
    name: 'Prabha Theatre',
    area: 'Old Bank Road',
    address: 'Hanumantha Rao Street, opposite Hotel Dasaprakash',
    format: 'single',
    summary: 'Single screen near Dasaprakash.',
    showtimes: { bookmyshow: bms('prabha-theatre-mysuru/buytickets/PYSU') },
    halls: [mediumSingle('main', 'Main hall', mediumSingleBlurb)],
  },
  {
    id: 'pvr-garuda',
    name: 'PVR Garuda Mall',
    area: 'Albert Victor Road',
    address: '3rd floor, Garuda Mall',
    format: 'multiplex',
    summary: 'At least three screens.',
    showtimes: {
      bookmyshow: bms('pvr-garuda-mall-albert-victor-road-mysuru/buytickets/PVSY'),
      district: district('pvr-garuda-mall-albert-victor-road-mysuru-CD1023562'),
    },
    halls: [
      largeMulti('large', 'Large hall', largeHallBlurb),
      smallMulti('small', 'Smaller hall', smallHallBlurb),
    ],
  },
  {
    id: 'pvr-nexus',
    name: 'PVR Nexus Centre City',
    area: 'Hyderali Road',
    address: '3rd floor, Centre City Mall',
    format: 'multiplex',
    summary: 'At least six screens, including recliners.',
    showtimes: {
      bookmyshow: bms('pvr-nexus-mall-centre-city-mysuru/buytickets/PNSM'),
      district: district('pvr-nexus-mall-centre-city-hyderali-road-mysuru-CD1024988'),
    },
    halls: [
      largeMulti('large', 'Large hall', largeHallBlurb),
      standardMulti('standard', 'Standard hall', standardHallBlurb),
      reclinerHall('recliner', 'Recliner hall', reclinerBlurb),
    ],
  },
  {
    id: 'rajkamal',
    name: 'Rajkamal',
    area: 'Shivarampet',
    address: 'Yelwal Road, near Balaji Palace Hotel',
    format: 'single',
    summary: 'Single screen. Digital 2K laser.',
    showtimes: { bookmyshow: bms('rajkamal-digital-2k-laser-projection-mysore/buytickets/RKTS') },
    halls: [mediumSingle('main', 'Main hall', mediumSingleBlurb)],
  },
  {
    id: 'sangam',
    name: 'Sangam Theatre',
    area: 'Lashkar Mohalla',
    address: 'Chandraguptha Road',
    format: 'single',
    summary: 'Single screen. Digital 2K, Dolby 7.1.',
    showtimes: { bookmyshow: bms('sangam-digital-2k-theatre-dolby-7-1-mysuru/buytickets/SDLM') },
    halls: [largeSingle('main', 'Main hall', bigSingleBlurb)],
  },
  {
    id: 'tibbadevi',
    name: 'Tibbadevi Theatre',
    area: 'Rajendra Nagar',
    address: 'Shivaji Road, N.R. Mohalla, near Bake Land',
    format: 'single',
    summary: 'Independent theatre. Screen count is not published, so this is a typical single-screen plan.',
    showtimes: { bookmyshow: bms('tibbadevi-theatre-mysuru/buytickets/TBMY') },
    halls: [mediumSingle('main', 'Main hall', mediumSingleBlurb)],
  },
  {
    id: 'woodlands',
    name: 'Woodlands Picture House',
    area: 'K.R. Circle',
    address: 'Curzon Park Road, opposite Lido',
    format: 'single',
    summary: 'Single screen. Digital 2K.',
    showtimes: { bookmyshow: bms('woodlands-picture-house-mysore/buytickets/WOTM') },
    halls: [mediumSingle('main', 'Main hall', mediumSingleBlurb)],
  },
]
