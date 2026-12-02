import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { LAB_SCENARIOS } from '../data/labsData'
import { Mascot } from './Mascot'

type OnlineAgent = {
  userId: string
  username: string
  institution: string
  xp: number
  level: number
  status: 'idle' | 'playing'
}

type MatchQuestion = {
  id: string
  category: string
  prompt: string
  context: string
  options: string[]
  correctIndex: number
}

type IncomingInvite = {
  matchId: string
  fromId: string
  fromName: string
  fromLevel: number
  questionIds: string[]
}

type LiveOnlinePvPModalProps = {
  isOpen: boolean
  onClose: () => void
  userId: string
  username: string
  institution: string
  xp: number
  playSound: (type: 'success' | 'error' | 'levelup') => void
  onRewardXp: (xpEarned: number, reason: string) => void
}

const QUESTION_BANK: MatchQuestion[] = [
  ...LAB_SCENARIOS.map((lab) => ({
    id: `lab-${lab.id}`,
    category: lab.badge,
    prompt: lab.question,
    context: `${lab.senderOrContext} · ${lab.highlightBox}`,
    options: lab.options,
    correctIndex: lab.correctIndex,
  })),
  {
    id: 'extra-1',
    category: 'CRIPTOGRAFÍA · HASHING',
    prompt: '¿Por qué las contraseñas deben guardarse con Argon2id o bcrypt en lugar de SHA-256 simple?',
    context: 'Base de datos de usuarios con 50,000 cuentas registradas',
    options: [
      'Porque SHA-256 es reversible y permite desencriptar la clave original.',
      'Porque Argon2id/bcrypt son lentos intencionalmente y usan salt única, frenando ataques por GPU.',
      'Porque SHA-256 solo acepta contraseñas numéricas de 6 dígitos.',
    ],
    correctIndex: 1,
  },
  {
    id: 'extra-2',
    category: 'SEGURIDAD WEB · COOKIES',
    prompt: '¿Qué bandera de cookie impide que un script malicioso (XSS) lea el token de sesión con document.cookie?',
    context: 'Set-Cookie: session_id=xyz987; Secure; SameSite=Strict',
    options: ['HttpOnly', 'AutoExpire', 'NoCache'],
    correctIndex: 0,
  },
  {
    id: 'extra-3',
    category: 'REDES · DNSSEC Y TLS',
    prompt: 'Un atacante en tu misma red intercepta tráfico HTTPS usando un certificado autofirmado. ¿Qué ocurre en el navegador?',
    context: 'Advertencia: ERR_CERT_AUTHORITY_INVALID',
    options: [
      'El navegador bloquea la conexión y alerta que la entidad emisora no es confiable.',
      'El navegador acepta el certificado automáticamente si la web carga rápido.',
      'Solo falla si estás usando navegación en modo oscuro.',
    ],
    correctIndex: 0,
  },
]

function pickRandomQuestionIds(count: number): string[] {
  const shuffled = [...QUESTION_BANK].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count).map((q) => q.id)
}

