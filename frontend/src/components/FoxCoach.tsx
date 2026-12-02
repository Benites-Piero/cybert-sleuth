import { useEffect, useState } from 'react'
import { Mascot, type MascotMood } from './Mascot'

type PageId =
  | 'inicio'
  | 'academia'
  | 'radar'
  | 'cumbre'
  | 'laboratorios'
  | 'ranking'
  | 'progreso'
  | 'configuracion'

type CoachTip = {
  title: string
  message: string
  mood: MascotMood
}

const PAGE_TIPS: Record<PageId, CoachTip> = {
  inicio: {
    title: 'Cuartel General',
    message:
      '¡Bienvenido, Agente! Aquí controlas tu racha diaria, tus vidas y tu meta de XP. Usa el menú izquierdo para entrenar o entra directo a Cumbre 3D o Radar Infinito.',
    mood: 'feliz',
  },
  academia: {
    title: 'Academia de Ciberdefensa',
    message:
      'Aquí aprendes la teoría con casos reales. Completa cada lección y supera su reto final para ganar XP y desbloquear insignias.',
    mood: 'pensando',
  },
  radar: {
    title: 'Radar Infinito',
    message:
      '¡Ojo de halcón! Analiza mensajes y enlaces en segundos. Si encadenas aciertos seguidos sube tu racha y la dificultad; si fallas, pierdes una vida.',
    mood: 'alerta',
  },
  cumbre: {
    title: 'Cumbre de Privacidad',
    message:
      '¡Apunta con cuidado! Selecciona la isla correcta y espera a que el Spy-Bot rojo se aleje del puente antes de enviar el paquete de datos.',
    mood: 'pensando',
  },
  laboratorios: {
    title: 'Laboratorios de Campo',
    message:
      'Simulaciones prácticas de incidentes reales. Inspecciona remitentes, dominios y pistas ocultas antes de tomar una decisión.',
    mood: 'pensando',
  },
  ranking: {
    title: 'Liga COAR en Tiempo Real',
    message:
      'Aquí compites contra otros detectives por XP acumulado y racha. ¡Cada punto en Academia, Radar o Arena te hace subir puestos!',
    mood: 'celebrando',
  },
  progreso: {
    title: 'Expediente de Progreso',
    message:
      'Revisa tus estadísticas de precisión, lecciones completadas y tu mejor racha histórica en el Radar.',
    mood: 'feliz',
  },
  configuracion: {
    title: 'Ajustes de Agente',
    message:
      'Personaliza tu perfil, institución, especialidad o apariencia visual de la plataforma desde aquí.',
    mood: 'pensando',
  },
}

const BUTTON_HINTS: { match: RegExp; tip: CoachTip }[] = [
  {
    match: /cumbre 3d|cumbre/i,
    tip: {
      title: 'Simulación Low-Poly',
      message:
        'Haz clic sobre la isla destino para apuntar el haz de luz y dispara cuando el robot espía no esté cruzando el puente.',
      mood: 'pensando',
    },
  },
  {
    match: /radar infinito|jugar radar/i,
    tip: {
      title: 'Consejo de Radar',
      message:
        'Revisa siempre el dominio exacto antes de la primera barra (/) y desconfía de mensajes con urgencia extrema.',
      mood: 'alerta',
    },
  },
  {
    match: /academia|continuar academia|lección/i,
    tip: {
      title: 'Modo Entrenamiento',
      message:
        'Lee el ejemplo práctico con calma: las pistas de cada módulo te servirán luego en el Radar y en los Duelos PvP.',
      mood: 'pensando',
    },
  },
  {
    match: /laboratorio|operación|entrar/i,
    tip: {
      title: 'Inspección Forense',
      message:
        'Fíjate en los detalles técnicos del remitente y la ventana simulada; un solo carácter raro delata el phishing.',
      mood: 'alerta',
    },
  },
  {
    match: /arena|reto diario|pvp/i,
    tip: {
      title: 'Modo Competitivo',
      message:
        'Tienes 60 segundos para 10 expedientes. Cada acierto vale 100 pts y el tiempo desempata. ¡Demuestra tu velocidad!',
      mood: 'celebrando',
    },
  },
  {
    match: /restaurar vidas|recuperar/i,
    tip: {
      title: 'Recuperación de Vidas',
      message:
        'Responde correctamente estas preguntas rápidas de seguridad para recargar tus corazones y volver al campo.',
      mood: 'feliz',
    },
  },
]

type Props = {
  activePage: PageId
  username?: string
}

