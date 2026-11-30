import type { ReactNode } from 'react'

// Mascota de Cyber Sleuth: un zorro detective. Dibujada en SVG, sin imágenes externas.
// Uso: <Mascot mood="celebrando" size={160} />
export type MascotMood = 'feliz' | 'celebrando' | 'pensando' | 'triste' | 'alerta'

type MascotProps = {
  mood?: MascotMood
  size?: number // ancho en px
  className?: string
  title?: string
}

const BACK = (
  <>
    <path d="M52 104 L46 38 Q48 30 56 33 L104 68 Z" fill="#1B1F3B" stroke="#1B1F3B" strokeWidth="8" strokeLinejoin="round"/>
    <path d="M188 104 L194 38 Q192 30 184 33 L136 68 Z" fill="#1B1F3B" stroke="#1B1F3B" strokeWidth="8" strokeLinejoin="round"/>
    <path d="M120 60 C164 60 198 90 202 128 L152 192 Q120 208 88 192 L38 128 C42 90 76 60 120 60 Z" fill="#1B1F3B" stroke="#1B1F3B" strokeWidth="8" strokeLinejoin="round"/>
    <path d="M52 104 L46 38 Q48 30 56 33 L104 68 Z" fill="#FF6B35"/>
    <path d="M60 90 L56 52 L88 72 Z" fill="#1B1F3B"/>
    <path d="M188 104 L194 38 Q192 30 184 33 L136 68 Z" fill="#FF6B35"/>
    <path d="M180 90 L184 52 L152 72 Z" fill="#1B1F3B"/>
    <path d="M36 260 Q40 204 88 194 L152 194 Q200 204 204 260 Z" fill="#1B1F3B"/>
    <path d="M96 194 L120 236 L144 194 Z" fill="#FFF7E8"/>
    <path d="M88 194 L112 244 L96 250 L70 214 Z" fill="#2A3160"/>
    <path d="M152 194 L128 244 L144 250 L170 214 Z" fill="#2A3160"/>
    <circle cx="120" cy="250" r="4" fill="#FFC53D"/>
    <path d="M120 60 C164 60 198 90 202 128 L152 192 Q120 208 88 192 L38 128 C42 90 76 60 120 60 Z" fill="#FF6B35"/>
    <path d="M38 128 Q80 152 120 140 Q160 152 202 128 L152 192 Q120 208 88 192 Z" fill="#FFF7E8"/>
    <path d="M108 157 Q120 150 132 157 Q130 170 120 173 Q110 170 108 157 Z" fill="#1B1F3B"/>
  </>
)

const FRONT = (
  <>
    <path d="M80 80 Q80 36 120 36 Q160 36 160 80 Z" fill="#2A3160"/>
    <path d="M80.5 68 L159.5 68 L160 78 L80 78 Z" fill="#FFC53D"/>
    <ellipse cx="120" cy="80" rx="58" ry="11" fill="#222850"/>
    <path d="M104 43 Q120 51 136 43" stroke="#222850" strokeWidth="3" fill="none" strokeLinecap="round"/>
    <line x1="203" y1="231" x2="228" y2="256" stroke="#8B5A2B" strokeWidth="9" strokeLinecap="round"/>
    <path d="M184 228 L206 240" stroke="#1B1F3B" strokeWidth="16" strokeLinecap="round"/>
    <circle cx="186" cy="214" r="24" fill="#2EC4B6" fillOpacity="0.28" stroke="#FFC53D" strokeWidth="7"/>
    <path d="M172 207 Q176 197 187 195" stroke="#FFFFFF" strokeWidth="4" fill="none" strokeLinecap="round" strokeOpacity="0.85"/>
    <circle cx="212" cy="242" r="10" fill="#FF6B35"/>
  </>
)

