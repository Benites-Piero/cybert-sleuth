import { useState, type ChangeEvent, type FormEvent } from 'react'
import { supabase } from './lib/supabase'

export interface EditableProfile {
  id: string
  username: string
  institution: string
  specialty: string
  avatar_url?: string | null
}

interface SettingsPanelProps {
  profile: EditableProfile
  userEmail: string
  onProfileUpdated: (updated: {
    username: string
    institution: string
    specialty: string
    avatar_url: string | null
  }) => void
  onNotify: (message: string) => void
}

const SPECIALTY_OPTIONS = [
  'Detective de Phishing',
  'Analista de Amenazas',
  'Guardián de Privacidad',
  'Defensor de Redes COAR',
]

const THEME_OPTIONS = [
  { id: 'obsidian', label: 'Obsidiana', swatch: '#10b981' },
  { id: 'redteam', label: 'Red Team', swatch: '#f43f5e' },
  { id: 'matrix', label: 'Matrix Verde', swatch: '#22c55e' },
  { id: 'cyberblue', label: 'Cyber Blue', swatch: '#38bdf8' },
  { id: 'light', label: 'Modo Claro', swatch: '#cbd5e1' },
]

const makePresetAvatar = (bg1: string, bg2: string, emoji: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
      </defs>
      <rect width="160" height="160" fill="url(#g)"/>
      <circle cx="80" cy="80" r="64" fill="rgba(255,255,255,0.08)"/>
      <text x="80" y="98" font-size="68" text-anchor="middle">${emoji}</text>
    </svg>`
  )}`

const PRESET_AVATARS = [
  { label: 'Detective', url: makePresetAvatar('#064e3b', '#0f172a', '🕵️') },
  { label: 'Escudo', url: makePresetAvatar('#0c4a6e', '#090d16', '🛡️') },
  { label: 'Terminal', url: makePresetAvatar('#14532d', '#070d0a', '💻') },
  { label: 'Centinela', url: makePresetAvatar('#4c1d95', '#0f0a1e', '🦊') },
  { label: 'Red Team', url: makePresetAvatar('#881337', '#12090c', '⚡') },
]

function resizeImageToAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const size = 240
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen'))
          return
        }
        const minSide = Math.min(img.width, img.height)
        const sx = (img.width - minSide) / 2
        const sy = (img.height - minSide) / 2
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)
        resolve(canvas.toDataURL('image/jpeg', 0.86))
      }
      img.onerror = () => reject(new Error('Archivo de imagen inválido'))
      img.src = String(reader.result)
    }
    reader.onerror = () => reject(new Error('No se pudo leer el archivo'))
    reader.readAsDataURL(file)
  })
}

