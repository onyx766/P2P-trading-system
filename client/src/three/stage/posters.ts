// The pre-rendered posters (client/src/assets/posters, written by scripts/render-posters.mjs). Each shot is a WebP
// with alpha at 1x (<name>.webp) and 2x (<name>@2x.webp). They are found by name, so a newly rendered shot needs no
// code here; a stage whose poster does not exist yet shows a labelled placeholder instead.

const files = import.meta.glob<string>('../../assets/posters/*.webp', { eager: true, query: '?url', import: 'default' })

export interface PosterImage {
  src: string
  srcSet: string
}

/** The 1x and 2x files of a rendered shot, ready for <img src srcSet>; undefined if it has not been rendered. */
export function posterImage(name: string): PosterImage | undefined {
  const x1 = files[`../../assets/posters/${name}.webp`]
  if (!x1) return undefined
  const x2 = files[`../../assets/posters/${name}@2x.webp`]
  return { src: x1, srcSet: x2 ? `${x1} 1x, ${x2} 2x` : `${x1} 1x` }
}
