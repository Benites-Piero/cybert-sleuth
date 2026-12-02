import { useEffect, useRef, useState } from 'react'

type TargetId = 'amigo' | 'docente' | 'publico' | 'boveda'

type PrivacyScenario = {
  id: string
  packetTitle: string
  packetDetail: string
  sensitivity: 'ALTA · CONFIDENCIAL' | 'MEDIA · INSTITUCIONAL' | 'BAJA · PÚBLICA'
  correctTarget: TargetId
  explanation: string
}

type CyberMountainGameProps = {
  username: string
  onRewardXp: (xp: number, reason: string) => void
  playSound: (type: 'success' | 'error' | 'levelup') => void
}

const SCENARIOS: PrivacyScenario[] = [
  {
    id: 'carne',
    packetTitle: 'Foto de tu carné COAR con código de barras',
    packetDetail: 'Muestra tu DNI, código estudiantil y fecha de nacimiento.',
    sensitivity: 'ALTA · CONFIDENCIAL',
    correctTarget: 'boveda',
    explanation: 'Los documentos de identidad y códigos nunca se envían por chat ni redes; guárdalos en tu Bóveda Privada.',
  },
  {
    id: 'torneo',
    packetTitle: 'Afiche oficial del torneo interescolar de ajedrez',
    packetDetail: 'Evento abierto para invitar a estudiantes de todos los colegios.',
    sensitivity: 'BAJA · PÚBLICA',
    correctTarget: 'publico',
    explanation: 'Al ser un evento abierto sin datos personales, puede difundirse en el Canal Público.',
  },
  {
    id: 'tarea',
    packetTitle: 'Avance de tu proyecto Crea y Emprende para revisión',
    packetDetail: 'Documento académico con tus notas y rúbrica de evaluación.',
    sensitivity: 'MEDIA · INSTITUCIONAL',
    correctTarget: 'docente',
    explanation: 'Los trabajos evaluados deben enviarse directamente al Docente / Canal Institucional.',
  },
  {
    id: 'clave2fa',
    packetTitle: 'Código de verificación 2FA de 6 dígitos',
    packetDetail: 'Acaba de llegar a tu correo para autorizar un inicio de sesión.',
    sensitivity: 'ALTA · CONFIDENCIAL',
    correctTarget: 'boveda',
    explanation: 'Jamás compartas códigos 2FA con nadie, ni siquiera con amigos o supuesto soporte.',
  },
  {
    id: 'playlist',
    packetTitle: 'Tu playlist de música lo-fi para estudiar',
    packetDetail: 'Lista de canciones instrumentales sin ubicación ni datos privados.',
    sensitivity: 'BAJA · PÚBLICA',
    correctTarget: 'amigo',
    explanation: 'Compartir gustos musicales con un amigo de confianza es seguro y no expone tu privacidad.',
  },
  {
    id: 'ubicacion',
    packetTitle: 'Tu ubicación GPS en tiempo real saliendo de casa',
    packetDetail: 'Muestra la ruta exacta y horarios en los que estás solo.',
    sensitivity: 'ALTA · CONFIDENCIAL',
    correctTarget: 'boveda',
    explanation: 'Tu ubicación en vivo revela tu rutina diaria; mantenla protegida fuera del alcance público.',
  },
]

const NODES: {
  id: TargetId
  label: string
  sub: string
  x: number
  y: number
  color: string
  accent: string
  hasPatrol: boolean
}[] = [
  {
    id: 'amigo',
    label: 'Amigo Bot',
    sub: 'Círculo cercano',
    x: 170,
    y: 125,
    color: '#38bdf8',
    accent: '#0284c7',
    hasPatrol: true,
  },
  {
    id: 'docente',
    label: 'Mentor COAR',
    sub: 'Canal académico',
    x: 630,
    y: 125,
    color: '#10b981',
    accent: '#047857',
    hasPatrol: true,
  },
  {
    id: 'boveda',
    label: 'Bóveda Cifrada',
    sub: 'Solo para ti 🔒',
    x: 170,
    y: 355,
    color: '#f59e0b',
    accent: '#b45309',
    hasPatrol: false,
  },
  {
    id: 'publico',
    label: 'Red Pública',
    sub: 'Visible para todos',
    x: 630,
    y: 355,
    color: '#a855f7',
    accent: '#6b21a8',
    hasPatrol: true,
  },
]

