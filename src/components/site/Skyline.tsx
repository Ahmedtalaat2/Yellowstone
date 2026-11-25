/* Animated UAE skyline drawn in gold line-art: Burj Khalifa, Burj Al Arab,
   Museum of the Future, Dubai Frame, Ain Dubai, plus generic towers. Pure SVG + CSS. */

const stars = Array.from({ length: 70 }, (_, i) => {
  const x = (i * 137.5) % 1600
  const y = ((i * 71) % 330) + 10
  const r = (i % 5 === 0 ? 1.6 : 0.9) + ((i * 13) % 10) / 20
  return { x, y, r, d: ((i * 0.37) % 3).toFixed(2) }
})

// far background towers (dim silhouette)
const farTowers = [
  [0, 520], [40, 470], [85, 540], [120, 430], [160, 500], [205, 455], [250, 520], [300, 480],
  [520, 500], [560, 460], [600, 510], [640, 470], [980, 480], [1020, 440], [1060, 500], [1110, 460],
  [1160, 515], [1210, 450], [1260, 495], [1310, 470], [1360, 520], [1410, 445], [1460, 505], [1520, 465], [1570, 510],
]

const windows = Array.from({ length: 60 }, (_, i) => {
  const cols = [92, 128, 168, 212, 258, 568, 608, 648, 1028, 1068, 1118, 1168, 1218, 1268, 1318, 1418, 1468, 1528]
  const x = cols[i % cols.length] + ((i * 7) % 18)
  const y = 560 + ((i * 37) % 120)
  return { x, y, d: ((i * 0.53) % 4).toFixed(2) }
})

