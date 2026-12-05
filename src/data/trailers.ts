export type Trailer = {
  src: string
  title: string
  credit: string
}

export const trailers: Trailer[] = [
  {
    src: '/trailers/tears-of-steel.mp4',
    title: 'Tears of Steel',
    credit: 'Trailer © Blender Foundation, tears-of-steel.org, CC BY 3.0',
  },
]

export function randomTrailer(): Trailer {
  return trailers[Math.floor(Math.random() * trailers.length)]
}

export function nextTrailer(current: Trailer): Trailer {
  const index = trailers.findIndex((item) => item.src === current.src)
  return trailers[(index + 1) % trailers.length]
}
