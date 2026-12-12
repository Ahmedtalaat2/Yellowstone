import { Cormorant_Garamond, IBM_Plex_Sans_Arabic, Space_Grotesk } from 'next/font/google'

export const adminAr = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600', '700'], display: 'swap' })
export const adminLatin = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600', '700'], display: 'swap' })
// Numbers on the dashboard: clean modern sans (was the dotted Doto font)
export const adminDots = Space_Grotesk({ subsets: ['latin'], weight: ['500', '600', '700'], display: 'swap' })