const FACES: Record<MascotMood, ReactNode> = {
  feliz: (
    <>
      <ellipse cx="90" cy="124" rx="9" ry="12" fill="#1B1F3B"/>
      <circle cx="93" cy="119" r="3.6" fill="#FFFFFF"/>
      <ellipse cx="150" cy="124" rx="9" ry="12" fill="#1B1F3B"/>
      <circle cx="153" cy="119" r="3.6" fill="#FFFFFF"/>
      <ellipse cx="68" cy="152" rx="9" ry="6" fill="#FF8FA3" fillOpacity="0.55"/>
      <ellipse cx="172" cy="152" rx="9" ry="6" fill="#FF8FA3" fillOpacity="0.55"/>
      <path d="M120 172 L120 178" stroke="#1B1F3B" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M104 178 Q120 194 136 178" stroke="#1B1F3B" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    </>
  ),
  celebrando: (
    <>
      <path d="M78 128 Q90 110 102 128" stroke="#1B1F3B" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M138 128 Q150 110 162 128" stroke="#1B1F3B" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <ellipse cx="68" cy="152" rx="9" ry="6" fill="#FF8FA3" fillOpacity="0.55"/>
      <ellipse cx="172" cy="152" rx="9" ry="6" fill="#FF8FA3" fillOpacity="0.55"/>
      <path d="M100 176 Q120 214 140 176 Z" fill="#1B1F3B"/>
      <path d="M110 190 Q120 181 130 190 Q120 200 110 190 Z" fill="#FF8FA3"/>
    </>
  ),
  pensando: (
    <>
      <ellipse cx="90" cy="124" rx="9" ry="12" fill="#1B1F3B"/>
      <circle cx="95" cy="118" r="3.6" fill="#FFFFFF"/>
      <ellipse cx="150" cy="124" rx="9" ry="12" fill="#1B1F3B"/>
      <circle cx="155" cy="118" r="3.6" fill="#FFFFFF"/>
      <path d="M76 108 L102 108" stroke="#1B1F3B" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M138 102 Q152 92 164 102" stroke="#1B1F3B" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M120 172 L120 178" stroke="#1B1F3B" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M108 182 Q120 176 134 184" stroke="#1B1F3B" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    </>
  ),
  triste: (
    <>
      <ellipse cx="90" cy="127" rx="9" ry="12" fill="#1B1F3B"/>
      <circle cx="93" cy="123" r="3.6" fill="#FFFFFF"/>
      <ellipse cx="150" cy="127" rx="9" ry="12" fill="#1B1F3B"/>
      <circle cx="153" cy="123" r="3.6" fill="#FFFFFF"/>
      <path d="M76 112 L102 100" stroke="#1B1F3B" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M164 112 L138 100" stroke="#1B1F3B" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M120 172 L120 180" stroke="#1B1F3B" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M106 190 Q120 176 134 190" stroke="#1B1F3B" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M96 142 Q89 155 96 160 Q103 155 96 142 Z" fill="#2EC4B6"/>
    </>
  ),
  alerta: (
    <>
      <ellipse cx="90" cy="123" rx="10.5" ry="15" fill="#1B1F3B"/>
      <circle cx="93" cy="118" r="3.6" fill="#FFFFFF"/>
      <ellipse cx="150" cy="123" rx="10.5" ry="15" fill="#1B1F3B"/>
      <circle cx="153" cy="118" r="3.6" fill="#FFFFFF"/>
      <path d="M72 104 Q88 94 104 100" stroke="#1B1F3B" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M136 100 Q152 94 168 104" stroke="#1B1F3B" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M120 172 L120 178" stroke="#1B1F3B" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <ellipse cx="120" cy="188" rx="8" ry="10" fill="#1B1F3B"/>
    </>
  ),
}

const EXTRAS: Record<MascotMood, ReactNode> = {
  feliz: (
    null
  ),
  celebrando: (
    <>
      <path d="M28 40 l3.5 9 9 3.5 -9 3.5 -3.5 9 -3.5 -9 -9 -3.5 9 -3.5z" fill="#FFC53D"/>
      <circle cx="22" cy="104" r="5" fill="#2EC4B6"/>
      <rect x="210" y="60" width="10" height="10" rx="2" fill="#2EC4B6" transform="rotate(20 215 65)"/>
      <circle cx="222" cy="112" r="5" fill="#E63946"/>
      <rect x="14" y="140" width="9" height="9" rx="2" fill="#E63946" transform="rotate(-20 18 144)"/>
      <path d="M214 30 l2.5 7 7 2.5 -7 2.5 -2.5 7 -2.5 -7 -7 -2.5 7 -2.5z" fill="#FFC53D"/>
    </>
  ),
  pensando: (
    <>
      <path d="M206 42 Q206 28 219 28 Q232 28 232 40 Q232 49 221 53 Q217 55 217 61" stroke="#2EC4B6" strokeWidth="6" fill="none" strokeLinecap="round"/>
      <circle cx="217" cy="72" r="3.8" fill="#2EC4B6"/>
    </>
  ),
  triste: (
    null
  ),
  alerta: (
    <>
      <rect x="212" y="22" width="11" height="32" rx="5.5" fill="#E63946"/>
      <circle cx="217.5" cy="68" r="6.5" fill="#E63946"/>
    </>
  ),
}

export function Mascot({ mood = 'feliz', size = 160, className, title = 'Mascota de Cyber Sleuth' }: MascotProps) {
  return (
    <svg
      viewBox="0 0 240 260"
      width={size}
      height={Math.round((size * 260) / 240)}
      role="img"
      aria-label={title}
      className={className}
    >
      {BACK}
      {FACES[mood]}
      {FRONT}
      {EXTRAS[mood]}
    </svg>
  )
}