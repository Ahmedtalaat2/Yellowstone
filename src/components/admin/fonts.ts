import { Cormorant_Garamond, Doto, IBM_Plex_Sans_Arabic } from 'next/font/google'

export const adminAr = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600', '700'], display: 'swap' })
export const adminLatin = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600'], display: 'swap' })
export const adminDots = Doto({ subsets: ['latin'], weight: ['800', '900'], display: 'swap' })
