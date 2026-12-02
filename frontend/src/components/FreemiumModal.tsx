import { useState } from 'react'

type FreemiumModalProps = {
  isOpen: boolean
  onClose: () => void
  currentPlan: 'free' | 'pro'
  onActivatePro: () => Promise<void>
}

const VALID_CODES = ['COAR2026', 'JURADO2026', 'CYBERPRO']

export function FreemiumModal({
  isOpen,
  onClose,
  currentPlan,
  onActivatePro,
}: FreemiumModalProps) {
  const [promoCode, setPromoCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (!isOpen) return null

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = promoCode.trim().toUpperCase()
    if (!VALID_CODES.includes(clean)) {
      setError('Código no válido. Usa una clave institucional (ej. COAR2026).')
      return
    }
    setError(null)
    setLoading(true)
    await onActivatePro()
    setLoading(false)
    onClose()
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="lesson-modal"
        style={{ maxWidth: 720 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <span className="eyebrow">MODELO FREEMIUM · ACCESO Y LICENCIAS</span>
          <button type="button" className="close-button" onClick={onClose}>
            ×
          </button>
        </div>

        <h2 style={{ margin: '4px 0 6px' }}>Potencia tu entrenamiento en Cyber Sleuth</h2>
        <p style={{ margin: '0 0 18px', fontSize: 13.5, color: 'var(--t-muted)' }}>
          Aprende los fundamentos gratis para siempre o desbloquea simulaciones avanzadas de IA, escudos ilimitados y laboratorios completos.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 14,
            marginBottom: 18,
          }}
        >
          {/* Plan Gratuito */}
          <div
            style={{
              padding: 18,
              borderRadius: 14,
              border: '1px solid rgba(148, 163, 184, 0.25)',
              background: 'rgba(15, 23, 42, 0.55)',
            }}
          >
            <span className="eyebrow">PLAN BÁSICO</span>
            <h3 style={{ margin: '4px 0', fontSize: 20 }}>Agente Free · S/ 0</h3>
            <ul style={{ paddingLeft: 18, fontSize: 13, lineHeight: 1.7, color: '#cbd5e1' }}>
              <li>Módulos 01 y 02 de Academia</li>
              <li>Radar Infinito y Cumbre 3D (3 vidas)</li>
              <li>Laboratorio 01 de Phishing</li>
              <li>Participación en Liga COAR</li>
            </ul>
            <div
              style={{
                marginTop: 12,
                fontSize: 12,
                fontWeight: 700,
                color: '#94a3b8',
              }}
            >
              {currentPlan === 'free' ? '✓ Tu plan actual' : 'Incluido en tu cuenta'}
            </div>
          </div>

          {/* Plan PRO */}
          <div
            style={{
              padding: 18,
              borderRadius: 14,
              border: '1.5px solid #10b981',
              background: 'linear-gradient(145deg, rgba(6, 78, 59, 0.45), rgba(15, 23, 42, 0.85))',
            }}
          >
            <span className="eyebrow" style={{ color: '#34d399' }}>
              RECOMENDADO · B2C / COLEGIOS
            </span>
            <h3 style={{ margin: '4px 0', fontSize: 20 }}>Cyber Sleuth PRO · S/ 9.90/mes</h3>
            <ul style={{ paddingLeft: 18, fontSize: 13, lineHeight: 1.7, color: '#f8fafc' }}>
              <li>Todos los módulos (IA, Deepfakes y Privacidad)</li>
              <li>Vidas y escudos ilimitados en Radar</li>
              <li>Todos los Laboratorios Forenses</li>
              <li>Insignia ⚡ PRO en la Liga COAR</li>
            </ul>
            <div
              style={{
                marginTop: 12,
                fontSize: 12,
                fontWeight: 800,
                color: '#34d399',
              }}
            >
              {currentPlan === 'pro' ? '★ Plan PRO Activo' : 'Gratis con código institucional COAR'}
            </div>
          </div>
        </div>

        {currentPlan !== 'pro' ? (
          <form
            onSubmit={handleRedeem}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 10,
              alignItems: 'center',
              padding: 14,
              borderRadius: 12,
              background: 'rgba(15, 23, 42, 0.75)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
            }}
          >
            <input
              type="text"
              className="search-input"
              style={{ flex: 1, minWidth: 200 }}
              placeholder="Código institucional o demo (ej. COAR2026)"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
            />
            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? 'Activando...' : 'Canjear acceso PRO →'}
            </button>
            {error && (
              <p style={{ width: '100%', margin: '4px 0 0', fontSize: 12, color: '#fca5a5' }}>
                {error}
              </p>
            )}
          </form>
        ) : (
          <div className="feedback-box">
            <span className="feedback-icon">★</span>
            <div>
              <h3>Licencia Cyber Sleuth PRO activa</h3>
              <p>Tienes acceso completo a todos los módulos, laboratorios y escudos sin límite.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}