const CENTER = { x: 400, y: 240 }

export function CyberMountainGame({ username, onRewardXp, playSound }: CyberMountainGameProps) {
  const [scenarioIdx, setScenarioIdx] = useState(0)
  const [aimedTarget, setAimedTarget] = useState<TargetId>('amigo')
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)

  // Posición de patrulla de los Spy-Bots (0 a 1)
  const [patrolPhase, setPatrolPhase] = useState(0)
  // Progreso del paquete de datos disparado (null si no está volando)
  const [projectile, setProjectile] = useState<{
    target: TargetId
    progress: number
  } | null>(null)

  const [feedback, setFeedback] = useState<{
    ok: boolean
    title: string
    text: string
  } | null>(null)

  const lastTimeRef = useRef<number | null>(null)
  const patrolRef = useRef(0)
  const projectileRef = useRef<{ target: TargetId; progress: number } | null>(null)

  const currentScenario = SCENARIOS[scenarioIdx % SCENARIOS.length]
  const aimedNode = NODES.find(n => n.id === aimedTarget) ?? NODES[0]

  // Bucle de animación a 60fps para movimiento fluido de Spy-Bots y Haz de Datos
  useEffect(() => {
    let rafId: number

    const tick = (now: number) => {
      if (lastTimeRef.current === null) lastTimeRef.current = now
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000)
      lastTimeRef.current = now

      // Movimiento suave de patrulla (onda sinusoidal entre 0.15 y 0.85)
      patrolRef.current += dt * 1.45
      setPatrolPhase(patrolRef.current)

      // Movimiento del paquete de datos disparado
      if (projectileRef.current) {
        const nextProg = projectileRef.current.progress + dt * 2.1
        const targetNode = NODES.find(n => n.id === projectileRef.current!.target)!

        // Verificar si un Spy-Bot intercepta el paquete en medio del puente
        if (targetNode.hasPatrol && nextProg > 0.38 && nextProg < 0.62) {
          const botPos = getBotRatio(targetNode.id, patrolRef.current)
          if (Math.abs(botPos - 0.5) < 0.18) {
            projectileRef.current = null
            setProjectile(null)
            setStreak(0)
            playSound('error')
            setFeedback({
              ok: false,
              title: '🚨 ¡Interceptado por un Spy-Bot!',
              text: 'Un robot espía cruzaba el puente justo cuando enviaste el paquete. Espera a que el puente esté despejado antes de transmitir.',
            })
            rafId = requestAnimationFrame(tick)
            return
          }
        }

        if (nextProg >= 1) {
          const deliveredTo = projectileRef.current.target
          projectileRef.current = null
          setProjectile(null)
          evaluateDelivery(deliveredTo)
        } else {
          projectileRef.current = { ...projectileRef.current, progress: nextProg }
          setProjectile(projectileRef.current)
        }
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [scenarioIdx, streak])

  const getBotRatio = (nodeId: TargetId, phase: number) => {
    const offset = nodeId === 'amigo' ? 0 : nodeId === 'docente' ? 2.1 : 4.2
    return 0.5 + Math.sin(phase + offset) * 0.34
  }

  const evaluateDelivery = (target: TargetId) => {
    const isCorrect = target === currentScenario.correctTarget
    if (isCorrect) {
      const nextStreak = streak + 1
      const earned = 45 + Math.min(25, nextStreak * 5)
      setStreak(nextStreak)
      setScore(s => s + earned)
      onRewardXp(earned, 'Cumbre Privada · Entrega segura')
      setFeedback({
        ok: true,
        title: `✨ ¡Transmisión segura! (+${earned} XP)`,
        text: currentScenario.explanation,
      })
    } else {
      setStreak(0)
      playSound('error')
      const rightLabel = NODES.find(n => n.id === currentScenario.correctTarget)?.label ?? ''
      setFeedback({
        ok: false,
        title: '⚠️ Destinatario incorrecto',
        text: `${currentScenario.explanation} (Debías enviarlo a: ${rightLabel}).`,
      })
    }
  }

  const fireDataBeam = () => {
    if (projectileRef.current || feedback) return
    const nextProj = { target: aimedTarget, progress: 0.02 }
    projectileRef.current = nextProj
    setProjectile(nextProj)
  }

  const nextCase = () => {
    setFeedback(null)
    setScenarioIdx(prev => prev + 1)
  }

  // Calcular ángulo del Zorro hacia el nodo apuntado
  const foxFacesLeft = aimedNode.x < CENTER.x

  return (
    <div className="cm-wrapper">
      <style>{`
        .cm-wrapper {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .cm-stage {
          position: relative;
          border-radius: 20px;
          overflow: hidden;
          background: radial-gradient(circle at 50% 20%, #1e293b 0%, #0f172a 58%, #06131c 100%);
          border: 1px solid rgba(56, 189, 248, 0.28);
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
        }
        .cm-hud-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          padding: 14px 18px;
          background: rgba(15, 23, 42, 0.82);
          backdrop-filter: blur(10px);
          border-bottom: 1px solid rgba(148, 163, 184, 0.16);
        }
        .cm-packet-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 14px;
          padding: 16px 20px;
          background: rgba(15, 23, 42, 0.9);
          border-top: 1px solid rgba(56, 189, 248, 0.25);
        }
        .cm-sensitivity {
          display: inline-block;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.08em;
          padding: 3px 9px;
          border-radius: 999px;
          background: rgba(56, 189, 248, 0.16);
          color: #7dd3fc;
          margin-bottom: 4px;
        }
        .cm-fire-btn {
          background: linear-gradient(135deg, #10b981, #06b6d4);
          color: #04130d;
          font-weight: 800;
          font-size: 14px;
          border: none;
          border-radius: 12px;
          padding: 13px 22px;
          cursor: pointer;
          box-shadow: 0 8px 24px rgba(16, 185, 129, 0.35);
          transition: transform 0.15s ease, filter 0.15s ease;
        }
        .cm-fire-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          filter: brightness(1.08);
        }
        .cm-fire-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }
        @keyframes cmFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes cmPulseRing {
          0% { r: 26; opacity: 0.75; }
          100% { r: 44; opacity: 0; }
        }
        .cm-fox-float {
          animation: cmFloat 2.8s ease-in-out infinite;
        }
        .cm-pulse-ring {
          animation: cmPulseRing 1.8s ease-out infinite;
        }
      `}</style>

      <div className="cm-stage">
        {/* HUD superior */}
        <div className="cm-hud-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: '#38bdf8', letterSpacing: '0.06em' }}>
              ⛰️ CUMBRE PRIVADA · AGENTE {username.toUpperCase()}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span className="combo-badge">🔥 Combo: {streak}</span>
            <span className="xp-badge">✦ Sesión: +{score} XP</span>
          </div>
        </div>

        {/* Escenario Low-Poly Interactivo 2.5D */}
        <svg viewBox="0 0 800 470" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <linearGradient id="polyMountLeft" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e3a5f" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id="polyMountRight" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#134e4a" />
              <stop offset="100%" stopColor="#09151e" />
            </linearGradient>
            <linearGradient id="centerIslandTop" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.22" />
            </linearGradient>
            <filter id="glowBeam" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Montañas Low-Poly de fondo (estilo Interland) */}
          <polygon points="0,470 0,210 130,90 270,250 340,470" fill="url(#polyMountLeft)" opacity="0.65" />
          <polygon points="130,90 270,250 165,280" fill="#2563eb" opacity="0.16" />
          <polygon points="800,470 800,195 675,85 520,255 460,470" fill="url(#polyMountRight)" opacity="0.65" />
          <polygon points="675,85 520,255 640,285" fill="#10b981" opacity="0.16" />
          <polygon points="240,470 400,310 560,470" fill="#0f2942" opacity="0.55" />

          {/* Nubes geométricas Low-Poly flotantes */}
          <g opacity="0.35">
            <polygon points="75,55 115,38 155,55 135,68 95,68" fill="#7dd3fc" />
            <polygon points="645,48 690,30 735,48 712,62 668,62" fill="#6ee7b7" />
          </g>

          {/* Puentes geométricos entre el Zorro (centro) y los 4 nodos */}
          {NODES.map(node => {
            const isAimed = node.id === aimedTarget
            return (
              <g key={`bridge-${node.id}`} style={{ cursor: 'pointer' }} onClick={() => setAimedTarget(node.id)}>
                {/* Base del puente Low-Poly */}
                <line
                  x1={CENTER.x}
                  y1={CENTER.y}
                  x2={node.x}
                  y2={node.y}
                  stroke={isAimed ? node.color : 'rgba(148, 163, 184, 0.25)'}
                  strokeWidth={isAimed ? 12 : 8}
                  strokeLinecap="round"
                />
                {/* Línea de puntería animada */}
                {isAimed && (
                  <line
                    x1={CENTER.x}
                    y1={CENTER.y}
                    x2={node.x}
                    y2={node.y}
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    strokeDasharray="8 8"
                    filter="url(#glowBeam)"
                  />
                )}
              </g>
            )
          })}

          {/* Robots Espías Low-Poly patrullando los puentes */}
          {NODES.filter(n => n.hasPatrol).map(node => {
            const ratio = getBotRatio(node.id, patrolPhase)
            const bx = CENTER.x + (node.x - CENTER.x) * ratio
            const by = CENTER.y + (node.y - CENTER.y) * ratio
            return (
              <g key={`spy-${node.id}`} transform={`translate(${bx}, ${by})`}>
                {/* Aura de escaneo del Spy-Bot */}
                <circle r="22" fill="rgba(239, 68, 68, 0.16)" stroke="rgba(239, 68, 68, 0.55)" strokeDasharray="4 3" />
                {/* Cuerpo Low-Poly del Robot Espía */}
                <polygon points="0,-16 15,-4 10,14 -10,14 -15,-4" fill="#ef4444" />
                <polygon points="0,-16 15,-4 0,2" fill="#fca5a5" opacity="0.55" />
                <polygon points="-15,-4 0,2 -10,14" fill="#991b1b" />
                {/* Visor cíclope brillante */}
                <rect x="-8" y="-5" width="16" height="5" rx="2.5" fill="#0f172a" />
                <circle cx="0" cy="-2.5" r="2.5" fill="#fef08a" />
              </g>
            )
          })}

          {/* Nodos de destino (Islas Low-Poly + Robots receptores) */}
          {NODES.map(node => {
            const isAimed = node.id === aimedTarget
            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setAimedTarget(node.id)
                  if (!feedback && !projectileRef.current) {
                    playSound('success')
                  }
                }}
              >
                {isAimed && (
                  <circle className="cm-pulse-ring" cx="0" cy="0" r="28" fill="none" stroke={node.color} strokeWidth="3" />
                )}
                {/* Plataforma hexagonal Low-Poly */}
                <polygon
                  points="0,-36 34,-18 34,18 0,36 -34,18 -34,-18"
                  fill="#0f172a"
                  stroke={isAimed ? node.color : 'rgba(148, 163, 184, 0.4)'}
                  strokeWidth={isAimed ? 3.5 : 2}
                />
                <polygon
                  points="0,-36 34,-18 0,0 -34,-18"
                  fill={node.color}
                  opacity="0.24"
                />

                {/* Ícono Low-Poly del Robot / Bóveda */}
                {node.id === 'boveda' ? (
                  <g>
                    <polygon points="-12,-4 12,-4 15,15 -15,15" fill={node.color} />
                    <path d="M-7,-4 V-11 A7,7 0 0,1 7,-11 V-4" fill="none" stroke="#fde68a" strokeWidth="3" />
                    <circle cx="0" cy="5" r="3" fill="#0f172a" />
                  </g>
                ) : (
                  <g>
                    {/* Cabeza geométrica de Robot receptor */}
                    <polygon points="-13,-12 13,-12 16,8 -16,8" fill={node.color} />
                    <polygon points="0,-12 13,-12 16,8 0,8" fill={node.accent} opacity="0.45" />
                    <line x1="0" y1="-12" x2="0" y2="-20" stroke="#e2e8f0" strokeWidth="2.5" />
                    <circle cx="0" cy="-21" r="3" fill="#ffffff" />
                    <circle cx="-5" cy="-2" r="2.5" fill="#0f172a" />
                    <circle cx="5" cy="-2" r="2.5" fill="#0f172a" />
                  </g>
                )}

                {/* Etiqueta clara debajo de la isla */}
                <rect x="-64" y="42" width="128" height="36" rx="9" fill="rgba(15, 23, 42, 0.92)" stroke={isAimed ? node.color : 'rgba(148,163,184,0.28)'} />
                <text x="0" y="57" textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="700">
                  {node.label}
                </text>
                <text x="0" y="71" textAnchor="middle" fill="#94a3b8" fontSize="10">
                  {node.sub}
                </text>
              </g>
            )
          })}

          {/* Isla Central + Zorro Sleuth Low-Poly Animado */}
          <g transform={`translate(${CENTER.x}, ${CENTER.y})`}>
            <polygon
              points="0,-54 52,-26 52,26 0,54 -52,26 -52,-26"
              fill="#0f172a"
              stroke="#10b981"
              strokeWidth="3"
            />
            <polygon points="0,-54 52,-26 0,0 -52,-26" fill="url(#centerIslandTop)" />

            {/* Zorro Agente Low-Poly */}
            <g className="cm-fox-float" transform={foxFacesLeft ? 'scale(-1, 1)' : undefined}>
              {/* Orejas facetadas */}
              <polygon points="-22,-14 -14,-42 -2,-20" fill="#ea580c" />
              <polygon points="-14,-35 -17,-18 -6,-20" fill="#fed7aa" />
              <polygon points="22,-14 14,-42 2,-20" fill="#f97316" />
              <polygon points="14,-35 17,-18 6,-20" fill="#ffedd5" />
              {/* Cabeza geométrica */}
              <polygon points="0,-24 26,-10 18,16 0,24 -18,16 -26,-10" fill="#f97316" />
              <polygon points="0,-24 26,-10 0,6" fill="#fb923c" />
              {/* Mejillas blancas Low-Poly */}
              <polygon points="-26,-10 -8,4 0,24 -18,16" fill="#fff7ed" />
              <polygon points="26,-10 8,4 0,24 18,16" fill="#ffedd5" />
              {/* Visor cyber-sleuth y ojos */}
              <polygon points="-16,-5 16,-5 13,3 -13,3" fill="#0f172a" opacity="0.88" />
              <circle cx="-7" cy="-1" r="2.5" fill="#38bdf8" />
              <circle cx="7" cy="-1" r="2.5" fill="#38bdf8" />
              {/* Hocico */}
              <polygon points="-4,14 4,14 0,20" fill="#0f172a" />
            </g>
          </g>

          {/* Orbe de Datos animado viajando por el puente */}
          {projectile && (() => {
            const dest = NODES.find(n => n.id === projectile.target)!
            const px = CENTER.x + (dest.x - CENTER.x) * projectile.progress
            const py = CENTER.y + (dest.y - CENTER.y) * projectile.progress
            return (
              <g transform={`translate(${px}, ${py})`} filter="url(#glowBeam)">
                <polygon points="0,-13 13,0 0,13 -13,0" fill="#38bdf8" stroke="#ffffff" strokeWidth="2" />
                <circle r="4" fill="#ffffff" />
              </g>
            )
          })()}
        </svg>

        {/* Panel inferior de control del paquete */}
        {!feedback ? (
          <div className="cm-packet-card">
            <div style={{ flex: 1, minWidth: 240 }}>
              <span className="cm-sensitivity">{currentScenario.sensitivity}</span>
              <h3 style={{ margin: '2px 0 4px', color: '#f8fafc', fontSize: 17 }}>
                📦 {currentScenario.packetTitle}
              </h3>
              <p style={{ margin: 0, color: '#94a3b8', fontSize: 13 }}>
                {currentScenario.packetDetail} · <strong>Haz clic en una isla</strong> para apuntar y esquiva los bots rojos.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12.5, color: '#cbd5e1' }}>
                Apuntando a: <strong style={{ color: aimedNode.color }}>{aimedNode.label}</strong>
              </span>
              <button
                type="button"
                className="cm-fire-btn"
                disabled={projectile !== null}
                onClick={fireDataBeam}
              >
                {projectile ? 'Transmitiendo...' : `🚀 Enviar a ${aimedNode.label}`}
              </button>
            </div>
          </div>
        ) : (
          <div className="cm-packet-card" style={{ background: feedback.ok ? 'rgba(6, 78, 59, 0.92)' : 'rgba(127, 29, 29, 0.92)' }}>
            <div style={{ flex: 1, minWidth: 240 }}>
              <h3 style={{ margin: '0 0 4px', color: '#ffffff', fontSize: 16 }}>{feedback.title}</h3>
              <p style={{ margin: 0, color: '#e2e8f0', fontSize: 13 }}>{feedback.text}</p>
            </div>
            <button type="button" className="cm-fire-btn" onClick={nextCase}>
              Siguiente paquete →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}