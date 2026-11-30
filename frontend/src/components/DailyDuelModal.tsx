import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  createDuelSeed,
  generateSeededDeck,
  getTodaySeed,
  type RadarCase,
} from '../data/radarEngine'

export type DuelChallenge = {
  seed: string
  challengerName: string
  targetScore: number
  targetTime: number
}

type DailyScoreRow = {
  id: string
  username: string
  score: number
  time_seconds: number
}

type Props = {
  isOpen: boolean
  onClose: () => void
  userId: string
  username: string
  initialDuel?: DuelChallenge | null
  onRewardXp: (xpEarned: number) => void
  playSound: (type: 'success' | 'error' | 'levelup') => void
}

export function parseDuelFromUrl(): DuelChallenge | null {
  try {
    const params = new URLSearchParams(window.location.search)
    const raw = params.get('duel')
    if (!raw) return null
    const decoded = JSON.parse(atob(decodeURIComponent(raw)))
    if (decoded && typeof decoded.seed === 'string' && typeof decoded.targetScore === 'number') {
      return {
        seed: decoded.seed,
        challengerName: String(decoded.challengerName || 'Agente'),
        targetScore: Number(decoded.targetScore),
        targetTime: Number(decoded.targetTime || 60),
      }
    }
  } catch {
    // URL inválida
  }
  return null
}

export function buildDuelShareUrl(challenge: DuelChallenge): string {
  const payload = encodeURIComponent(btoa(JSON.stringify(challenge)))
  const base = `${window.location.origin}${window.location.pathname}`
  return `${base}?duel=${payload}`
}

