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
      setAlreadyPlayedDaily(data.some(row => row.username === username))
    }
  }

  useEffect(() => {
    if (mode !== 'playing' || lastFeedback) return
    if (timeLeft <= 0) {
      finishMatch(score, 60)
      return
    }
    const timer = setInterval(() => {
      setTimeLeft(t => t - 1)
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
      setHits(h => h + 1)
      setScore(nextScore)
    } else {
      playSound('error')
    }

    setLastFeedback({
      ok: correct,
      text: correct ? `¡Correcto! ${current.explanation}` : `Fallaste. ${current.explanation}`,
    })

    setTimeout(() => {
      setLastFeedback(null)
      if (index + 1 >= deck.length) {
        const elapsed = Math.max(1, 60 - timeLeft)
        finishMatch(nextScore, elapsed)
      } else {
        setIndex(i => i + 1)
      }
    }, 1350)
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
        background: 'rgba(6, 10, 20, 0.82)',
        backdropFilter: 'blur(6px)',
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
          maxWidth: 640,
          background: '#111827',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 18,
          padding: 24,
          color: '#f8fafc',
          boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <span style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 1.2, color: '#38bdf8', fontWeight: 700 }}>
              {matchType === 'daily' ? '🔥 Reto Diario Global' : '⚔️ Duelo PvP Asíncrono'}
            </span>
            <h2 style={{ margin: '4px 0 0', fontSize: 20 }}>
              {mode === 'lobby' && 'Arena de Detectives'}
              {mode === 'playing' && `Caso ${index + 1} de ${deck.length}`}
              {mode === 'summary' && 'Resultado de la Misión'}
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: 'none',
              color: '#cbd5e1',
              borderRadius: 10,
              padding: '6px 12px',
              cursor: 'pointer',
              fontWeight: 700,
            }}
          >
            ✕
          </button>
        </div>

        {mode === 'lobby' && (
          <div style={{ display: 'grid', gap: 16 }}>
            {activeDuel && (
              <div
                style={{
                  background: 'rgba(245, 158, 11, 0.14)',
                  border: '1px solid rgba(245, 158, 11, 0.45)',
                  borderRadius: 12,
                  padding: 14,
                }}
              >
                <div style={{ fontWeight: 700, color: '#fbbf24', marginBottom: 4 }}>
                  ⚔️ ¡{activeDuel.challengerName} te ha retado a un duelo!
                </div>
                <div style={{ fontSize: 14, color: '#fde68a', marginBottom: 10 }}>
                  Marca a superar: <strong>{activeDuel.targetScore} pts</strong> en{' '}
                  <strong>{activeDuel.targetTime}s</strong> con los mismos 10 casos.
                </div>
                <button
                  onClick={() => startMatch('duel', activeDuel.seed)}
                  style={{
                    background: '#f59e0b',
                    color: '#0f172a',
                    border: 'none',
                    borderRadius: 10,
                    padding: '10px 16px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    width: '100%',
                  }}
                >
                  Aceptar Duelo Ahora
                </button>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ background: 'rgba(255,255,255,0.04)', padding: 14, borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)' }}>
                <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>📅 Reto del Día</h3>
                <p style={{ margin: '0 0 12px', fontSize: 13, color: '#94a3b8' }}>
                  10 casos idénticos para todos hoy. 60 segundos. Entra al podio diario.
                </p>
                <button
                  onClick={() => startMatch('daily')}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#0ea5e9',
                    color: '#082f49',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {alreadyPlayedDaily ? 'Jugar práctica diaria' : 'Jugar Reto Oficial'}
                </button>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.04)', padding: 14, borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)' }}>
                <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>⚔️ Crear Duelo PvP</h3>
                <p style={{ margin: '0 0 12px', fontSize: 13, color: '#94a3b8' }}>
                  Juega 10 casos contrarreloj y envía tu link por WhatsApp para que te superen.
                </p>
                <button
                  onClick={() => {
                    setActiveDuel(null)
                    startMatch('duel', createDuelSeed())
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid #38bdf8',
                    background: 'transparent',
                    color: '#38bdf8',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Iniciar Nueva Partida PvP
                </button>
              </div>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.03)', padding: 14, borderRadius: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: '#cbd5e1' }}>
                🏆 Podio de Hoy ({todayDateStr})
              </div>
              {leaderboard.length === 0 ? (
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  Aún nadie registra puntaje hoy. ¡Sé el primero en liderar el día!
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 6 }}>
                  {leaderboard.map((row, idx) => (
                    <div
                      key={row.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 13,
                        padding: '6px 10px',
                        borderRadius: 8,
                        background: idx === 0 ? 'rgba(250, 204, 21, 0.12)' : 'rgba(255,255,255,0.03)',
                      }}
                    >
                      <span>
                        <strong>#{idx + 1}</strong> {row.username}
                      </span>
                      <span style={{ color: '#38bdf8', fontWeight: 700 }}>
                        {row.score} pts · {row.time_seconds}s
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {mode === 'playing' && currentCase && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 14 }}>
              <span>Puntos: <strong>{score}</strong></span>
              <span style={{ color: timeLeft <= 12 ? '#f87171' : '#34d399', fontWeight: 800 }}>
                ⏱ {timeLeft}s
              </span>
            </div>

            <div
              style={{
                background: '#1e293b',
                borderRadius: 14,
                padding: 16,
                border: '1px solid rgba(255,255,255,0.1)',
                marginBottom: 16,
              }}
            >
              <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700, marginBottom: 4 }}>
                {currentCase.category} · {currentCase.source}
              </div>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{currentCase.message}</p>
            </div>

            {lastFeedback ? (
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: lastFeedback.ok ? 'rgba(16, 185, 129, 0.16)' : 'rgba(239, 68, 68, 0.16)',
                  border: `1px solid ${lastFeedback.ok ? '#10b981' : '#ef4444'}`,
                  fontSize: 14,
                }}
              >
                {lastFeedback.text}
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <button
                  onClick={() => handleAnswer(true)}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: 'none',
                    background: '#10b981',
                    color: '#022c22',
                    fontWeight: 800,
                    fontSize: 15,
                    cursor: 'pointer',
                  }}
                >
                  🛡️ Es Seguro
                </button>
                <button
                  onClick={() => handleAnswer(false)}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: 'none',
                    background: '#ef4444',
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: 15,
                    cursor: 'pointer',
                  }}
                >
                  🚨 Es Amenaza
                </button>
              </div>
            )}
          </div>
        )}

        {mode === 'summary' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 42, marginBottom: 6 }}>
              {activeDuel
                ? score > activeDuel.targetScore ||
                  (score === activeDuel.targetScore && elapsedFinal < activeDuel.targetTime)
                  ? '🏆'
                  : '💥'
                : '🎯'}
            </div>
            <h3 style={{ margin: '0 0 6px', fontSize: 22 }}>
              {score} puntos ({hits}/10 aciertos)
            </h3>
            <p style={{ margin: '0 0 14px', color: '#94a3b8', fontSize: 14 }}>
              Tiempo total: <strong>{elapsedFinal}s</strong> · +{Math.max(15, Math.round(score / 10))} XP ganados
              {saving ? ' · Guardando récord...' : ''}
            </p>

            {activeDuel && (
              <div
                style={{
                  marginBottom: 14,
                  padding: 12,
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.05)',
                  fontSize: 14,
                }}
              >
                {score > activeDuel.targetScore ||
                (score === activeDuel.targetScore && elapsedFinal < activeDuel.targetTime)
                  ? `¡Le ganaste a ${activeDuel.challengerName}! (${activeDuel.targetScore} pts en ${activeDuel.targetTime}s)`
                  : `No superaste la marca de ${activeDuel.challengerName} (${activeDuel.targetScore} pts en ${activeDuel.targetTime}s).`}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={handleCopyDuelLink}
                style={{
                  padding: '10px 16px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#f59e0b',
                  color: '#0f172a',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {copiedLink ? '✅ ¡Enlace de duelo copiado!' : '🔗 Copiar enlace para retar amigo'}
              </button>
              <button
                onClick={() => setMode('lobby')}
                style={{
                  padding: '10px 16px',
                  borderRadius: 10,
                  border: '1px solid rgba(255,255,255,0.2)',
                  background: 'transparent',
                  color: '#f8fafc',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Volver al Lobby
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}