export function FoxCoach({ activePage, username }: Props) {
  const [expanded, setExpanded] = useState(true)
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('cs_fox_muted') === '1'
    } catch {
      return false
    }
  })
  const [currentTip, setCurrentTip] = useState<CoachTip>(PAGE_TIPS[activePage])
  const [pulse, setPulse] = useState(false)

  // Reacciona al cambiar de sección
  useEffect(() => {
    const base = PAGE_TIPS[activePage]
    const personalized =
      activePage === 'inicio' && username
        ? {
            ...base,
            message: `¡Hola, ${username}! Aquí controlas tu racha diaria, tus vidas y tu meta de XP. Toca cualquier botón o sección y te explicaré cómo funciona.`,
          }
        : base

    setCurrentTip(personalized)
    if (!muted) {
      setExpanded(true)
      triggerPulse()
    }
  }, [activePage, username, muted])

  // Escucha clics en botones de toda la app para dar explicaciones contextuales
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      if (muted) return
      const target = e.target as HTMLElement | null
      const btn = target?.closest('button')
      if (!btn) return
      if (btn.closest('[data-fox-coach="true"]')) return

      const label = (btn.getAttribute('aria-label') || btn.textContent || '').trim()
      if (!label) return

      const found = BUTTON_HINTS.find((item) => item.match.test(label))
      if (found) {
        setCurrentTip(found.tip)
        setExpanded(true)
        triggerPulse()
      }
    }

    document.addEventListener('click', handleGlobalClick, true)
    return () => document.removeEventListener('click', handleGlobalClick, true)
  }, [muted])

  const triggerPulse = () => {
    setPulse(true)
    setTimeout(() => setPulse(false), 450)
  }

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    try {
      localStorage.setItem('cs_fox_muted', next ? '1' : '0')
    } catch {
      // Ignorar si localStorage está bloqueado
    }
    if (!next) {
      setExpanded(true)
      triggerPulse()
    } else {
      setExpanded(false)
    }
  }

  // Ocultar el zorro en Configuración para dejar el formulario libre
  if (activePage === 'configuracion') return null

  return (
    <div
      data-fox-coach="true"
      style={{
        position: 'fixed',
        bottom: 84,
        right: 24,
        zIndex: 910,
        display: 'flex',
        flexDirection: 'row-reverse',
        alignItems: 'flex-end',
        gap: 12,
        maxWidth: 'calc(100vw - 48px)',
        pointerEvents: 'none',
      }}
    >
      {/* Avatar interactivo del Zorro */}
      <button
        type="button"
        onClick={() => {
          setExpanded((v) => !v)
          triggerPulse()
        }}
        title={expanded ? 'Minimizar guía del Zorro Detective' : 'Abrir guía del Zorro Detective'}
        style={{
          pointerEvents: 'auto',
          width: 62,
          height: 62,
          borderRadius: '50%',
          background: 'linear-gradient(145deg, #131c2e, #0b111e)',
          border: '2px solid rgba(16, 185, 129, 0.55)',
          boxShadow: pulse
            ? '0 0 0 6px rgba(16, 185, 129, 0.22), 0 12px 28px rgba(0,0,0,0.6)'
            : '0 12px 28px rgba(0, 0, 0, 0.55)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          padding: 4,
          flexShrink: 0,
          transition: 'transform 0.2s ease, box-shadow 0.25s ease',
          transform: pulse ? 'scale(1.07)' : 'scale(1)',
        }}
      >
        <Mascot mood={currentTip.mood} size={48} />
      </button>

      {/* Burbuja de diálogo tipo Coach */}
      {expanded && (
        <div
          style={{
            pointerEvents: 'auto',
            width: 340,
            maxWidth: 'calc(100vw - 120px)',
            background: 'rgba(13, 20, 34, 0.95)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(16, 185, 129, 0.32)',
            borderRadius: '14px 14px 4px 14px',
            padding: '12px 14px',
            color: '#f1f5f9',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.6)',
            transition: 'all 0.2s ease',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 4,
            }}
          >
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: '#10b981',
              }}
            >
              🦊 Guía · {currentTip.title}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={toggleMute}
                title={muted ? 'Activar avisos automáticos' : 'Silenciar avisos automáticos'}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#64748b',
                  fontSize: 11,
                  cursor: 'pointer',
                  padding: '2px 4px',
                }}
              >
                {muted ? 'Activar auto' : 'Silenciar'}
              </button>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                title="Ocultar burbuja"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: '0 4px',
                }}
              >
                ✕
              </button>
            </div>
          </div>

          <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: '#cbd5e1' }}>
            {currentTip.message}
          </p>
        </div>
      )}
    </div>
  )
}