export function SettingsPanel({
  profile,
  userEmail,
  onProfileUpdated,
  onNotify,
}: SettingsPanelProps) {
  const [username, setUsername] = useState(profile.username)
  const [institution, setInstitution] = useState(profile.institution)
  const [specialty, setSpecialty] = useState(profile.specialty)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url ?? null)
  const [newPassword, setNewPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [activeTheme, setActiveTheme] = useState<string>(
    () => localStorage.getItem('cybersleuth-theme') || 'obsidian'
  )

  const handleThemeChange = (themeId: string) => {
    setActiveTheme(themeId)
    localStorage.setItem('cybersleuth-theme', themeId)
    if (themeId === 'obsidian') {
      document.documentElement.removeAttribute('data-theme')
    } else {
      document.documentElement.setAttribute('data-theme', themeId)
    }
    onNotify('Tema visual actualizado')
  }

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setErrorMsg(null)
    try {
      const optimized = await resizeImageToAvatar(file)
      setAvatarUrl(optimized)
      onNotify('Vista previa lista. Presiona Guardar cambios.')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo cargar la foto')
    }
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    const cleanUsername = username.trim()
    const cleanInstitution = institution.trim()

    if (cleanUsername.length < 2) {
      setErrorMsg('Tu alias debe tener al menos 2 caracteres.')
      return
    }

    setSaving(true)
    const { error } = await supabase
      .from('profiles')
      .update({
        username: cleanUsername,
        institution: cleanInstitution || 'COAR',
        specialty,
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      })
      .eq('id', profile.id)

    if (error) {
      setSaving(false)
      setErrorMsg(`Error al guardar perfil: ${error.message}`)
      return
    }

    if (newPassword.trim().length > 0) {
      if (newPassword.trim().length < 6) {
        setSaving(false)
        setErrorMsg('La nueva contraseña debe tener mínimo 6 caracteres.')
        return
      }
      const passRes = await supabase.auth.updateUser({ password: newPassword.trim() })
      if (passRes.error) {
        setSaving(false)
        setErrorMsg(`Perfil guardado, pero no se cambió la clave: ${passRes.error.message}`)
        return
      }
      setNewPassword('')
    }

    setSaving(false)
    onProfileUpdated({
      username: cleanUsername,
      institution: cleanInstitution || 'COAR',
      specialty,
      avatar_url: avatarUrl,
    })
    onNotify('Perfil actualizado en la nube')
  }

  return (
    <form className="social-profile-shell" onSubmit={handleSave}>
      <div className="social-cover">
        <div className="social-cover-pattern" />
      </div>

      <div className="social-header-row">
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '18px', flexWrap: 'wrap' }}>
          <div className="social-avatar-circle">
            {avatarUrl ? (
              <img src={avatarUrl} alt={username} />
            ) : (
              <span>{(username.trim()[0] || 'A').toUpperCase()}</span>
            )}
          </div>

          <div style={{ paddingBottom: '6px' }}>
            <span className="eyebrow" style={{ display: 'block', marginBottom: '2px' }}>
              EXPEDIENTE DEL AGENTE
            </span>
            <h2 style={{ margin: 0, fontSize: '26px' }}>{username || 'Agente'}</h2>
            <span style={{ fontSize: '13px', color: 'var(--muted)' }}>
              {specialty} · {institution || 'COAR'}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', paddingBottom: '6px' }}>
          <label className="secondary-button upload-label" style={{ cursor: 'pointer' }}>
            📷 Subir foto
            <input type="file" accept="image/*" onChange={handlePhotoSelect} hidden />
          </label>
          {avatarUrl && (
            <button type="button" className="logout-mini" onClick={() => setAvatarUrl(null)}>
              Quitar
            </button>
          )}
        </div>
      </div>

      <div className="social-form-grid">
        {errorMsg && (
          <div className="auth-error-msg" style={{ gridColumn: '1 / -1' }}>
            {errorMsg}
          </div>
        )}

        <div className="sleek-field full">
          <label>O elige un avatar rápido (sin subir foto)</label>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '4px' }}>
            {PRESET_AVATARS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setAvatarUrl(preset.url)}
                title={preset.label}
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  padding: 0,
                  overflow: 'hidden',
                  cursor: 'pointer',
                  border:
                    avatarUrl === preset.url
                      ? '3px solid var(--emerald)'
                      : '2px solid var(--border-strong)',
                  background: 'var(--bg-elevated)',
                }}
              >
                <img
                  src={preset.url}
                  alt={preset.label}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="sleek-field full">
          <label>Apariencia y tema de la plataforma</label>
          <div className="theme-pills-grid">
            {THEME_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`theme-pill-btn ${activeTheme === t.id ? 'active' : ''}`}
                onClick={() => handleThemeChange(t.id)}
              >
                <span className="theme-swatch" style={{ background: t.swatch }} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="sleek-field">
          <label>Alias de agente</label>
          <input
            type="text"
            className="sleek-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Ej. Piero"
            required
          />
        </div>

        <div className="sleek-field">
          <label>Institución / Colegio</label>
          <input
            type="text"
            className="sleek-input"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            placeholder="Ej. COAR San Martín"
            required
          />
        </div>

        <div className="sleek-field">
          <label>Especialidad</label>
          <select
            className="sleek-input"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
          >
            {SPECIALTY_OPTIONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="sleek-field">
          <label>Correo vinculado</label>
          <input
            type="email"
            className="sleek-input"
            value={userEmail}
            disabled
            style={{ opacity: 0.65 }}
          />
        </div>

        <div className="sleek-field full">
          <label>Nueva contraseña (opcional)</label>
          <input
            type="password"
            className="sleek-input"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Déjalo vacío si no deseas cambiarla"
          />
        </div>

        <div
          className="sleek-field full"
          style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: '6px' }}
        >
          <button type="submit" className="primary-button" disabled={saving}>
            {saving ? 'Guardando cambios...' : 'Guardar perfil y tema'}
          </button>
        </div>
      </div>
    </form>
  )
}