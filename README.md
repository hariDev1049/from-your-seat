# From your seat

See the screen from a seat in a Mysuru theatre before you book it somewhere else.

Pick a theatre, tap any seat, and watch a trailer from that seat’s eye position. Nothing is booked here, and there is no sold-out state. Each theatre also links to its own shows and timings on BookMyShow, and on District where that theatre is listed.

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:5173/](http://localhost:5173/).

```bash
npm run build
npm run preview
```

`build` typechecks, then writes the site to `dist`.

## What’s on each page

- **Theatre list.** Search and filter the 14 theatres. Multiplexes and single screens are grouped.
- **Seat map.** Switch halls where a theatre has more than one. The chosen seat shows its distance from the screen.
- **Preview.** A 3D view from that seat, with the trailer playing on the screen. Drag to look around. The 3D code loads only when you open this page.

## Notes

Seat plans are typical layouts for comparing front, middle, side, and balcony seats. They are not a theatre’s official chart, and a hall can close or renovate.

The trailer is *Tears of Steel* by the Blender Foundation, used under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

## Stack

Vite, React, TypeScript, and Three.js.