export function DailyDuelModal({
  isOpen,
  onClose,
  userId,
  username,
  initialDuel,
  onRewardXp,
  playSound,
}: Props) {
  const [mode, setMode] = useState<'lobby' | 'playing' | 'summary'>('lobby')
  const [matchType, setMatchType] = useState<'daily' | 'duel'>('daily')
  const [activeSeed, setActiveSeed] = useState<string>(getTodaySeed())
  const [activeDuel, setActiveDuel] = useState<DuelChallenge | null>(initialDuel ?? null)
  const [showGuide, setShowGuide] = useState(false)

  const [deck, setDeck] = useState<RadarCase[]>([])
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [hits, setHits] = useState(0)
  const [timeLeft, setTimeLeft] = useState(60)
  const [lastFeedback, setLastFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const [leaderboard, setLeaderboard] = useState<DailyScoreRow[]>([])
  const [alreadyPlayedDaily, setAlreadyPlayedDaily] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [saving, setSaving] = useState(false)

  const todayDateStr = useMemo(() => new Date().toISOString().slice(0, 10), [])

  useEffect(() => {
    if (initialDuel) {
      setActiveDuel(initialDuel)
      setMatchType('duel')
      setMode('lobby')
    }
  }, [initialDuel])

  useEffect(() => {
    if (!isOpen) return
    loadDailyLeaderboard()
  }, [isOpen])

  const loadDailyLeaderboard = async () => {
    if (!supabase) return
    const { data } = await supabase
      .from('daily_scores')
      .select('id, username, score, time_seconds')
      .eq('challenge_date', todayDateStr)
      .order('score', { ascending: false })
      .order('time_seconds', { ascending: true })
      .limit(10)

    if (data) {
      setLeaderboard(data)
      setAlreadyPlayedDaily(data.some((row) => row.username === username))
    }
  }

  useEffect(() => {
    if (mode !== 'playing' || lastFeedback) return
    if (timeLeft <= 0) {
      finishMatch(score, 60)
      return
    }
    const timer = setInterval(() => {
      setTimeLeft((t) => t - 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [mode, timeLeft, lastFeedback, score])

  const startMatch = (type: 'daily' | 'duel', customSeed?: string) => {
    const seed =
      type === 'daily' ? getTodaySeed() : customSeed || activeDuel?.seed || createDuelSeed()
    setMatchType(type)
    setActiveSeed(seed)
    setDeck(generateSeededDeck(seed, 10))
    setIndex(0)
    setScore(0)
    setHits(0)
    setTimeLeft(60)
    setLastFeedback(null)
    setCopiedLink(false)
    setMode('playing')
  }

  const handleAnswer = (userSaysSafe: boolean) => {
    if (lastFeedback) return
    const current = deck[index]
    const correct = current.isSafe === userSaysSafe
    const pointsGain = correct ? 100 : 0
    const nextScore = score + pointsGain

    if (correct) {
      playSound('success')
      setHits((h) => h + 1)
      setScore(nextScore)
    } else {
      playSound('error')
    }

    setLastFeedback({
      ok: correct,
      text: correct
        ? `Análisis correcto: ${current.explanation}`
        : `Alerta pasada por alto: ${current.explanation}`,
    })

    setTimeout(() => {
      setLastFeedback(null)
      if (index + 1 >= deck.length) {
        const elapsed = Math.max(1, 60 - timeLeft)
        finishMatch(nextScore, elapsed)
      } else {
        setIndex((i) => i + 1)
      }
    }, 1450)
  }

  const finishMatch = async (finalScore: number, elapsedSeconds: number) => {
    setMode('summary')
    playSound('levelup')
    const xpEarned = Math.max(15, Math.round(finalScore / 10))
    onRewardXp(xpEarned)

    if (matchType === 'daily' && supabase && !alreadyPlayedDaily) {
      setSaving(true)
      await supabase.from('daily_scores').insert({
        user_id: userId,
        username,
        challenge_date: todayDateStr,
        score: finalScore,
        time_seconds: elapsedSeconds,
      })
      setSaving(false)
      loadDailyLeaderboard()
    }
  }

  const handleCopyDuelLink = async () => {
    const elapsed = Math.max(1, 60 - timeLeft)
    const link = buildDuelShareUrl({
      seed: activeSeed,
      challengerName: username,
      targetScore: score,
      targetTime: elapsed,
    })
    await navigator.clipboard.writeText(link)
    setCopiedLink(true)
  }

  if (!isOpen) return null
  const currentCase = deck[index]
  const elapsedFinal = Math.max(1, 60 - timeLeft)

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 10, 18, 0.86)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 9999,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 680,
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#0d1422',
          border: '1px solid rgba(148, 163, 184, 0.14)',
          borderRadius: 16,
          padding: 28,
          color: '#f1f5f9',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.7)',
        }}
      >
        {/* Encabezado Ejecutivo */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            borderBottom: '1px solid rgba(148, 163, 184, 0.1)',
            paddingBottom: 16,
            marginBottom: 20,
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: '#10b981',
                fontWeight: 700,
              }}
            >
              <span>●</span>
              <span>
                {mode === 'lobby'
                  ? 'Centro de Operaciones Competitivas'
                  : matchType === 'daily'
                    ? 'Evaluación Diaria Global'
                    : 'Simulación Duelo 1v1'}
              </span>
            </div>
            <h2 style={{ margin: '6px 0 0', fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>
              {mode === 'lobby' && 'Arena de Detectives'}
              {mode === 'playing' && `Expediente ${index + 1} de ${deck.length}`}
              {mode === 'summary' && 'Informe de Rendimiento'}
            </h2>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {mode === 'lobby' && (
              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                style={{
                  background: showGuide ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  color: '#34d399',
                  borderRadius: 8,
                  padding: '6px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {showGuide ? 'Ocultar guía' : '¿Cómo funciona?'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(148, 163, 184, 0.15)',
                color: '#94a3b8',
                borderRadius: 8,
                padding: '6px 11px',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Guía desplegable para novatos */}
        {mode === 'lobby' && showGuide && (
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.9)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              borderRadius: 12,
              padding: 16,
              marginBottom: 20,
              fontSize: 13,
              lineHeight: 1.55,
              color: '#cbd5e1',
            }}
          >
            <div style={{ fontWeight: 700, color: '#38bdf8', marginBottom: 8 }}>
              📘 Guía rápida para nuevos agentes
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
              <li>
                <strong>Objetivo:</strong> Analiza 10 mensajes reales (SMS, correos, enlaces o permisos) en menos de{' '}
                <strong>60 segundos</strong> y decide si son legítimos o un intento de ataque.
              </li>
              <li>
                <strong>Puntuación y desempate:</strong> Cada acierto suma <strong>100 pts</strong> (máximo 1,000 pts). Si dos agentes empatan en puntos, gana quien termine en <strong>menos segundos</strong>.
              </li>
              <li>
                <strong>Reto Diario vs. Duelo PvP:</strong> En el <em>Reto Diario</em> todos juegan los mismos 10 casos del día (solo cuenta tu primer intento para el podio). En <em>Duelo PvP</em> creas un enlace único para retar a un amigo con exactamente tus mismos casos.
              </li>
            </ul>
          </div>
        )}

        {/* LOBBY PRINCIPAL */}
        {mode === 'lobby' && (
          <div style={{ display: 'grid', gap: 18 }}>
            {activeDuel && (
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(6, 182, 212, 0.08))',
                  border: '1px solid rgba(16, 185, 129, 0.4)',
                  borderRadius: 12,
                  padding: 16,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Desafío Directo Recibido
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
                  {activeDuel.challengerName} te reta a superar {activeDuel.targetScore} pts en {activeDuel.targetTime}s
                </div>
                <p style={{ margin: '6px 0 12px', fontSize: 13, color: '#94a3b8' }}>
                  Recibirás exactamente la misma secuencia de 10 casos bajo igualdad de condiciones.
                </p>
                <button
                  type="button"
                  onClick={() => startMatch('duel', activeDuel.seed)}
                  style={{
                    background: '#10b981',
                    color: '#042f2e',
                    border: 'none',
                    borderRadius: 8,
                    padding: '10px 16px',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer',
                    width: '100%',
                  }}
                >
                  Aceptar Desafío y Comenzar
                </button>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
              {/* Tarjeta Reto del Día */}
              <div
                style={{
                  background: '#131c2e',
                  padding: 18,
                  borderRadius: 12,
                  border: '1px solid rgba(148, 163, 184, 0.12)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#10b981', background: 'rgba(16, 185, 129, 0.12)', padding: '3px 8px', borderRadius: 6 }}>
                      RANKING GLOBAL
                    </span>
                    <span style={{ fontSize: 12, color: '#64748b' }}>10 casos · 60s</span>
                  </div>
                  <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700 }}>Reto Diario Oficial</h3>
                  <p style={{ margin: '0 0 14px', fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>
                    Todos los jugadores enfrentan los mismos 10 expedientes hoy. Tu primer resultado registra tu posición en el podio diario.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startMatch('daily')}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#10b981',
                    color: '#042f2e',
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  {alreadyPlayedDaily ? 'Jugar modo práctica' : 'Iniciar Reto Diario'}
                </button>
              </div>

              {/* Tarjeta Duelo PvP */}
              <div
                style={{
                  background: '#131c2e',
                  padding: 18,
                  borderRadius: 12,
                  border: '1px solid rgba(148, 163, 184, 0.12)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#38bdf8', background: 'rgba(56, 189, 248, 0.12)', padding: '3px 8px', borderRadius: 6 }}>
                      1 VS 1 ASÍNCRONO
                    </span>
                    <span style={{ fontSize: 12, color: '#64748b' }}>Semilla compartida</span>
                  </div>
                  <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700 }}>Crear Duelo PvP</h3>
                  <p style={{ margin: '0 0 14px', fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>
                    Completa una ronda contrarreloj y genera un enlace de reto para enviarlo por WhatsApp o Discord y medir quién es más rápido.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDuel(null)
                    startMatch('duel', createDuelSeed())
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: '1px solid rgba(56, 189, 248, 0.45)',
                    background: 'rgba(56, 189, 248, 0.08)',
                    color: '#38bdf8',
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  Generar Partida PvP
                </button>
              </div>
            </div>

            {/* Podio Diario */}
            <div
              style={{
                background: '#131c2e',
                padding: 16,
                borderRadius: 12,
                border: '1px solid rgba(148, 163, 184, 0.1)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#94a3b8' }}>
                  Clasificación del Día ({todayDateStr})
                </span>
                <span style={{ fontSize: 11, color: '#64748b' }}>Top 10</span>
              </div>
              {leaderboard.length === 0 ? (
                <div style={{ fontSize: 13, color: '#64748b', padding: '8px 0' }}>
                  Aún no hay registros hoy. Completa el Reto Diario para inaugurar la tabla.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 6 }}>
                  {leaderboard.map((row, idx) => (
                    <div
                      key={row.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: 13,
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: idx === 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                        border: idx === 0 ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid transparent',
                      }}
                    >
                      <span>
                        <strong style={{ color: idx === 0 ? '#34d399' : '#94a3b8', marginRight: 8 }}>
                          #{idx + 1}
                        </strong>
                        {row.username}
                      </span>
                      <span style={{ color: '#e2e8f0', fontWeight: 600 }}>
                        {row.score} pts <span style={{ color: '#64748b', margin: '0 4px' }}>·</span> {row.time_seconds}s
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PARTIDA EN CURSO */}
        {mode === 'playing' && currentCase && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: '#131c2e',
                padding: '10px 14px',
                borderRadius: 10,
                marginBottom: 14,
                fontSize: 13,
              }}
            >
              <span style={{ color: '#94a3b8' }}>
                Puntuación: <strong style={{ color: '#f8fafc' }}>{score} pts</strong>
              </span>
              <span
                style={{
                  color: timeLeft <= 12 ? '#f87171' : '#10b981',
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                Tiempo restante: {timeLeft}s
              </span>
            </div>

            <div
              style={{
                background: '#131c2e',
                borderRadius: 12,
                padding: 20,
                border: '1px solid rgba(148, 163, 184, 0.14)',
                marginBottom: 16,
              }}
            >
              <div style={{ fontSize: 11, color: '#38bdf8', fontWeight: 700, letterSpacing: '0.06em', marginBottom: 6 }}>
                {currentCase.category} · {currentCase.source}
              </div>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: '#f1f5f9' }}>
                {currentCase.message}
              </p>
            </div>

            {lastFeedback ? (
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  background: lastFeedback.ok ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                  border: `1px solid ${lastFeedback.ok ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
                  fontSize: 13,
                  lineHeight: 1.5,
                  color: '#e2e8f0',
                }}
              >
                {lastFeedback.text}
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <button
                  type="button"
                  onClick={() => handleAnswer(true)}
                  style={{
                    padding: '13px 16px',
                    borderRadius: 10,
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    background: 'rgba(16, 185, 129, 0.14)',
                    color: '#34d399',
                    fontWeight: 700,
                    fontSize: 14,
                    cursor: 'pointer',
                  }}
                >
                  ✓ Comunicación Segura
                </button>
                <button
                  type="button"
                  onClick={() => handleAnswer(false)}
                  style={{
                    padding: '13px 16px',
                    borderRadius: 10,
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    background: 'rgba(239, 68, 68, 0.14)',
                    color: '#f87171',
                    fontWeight: 700,
                    fontSize: 14,
                    cursor: 'pointer',
                  }}
                >
                  ⚠ Posible Amenaza
                </button>
              </div>
            )}
          </div>
        )}

        {/* RESUMEN FINAL */}
        {mode === 'summary' && (
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <div
              style={{
                display: 'inline-block',
                padding: '6px 12px',
                borderRadius: 999,
                background: 'rgba(16, 185, 129, 0.12)',
                color: '#34d399',
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 10,
              }}
            >
              MISIÓN COMPLETADA
            </div>
            <h3 style={{ margin: '0 0 6px', fontSize: 26, fontWeight: 800 }}>
              {score} pts <span style={{ fontSize: 16, fontWeight: 500, color: '#94a3b8' }}>({hits}/10 aciertos)</span>
            </h3>
            <p style={{ margin: '0 0 18px', color: '#94a3b8', fontSize: 14 }}>
              Tiempo empleado: <strong style={{ color: '#e2e8f0' }}>{elapsedFinal}s</strong> · Recompensa:{' '}
              <strong style={{ color: '#10b981' }}>+{Math.max(15, Math.round(score / 10))} XP</strong>
              {saving ? ' · Sincronizando...' : ''}
            </p>

            {activeDuel && (
              <div
                style={{
                  marginBottom: 18,
                  padding: 14,
                  borderRadius: 10,
                  background: '#131c2e',
                  border: '1px solid rgba(148, 163, 184, 0.14)',
                  fontSize: 14,
                }}
              >
                {score > activeDuel.targetScore ||
                (score === activeDuel.targetScore && elapsedFinal < activeDuel.targetTime)
                  ? `Victoria: superaste la marca de ${activeDuel.challengerName} (${activeDuel.targetScore} pts en ${activeDuel.targetTime}s).`
                  : `Resultado: no superaste la marca de ${activeDuel.challengerName} (${activeDuel.targetScore} pts en ${activeDuel.targetTime}s).`}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleCopyDuelLink}
                style={{
                  padding: '10px 18px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#10b981',
                  color: '#042f2e',
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                {copiedLink ? '✓ Enlace de desafío copiado' : 'Compartir enlace de duelo'}
              </button>
              <button
                type="button"
                onClick={() => setMode('lobby')}
                style={{
                  padding: '10px 18px',
                  borderRadius: 8,
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  background: 'transparent',
                  color: '#e2e8f0',
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                Volver a la Arena
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}