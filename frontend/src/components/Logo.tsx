// Logo de Cyber Sleuth: escudo con el zorro detective + nombre.
// Usa LogoIcon solo para el icono, o Logo para icono + nombre.
// El nombre usa la fuente Fredoka (cárgala desde Google Fonts) y hereda el color del texto.

export function LogoIcon({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 128 128" width={size} height={size} role="img" aria-label="Cyber Sleuth">
      <path d="M64 6 L112 22 V62 C112 90 92 112 64 122 C36 112 16 90 16 62 V22 Z" fill="#1B1F3B" stroke="#FFC53D" strokeWidth="5" strokeLinejoin="round"/>
      <g transform="translate(64 66) scale(0.36) translate(-120 -122)">
      <path d="M52 104 L46 38 Q48 30 56 33 L104 68 Z" fill="#FF6B35"/>
      <path d="M60 90 L56 52 L88 72 Z" fill="#1B1F3B"/>
      <path d="M188 104 L194 38 Q192 30 184 33 L136 68 Z" fill="#FF6B35"/>
      <path d="M180 90 L184 52 L152 72 Z" fill="#1B1F3B"/>
      <path d="M120 60 C164 60 198 90 202 128 L152 192 Q120 208 88 192 L38 128 C42 90 76 60 120 60 Z" fill="#FF6B35"/>
      <path d="M38 128 Q80 152 120 140 Q160 152 202 128 L152 192 Q120 208 88 192 Z" fill="#FFF7E8"/>
      <path d="M108 157 Q120 150 132 157 Q130 170 120 173 Q110 170 108 157 Z" fill="#1B1F3B"/>
      <ellipse cx="90" cy="124" rx="9" ry="12" fill="#1B1F3B"/>
      <circle cx="93" cy="119" r="3.6" fill="#FFFFFF"/>
      <ellipse cx="150" cy="124" rx="9" ry="12" fill="#1B1F3B"/>
      <circle cx="153" cy="119" r="3.6" fill="#FFFFFF"/>
      <path d="M80 80 Q80 36 120 36 Q160 36 160 80 Z" fill="#2A3160"/>
      <path d="M80.5 68 L159.5 68 L160 78 L80 78 Z" fill="#FFC53D"/>
      <ellipse cx="120" cy="80" rx="58" ry="11" fill="#222850"/>
      <path d="M104 43 Q120 51 136 43" stroke="#222850" strokeWidth="3" fill="none" strokeLinecap="round"/>
      </g>
    </svg>
  )
}

export function Logo({ size = 40, showName = true }: { size?: number; showName?: boolean }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.28 }}>
      <LogoIcon size={size} />
      {showName && (
        <span
          style={{
            fontFamily: "'Fredoka', 'Nunito', system-ui, sans-serif",
            fontWeight: 700,
            fontSize: size * 0.58,
            lineHeight: 1,
            letterSpacing: '0.01em',
          }}
        >
          Cyber Sleuth
        </span>
      )}
    </span>
  )
}