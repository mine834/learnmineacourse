import { Noto_Serif, Noto_Serif_KR, IBM_Plex_Mono } from 'next/font/google'

const serif = Noto_Serif({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500'],
  style: ['normal', 'italic'],
  variable: '--hv-serif',
})

const serifKr = Noto_Serif_KR({
  weight: ['400', '700'],
  preload: false,
  variable: '--hv-serif-kr',
})

const mono = IBM_Plex_Mono({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500'],
  variable: '--hv-mono',
})

export const hangulFontVars = `${serif.variable} ${serifKr.variable} ${mono.variable}`
