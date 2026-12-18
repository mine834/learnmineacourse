import { Noto_Serif, Noto_Serif_KR, IBM_Plex_Mono } from 'next/font/google'
import HangulViewer from './HangulViewer'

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

export const metadata = {
  title: 'Хангул үсгийг 3D-ээр | learnminea',
  description:
    'Солонгос "한" үеийг гартаа эргүүлж үз: үсгүүдийг нь салгаж, нэр, дуудлагыг нь сонсоорой.',
}

export default function HangulPage() {
  return (
    <div className={`${serif.variable} ${serifKr.variable} ${mono.variable}`}>
      <HangulViewer />
    </div>
  )
}