export function LiveOnlinePvPModal({
  isOpen,
  onClose,
  userId,
  username,
  institution,
  xp,
  playSound,
  onRewardXp,
}: LiveOnlinePvPModalProps) {
  const [connected, setConnected] = useState(false)
  const [onlineAgents, setOnlineAgents] = useState<OnlineAgent[]>([])
  const [phase, setPhase] = useState<'lobby' | 'waiting' | 'playing' | 'finished'>('lobby')
  const [incomingInvite, setIncomingInvite] = useState<IncomingInvite | null>(null)
  const [waitingTargetName, setWaitingTargetName] = useState<string>('')

  // Estado de partida activa
  const [matchId, setMatchId] = useState<string | null>(null)
  const [opponent, setOpponent] = useState<{ id: string; name: string } | null>(null)
  const [matchQuestions, setMatchQuestions] = useState<MatchQuestion[]>([])
  const [qIndex, setQIndex] = useState(0)
  const [myScore, setMyScore] = useState(0)
  const [myCorrect, setMyCorrect] = useState(0)
  const [oppScore, setOppScore] = useState(0)
  const [oppProgress, setOppProgress] = useState(0)
  const [timeLeft, setTimeLeft] = useState(75)
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null)
  const [rewardClaimed, setRewardClaimed] = useState(false)

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const level = Math.floor(xp / 300) + 1

  const questionsMap = useMemo(() => {
    const map = new Map<string, MatchQuestion>()
    QUESTION_BANK.forEach((q) => map.set(q.id, q))
    return map
  }, [])

  useEffect(() => {
    if (!isOpen) return

    const channel = supabase.channel('cyber-sleuth-live-pvp-v1', {
      config: {
        presence: { key: userId },
        broadcast: { self: false },
      },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<OnlineAgent>()
        const list: OnlineAgent[] = []
        Object.values(state).forEach((entries) => {
          if (entries[0]) {
            list.push(entries[0])
          }
        })
        setOnlineAgents(list.filter((a) => a.userId !== userId))
      })
      .on('broadcast', { event: 'duel_invite' }, ({ payload }) => {
        if (payload?.toId !== userId) return
        if (phase === 'playing') return
        playSound('levelup')
        setIncomingInvite({
          matchId: payload.matchId,
          fromId: payload.fromId,
          fromName: payload.fromName,
          fromLevel: payload.fromLevel,
          questionIds: payload.questionIds,
        })
      })
      .on('broadcast', { event: 'duel_accept' }, ({ payload }) => {
        if (payload?.toId !== userId) return
        const resolved = (payload.questionIds as string[])
          .map((id) => questionsMap.get(id))
          .filter((q): q is MatchQuestion => Boolean(q))

        setMatchId(payload.matchId)
        setOpponent({ id: payload.fromId, name: payload.fromName })
        setMatchQuestions(resolved)
        setQIndex(0)
        setMyScore(0)
        setMyCorrect(0)
        setOppScore(0)
        setOppProgress(0)
        setTimeLeft(75)
        setSelectedOpt(null)
        setRewardClaimed(false)
        setPhase('playing')
        playSound('levelup')
      })
      .on('broadcast', { event: 'duel_decline' }, ({ payload }) => {
        if (payload?.toId !== userId) return
        playSound('error')
        setPhase('lobby')
        setWaitingTargetName('')
      })
      .on('broadcast', { event: 'score_update' }, ({ payload }) => {
        if (!payload?.matchId || payload.fromId === userId) return
        setOppScore(Number(payload.score ?? 0))
        setOppProgress(Number(payload.progress ?? 0))
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          setConnected(true)
          await channel.track({
            userId,
            username,
            institution,
            xp,
            level,
            status: 'idle',
          })
        }
      })

    channelRef.current = channel

    return () => {
      setConnected(false)
      void supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [isOpen, userId])

  // Actualizar estado en Presence cuando entra o sale de partida
  useEffect(() => {
    if (!channelRef.current || !connected) return
    void channelRef.current.track({
      userId,
      username,
      institution,
      xp,
      level,
      status: phase === 'playing' ? 'playing' : 'idle',
    })
  }, [phase, connected, userId, username, institution, xp, level])

  // Temporizador de partida en vivo
  useEffect(() => {
    if (phase !== 'playing') return
    if (timeLeft <= 0) {
      setPhase('finished')
      return
    }
    const id = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000)
    return () => window.clearTimeout(id)
  }, [phase, timeLeft])

  // Recompensa al terminar el duelo
  useEffect(() => {
    if (phase !== 'finished' || rewardClaimed) return
    setRewardClaimed(true)
    if (myScore > oppScore) {
      playSound('levelup')
      onRewardXp(150, `Victoria PvP vs ${opponent?.name ?? 'Rival'}`)
    } else if (myScore === oppScore) {
      playSound('success')
      onRewardXp(90, `Empate PvP vs ${opponent?.name ?? 'Rival'}`)
    } else {
      playSound('success')
      onRewardXp(50, `Duelo PvP disputado vs ${opponent?.name ?? 'Rival'}`)
    }
  }, [phase, rewardClaimed, myScore, oppScore, opponent, onRewardXp, playSound])

  if (!isOpen) return null

  const sendChallenge = async (target: OnlineAgent) => {
    if (!channelRef.current) return
    const newMatchId = `${userId}-${target.userId}-${Date.now()}`
    const qIds = pickRandomQuestionIds(7)
    setWaitingTargetName(target.username)
    setPhase('waiting')

    await channelRef.current.send({
      type: 'broadcast',
      event: 'duel_invite',
      payload: {
        matchId: newMatchId,
        fromId: userId,
        fromName: username,
        fromLevel: level,
        toId: target.userId,
        questionIds: qIds,
      },
    })
  }

  const acceptInvite = async () => {
    if (!incomingInvite || !channelRef.current) return
    const resolved = incomingInvite.questionIds
      .map((id) => questionsMap.get(id))
      .filter((q): q is MatchQuestion => Boolean(q))

    setMatchId(incomingInvite.matchId)
    setOpponent({ id: incomingInvite.fromId, name: incomingInvite.fromName })
    setMatchQuestions(resolved)
    setQIndex(0)
    setMyScore(0)
    setMyCorrect(0)
    setOppScore(0)
    setOppProgress(0)
    setTimeLeft(75)
    setSelectedOpt(null)
    setRewardClaimed(false)
    setPhase('playing')
    playSound('levelup')

    await channelRef.current.send({
      type: 'broadcast',
      event: 'duel_accept',
      payload: {
        matchId: incomingInvite.matchId,
        fromId: userId,
        fromName: username,
        toId: incomingInvite.fromId,
        questionIds: incomingInvite.questionIds,
      },
    })
    setIncomingInvite(null)
  }

  const declineInvite = async () => {
    if (!incomingInvite || !channelRef.current) return
    await channelRef.current.send({
      type: 'broadcast',
      event: 'duel_decline',
      payload: {
        toId: incomingInvite.fromId,
      },
    })
    setIncomingInvite(null)
  }

  const handleAnswer = async (optIdx: number) => {
    if (selectedOpt !== null) return
    const currentQ = matchQuestions[qIndex]
    if (!currentQ) return

    setSelectedOpt(optIdx)
    const isRight = optIdx === currentQ.correctIndex
    const gained = isRight ? 100 + Math.min(40, Math.floor(timeLeft / 2)) : 0
    const nextScore = myScore + gained
    const nextProgress = qIndex + 1

    if (isRight) {
      playSound('success')
      setMyCorrect((c) => c + 1)
    } else {
      playSound('error')
    }
    setMyScore(nextScore)

    if (channelRef.current && matchId) {
      await channelRef.current.send({
        type: 'broadcast',
        event: 'score_update',
        payload: {
          matchId,
          fromId: userId,
          score: nextScore,
          progress: nextProgress,
        },
      })
    }

    window.setTimeout(() => {
      setSelectedOpt(null)
      if (qIndex + 1 < matchQuestions.length) {
        setQIndex((i) => i + 1)
      } else {
        setPhase('finished')
      }
    }, 650)
  }

  const resetToLobby = () => {
    setPhase('lobby')
    setMatchId(null)
    setOpponent(null)
    setWaitingTargetName('')
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="lesson-modal"
        style={{ maxWidth: 760 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <span className="eyebrow">
            ⚔️ ARENA MULTIJUGADOR EN VIVO · {connected ? '🟢 CONECTADO' : '🟡 CONECTANDO...'}
          </span>
          <button type="button" className="close-button" onClick={onClose}>
            ×
          </button>
        </div>

        {/* NOTIFICACIÓN DE RETO ENTRANTE */}
        {incomingInvite && phase !== 'playing' && (
          <div
            style={{
              padding: 16,
              marginBottom: 16,
              borderRadius: 14,
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(15, 23, 42, 0.92))',
              border: '1.5px solid #f59e0b',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div>
              <span className="eyebrow" style={{ color: '#fbbf24' }}>
                🔥 ¡DESAFÍO 1V1 EN TIEMPO REAL!
              </span>
              <h3 style={{ margin: '4px 0' }}>
                {incomingInvite.fromName} (Nivel {incomingInvite.fromLevel}) te reta a un duelo
              </h3>
              <p style={{ margin: 0, fontSize: 12.5, color: '#cbd5e1' }}>
                7 casos forenses sincronizados · 75 segundos · +150 XP al ganador
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="secondary-button" onClick={declineInvite}>
                Rechazar
              </button>
              <button type="button" className="primary-button" onClick={acceptInvite}>
                ¡Aceptar duelo! ⚔️
              </button>
            </div>
          </div>
        )}

        {/* FASE 1: LOBBY DE JUGADORES EN LÍNEA */}
        {phase === 'lobby' && (
          <>
            <h2 style={{ margin: '4px 0 6px' }}>Compite 1v1 contra otro detective en tiempo real</h2>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--t-muted)' }}>
              Ambos verán las mismas 7 preguntas forenses al mismo segundo. El marcador se sincroniza en vivo con cada acierto.
            </p>

            <div
              style={{
                padding: 16,
                borderRadius: 14,
                background: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 12,
                }}
              >
                <span className="eyebrow">AGENTES EN LÍNEA AHORA ({onlineAgents.length})</span>
                <span style={{ fontSize: 12, color: '#34d399' }}>Sala Global COAR</span>
              </div>

              {onlineAgents.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 12px' }}>
                  <Mascot mood="pensando" size={74} />
                  <h3 style={{ margin: '8px 0 4px' }}>Esperando rivales conectados...</h3>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--t-muted)' }}>
                    Pídele a un compañero que abra <strong>«Duelo Online 1v1»</strong> desde su cuenta (o abre otra pestaña con otro usuario) para retarse al instante.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {onlineAgents.map((agent) => (
                    <div
                      key={agent.userId}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: '12px 14px',
                        borderRadius: 12,
                        background: 'rgba(30, 41, 59, 0.65)',
                        border: '1px solid rgba(148, 163, 184, 0.18)',
                      }}
                    >
                      <div>
                        <strong style={{ display: 'block', fontSize: 14 }}>
                          🟢 {agent.username}{' '}
                          <span style={{ fontSize: 11.5, color: '#34d399' }}>
                            · Nivel {agent.level}
                          </span>
                        </strong>
                        <span style={{ fontSize: 12, color: 'var(--t-muted)' }}>
                          {agent.institution} · ✦ {agent.xp} XP
                        </span>
                      </div>

                      <button
                        type="button"
                        className="primary-button"
                        disabled={agent.status === 'playing'}
                        onClick={() => sendChallenge(agent)}
                      >
                        {agent.status === 'playing' ? 'En partida...' : '⚔️ Retar en vivo'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* FASE 2: ESPERANDO RESPUESTA DEL RIVAL */}
        {phase === 'waiting' && (
          <div style={{ textAlign: 'center', padding: '28px 16px' }}>
            <div className="radar-pulse">⚔️</div>
            <h2>Esperando a {waitingTargetName}...</h2>
            <p style={{ color: 'var(--t-muted)' }}>
              Le enviamos tu desafío en tiempo real. La partida arrancará apenas acepte.
            </p>
            <button type="button" className="secondary-button" onClick={resetToLobby}>
              Cancelar desafío
            </button>
          </div>
        )}

        {/* FASE 3: PARTIDA EN VIVO */}
        {phase === 'playing' && matchQuestions[qIndex] && (
          <div>
            {/* Marcador comparativo en vivo */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr auto 1fr',
                gap: 12,
                alignItems: 'center',
                padding: 14,
                borderRadius: 14,
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                marginBottom: 16,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <strong>{username} (Tú)</strong>
                  <span style={{ color: '#34d399', fontWeight: 800 }}>{myScore} pts</span>
                </div>
                <div className="progress-track" style={{ marginTop: 6 }}>
                  <div
                    className="progress-fill"
                    style={{ width: `${((qIndex + 1) / matchQuestions.length) * 100}%` }}
                  />
                </div>
              </div>

              <div
                style={{
                  padding: '6px 12px',
                  borderRadius: 10,
                  background: timeLeft <= 15 ? 'rgba(239, 68, 68, 0.25)' : 'rgba(16, 185, 129, 0.16)',
                  color: timeLeft <= 15 ? '#fca5a5' : '#34d399',
                  fontWeight: 900,
                  fontSize: 15,
                }}
              >
                ⏱ {timeLeft}s
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <strong>{opponent?.name ?? 'Rival'}</strong>
                  <span style={{ color: '#38bdf8', fontWeight: 800 }}>{oppScore} pts</span>
                </div>
                <div className="progress-track" style={{ marginTop: 6 }}>
                  <div
                    className="progress-fill"
                    style={{
                      width: `${(oppProgress / matchQuestions.length) * 100}%`,
                      background: '#38bdf8',
                    }}
                  />
                </div>
              </div>
            </div>

            <span className="eyebrow">
              EXPEDIENTE {qIndex + 1} DE {matchQuestions.length} · {matchQuestions[qIndex].category}
            </span>
            <div className="lesson-example" style={{ marginTop: 8 }}>
              <strong>Evidencia técnica:</strong> {matchQuestions[qIndex].context}
            </div>
            <h3 style={{ margin: '12px 0' }}>{matchQuestions[qIndex].prompt}</h3>

            <div className="choice-list">
              {matchQuestions[qIndex].options.map((opt, idx) => {
                const isChosen = selectedOpt === idx
                const isCorrect = idx === matchQuestions[qIndex].correctIndex
                let extraStyle: React.CSSProperties | undefined
                if (selectedOpt !== null) {
                  if (isCorrect) {
                    extraStyle = { borderColor: '#10b981', background: 'rgba(16, 185, 129, 0.18)' }
                  } else if (isChosen) {
                    extraStyle = { borderColor: '#ef4444', background: 'rgba(239, 68, 68, 0.18)' }
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`choice ${isChosen ? 'selected' : ''}`}
                    style={extraStyle}
                    disabled={selectedOpt !== null}
                    onClick={() => handleAnswer(idx)}
                  >
                    <span>{String.fromCharCode(65 + idx)}</span> {opt}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* FASE 4: PODIO FINAL */}
        {phase === 'finished' && (
          <div style={{ textAlign: 'center', padding: '16px 8px' }}>
            <Mascot mood={myScore >= oppScore ? 'celebrando' : 'pensando'} size={96} />
            <span className="eyebrow">RESULTADO DEL DUELO 1V1</span>
            <h2 style={{ margin: '6px 0' }}>
              {myScore > oppScore
                ? '🏆 ¡VICTORIA EN LA ARENA!'
                : myScore === oppScore
                ? '🤝 ¡EMPATE TÉCNICO!'
                : '⚡ BUEN INTENTO, AGENTE'}
            </h2>
            <p style={{ color: 'var(--t-muted)', marginBottom: 16 }}>
              Acertaste <strong>{myCorrect}/{matchQuestions.length}</strong> casos · Recompensa acreditada:{' '}
              <strong>+{myScore > oppScore ? 150 : myScore === oppScore ? 90 : 50} XP</strong>
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
                marginBottom: 18,
              }}
            >
              <div className="stat-card">
                <span className="stat-label">{username} (Tú)</span>
                <strong>{myScore} pts</strong>
              </div>
              <div className="stat-card">
                <span className="stat-label">{opponent?.name ?? 'Rival'}</span>
                <strong>{oppScore} pts</strong>
              </div>
            </div>

            <button type="button" className="primary-button" onClick={resetToLobby}>
              Volver al Lobby Online →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
