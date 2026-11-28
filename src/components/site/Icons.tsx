import { config, type IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon, type FontAwesomeIconProps } from '@fortawesome/react-fontawesome'
import {
  faArrowLeft, faBars, faBed, faCheck, faChevronDown, faDownload, faHouse, faKey, faLocationDot,
  faMagnifyingGlass, faPhone, faRulerCombined, faShieldHalved, faStar, faStarHalfStroke,
} from '@fortawesome/free-solid-svg-icons'
import { faClock, faEnvelope, faImages, faStar as faStarO } from '@fortawesome/free-regular-svg-icons'
import { faFacebookF, faInstagram, faLinkedinIn, faTiktok, faWhatsapp, faYoutube } from '@fortawesome/free-brands-svg-icons'

config.autoAddCss = false

type P = { className?: string; style?: FontAwesomeIconProps['style'] }
const mk = (icon: IconDefinition) => {
  const C = ({ className, style }: P) => <FontAwesomeIcon icon={icon} className={`icon${className ? ` ${className}` : ''}`} style={style} aria-hidden="true" />
  return C
}

/** All site icons come from Font Awesome (free solid / regular / brands). */
export const IcSearch = mk(faMagnifyingGlass)
export const IcPin = mk(faLocationDot)
export const IcBed = mk(faBed)
export const IcArea = mk(faRulerCombined)
export const IcKey = mk(faKey)
export const IcHome = mk(faHouse)
export const IcPhone = mk(faPhone)
export const IcMail = mk(faEnvelope)
export const IcClock = mk(faClock)
export const IcDownload = mk(faDownload)
export const IcImages = mk(faImages)
export const IcMenu = ({ className, style }: P) => <FontAwesomeIcon icon={faBars} className={`icon${className ? ` ${className}` : ''}`} style={{ width: 24, height: 24, ...style }} aria-hidden="true" />
export const IcShield = mk(faShieldHalved)
export const IcArrow = mk(faArrowLeft)
export const IcChevron = mk(faChevronDown)
export const IcCheck = mk(faCheck)
export const IcWhatsApp = mk(faWhatsapp)
export const IcInstagram = mk(faInstagram)
export const IcLinkedin = mk(faLinkedinIn)
export const IcFacebook = mk(faFacebookF)
export const IcYoutube = mk(faYoutube)
export const IcTiktok = mk(faTiktok)
export const IcStar = mk(faStar)
export const IcStarHalf = mk(faStarHalfStroke)
export const IcStarO = mk(faStarO)

/** 5-star rating (Font Awesome), supports halves. */
export function Stars({ value, className }: { value: number; className?: string }) {
  const v = Math.round(Math.min(5, Math.max(0, value)) * 2) / 2
  return (
    <span className={`stars${className ? ` ${className}` : ''}`} role="img" aria-label={`التقييم ${v} من 5`}>
      {[1, 2, 3, 4, 5].map((i) => (v >= i ? <IcStar key={i} /> : v >= i - 0.5 ? <IcStarHalf key={i} className="flip-rtl" /> : <IcStarO key={i} />))}
      <b>{v.toFixed(1)}</b>
    </span>
  )
}