export function Skyline() {
  const G = '#C9A24A'
  return (
    <svg viewBox="0 0 1600 760" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sk-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F1DC9F" />
          <stop offset="1" stopColor="#9C7A33" />
        </linearGradient>
        <linearGradient id="sk-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={G} stopOpacity=".16" />
          <stop offset="1" stopColor={G} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sk-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f0d0a" stopOpacity=".2" />
          <stop offset="1" stopColor="#060607" />
        </linearGradient>
        <radialGradient id="sk-moon" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#F6E7BE" />
          <stop offset=".6" stopColor="#E3C682" stopOpacity=".55" />
          <stop offset="1" stopColor="#E3C682" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sk-reflect" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={G} stopOpacity=".35" />
          <stop offset="1" stopColor={G} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* stars + moon */}
      <g>
        {stars.map((s, i) => (
          <circle key={i} className="sk-star" cx={s.x} cy={s.y} r={s.r} fill="#F4E6C0" style={{ animationDelay: `${s.d}s` }} />
        ))}
        <circle cx="1330" cy="130" r="70" fill="url(#sk-moon)" opacity=".55" />
        <circle cx="1330" cy="130" r="26" fill="#F3E3B6" opacity=".9" />
      </g>

      {/* far skyline */}
      <g className="sk-far" opacity=".5">
        {farTowers.map(([x, y], i) => (
          <rect key={i} x={x} y={y} width={i % 3 === 0 ? 34 : 26} height={720 - y} fill="#1d1810" stroke={G} strokeOpacity=".25" />
        ))}
      </g>

      {/* window lights */}
      <g>
        {windows.map((w, i) => (
          <rect key={i} className="sk-win" x={w.x} y={w.y} width="3" height="5" fill="#F1DC9F" style={{ animationDelay: `${w.d}s` }} />
        ))}
      </g>

      <g fill="none" stroke="url(#sk-gold)" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
        {/* Dubai Frame */}
        <g className="sk-draw late">
          <path d="M330 720 V430 H440 V720 M352 720 V452 H418 V720" />
          <path d="M330 452 H440" />
        </g>
        <path className="sk-fill" d="M352 720 V452 H418 V720 Z" fill="url(#sk-fade)" stroke="none" />

        {/* Burj Khalifa */}
        <g className="sk-draw">
          <path d="M800 92 L800 40" />
          <path d="M788 720 L788 560 L778 560 L778 430 L770 430 L770 330 L776 330 L776 250 L782 250 L782 190 L790 190 L790 130 L796 130 L796 92 L804 92 L804 130 L810 130 L810 190 L818 190 L818 250 L824 250 L824 330 L830 330 L830 430 L822 430 L822 560 L812 560 L812 720" />
          <path d="M760 720 L760 600 L770 600 L770 520 L778 520 M840 720 L840 610 L830 610 L830 520 L822 520" />
          <path d="M800 720 V140" strokeOpacity=".35" strokeWidth="1" />
        </g>
        <path className="sk-fill" d="M788 720 L788 560 L778 560 L778 430 L770 430 L770 330 L776 330 L776 250 L782 250 L782 190 L790 190 L790 130 L796 130 L796 92 L804 92 L804 130 L810 130 L810 190 L818 190 L818 250 L824 250 L824 330 L830 330 L830 430 L822 430 L822 560 L812 560 L812 720 Z" fill="url(#sk-fade)" stroke="none" />
        <circle className="sk-beacon" cx="800" cy="38" r="3" fill="#F6E7BE" stroke="none" />

        {/* towers around Burj */}
        <g className="sk-draw late" strokeWidth="1.5" strokeOpacity=".8">
          <path d="M690 720 V470 H726 V720" />
          <path d="M712 470 V445" />
          <path d="M870 720 V500 L890 480 L910 500 V720" />
          <path d="M930 720 V455 H962 V720" />
          <path d="M640 720 V520 Q657 500 674 520 V720" />
        </g>

        {/* Museum of the Future */}
        <g className="sk-draw late">
          <ellipse cx="560" cy="620" rx="62" ry="52" />
          <ellipse cx="572" cy="620" rx="26" ry="30" />
          <path d="M520 600 q14 -10 26 0 t26 0 M515 628 q14 -10 26 0 M590 650 q10 -8 22 0 M528 655 q12 -6 22 2" strokeWidth="1.2" strokeOpacity=".7" />
          <path d="M498 672 H622" />
        </g>

        {/* Ain Dubai (rotating wheel) */}
        <g transform="translate(1100 560)">
          <g className="sk-wheel">
            <circle r="110" strokeWidth="1.6" className="sk-draw late" />
            <circle r="102" strokeWidth=".8" strokeOpacity=".6" />
            {Array.from({ length: 24 }, (_, i) => {
              const a = (i / 24) * Math.PI * 2
              return (
                <g key={i}>
                  <line x1="0" y1="0" x2={Math.cos(a) * 102} y2={Math.sin(a) * 102} strokeWidth=".6" strokeOpacity=".5" />
                  <rect x={Math.cos(a) * 110 - 4} y={Math.sin(a) * 110 - 3} width="8" height="6" rx="2" fill="#1b160e" strokeWidth="1" />
                </g>
              )
            })}
          </g>
          <circle r="8" fill="#1b160e" />
          <path d="M0 0 L-60 160 M0 0 L60 160 M-30 80 H30" strokeWidth="1.6" />
        </g>

        {/* Burj Al Arab */}
        <g className="sk-draw">
          <path d="M1340 720 L1340 300 Q1420 360 1452 720" />
          <path d="M1340 300 L1336 270" />
          <path d="M1340 360 Q1395 410 1414 520 M1340 440 Q1390 480 1428 600 M1340 520 Q1380 560 1440 680" strokeWidth="1" strokeOpacity=".6" />
          <path d="M1328 720 V420 M1328 500 H1340 M1328 580 H1340" strokeWidth="1.4" />
          <path d="M1452 470 H1490" strokeWidth="1.4" />
          <circle cx="1490" cy="470" r="12" strokeWidth="1.4" />
        </g>
        <path className="sk-fill" d="M1340 720 L1340 300 Q1420 360 1452 720 Z" fill="url(#sk-fade)" stroke="none" />

        {/* right towers */}
        <g className="sk-draw late" strokeWidth="1.5" strokeOpacity=".75">
          <path d="M1240 720 V490 L1262 470 L1284 490 V720" />
          <path d="M1520 720 V520 H1556 V720" />
          <path d="M1210 720 V560 H1232 V720" />
        </g>

        {/* left towers */}
        <g className="sk-draw late" strokeWidth="1.5" strokeOpacity=".75">
          <path d="M180 720 V480 Q200 455 220 480 V720" />
          <path d="M240 720 V520 H272 V720" />
          <path d="M60 720 V540 L80 520 L100 540 V720" />
          <path d="M460 720 V510 H490 V720" />
        </g>
      </g>

      {/* horizon + water */}
      <rect x="0" y="720" width="1600" height="40" fill="url(#sk-water)" />
      <line x1="0" y1="720" x2="1600" y2="720" stroke={G} strokeOpacity=".55" strokeWidth="1.2" />
      <rect x="770" y="722" width="60" height="38" fill="url(#sk-reflect)" />
      <rect x="1330" y="722" width="110" height="38" fill="url(#sk-reflect)" opacity=".7" />
      <g stroke="#E3C682" strokeLinecap="round">
        <line className="sk-shimmer" x1="720" y1="732" x2="880" y2="732" strokeWidth="1.2" />
        <line className="sk-shimmer s2" x1="1280" y1="740" x2="1460" y2="740" strokeWidth="1" />
        <line className="sk-shimmer s3" x1="300" y1="746" x2="470" y2="746" strokeWidth="1" />
        <line className="sk-shimmer s2" x1="980" y1="752" x2="1150" y2="752" strokeWidth=".8" />
      </g>
    </svg>
  )
}
