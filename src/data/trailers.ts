export type Trailer = {
  src: string
  title: string
  credit: string
}

export const trailers: Trailer[] = [
  {
    src: '/trailers/big-buck-bunny.m4v',
    title: 'Big Buck Bunny',
    credit: 'Trailer © Blender Foundation, www.bigbuckbunny.org, CC BY 3.0',
  },
  {
    src: '/trailers/sintel.mp4',
    title: 'Sintel',
    credit: 'Trailer © Blender Foundation, www.sintel.org, CC BY 3.0',
  },
]

export function randomTrailer(): Trailer {
  return trailers[Math.floor(Math.random() * trailers.length)]
}

export function nextTrailer(current: Trailer): Trailer {
  const index = trailers.findIndex((item) => item.src === current.src)
  return trailers[(index + 1) % trailers.length]
}
