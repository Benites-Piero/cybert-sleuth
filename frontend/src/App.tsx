import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import './App.css'
import { SettingsPanel } from './SettingsPanel'
import { Logo } from './components/Logo'
import { Mascot } from './components/Mascot'
import { createRadarEngine, difficultyFor, type RadarCase } from './data/radarEngine'
import { DailyDuelModal, parseDuelFromUrl, type DuelChallenge } from './components/DailyDuelModal'
import { FoxCoach } from './components/FoxCoach'
import { CyberMountainGame } from './components/CyberMountainGame'
import { FreemiumModal } from './components/FreemiumModal'

const radarEngine = createRadarEngine()
type Page = 'inicio' | 'academia' | 'radar' | 'cumbre' | 'laboratorios' | 'ranking' | 'progreso' | 'configuracion'
type PlanTier = 'free' | 'pro'

type LessonDetail = {
  title: string
  summary: string
  example: string
  tip: string
  challengeQuestion: string
  challengeOptions: string[]
  challengeAnswer: number
  challengeFeedback: string
}

type Module = {
  id: string
  number: string
  category: string
  title: string
  description: string
  level: string
  duration: string
  icon: string
  proOnly?: boolean
  lessons: LessonDetail[]
}

type LabScenario = {
  id: string
  badge: string
  title: string
  intro: string
  windowTitle: string
  windowTag: string
  senderOrContext: string
  subjectOrTarget: string
  bodyTitle: string
  bodyLines: string[]
  highlightBox: string
  question: string
  options: string[]
  correctIndex: number
  successFeedback: string
  failureFeedback: string
  objectiveTitle: string
  objectiveText: string
  tips: string[]
  xpReward: number
  proOnly?: boolean
}

type ProfileRow = {
  id: string
  username: string
  institution: string
  specialty: string
  avatar_url?: string | null
  plan?: PlanTier
  xp: number
  daily_xp: number
  streak_days: number
  last_active_date: string
  hearts: number
  completed_lessons: string[]
  completed_missions: string[]
  radar_best_streak: number
  radar_solved_total: number
}

type LeaderboardEntry = {
  id: string
  username: string
  institution: string
  xp: number
  streak_days: number
  avatar_url?: string | null
  plan?: PlanTier
}

const WEEK_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

const getTodayWeekIndex = () => {
  const day = new Date().getDay()
  return day === 0 ? 6 : day - 1
}

const getFormattedTodayDate = () => {
  const formatted = new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())
  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

const getStoredPlan = (userId: string): PlanTier => {
  try {
    return localStorage.getItem(`cs_plan_${userId}`) === 'pro' ? 'pro' : 'free'
  } catch {
    return 'free'
  }
}

const setStoredPlan = (userId: string, plan: PlanTier) => {
  try {
    localStorage.setItem(`cs_plan_${userId}`, plan)
  } catch {
    // Ignorar si localStorage está bloqueado
  }
}

const normalizeProfile = (raw: Partial<ProfileRow>, userId: string): ProfileRow => {
  const cachedPlan = getStoredPlan(userId)
  const resolvedPlan: PlanTier = raw.plan === 'pro' || cachedPlan === 'pro' ? 'pro' : 'free'

  return {
    id: raw.id || userId,
    username: raw.username?.trim() || 'Agente',
    institution: raw.institution?.trim() || 'COAR',
    specialty: raw.specialty?.trim() || 'Detective de Phishing',
    avatar_url: raw.avatar_url ?? null,
    plan: resolvedPlan,
    xp: Number(raw.xp ?? 0),
    daily_xp: Number(raw.daily_xp ?? 0),
    streak_days: Math.max(1, Number(raw.streak_days ?? 1)),
    last_active_date: raw.last_active_date || new Date().toISOString().slice(0, 10),
    hearts: resolvedPlan === 'pro' ? 3 : Math.min(3, Math.max(0, Number(raw.hearts ?? 3))),
    completed_lessons: Array.isArray(raw.completed_lessons) ? raw.completed_lessons : [],
    completed_missions: Array.isArray(raw.completed_missions) ? raw.completed_missions : [],
    radar_best_streak: Number(raw.radar_best_streak ?? 0),
    radar_solved_total: Number(raw.radar_solved_total ?? 0),
  }
}

const getTodayKey = () => new Date().toISOString().split('T')[0]

const getYesterdayKey = () => {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return d.toISOString().split('T')[0]
}

const playSound = (type: 'success' | 'error' | 'levelup') => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)

    const now = ctx.currentTime
    if (type === 'success') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(523.25, now)
      osc.frequency.setValueAtTime(659.25, now + 0.09)
      gain.gain.setValueAtTime(0.14, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25)
      osc.start(now)
      osc.stop(now + 0.25)
    } else if (type === 'error') {
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(210, now)
      osc.frequency.setValueAtTime(155, now + 0.12)
      gain.gain.setValueAtTime(0.12, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28)
      osc.start(now)
      osc.stop(now + 0.28)
    } else {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(440, now)
      osc.frequency.setValueAtTime(554.37, now + 0.1)
      osc.frequency.setValueAtTime(659.25, now + 0.2)
      osc.frequency.setValueAtTime(880, now + 0.3)
      gain.gain.setValueAtTime(0.15, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45)
      osc.start(now)
      osc.stop(now + 0.45)
    }
  } catch {
    // Ignorar si el navegador bloquea audio sin interacción previa
  }
}

const navigation: { id: Page; label: string; icon: string }[] = [
  { id: 'inicio', label: 'Panel general', icon: '⌂' },
  { id: 'academia', label: 'Academia', icon: '▤' },
  { id: 'radar', label: 'Radar infinito', icon: '⚡' },
  { id: 'cumbre', label: 'Cumbre 3D', icon: '⛰️' },
  { id: 'laboratorios', label: 'Laboratorios', icon: '⌘' },
  { id: 'ranking', label: 'Liga COAR', icon: '🏆' },
  { id: 'progreso', label: 'Mi progreso', icon: '▥' },
  { id: 'configuracion', label: 'Configuración', icon: '⚙' },
]

const modules: Module[] = [
  {
    id: 'fundamentos',
    number: '01',
    category: 'SEGURIDAD DIGITAL',
    title: 'Fundamentos de ciberseguridad',
    description: 'Domina los principios de defensa digital y protege tu información.',
    level: 'Principiante',
    duration: '15 min',
    icon: '🛡',
    proOnly: false,
    lessons: [
      {
        title: '¿Qué es la ciberseguridad?',
        summary:
          'La ciberseguridad es el conjunto de hábitos, herramientas y controles diseñados para proteger dispositivos, redes y datos frente a accesos no autorizados o daños.',
        example:
          'Activar el bloqueo biométrico en tu celular y mantener actualizado tu navegador cierra puertas que los atacantes suelen aprovechar.',
        tip: 'Más del 80% de incidentes digitales se evitan con decisiones informadas del usuario.',
        challengeQuestion: '¿Cuál es el factor más determinante para prevenir ataques cotidianos en internet?',
        challengeOptions: [
          'Tener una computadora muy costosa',
          'Las decisiones y hábitos seguros del usuario',
          'Cambiar de fondo de pantalla cada semana',
        ],
        challengeAnswer: 1,
        challengeFeedback: 'Exacto: la mayoría de engaños dependen de que el usuario haga clic o entregue sus datos.',
      },
      {
        title: 'La tríada de seguridad: CIA',
        summary:
          'Todo sistema seguro se sostiene sobre tres pilares: Confidencialidad (solo accede quien tiene permiso), Integridad (nadie altera los datos sin permiso) y Disponibilidad (el servicio funciona cuando se necesita).',
        example:
          'Tus notas escolares deben ser confidenciales, no modificables por terceros (integridad) y accesibles al cierre de bimestre (disponibilidad).',
        tip: 'Si cualquiera de los tres pilares falla, la seguridad del sistema queda comprometida.',
        challengeQuestion: 'Si un intruso modifica las notas de un examen en una base de datos, ¿qué pilar violó principalmente?',
        challengeOptions: ['Disponibilidad', 'Integridad', 'Velocidad de red'],
        challengeAnswer: 1,
        challengeFeedback: '¡Correcto! La integridad garantiza que los datos no sean alterados sin autorización.',
      },
      {
        title: 'Amenazas y redes públicas',
        summary:
          'Una vulnerabilidad es una debilidad en un sistema o hábito; una amenaza es la acción que aprovecha esa debilidad para robar o dañar información.',
        example:
          'Conectarte a una red Wi-Fi abierta en una cafetería sin cifrado permite que otros dispositivos en la misma red intercepten tráfico no protegido.',
        tip: 'Evita abrir cuentas bancarias o institucionales desde redes Wi-Fi públicas abiertas.',
        challengeQuestion: 'Estás en un terminal terrestre con Wi-Fi abierto sin contraseña. ¿Qué acción es más segura?',
        challengeOptions: [
          'Iniciar sesión en tu cuenta bancaria para revisar tu saldo',
          'Usar tus datos móviles o esperar a una red confiable para operaciones sensibles',
          'Desactivar el antivirus para navegar más rápido',
        ],
        challengeAnswer: 1,
        challengeFeedback: '¡Bien hecho! Las redes públicas sin cifrado no son seguras para credenciales sensibles.',
      },
    ],
  },
  {
    id: 'phishing',
    number: '02',
    category: 'INGENIERÍA SOCIAL',
    title: 'Detectives del phishing',
    description: 'Identifica mensajes fraudulentos y trampas psicológicas.',
    level: 'Intermedio',
    duration: '20 min',
    icon: '📨',
    proOnly: false,
    lessons: [
      {
        title: '¿Cómo funciona el phishing?',
        summary:
          'El phishing suplanta la identidad de una organización confiable (banco, colegio, red social) para provocar miedo o urgencia y lograr que entregues tus credenciales.',
        example:
          'Un correo con el logo oficial que dice: "Tu cuenta será eliminada en 2 horas si no confirmas tu clave aquí".',
        tip: 'Ninguna entidad seria te pedirá tu contraseña por correo, SMS o chat.',
        challengeQuestion: '¿Qué emoción buscan provocar casi siempre los mensajes de phishing?',
        challengeOptions: [
          'Pánico o urgencia inmediata para que no pienses',
          'Sueño y aburrimiento',
          'Ganas de apagar el teléfono',
        ],
        challengeAnswer: 0,
        challengeFeedback: '¡Exacto! La urgencia extrema nubla el juicio crítico.',
      },
      {
        title: 'Señales de alerta en enlaces y remitentes',
        summary:
          'Los atacantes usan dominios parecidos al original (typosquatting), enlaces acortados y saludos genéricos como "Estimado usuario".',
        example:
          'El nombre visible dice "Soporte Oficial", pero el correo real es alerta@soporte-cuenta-segura.test.',
        tip: 'Inspecciona siempre el dominio completo después del símbolo @ antes de confiar.',
        challengeQuestion: '¿Cuál de estos remitentes es claramente sospechoso para un aviso bancario?',
        challengeOptions: [
          'notificaciones@banco-oficial.pe',
          'seguridad-urgente@banco-verificacion-premio.test',
          'estado-cuenta@banco-oficial.pe',
        ],
        challengeAnswer: 1,
        challengeFeedback: '¡Buen ojo! Los dominios largos con palabras como "verificacion-premio" son típicos del phishing.',
      },
      {
        title: 'Protocolo de respuesta ante fraude',
        summary:
          'Ante cualquier aviso sospechoso: no hagas clic, no descargues adjuntos y abre tú mismo la web oficial en una pestaña nueva.',
        example:
          'Si te llega un SMS de un paquete retenido con un link extraño, entra directamente a la app oficial de la empresa de envíos.',
        tip: 'Reportar el correo como phishing ayuda a bloquear esa campaña para otros estudiantes.',
        challengeQuestion: 'Recibes un enlace por WhatsApp diciendo que ganaste una beca internacional y pide tu clave de correo. ¿Qué haces?',
        challengeOptions: [
          'Poner una contraseña antigua por si acaso',
          'Ignorar el enlace, no ingresar datos y verificar en la web oficial de la institución',
          'Reenviarlo a todo el salón para que aprovechen',
        ],
        challengeAnswer: 1,
        challengeFeedback: '¡Perfecto! Nunca ingreses credenciales desde enlaces recibidos por chat.',
      },
    ],
  },
  {
    id: 'identidad',
    number: '03',
    category: 'PRIVACIDAD',
    title: 'Tu identidad digital',
    description: 'Protege tu huella digital, contraseñas y cuentas personales.',
    level: 'Principiante',
    duration: '12 min',
    icon: '🔐',
    proOnly: true,
    lessons: [
      {
        title: 'Tu huella en internet',
        summary:
          'Toda foto, comentario o registro público forma tu huella digital, que puede ser rastreada incluso años después.',
        example:
          'Publicar una foto de tu carné estudiantil o uniforme con ubicación en vivo expone tu rutina diaria.',
        tip: 'Antes de subir una foto, revisa que no aparezcan documentos, códigos ni direcciones.',
        challengeQuestion: '¿Qué dato de una foto pública representa mayor riesgo de suplantación?',
        challengeOptions: [
          'El color de tu cuaderno',
          'Tu carné estudiantil con código de barras y número de documento',
          'Una foto del cielo desde el patio',
        ],
        challengeAnswer: 1,
        challengeFeedback: '¡Así es! Los documentos y códigos pueden ser leídos y reutilizados.',
      },
      {
        title: 'Frases de paso y 2FA',
        summary:
          'Una contraseña fuerte tiene al menos 12-14 caracteres, no usa datos personales y se combina con Autenticación en Dos Pasos (2FA).',
        example:
          'Mejor que "Piero2026" es una frase como "Llama-Volcan#72-Brujula!" + código 2FA en tu celular.',
        tip: 'El 2FA detiene más del 99% de ataques automatizados incluso si filtran tu contraseña.',
        challengeQuestion: '¿Cuál de estas opciones es la más resistente frente a un ataque automatizado?',
        challengeOptions: [
          'Coar2026!',
          '123456789012',
          'Nube-Condor#93-Teclado! + 2FA activo',
        ],
        challengeAnswer: 2,
        challengeFeedback: '¡Excelente! La longitud combinada con palabras no relacionadas y 2FA es la mejor defensa.',
      },
      {
        title: 'Permisos abusivos en apps',
        summary:
          'Muchas aplicaciones piden acceso a contactos, cámara o GPS sin necesitarlos para funcionar.',
        example:
          'Una app de calculadora o fondos de pantalla no necesita leer tus mensajes ni saber tu ubicación exacta.',
        tip: 'Revisa los permisos de tu teléfono y revoca los que no tengan sentido.',
        challengeQuestion: 'Instalas un editor de fotos simple y te pide acceso a tus contactos y registro de llamadas. ¿Qué debes hacer?',
        challengeOptions: [
          'Denegar esos permisos innecesarios o desinstalar la app',
          'Aceptar todo rápido para no leer',
          'Darle permisos de administrador del dispositivo',
        ],
        challengeAnswer: 0,
        challengeFeedback: '¡Correcto! Aplica siempre el principio de mínimo privilegio.',
      },
    ],
  },
  {
    id: 'ia',
    number: '04',
    category: 'INTELIGENCIA ARTIFICIAL',
    title: 'IA y seguridad digital',
    description: 'Detecta deepfakes, estafas con voz clonada y riesgos con IA.',
    level: 'Intermedio',
    duration: '18 min',
    icon: '🤖',
    proOnly: true,
    lessons: [
      {
        title: 'Uso seguro de herramientas de IA',
        summary:
          'Los modelos públicos de IA pueden almacenar conversaciones para mejorar sus sistemas; nunca introduzcas secretos ni datos privados.',
        example:
          'Evita pegar contraseñas, números de DNI o documentos confidenciales del colegio en chats públicos de IA.',
        tip: 'Anonimiza siempre los datos antes de pedir ayuda a una IA.',
        challengeQuestion: '¿Qué información NUNCA debes escribir en un prompt de IA pública?',
        challengeOptions: [
          'Una duda sobre cómo funciona el cifrado',
          'Tus contraseñas reales o datos personales privados',
          'Un ejercicio de práctica ficticio',
        ],
        challengeAnswer: 1,
        challengeFeedback: '¡Exacto! Nunca compartas credenciales ni datos personales sensibles.',
      },
      {
        title: 'Deepfakes y clonación de voz',
        summary:
          'Con pocos segundos de audio público, una IA puede imitar la voz de un familiar o autoridad para pedir dinero urgente.',
        example:
          'Recibes una nota de voz de un supuesto familiar diciendo que tuvo un accidente y necesita una transferencia inmediata.',
        tip: 'Usa una palabra clave familiar o llama directamente a su número guardado para confirmar.',
        challengeQuestion: 'Recibes un audio urgente con la voz de un familiar pidiendo dinero a una cuenta desconocida. ¿Qué haces?',
        challengeOptions: [
          'Transferir de inmediato por el susto',
          'Colgar y llamarlo directamente a su teléfono habitual para verificar',
          'Pedirle por ese mismo chat que jure que es él',
        ],
        challengeAnswer: 1,
        challengeFeedback: '¡Bien pensado! Verificar por una llamada independiente neutraliza la clonación de voz.',
      },
      {
        title: 'Verificación crítica de noticias',
        summary:
          'La IA facilita crear capturas falsas y noticias virales; contrastar fuentes oficiales evita caer en desinformación.',
        example:
          'Antes de compartir una captura sobre suspensión de clases, confirma en el comunicado oficial del colegio.',
        tip: 'Si una noticia genera indignación o miedo extremo, verifica dos fuentes confiables antes de reenviar.',
        challengeQuestion: 'Ves una captura viral sobre un supuesto ataque informático al colegio. ¿Cuál es el primer paso?',
        challengeOptions: [
          'Compartirla en todos tus estados',
          'Verificar en los canales oficiales de la institución antes de difundir',
          'Descargar un archivo desconocido adjunto en los comentarios',
        ],
        challengeAnswer: 1,
        challengeFeedback: '¡Correcto! Verificar fuentes corta la cadena de desinformación.',
      },
    ],
  },
]

const labScenarios: LabScenario[] = [
  {
    id: 'phishing',
    badge: 'LABORATORIO 01 · INGENIERÍA SOCIAL',
    title: 'Operación: mensaje sospechoso',
    intro: 'Has recibido este correo en tu bandeja estudiantil. Analiza sus pistas y elige la acción correcta.',
    windowTitle: '✉ Buzón de entrada',
    windowTag: 'MENSAJE SIMULADO',
    senderOrContext: 'DE: soporte-cuenta@ejemplo-sospechoso.test',
    subjectOrTarget: 'ASUNTO: ¡URGENTE! Tu cuenta será suspendida hoy',
    bodyTitle: '¡Atención! Tu cuenta necesita verificación inmediata',
    bodyLines: [
      'Hemos detectado un inicio de sesión inusual. Si no confirmas tus datos en 30 minutos perderás tus archivos.',
      'Ingresa tu usuario y contraseña en el siguiente portal externo.',
    ],
    highlightBox: 'https://verificacion-seguridad-alerta.test/login-rapido',
    question: '¿Qué decisión segura tomarías?',
    options: [
      'Abrir el enlace rápidamente para evitar la suspensión.',
      'No hacer clic, revisar el dominio del remitente y verificar por el canal oficial.',
      'Reenviar el correo al grupo para ver si alguien ya puso su clave.',
    ],
    correctIndex: 1,
    successFeedback:
      '¡Excelente! El dominio "@ejemplo-sospechoso.test" es falso y la amenaza de 30 minutos busca provocar pánico.',
    failureFeedback:
      '¡Cuidado! Nunca abras enlaces de correos alarmistas ni los reenvíes. Verifica siempre desde la web oficial.',
    objectiveTitle: 'Reconocer el phishing',
    objectiveText: 'Identifica indicadores técnicos y psicológicos de suplantación.',
    tips: [
      'Examina el dominio real después del @.',
      'Desconfía de amenazas con límite de tiempo.',
      'Verifica desde la web oficial escrita por ti.',
    ],
    xpReward: 100,
    proOnly: false,
  },
  {
    id: 'passwords',
    badge: 'LABORATORIO 02 · AUTENTICACIÓN',
    title: 'Operación: fortaleza de credenciales',
    intro: 'Evalúa estas tres opciones ficticias de contraseña para proteger una cuenta académica.',
    windowTitle: '🔑 Auditor de credenciales (Simulación)',
    windowTag: 'EJEMPLOS FICTICIOS',
    senderOrContext: 'USUARIO DE PRUEBA: agente.demo@coar.edu.test',
    subjectOrTarget: 'POLÍTICA: Mínimo 12 caracteres + alta entropía + 2FA',
    bodyTitle: 'Candidatas de contraseña para la cuenta institucional',
    bodyLines: [
      'Los diccionarios automatizados prueban millones de nombres, fechas y secuencias por segundo.',
      'Elige la opción ficticia que resista un ataque de fuerza bruta.',
    ],
    highlightBox: 'A: "Coar2026!" · B: "1234567890ab" · C: "Condor-Azul#84-Reloj!"',
    question: '¿Cuál contraseña ficticia es la más segura?',
    options: [
      'Opción A ("Coar2026!"), porque tiene el nombre del colegio y el año.',
      'Opción B ("1234567890ab"), porque tiene 12 caracteres.',
      'Opción C ("Condor-Azul#84-Reloj!"), porque es una frase larga sin datos personales.',
    ],
    correctIndex: 2,
    successFeedback:
      '¡Correcto! Una frase de 21 caracteres sin datos predecibles multiplica el tiempo necesario para descifrarla.',
    failureFeedback:
      'Esa clave es predecible: nombres de colegios + año o secuencias numéricas caen en segundos.',
    objectiveTitle: 'Crear claves robustas',
    objectiveText: 'Distingue entre claves predecibles y frases de paso seguras.',
    tips: [
      'Evita nombres propios, fechas y años.',
      'Usa 3 o 4 palabras no relacionadas con símbolos.',
      'Activa siempre el segundo factor (2FA).',
    ],
    xpReward: 100,
    proOnly: true,
  },
  {
    id: 'privacy',
    badge: 'LABORATORIO 03 · PRIVACIDAD DIGITAL',
    title: 'Operación: huella en redes sociales',
    intro: 'Revisa qué datos sensibles están expuestos en este borrador antes de publicarlo.',
    windowTitle: '📱 Vista previa de publicación pública',
    windowTag: 'SIMULACIÓN DE PRIVACIDAD',
    senderOrContext: 'VISIBILIDAD: Público (cualquier persona en internet)',
    subjectOrTarget: 'UBICACIÓN ACTIVA: Campus COAR · En vivo ahora',
    bodyTitle: 'Borrador: "¡Por fin recibí mi nuevo carné estudiantil!"',
    bodyLines: [
      'La foto muestra en primer plano el carné con código de barras, número de documento y fecha de nacimiento.',
      'Además, la etiqueta de ubicación en vivo indica exactamente dónde te encuentras.',
    ],
    highlightBox: 'Datos expuestos: Documento ID + Código de barras + Ubicación en tiempo real',
    question: '¿Cuál es la acción correcta antes de compartir?',
    options: [
      'Publicarla igual porque solo la verán mis seguidores.',
      'No subir documentos ni ubicación en vivo, y configurar la cuenta en privado.',
      'Tapar solo el apellido y dejar el código de barras visible.',
    ],
    correctIndex: 1,
    successFeedback:
      '¡Misión cumplida! Nunca se suben documentos de identidad, códigos ni ubicaciones en tiempo real.',
    failureFeedback:
      'Riesgo de exposición: un código de barras o documento en perfil público facilita la suplantación.',
    objectiveTitle: 'Proteger tu identidad',
    objectiveText: 'Detecta fuga de información personal (PII) antes de publicar.',
    tips: [
      'Jamás fotografíes carnés o boletos con códigos.',
      'Evita compartir tu ubicación exacta en vivo.',
      'Mantén tus perfiles personales privados.',
    ],
    xpReward: 100,
    proOnly: true,
  },
]

const recoveryQuestions = [
  {
    q: '¿Qué debes revisar primero en un correo que te pide urgente tu contraseña?',
    options: ['El color del botón', 'El dominio real del remitente', 'La hora exacta de envío'],
    a: 1,
  },
  {
    q: '¿Qué herramienta añade un código temporal además de tu contraseña?',
    options: ['Autenticación en dos pasos (2FA)', 'Modo avión', 'Historial de navegación'],
    a: 0,
  },
  {
    q: '¿Es seguro usar la misma contraseña en todas tus redes y correos?',
    options: ['Sí, para no olvidarla', 'No, si filtran una comprometen todas', 'Solo si tiene 6 letras'],
    a: 1,
  },
]

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])

  // Formulario de Login / Registro / Código OTP en Supabase
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'otp'>('login')
  const [emailInput, setEmailInput] = useState('')
  const [passwordInput, setPasswordInput] = useState('')
  const [otpCodeInput, setOtpCodeInput] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [loginName, setLoginName] = useState('')
  const [loginInstitution, setLoginInstitution] = useState('COAR')
  const [loginSpecialty, setLoginSpecialty] = useState('Detective de Phishing')
  const [authError, setAuthError] = useState<string | null>(null)
  const [authInfo, setAuthInfo] = useState<string | null>(null)
  const [authSubmitting, setAuthSubmitting] = useState(false)
  const [signupSuccessEmail, setSignupSuccessEmail] = useState<string | null>(null)

  const [active, setActive] = useState<Page>('inicio')
  const [search, setSearch] = useState('')
  const [combo, setCombo] = useState(1)
  const [shakeScreen, setShakeScreen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [updateAvailable, setUpdateAvailable] = useState(false)
  const [freemiumOpen, setFreemiumOpen] = useState(false)

  useEffect(() => {
    if (!import.meta.env.PROD) return
    const currentScript = document
      .querySelector('script[type="module"][src^="/assets/"]')
      ?.getAttribute('src')
    if (!currentScript) return

    const checkNewDeploy = async () => {
      try {
        const res = await fetch(`/?v=${Date.now()}`, { cache: 'no-store' })
        const html = await res.text()
        const match = html.match(/src="(\/assets\/[^"]+\.js)"/)
        if (match?.[1] && match[1] !== currentScript) {
          setUpdateAvailable(true)
        }
      } catch {
        // Ignorar cortes breves de red
      }
    }

    const interval = window.setInterval(checkNewDeploy, 45000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void checkNewDeploy()
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  const [dailyDuelOpen, setDailyDuelOpen] = useState(false)
  const [incomingDuel, setIncomingDuel] = useState<DuelChallenge | null>(null)

  useEffect(() => {
    const duel = parseDuelFromUrl()
    if (duel) {
      setIncomingDuel(duel)
      setDailyDuelOpen(true)
    }
  }, [])

  // Modal de Lección Interactiva
  const [selectedModule, setSelectedModule] = useState<Module | null>(null)
  const [lessonIndex, setLessonIndex] = useState(0)
  const [lessonStep, setLessonStep] = useState<'read' | 'challenge'>('read')
  const [lessonChoice, setLessonChoice] = useState<number | null>(null)
  const [lessonFeedback, setLessonFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  // Modal de Recuperación de Vidas
  const [recoveryOpen, setRecoveryOpen] = useState(false)
  const [recoveryIndex, setRecoveryIndex] = useState(0)
  const [recoveryChoice, setRecoveryChoice] = useState<number | null>(null)

  // Modo Radar Infinito
  const [radarRunning, setRadarRunning] = useState(false)
  const [radarCase, setRadarCase] = useState<RadarCase | null>(null)
  const [radarTimer, setRadarTimer] = useState(15)
  const [radarSessionScore, setRadarSessionScore] = useState(0)
  const [radarSessionStreak, setRadarSessionStreak] = useState(0)
  const [radarResult, setRadarResult] = useState<{ ok: boolean; text: string; xpEarned: number } | null>(null)

  // Laboratorios
  const [selectedLabId, setSelectedLabId] = useState<string>(labScenarios[0].id)
  const [labChoice, setLabChoice] = useState<number | null>(null)
  const [labSubmitted, setLabSubmitted] = useState(false)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => {
      setToastMessage(current => (current === msg ? null : current))
    }, 2800)
  }

  const triggerShake = () => {
    setShakeScreen(true)
    window.setTimeout(() => setShakeScreen(false), 400)
  }

  const fetchLeaderboard = async () => {
    const primary = await supabase
      .from('profiles')
      .select('id, username, institution, xp, streak_days, avatar_url, plan')
      .order('xp', { ascending: false })
      .limit(20)

    if (!primary.error && primary.data) {
      setLeaderboard(primary.data as LeaderboardEntry[])
      return
    }

    const fallback = await supabase
      .from('profiles')
      .select('id, username, institution, xp, streak_days, avatar_url')
      .order('xp', { ascending: false })
      .limit(20)

    if (fallback.data) {
      setLeaderboard(fallback.data as LeaderboardEntry[])
    }
  }

  const [profileError, setProfileError] = useState<string | null>(null)

  const loadUserProfile = async (currentSession: Session) => {
    setProfileError(null)
    const userId = currentSession.user.id
    let { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      setProfileError(`Error de base de datos: ${error.message}`)
      return
    }

    if (!data) {
      const meta = currentSession.user.user_metadata ?? {}
      const newProfile = {
        id: userId,
        username: (meta.username as string) || currentSession.user.email?.split('@')[0] || 'Agente',
        institution: (meta.institution as string) || 'COAR',
        specialty: (meta.specialty as string) || 'Detective de Phishing',
      }
      const inserted = await supabase
        .from('profiles')
        .upsert(newProfile, { onConflict: 'id' })
        .select('*')
        .single()

      if (inserted.error) {
        setProfileError(`No se pudo crear el perfil: ${inserted.error.message}`)
        return
      }
      data = inserted.data
    }

    if (data) {
      const row = normalizeProfile(data as Partial<ProfileRow>, userId)
      if (window.location.hash === '#') {
        window.history.replaceState(null, '', window.location.pathname)
      }
      const today = getTodayKey()
      const yesterday = getYesterdayKey()

      if (row.last_active_date !== today) {
        const nextStreak = row.last_active_date === yesterday ? row.streak_days + 1 : 1
        const dailyUpdates = {
          streak_days: nextStreak,
          last_active_date: today,
          daily_xp: 0,
          hearts: 3,
          updated_at: new Date().toISOString(),
        }
        await supabase.from('profiles').update(dailyUpdates).eq('id', userId)
        setProfile({ ...row, ...dailyUpdates })
      } else {
        setProfile(row)
      }
    }
    await fetchLeaderboard()
  }

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false)
      return
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (data.session) {
        loadUserProfile(data.session).finally(() => setAuthLoading(false))
      } else {
        setAuthLoading(false)
      }
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      if (newSession) {
        loadUserProfile(newSession)
      } else {
        setProfile(null)
      }
    })

    return () => {
      listener.subscription.unsubscribe()
    }
  }, [])

  // Sincronización optimista con PostgreSQL (con respaldo seguro si falta la columna plan)
  const syncProfile = async (updates: Partial<ProfileRow>) => {
    if (!profile || !session) return
    if (updates.plan) {
      setStoredPlan(session.user.id, updates.plan)
    }

    const updated: ProfileRow = { ...profile, ...updates }
    setProfile(updated)

    const { error } = await supabase
      .from('profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', session.user.id)

    if (error && 'plan' in updates) {
      const restUpdates = { ...updates }
      delete restUpdates.plan
      if (Object.keys(restUpdates).length > 0) {
        await supabase
          .from('profiles')
          .update({
            ...restUpdates,
            updated_at: new Date().toISOString(),
          })
          .eq('id', session.user.id)
      }
    }

    await fetchLeaderboard()
  }

  // Temporizador del Radar Infinito
  useEffect(() => {
    if (!radarRunning || radarResult !== null || active !== 'radar') return
    if (radarTimer <= 0) {
      handleRadarAnswer(null)
      return
    }
    const timerId = window.setTimeout(() => {
      setRadarTimer(prev => prev - 1)
    }, 1000)
    return () => window.clearTimeout(timerId)
  }, [radarRunning, radarResult, active, radarTimer])

  const awardXp = (baseXp: number, reason: string, extraUpdates: Partial<ProfileRow> = {}) => {
    if (!profile) return
    const isProUser = profile.plan === 'pro'
    const comboBonus = combo > 1 ? Math.round(baseXp * 0.25 * (combo - 1)) : 0
    const proBonus = isProUser ? Math.round(baseXp * 0.2) : 0
    const total = baseXp + comboBonus + proBonus
    const oldLevel = Math.floor(profile.xp / 300) + 1
    const newLevel = Math.floor((profile.xp + total) / 300) + 1

    syncProfile({
      ...extraUpdates,
      xp: profile.xp + total,
      daily_xp: profile.daily_xp + total,
    })

    if (newLevel > oldLevel) {
      playSound('levelup')
      showToast(`🎉 ¡SUBISTE AL NIVEL ${newLevel}! (+${total} XP)`)
    } else {
      playSound('success')
      const tags = [
        comboBonus > 0 ? `Combo x${combo}` : '',
        proBonus > 0 ? '⚡ +20% PRO' : '',
      ].filter(Boolean)
      showToast(`✦ +${total} XP · ${reason}${tags.length > 0 ? ` (${tags.join(' · ')})` : ''}`)
    }
  }

  const loseHeart = () => {
    if (!profile) return
    playSound('error')
    triggerShake()
    setCombo(1)

    if (profile.plan === 'pro') {
      showToast('🛡️ Escudo PRO activo: no perdiste vidas')
      return
    }

    syncProfile({
      hearts: Math.max(0, profile.hearts - 1),
    })
  }

  const handleForgotPassword = async () => {
    const cleanEmail = emailInput.trim()
    if (!cleanEmail) {
      setAuthError('Escribe primero tu correo arriba y luego presiona "¿Olvidaste tu contraseña?".')
      return
    }
    setAuthError(null)
    setAuthInfo(null)
    setAuthSubmitting(true)
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: window.location.origin,
    })
    setAuthSubmitting(false)
    if (error) {
      setAuthError(`No se pudo enviar el correo: ${error.message}`)
    } else {
      playSound('success')
      setAuthInfo(`Enviamos un enlace de recuperación a ${cleanEmail}. Revisa tu bandeja o Spam.`)
    }
  }

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isSupabaseConfigured) {
      setAuthError('Falta configurar el archivo frontend/.env con VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.')
      return
    }
    setAuthError(null)
    setAuthInfo(null)
    setAuthSubmitting(true)

    try {
      const cleanEmail = emailInput.trim()

      if (authMode === 'otp') {
        if (!otpSent) {
          const { error } = await supabase.auth.signInWithOtp({
            email: cleanEmail,
            options: {
              shouldCreateUser: true,
              data: {
                username: cleanEmail.split('@')[0] || 'Agente COAR',
                institution: 'COAR',
                specialty: 'Detective de Phishing',
              },
            },
          })
          if (error) throw error
          playSound('success')
          setOtpSent(true)
          setAuthInfo(`Te enviamos un enlace/código de seguridad a ${cleanEmail}. Revisa tu Gmail para entrar.`)
        } else {
          const { error } = await supabase.auth.verifyOtp({
            email: cleanEmail,
            token: otpCodeInput.trim(),
            type: 'email',
          })
          if (error) throw error
          playSound('levelup')
        }
        return
      }

      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: passwordInput,
          options: {
            data: {
              username: loginName.trim() || 'Agente COAR',
              institution: loginInstitution.trim() || 'COAR',
              specialty: loginSpecialty,
            },
          },
        })
        if (error) throw error

        if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setAuthError(
            'Este correo ya tiene una cuenta registrada (Supabase no envía un segundo enlace). Inicia sesión con tu clave o usa la pestaña "Código al Gmail".'
          )
          return
        }

        playSound('levelup')
        if (!data.session) {
          setSignupSuccessEmail(cleanEmail)
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: passwordInput,
        })
        if (error) throw error
        playSound('success')
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error de autenticación'
      if (msg.includes('Invalid login')) {
        setAuthError('Correo o contraseña incorrectos. Si olvidaste tu clave, usa "Código al Gmail" o recupérala.')
      } else if (msg.includes('Email not confirmed')) {
        setAuthError('Tu cuenta aún no está activada. Abre tu Gmail y haz clic en el enlace de confirmación o entra con "Código al Gmail".')
      } else if (msg.includes('User already registered')) {
        setAuthError('Este correo ya está registrado. Inicia sesión o entra con "Código al Gmail".')
      } else if (msg.includes('Token has expired') || msg.includes('Invalid token')) {
        setAuthError('El código expiró o es incorrecto. Solicita uno nuevo.')
      } else {
        setAuthError(msg)
      }
    } finally {
      setAuthSubmitting(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setSelectedModule(null)
    setRadarRunning(false)
  }

  if (authLoading || (session && !profile)) {
    return (
      <div className="login-screen">
        <div className="login-card" style={{ textAlign: 'center' }}>
          <div className="radar-pulse">⬡</div>
          <h2>{profileError ? 'Falta configurar la tabla en Supabase' : 'Conectando con Cyber Sleuth DB...'}</h2>
          <p>{profileError ?? 'Sincronizando expediente del investigador'}</p>
          {profileError && (
            <button
              type="button"
              className="secondary-button"
              style={{ marginTop: 14 }}
              onClick={handleLogout}
            >
              Volver al inicio de sesión
            </button>
          )}
        </div>
      </div>
    )
  }

  if (!session || !profile) {
    if (signupSuccessEmail) {
      return (
        <div className="login-screen">
          <div className="login-card confirm-email-card">
            <div className="confirm-brand">
              CYBER <span>SLEUTH</span>
            </div>

            <div className="confirm-check" aria-hidden="true">
              ✓
            </div>

            <h2>Revisa tu Gmail</h2>
            <p>
              Gracias, <strong>{loginName.trim() || 'Agente'}</strong>. Enviamos un enlace de activación a{' '}
              <strong>{signupSuccessEmail}</strong>. Abre tu correo (revisa también la carpeta de{' '}
              <strong>Spam</strong>) para confirmar tu cuenta antes de entrar.
            </p>

            <button
              type="button"
              className="confirm-back-btn"
              style={{
                background: '#10b981',
                color: '#05140e',
                fontWeight: 800,
                border: 'none',
                borderRadius: '10px',
                padding: '12px 20px',
                fontSize: '14px',
                cursor: 'pointer',
                width: '100%',
                marginTop: '14px',
              }}
              onClick={() => {
                setSignupSuccessEmail(null)
                setAuthMode('login')
                setAuthError(null)
              }}
            >
              Volver a Iniciar sesión →
            </button>
          </div>
        </div>
      )
    }

    return (
      <div className="login-screen">
        <div className="login-card">
          <div className="login-brand">
            <Logo size={42} />
          </div>
          {!isSupabaseConfigured && (
            <div className="feedback-box feedback-warning" style={{ marginBottom: 18 }}>
              <span className="feedback-icon">!</span>
              <div>
                <h3>Conexión pendiente</h3>
                <p>Crea el archivo <strong>frontend/.env</strong> con tus claves de Supabase y reinicia Vite.</p>
              </div>
            </div>
          )}

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${authMode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('login')
                setAuthError(null)
                setAuthInfo(null)
              }}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              className={`auth-tab ${authMode === 'otp' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('otp')
                setOtpSent(false)
                setOtpCodeInput('')
                setAuthError(null)
                setAuthInfo(null)
              }}
            >
              Código al Gmail
            </button>
            <button
              type="button"
              className={`auth-tab ${authMode === 'signup' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('signup')
                setAuthError(null)
                setAuthInfo(null)
              }}
            >
              Crear cuenta
            </button>
          </div>

          <h1>
            {authMode === 'login'
              ? 'Bienvenido de vuelta'
              : authMode === 'otp'
              ? 'Acceso rápido con correo'
              : 'Registra tu credencial'}
          </h1>
          <p>
            {authMode === 'otp'
              ? 'Ingresa sin contraseña: te enviamos un enlace directo o código de acceso a tu Gmail.'
              : 'Tu progreso, racha diaria y puntuación en la Liga COAR se guardan en tiempo real en PostgreSQL.'}
          </p>

          {authError && <div className="auth-error-msg">{authError}</div>}
          {authInfo && (
            <div
              style={{
                background: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                color: '#a7f3d0',
                padding: '10px 14px',
                borderRadius: '10px',
                fontSize: '13px',
                marginBottom: '14px',
              }}
            >
              {authInfo}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="login-form">
            {authMode === 'signup' && (
              <>
                <label className="field-label">
                  Nombre o alias de agente
                  <input
                    className="search-input full-input"
                    type="text"
                    required
                    maxLength={28}
                    value={loginName}
                    onChange={e => setLoginName(e.target.value)}
                    placeholder="Ej. Piero"
                  />
                </label>

                <label className="field-label">
                  Institución educativa
                  <input
                    className="search-input full-input"
                    type="text"
                    required
                    maxLength={35}
                    value={loginInstitution}
                    onChange={e => setLoginInstitution(e.target.value)}
                    placeholder="Ej. COAR"
                  />
                </label>

                <label className="field-label">
                  Especialidad inicial
                  <select
                    className="search-input full-input"
                    value={loginSpecialty}
                    onChange={e => setLoginSpecialty(e.target.value)}
                  >
                    <option value="Detective de Phishing">📨 Detective de Phishing</option>
                    <option value="Guardián de Privacidad">🔐 Guardián de Privacidad</option>
                    <option value="Analista Anti-IA">🤖 Analista Anti-Deepfakes</option>
                  </select>
                </label>
              </>
            )}

            <label className="field-label">
              Correo electrónico
              <input
                className="search-input full-input"
                type="email"
                required
                disabled={authMode === 'otp' && otpSent}
                value={emailInput}
                onChange={e => setEmailInput(e.target.value)}
                placeholder="agente@ejemplo.com"
              />
            </label>

            {authMode === 'otp' && otpSent && (
              <label className="field-label">
                Código de verificación (si llegó número) o abre el enlace en tu Gmail
                <input
                  className="search-input full-input"
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={8}
                  value={otpCodeInput}
                  onChange={e => setOtpCodeInput(e.target.value)}
                  placeholder="Ej. 482910"
                />
              </label>
            )}

            {authMode !== 'otp' && (
              <label className="field-label">
                Contraseña (mínimo 6 caracteres)
                <input
                  className="search-input full-input"
                  type="password"
                  required
                  minLength={6}
                  value={passwordInput}
                  onChange={e => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                />
              </label>
            )}

            {authMode === 'login' && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '-4px' }}>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#34d399',
                    fontSize: '12.5px',
                    cursor: 'pointer',
                    padding: 0,
                    textDecoration: 'underline',
                  }}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            )}

            <button type="submit" disabled={authSubmitting} className="primary-button lesson-complete">
              {authSubmitting
                ? 'Conectando...'
                : authMode === 'otp'
                ? otpSent
                  ? 'Verificar código y entrar →'
                  : 'Enviar acceso a mi Gmail →'
                : authMode === 'login'
                ? 'Entrar al Centro de Mando →'
                : 'Crear cuenta y entrar →'}
            </button>

            {authMode === 'otp' && otpSent && (
              <button
                type="button"
                className="secondary-button"
                style={{ width: '100%' }}
                onClick={() => {
                  setOtpSent(false)
                  setOtpCodeInput('')
                  setAuthInfo(null)
                }}
              >
                Cambiar correo o reenviar acceso
              </button>
            )}
          </form>
        </div>
      </div>
    )
  }

  const isPro = profile.plan === 'pro'
  const currentPage = navigation.find(item => item.id === active)
  const activeLab = labScenarios.find(lab => lab.id === selectedLabId) ?? labScenarios[0]
  const totalLessons = modules.reduce((acc, mod) => acc + mod.lessons.length, 0)
  const completedCount = profile.completed_lessons.length
  const level = Math.floor(profile.xp / 300) + 1
  const levelXP = profile.xp % 300
  const percentage = Math.min(100, Math.round((completedCount / totalLessons) * 100))
  const dailyGoal = 150
  const dailyGoalPct = Math.min(100, Math.round((profile.daily_xp / dailyGoal) * 100))

  const initials =
    profile.username
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(part => part[0]?.toUpperCase() ?? '')
      .join('') || 'CS'

  const filteredModules = modules.filter(module =>
    `${module.title} ${module.category}`.toLowerCase().includes(search.toLowerCase())
  )

  const changePage = (page: Page) => {
    setActive(page)
    setSelectedModule(null)
    setRadarRunning(false)
    setSearch('')
    if (page === 'ranking') {
      fetchLeaderboard()
    }
  }

  const openModule = (module: Module) => {
    if (module.proOnly && !isPro) {
      playSound('error')
      showToast('👑 Módulo exclusivo PRO. Canjea tu código institucional (ej. COAR2026).')
      setFreemiumOpen(true)
      return
    }

    if (profile.hearts <= 0 && !isPro) {
      setRecoveryIndex(Math.floor(Math.random() * recoveryQuestions.length))
      setRecoveryChoice(null)
      setRecoveryOpen(true)
      return
    }
    setSelectedModule(module)
    const firstIncomplete = module.lessons.findIndex(
      (_, idx) => !profile.completed_lessons.includes(`${module.id}-${idx}`)
    )
    setLessonIndex(firstIncomplete >= 0 ? firstIncomplete : 0)
    setLessonStep('read')
    setLessonChoice(null)
    setLessonFeedback(null)
  }

  const checkLessonChallenge = () => {
    if (!selectedModule || lessonChoice === null) return
    const currentLesson = selectedModule.lessons[lessonIndex]
    const isCorrect = lessonChoice === currentLesson.challengeAnswer

    if (isCorrect) {
      const lessonId = `${selectedModule.id}-${lessonIndex}`
      const isNew = !profile.completed_lessons.includes(lessonId)
      const updatedLessons = isNew
        ? [...profile.completed_lessons, lessonId]
        : profile.completed_lessons

      setCombo(c => Math.min(5, c + 1))
      awardXp(
        isNew ? 60 : 15,
        isNew ? 'Lección guardada en BD' : 'Repaso completado',
        { completed_lessons: updatedLessons }
      )
      setLessonFeedback({ ok: true, text: currentLesson.challengeFeedback })
    } else {
      loseHeart()
      setLessonFeedback({
        ok: false,
        text: isPro
          ? 'Respuesta incorrecta (Escudo PRO evitó perder vidas). Revisa el concepto e inténtalo de nuevo.'
          : 'Respuesta incorrecta (-1 ❤️). Revisa el concepto y vuelve a intentarlo.',
      })
    }
  }

  const advanceLesson = () => {
    if (!selectedModule) return
    if (lessonIndex < selectedModule.lessons.length - 1) {
      setLessonIndex(prev => prev + 1)
      setLessonStep('read')
      setLessonChoice(null)
      setLessonFeedback(null)
    } else {
      setSelectedModule(null)
    }
  }

  const startRadar = () => {
    if (profile.hearts <= 0 && !isPro) {
      setRecoveryIndex(Math.floor(Math.random() * recoveryQuestions.length))
      setRecoveryChoice(null)
      setRecoveryOpen(true)
      return
    }
    setRadarSessionScore(0)
    setRadarSessionStreak(0)
    setRadarResult(null)
    setRadarTimer(15)
    setRadarCase(radarEngine.next(difficultyFor(0, level)))
    setRadarRunning(true)
  }

  const handleRadarAnswer = (userSaysSafe: boolean | null) => {
    if (!radarCase || radarResult !== null) return
    const isCorrect = userSaysSafe !== null && userSaysSafe === radarCase.isSafe
    radarEngine.report(radarCase, isCorrect)

    if (isCorrect) {
      const nextStreak = radarSessionStreak + 1
      const timeBonus = radarTimer >= 10 ? 10 : 0
      const baseEarned = 25 + timeBonus + Math.min(25, nextStreak * 5)
      const proBonus = isPro ? Math.round(baseEarned * 0.2) : 0
      const isDailyCapReached = profile.daily_xp >= dailyGoal && !isPro
      const earned = isDailyCapReached ? 5 : baseEarned + proBonus

      setRadarSessionStreak(nextStreak)
      setRadarSessionScore(prev => prev + earned)
      setCombo(prev => Math.min(5, prev + 1))
      syncProfile({
        xp: profile.xp + earned,
        daily_xp: profile.daily_xp + earned,
        radar_solved_total: profile.radar_solved_total + 1,
        radar_best_streak: Math.max(profile.radar_best_streak, nextStreak),
      })
      playSound('success')
      setRadarResult({
        ok: true,
        text: isDailyCapReached
          ? '¡Detección correcta! (Modo entrenamiento: +5 XP por meta diaria alcanzada en plan Free. Activa PRO para XP sin límite)'
          : `¡Detección correcta! ${radarCase.explanation}`,
        xpEarned: earned,
      })
    } else {
      setRadarSessionStreak(0)
      loseHeart()
      setRadarResult({
        ok: false,
        text:
          userSaysSafe === null
            ? `¡Tiempo agotado! ${isPro ? '(Escudo PRO)' : '(-1 ❤️)'} ${radarCase.explanation}`
            : `¡Caíste en la trampa! ${isPro ? '(Escudo PRO)' : '(-1 ❤️)'} ${radarCase.explanation}`,
        xpEarned: 0,
      })
    }
  }

  const nextRadarThreat = () => {
    if (profile.hearts <= 0 && !isPro) {
      setRadarRunning(false)
      setRecoveryIndex(Math.floor(Math.random() * recoveryQuestions.length))
      setRecoveryChoice(null)
      setRecoveryOpen(true)
      return
    }
    setRadarResult(null)
    setRadarTimer(15)
    setRadarCase(radarEngine.next(difficultyFor(radarSessionStreak, level)))
  }

  const selectLab = (labId: string) => {
    const targetLab = labScenarios.find(l => l.id === labId)
    if (targetLab?.proOnly && !isPro) {
      playSound('error')
      showToast('👑 Laboratorio avanzado exclusivo PRO. Canjea el código COAR2026.')
      setFreemiumOpen(true)
      return
    }

    setSelectedLabId(labId)
    setLabChoice(null)
    setLabSubmitted(false)
  }

  const evaluateLabDecision = () => {
    if (labChoice === null) return
    const isCorrect = labChoice === activeLab.correctIndex
    if (isCorrect) {
      const isNew = !profile.completed_missions.includes(activeLab.id)
      const updatedMissions = isNew
        ? [...profile.completed_missions, activeLab.id]
        : profile.completed_missions

      setCombo(c => Math.min(5, c + 1))
      awardXp(
        isNew ? activeLab.xpReward : 20,
        activeLab.title,
        { completed_missions: updatedMissions }
      )
    } else {
      loseHeart()
    }
    setLabSubmitted(true)
  }

  const submitRecovery = () => {
    if (recoveryChoice === null) return
    if (recoveryChoice === recoveryQuestions[recoveryIndex].a) {
      playSound('levelup')
      syncProfile({ hearts: 3 })
      setRecoveryOpen(false)
      showToast('❤️ ¡Escudos recargados al máximo (3/3)!')
    } else {
      playSound('error')
      setRecoveryChoice(null)
      setRecoveryIndex(i => (i + 1) % recoveryQuestions.length)
      showToast('Respuesta incorrecta. Intenta con esta pregunta de respaldo.')
    }
  }

  const renderModuleCards = () => {
    const totalPathLessons = filteredModules.reduce((acc, m) => acc + m.lessons.length, 0)
    const completedTotal = filteredModules.reduce(
      (acc, m) =>
        acc +
        m.lessons.filter((_, idx) => profile.completed_lessons.includes(`${m.id}-${idx}`)).length,
      0
    )

    return (
      <div className="coddy-path-wrapper">
        <div className="coddy-chapter-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <div className="coddy-chapter-meta">ACADEMIA · RUTA DE ENTRENAMIENTO TÁCTICO</div>
              <div className="coddy-chapter-title">Ruta de Ciberseguridad</div>
            </div>
            <span className="coddy-module-badge">
              {completedTotal} / {totalPathLessons} retos completados
            </span>
          </div>
          <div className="coddy-segments">
            {filteredModules.map((mod) => {
              const modDone = mod.lessons.every((_, idx) =>
                profile.completed_lessons.includes(`${mod.id}-${idx}`)
              )
              return (
                <div
                  key={mod.id}
                  className={`coddy-segment ${modDone ? 'done' : ''}`}
                  title={mod.title}
                />
              )
            })}
          </div>
        </div>

        {filteredModules.map((module, modIdx) => {
          const isProLocked = Boolean(module.proOnly && !isPro)
          const isSequenceUnlocked =
            modIdx === 0 ||
            filteredModules[modIdx - 1].lessons.every((_, idx) =>
              profile.completed_lessons.includes(`${filteredModules[modIdx - 1].id}-${idx}`)
            )
          const isModuleUnlocked = !isProLocked && isSequenceUnlocked

          const firstPendingIdx = module.lessons.findIndex(
            (_, idx) => !profile.completed_lessons.includes(`${module.id}-${idx}`)
          )
          const modCompleted = module.lessons.filter((_, idx) =>
            profile.completed_lessons.includes(`${module.id}-${idx}`)
          ).length

          return (
            <div
              key={module.id}
              className={`academy-module-card ${isModuleUnlocked ? 'unlocked' : 'locked'}`}
            >
              <div className="academy-module-top">
                <div>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      color: isProLocked
                        ? '#fbbf24'
                        : isModuleUnlocked
                        ? 'var(--t-accent)'
                        : 'var(--t-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                    }}
                  >
                    Módulo {module.number} · {module.level} · {module.category}
                    {module.proOnly ? ' · ⚡ PRO' : ''}
                  </span>
                  <h3 style={{ margin: '4px 0', fontSize: '18px' }}>{module.title}</h3>
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--t-muted)' }}>
                    {module.description}
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                  <span
                    className="coddy-module-badge"
                    style={
                      isProLocked
                        ? {
                            background: 'rgba(245, 158, 11, 0.16)',
                            borderColor: 'rgba(245, 158, 11, 0.45)',
                            color: '#fbbf24',
                          }
                        : undefined
                    }
                  >
                    {isProLocked
                      ? '👑 Exclusivo PRO'
                      : isModuleUnlocked
                      ? `${modCompleted}/${module.lessons.length} listos`
                      : '🔒 Bloqueado'}
                  </span>
                  <span style={{ fontSize: '11px', color: 'var(--t-muted)' }}>
                    Recompensa: +{module.lessons.length * 60} XP
                  </span>
                </div>
              </div>

              <div className="academy-lessons-list">
                {module.lessons.map((lesson, idx) => {
                  const isDone = profile.completed_lessons.includes(`${module.id}-${idx}`)
                  const isCurrent =
                    isModuleUnlocked &&
                    !isDone &&
                    idx === (firstPendingIdx === -1 ? 0 : firstPendingIdx)
                  const isLocked = !isDone && !isCurrent
                  const isLast = idx === module.lessons.length - 1
                  const lessonTitle =
                    typeof lesson === 'object' && lesson !== null && 'title' in lesson
                      ? String((lesson as { title: string }).title)
                      : `Reto ${idx + 1}`

                  return (
                    <div
                      key={`${module.id}-${idx}`}
                      className={`academy-lesson-row ${
                        isDone ? 'completed' : isCurrent ? 'current' : 'locked'
                      }`}
                    >
                      <div className="academy-lesson-left">
                        <div className="academy-lesson-icon">
                          {isProLocked ? '👑' : isDone ? '✓' : isCurrent ? '▶' : isLast ? '🏆' : '🔒'}
                        </div>
                        <div className="academy-lesson-info">
                          <span className="academy-lesson-title">
                            Lección {idx + 1}: {lessonTitle}
                          </span>
                          <span className="academy-lesson-sub">
                            {isProLocked
                              ? 'Desbloquea con Plan PRO o código institucional COAR2026'
                              : isDone
                              ? 'Completada · +60 XP obtenidos'
                              : isCurrent
                              ? isLast
                                ? 'Cofre final de módulo · Caso práctico +60 XP'
                                : 'Siguiente misión disponible · Caso interactivo'
                              : 'Completa la lección anterior para desbloquear'}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="academy-lesson-cta"
                        onClick={() => {
                          if (isProLocked) {
                            openModule(module)
                            return
                          }
                          if (isLocked) {
                            playSound('error')
                            showToast('Completa primero las lecciones anteriores para desbloquear esta misión.')
                            return
                          }
                          openModule(module)
                        }}
                      >
                        {isProLocked ? 'Desbloquear PRO' : isDone ? 'Repasar' : isCurrent ? 'Iniciar misión →' : 'Bloqueado'}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className={`app-shell ${shakeScreen ? 'screen-shake' : ''}`}>
      {toastMessage && <div className="xp-toast">{toastMessage}</div>}
      {updateAvailable && (
        <div
          style={{
            position: 'fixed',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            background: 'linear-gradient(135deg, #064e3b, #0f172a)',
            color: '#f8fafc',
            border: '1px solid #10b981',
            borderRadius: 14,
            padding: '10px 16px',
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.5)',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <span>🚀 ¡Nueva actualización de Cyber Sleuth disponible!</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              background: '#10b981',
              color: '#04130d',
              border: 'none',
              borderRadius: 8,
              padding: '6px 12px',
              fontWeight: 800,
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            Actualizar ahora ↻
          </button>
        </div>
      )}

      <aside className="sidebar">
        <div className="brand">
          <Logo size={38} />
        </div>
        <div className="bt-profile-card">
          <div
            className="bt-avatar-ring"
            onClick={() => changePage('configuracion')}
            title="Cambiar foto de perfil"
          >
            <div className="bt-avatar-inner">
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt={profile.username} className="avatar-img" />
              ) : (
                initials
              )}
            </div>
            <span className="bt-avatar-edit-badge">✎</span>
          </div>

          <strong className="bt-username">
            {profile.username} {isPro ? '⚡' : ''}
          </strong>
          <span className="bt-role">{profile.specialty}</span>

          <div className="bt-mini-stats">
            <div className="bt-mini-stat">
              <span>Racha</span>
              <strong>{profile.streak_days}d</strong>
            </div>
            <div className="bt-mini-stat">
              <span>XP Total</span>
              <strong>{profile.xp}</strong>
            </div>
          </div>
        </div>

        <nav className="navigation">
          <div className="nav-section-label">APRENDER</div>
          {navigation
            .filter((item) => ['inicio', 'academia'].includes(item.id))
            .map((item) => (
              <button
                key={item.id}
                type="button"
                title={item.label}
                aria-label={item.label}
                className={`nav-item ${active === item.id ? 'active' : ''}`}
                onClick={() => changePage(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
                {active === item.id && <span className="nav-active-dot" />}
              </button>
            ))}

          <div className="nav-section-label">PRÁCTICA Y LIGA</div>
          {navigation
            .filter((item) => ['radar', 'cumbre', 'laboratorios', 'ranking'].includes(item.id))
            .map((item) => (
              <button
                key={item.id}
                type="button"
                title={item.label}
                aria-label={item.label}
                className={`nav-item ${active === item.id ? 'active' : ''}`}
                onClick={() => changePage(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
                {active === item.id && <span className="nav-active-dot" />}
              </button>
            ))}

          <div className="nav-section-label">CUENTA</div>
          {navigation
            .filter((item) => ['progreso', 'configuracion'].includes(item.id))
            .map((item) => (
              <button
                key={item.id}
                type="button"
                title={item.label}
                aria-label={item.label}
                className={`nav-item ${active === item.id ? 'active' : ''}`}
                onClick={() => changePage(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
                {active === item.id && <span className="nav-active-dot" />}
              </button>
            ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-level">
            <div className="level-icon">⬡</div>
            <div>
              <strong>Nivel {level}</strong>
              <span>{isPro ? 'Licencia PRO Activa' : profile.specialty}</span>
            </div>
          </div>

          <div className="security-status">
            <span className="status-dot" />
            PostgreSQL sincronizado
          </div>
          <button
            type="button"
            className="logout-mini"
            onClick={handleLogout}
            title="Cerrar sesión"
          >
            Salir
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Cyber Sleuth <span>/</span> {currentPage?.label}
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="hud-pill"
              onClick={() => setFreemiumOpen(true)}
              style={{
                background: isPro
                  ? 'rgba(16, 185, 129, 0.18)'
                  : 'rgba(245, 158, 11, 0.18)',
                borderColor: isPro ? '#10b981' : '#f59e0b',
                color: isPro ? '#34d399' : '#fbbf24',
                cursor: 'pointer',
                fontWeight: 800,
              }}
              title="Ver planes Freemium y beneficios PRO"
            >
              {isPro ? '⚡ PRO ACTIVO' : '👑 Hazte PRO'}
            </button>

            <div className="hud-pill streak-pill" title="Racha de días consecutivos">
              🔥 {profile.streak_days} {profile.streak_days === 1 ? 'día' : 'días'}
            </div>

            {combo > 1 && (
              <div className="hud-pill combo-pill" title="Multiplicador de racha de aciertos">
                ⚡ x{combo}
              </div>
            )}

            <button
              type="button"
              className="hud-pill hearts-pill"
              onClick={() => {
                if (isPro) {
                  showToast('🛡️ Tienes escudos ilimitados gracias a tu Plan PRO.')
                  return
                }
                if (profile.hearts < 3) {
                  setRecoveryIndex(Math.floor(Math.random() * recoveryQuestions.length))
                  setRecoveryChoice(null)
                  setRecoveryOpen(true)
                }
              }}
              title={isPro ? 'Escudos ilimitados (Plan PRO)' : 'Vidas disponibles (clic para recargar)'}
            >
              {isPro ? '🛡️ ∞ PRO' : `${'❤️'.repeat(profile.hearts)}${'🖤'.repeat(3 - profile.hearts)}`}
            </button>

            <div className="xp-indicator">
              <span>✦</span> {profile.xp} XP
            </div>
          </div>
        </header>

        <section className="content-area">
          {active === 'inicio' && (
            <>
              <div className="welcome">
                <div className="welcome-content">
                  <Mascot mood="feliz" size={130} />
                  <span className="eyebrow">
                    AGENTE ACTIVO · {profile.institution.toUpperCase()} · {getFormattedTodayDate()}
                  </span>
                  <h1>Hola, <span>{profile.username}.</span></h1>
                  <p>
                    Mantén tu racha de <strong>{profile.streak_days} {profile.streak_days === 1 ? 'día' : 'días'}</strong>, supera retos interactivos y escala posiciones en la Liga COAR en tiempo real.
                  </p>
                  <div className="hero-actions">
                    <button className="primary-button" onClick={() => changePage('cumbre')}>
                      ⛰️ Cumbre 3D
                    </button>
                    <button className="secondary-button" onClick={() => changePage('radar')}>
                      ⚡ Radar Infinito
                    </button>
                    <button className="secondary-button" onClick={() => changePage('academia')}>
                      Academia →
                    </button>
                  </div>
                </div>

                <div className="daily-goal-card">
                  <div className="daily-goal-top">
                    <span>🔥 META DIARIA</span>
                    <strong>{profile.daily_xp} / {dailyGoal} XP</strong>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${dailyGoalPct}%` }} />
                  </div>
                  <div className="week-dots">
                    {WEEK_LABELS.map((day, idx) => {
                      const todayIdx = getTodayWeekIndex()
                      const diff = (todayIdx - idx + 7) % 7
                      const isActive = diff < Math.min(profile.streak_days, 7)
                      const isToday = idx === todayIdx
                      return (
                        <span
                          key={day}
                          className={`day-chip ${isActive ? 'active' : ''} ${isToday ? 'today' : ''}`}
                          title={isToday ? 'Hoy' : undefined}
                        >
                          {day}
                        </span>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-icon">🔥</span>
                  <span className="stat-label">Racha actual</span>
                  <strong>{profile.streak_days} {profile.streak_days === 1 ? 'día' : 'días'}</strong>
                  <span className="stat-note">Guardada en la nube</span>
                </div>

                <div className="stat-card">
                  <span className="stat-icon">⚡</span>
                  <span className="stat-label">Mejor racha en Radar</span>
                  <strong>{profile.radar_best_streak} aciertos</strong>
                  <span className="stat-note">{profile.radar_solved_total} amenazas neutralizadas</span>
                </div>

                <div className="stat-card">
                  <span className="stat-icon">✓</span>
                  <span className="stat-label">Dominio de Academia</span>
                  <strong>{percentage}%</strong>
                  <span className="stat-note">{completedCount} de {totalLessons} retos superados</span>
                </div>
              </div>

              <div className="rings-grid">
                <div className="ring-card">
                  <div className="ring-svg-wrap">
                    <svg className="ring-svg" viewBox="0 0 62 62">
                      <circle className="ring-track" cx="31" cy="31" r="24" />
                      <circle
                        className="ring-fill"
                        cx="31"
                        cy="31"
                        r="24"
                        strokeDasharray={151}
                        strokeDashoffset={151 - (151 * Math.min(100, percentage)) / 100}
                      />
                    </svg>
                    <span className="ring-value">{percentage}%</span>
                  </div>
                  <div>
                    <strong style={{ display: 'block', fontSize: '14px' }}>Ruta Academia</strong>
                    <span style={{ fontSize: '12px', color: 'var(--muted)' }}>
                      {completedCount}/{totalLessons} retos listos
                    </span>
                  </div>
                </div>

                <div className="ring-card">
                  <div className="ring-svg-wrap">
                    <svg className="ring-svg" viewBox="0 0 62 62">
                      <circle className="ring-track" cx="31" cy="31" r="24" />
                      <circle
                        className="ring-fill cyan"
                        cx="31"
                        cy="31"
                        r="24"
                        strokeDasharray={151}
                        strokeDashoffset={151 - (151 * Math.min(100, Math.round(dailyGoalPct))) / 100}
                      />
                    </svg>
                    <span className="ring-value">{Math.min(100, Math.round(dailyGoalPct))}%</span>
                  </div>
                  <div>
                    <strong style={{ display: 'block', fontSize: '14px' }}>Meta Diaria</strong>
                    <span style={{ fontSize: '12px', color: 'var(--muted)' }}>
                      {profile.daily_xp}/{dailyGoal} XP hoy
                    </span>
                  </div>
                </div>

                <div className="ring-card">
                  <div className="ring-svg-wrap">
                    <svg className="ring-svg" viewBox="0 0 62 62">
                      <circle className="ring-track" cx="31" cy="31" r="24" />
                      <circle
                        className="ring-fill amber"
                        cx="31"
                        cy="31"
                        r="24"
                        strokeDasharray={151}
                        strokeDashoffset={
                          151 -
                          (151 *
                            Math.min(
                              100,
                              labScenarios.length > 0
                                ? Math.round((profile.completed_missions.length / labScenarios.length) * 100)
                                : 0
                            )) /
                            100
                        }
                      />
                    </svg>
                    <span className="ring-value">
                      {labScenarios.length > 0
                        ? Math.round((profile.completed_missions.length / labScenarios.length) * 100)
                        : 0}
                      %
                    </span>
                  </div>
                  <div>
                    <strong style={{ display: 'block', fontSize: '14px' }}>Laboratorios</strong>
                    <span style={{ fontSize: '12px', color: 'var(--muted)' }}>
                      {profile.completed_missions.length}/{labScenarios.length} casos resueltos
                    </span>
                  </div>
                </div>
              </div>

              <div className="dashboard-grid">
                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">DESAFÍOS PRÁCTICOS</span>
                      <h2>Laboratorios de campo</h2>
                    </div>
                    <span className="panel-symbol">⌘</span>
                  </div>

                  {labScenarios.map(lab => (
                    <div className="mission-row" key={lab.id}>
                      <div className="mission-icon">⌘</div>
                      <div className="mission-info">
                        <strong>
                          {lab.title} {lab.proOnly && !isPro ? '👑' : ''}
                        </strong>
                        <span>{lab.objectiveText}</span>
                      </div>
                      {profile.completed_missions.includes(lab.id) ? (
                        <span className="completed-tag">Superado ✓</span>
                      ) : (
                        <button
                          className="small-button"
                          onClick={() => {
                            if (lab.proOnly && !isPro) {
                              setFreemiumOpen(true)
                              return
                            }
                            selectLab(lab.id)
                            changePage('laboratorios')
                          }}
                        >
                          {lab.proOnly && !isPro ? 'PRO 👑' : 'Entrar →'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="panel level-panel">
                  <span className="eyebrow">RANGO ACTUAL</span>
                  <h2>Nivel {level}</h2>
                  <div className="level-number">{level.toString().padStart(2, '0')}</div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${(levelXP / 300) * 100}%` }} />
                  </div>
                  <span className="level-caption">{levelXP} / 300 XP para Nivel {level + 1}</span>
                </div>
              </div>

              {(() => {
                const nextMod = filteredModules.find((mod) =>
                  mod.lessons.some((_, idx) => !profile.completed_lessons.includes(`${mod.id}-${idx}`))
                )
                const nextIdx = nextMod
                  ? nextMod.lessons.findIndex(
                      (_, idx) => !profile.completed_lessons.includes(`${nextMod.id}-${idx}`)
                    )
                  : -1
                const nextLesson = nextMod && nextIdx !== -1 ? nextMod.lessons[nextIdx] : null
                const nextTitle =
                  typeof nextLesson === 'object' && nextLesson !== null && 'title' in nextLesson
                    ? String((nextLesson as { title: string }).title)
                    : `Lección ${nextIdx + 1}`

                return (
                  <div
                    className="panel"
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '16px',
                      borderLeft: '4px solid var(--t-accent)',
                    }}
                  >
                    <div>
                      <span className="eyebrow">
                        {nextMod ? `SIGUIENTE MISIÓN · MÓDULO ${nextMod.number}` : 'RUTA COMPLETADA'}
                      </span>
                      <h2 style={{ margin: '4px 0' }}>
                        {nextMod ? nextTitle : '¡Has completado toda la Academia!'}
                      </h2>
                      <p style={{ margin: 0, fontSize: '13px', color: 'var(--t-muted)' }}>
                        {nextMod
                          ? `Continúa tu entrenamiento en "${nextMod.title}" para desbloquear el siguiente nodo.`
                          : 'Entra al Radar Infinito para mantener tu racha contra amenazas contrarreloj.'}
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => changePage('academia')}
                      >
                        Ver mapa completo
                      </button>
                      <button
                        type="button"
                        className="primary-button"
                        onClick={() => (nextMod ? openModule(nextMod) : changePage('radar'))}
                      >
                        {nextMod
                          ? completedCount === 0
                            ? 'Empezar Lección 1 →'
                            : 'Continuar Lección →'
                          : 'Ir al Radar →'}
                      </button>
                    </div>
                  </div>
                )
              })()}
            </>
          )}

          {active === 'academia' && (
            <>
              <div className="page-banner">
                <span className="eyebrow">APRENDIZAJE ACTIVO</span>
                <h1>Academia interactiva</h1>
                <p>Cada lección incluye un caso real que debes resolver para ganar XP y mantener tu combo.</p>
              </div>

              <div className="modules-header">
                <div>
                  <span className="eyebrow">CURSOS DISPONIBLES</span>
                  <h2>Módulos ({filteredModules.length})</h2>
                </div>
                <input
                  className="search-input"
                  type="search"
                  placeholder="Buscar tema..."
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                />
              </div>

              <div className="workspace-with-rail">
                <div>{renderModuleCards()}</div>

                <aside className="right-rail">
                  <div className="rail-card">
                    <div className="rail-card-header">
                      <span>Nivel {level}</span>
                      <span className="mono-stat" style={{ color: 'var(--t-muted)', fontSize: '12px' }}>
                        Faltan {300 - levelXP} XP
                      </span>
                    </div>
                    <div className="rail-progress-bar">
                      <div
                        className="rail-progress-fill"
                        style={{ width: `${Math.min(100, (levelXP / 300) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="rail-card">
                    <div className="rail-card-header">
                      <span>Desafío rápido</span>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => changePage('radar')}
                      >
                        Jugar →
                      </button>
                    </div>
                    <p style={{ fontSize: '12px', color: 'var(--t-muted)', margin: 0 }}>
                      Identifica amenazas reales contrarreloj en el Radar Infinito y multiplica tu combo.
                    </p>
                  </div>

                  <div className="rail-card">
                    <div className="rail-card-header">
                      <span>Liga COAR</span>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => changePage('ranking')}
                      >
                        Ver
                      </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '12px',
                          background: 'rgba(245, 158, 11, 0.14)',
                          border: '1px solid rgba(245, 158, 11, 0.35)',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: '18px',
                        }}
                      >
                        🛡️
                      </div>
                      <div>
                        <strong style={{ display: 'block', fontSize: '13px' }}>
                          División Activa
                        </strong>
                        <span style={{ fontSize: '11px', color: 'var(--t-muted)' }}>
                          Compite por los primeros puestos con tu XP
                        </span>
                      </div>
                    </div>
                  </div>

                  {(() => {
                    const nextMod = filteredModules.find((mod) =>
                      mod.lessons.some((_, idx) => !profile.completed_lessons.includes(`${mod.id}-${idx}`))
                    )
                    const nextIdx = nextMod
                      ? nextMod.lessons.findIndex(
                          (_, idx) => !profile.completed_lessons.includes(`${nextMod.id}-${idx}`)
                        )
                      : -1
                    const nextLesson = nextMod && nextIdx !== -1 ? nextMod.lessons[nextIdx] : null
                    const nextTitle =
                      typeof nextLesson === 'object' && nextLesson !== null && 'title' in nextLesson
                        ? String((nextLesson as { title: string }).title)
                        : `Lección ${nextIdx + 1}`

                    return (
                      <div className="rail-card">
                        <div className="rail-card-header">
                          <span>Siguiente paso</span>
                          <button
                            type="button"
                            className="text-button"
                            onClick={() => (nextMod ? openModule(nextMod) : changePage('radar'))}
                          >
                            {nextMod
                              ? completedCount === 0
                                ? 'Empezar Lección 1 →'
                                : 'Continuar Lección →'
                              : 'Abrir Radar →'}
                          </button>
                        </div>
                        <p style={{ fontSize: '12px', color: 'var(--t-muted)', margin: 0 }}>
                          {nextMod
                            ? `Reto pendiente: "${nextTitle}" (Módulo ${nextMod.number}).`
                            : '¡Completaste todos los módulos! Pon a prueba tus reflejos en el Radar Infinito.'}
                        </p>
                      </div>
                    )
                  })()}
                </aside>
              </div>
            </>
          )}

          {active === 'radar' && (
            <>
              <div className="page-banner radar-banner">
                <span className="eyebrow">MODO ARCADE INFINITO · CONTRARRELOJ</span>
                <h1>⚡ Radar de Amenazas</h1>
                <p>Tienes 15 segundos por caso para decidir si la situación es SEGURA o es una AMENAZA. ¡Acumula combos sin límite!</p>
              </div>

              {!radarRunning ? (
                <div className="panel radar-start-panel">
                  <div className="radar-pulse">⚡</div>
                  <h2>¿Listo para defender la red?</h2>
                  <p>
                    Analiza correos, SMS, enlaces, permisos de apps y audios sospechosos en tiempo real.
                    Cuanto más rápido respondas, mayor será tu bonificación de XP.
                  </p>
                  <div className="radar-stats-row">
                    <div>
                      <strong>{profile.radar_best_streak}</strong>
                      <span>Mejor racha</span>
                    </div>
                    <div>
                      <strong>{profile.radar_solved_total}</strong>
                      <span>Casos resueltos</span>
                    </div>
                    <div>
                      <strong>{isPro ? '∞ PRO' : `${profile.hearts}/3 ❤️`}</strong>
                      <span>Escudos activos</span>
                    </div>
                  </div>
                  <button className="primary-button" onClick={startRadar}>
                    Iniciar patrulla infinita →
                  </button>
                </div>
              ) : (
                <div className="panel radar-game-panel">
                  <div className="radar-hud">
                    <span className="eyebrow">{radarCase?.category}</span>
                    <div className="radar-hud-metrics">
                      <Mascot mood={radarTimer <= 5 ? 'alerta' : 'pensando'} size={52} />
                      <span className="combo-badge">🔥 Racha: {radarSessionStreak}</span>
                      <span className="xp-badge">✦ +{radarSessionScore} XP</span>
                      <span className={`timer-badge ${radarTimer <= 5 ? 'urgent' : ''}`}>
                        ⏱ {radarTimer}s
                      </span>
                    </div>
                  </div>

                  <div className="progress-track quiz-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${(radarTimer / 15) * 100}%` }}
                    />
                  </div>

                  <div className="email-window">
                    <div className="email-top">
                      <span>ORIGEN: {radarCase?.source}</span>
                      <span className="email-tag">INCIDENTE EN VIVO</span>
                    </div>
                    <div className="email-content">
                      <h3>{radarCase?.message}</h3>
                      <small style={{ display: 'block', marginTop: 10, opacity: 0.65, fontSize: 11 }}>
                        Los dominios y teléfonos del juego son ficticios.
                      </small>
                    </div>
                  </div>

                  {!radarResult ? (
                    <div className="radar-buttons">
                      <button
                        type="button"
                        className="radar-btn safe-btn"
                        onClick={() => handleRadarAnswer(true)}
                      >
                        🛡️ ES SEGURO
                      </button>
                      <button
                        type="button"
                        className="radar-btn danger-btn"
                        onClick={() => handleRadarAnswer(false)}
                      >
                        🚨 ES UNA AMENAZA
                      </button>
                    </div>
                  ) : (
                    <div className={`feedback-box ${radarResult.ok ? '' : 'feedback-warning'}`}>
                      <span className="feedback-icon">{radarResult.ok ? '✓' : '!'}</span>
                      <div>
                        <h3>
                          {radarResult.ok
                            ? `¡Excelente reflejo! (+${radarResult.xpEarned} XP)`
                            : '¡Alerta de seguridad!'}
                        </h3>
                        <p>{radarResult.text}</p>
                        <div className="radar-next-actions">
                          <button className="primary-button" onClick={nextRadarThreat}>
                            Siguiente señal →
                          </button>
                          <button className="text-button" onClick={() => setRadarRunning(false)}>
                            Terminar patrulla
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {active === 'cumbre' && (
            <>
              <div className="page-banner">
                <span className="eyebrow">SIMULACIÓN LOW-POLY · INSPIRADA EN INTERLAND</span>
                <h1>⛰️ Cumbre de Privacidad</h1>
                <p>
                  Dirige el haz de información del Zorro Agente hacia el destinatario seguro y evita que los Bots Espías intercepten el puente.
                </p>
              </div>

              <CyberMountainGame
                username={profile.username}
                playSound={playSound}
                onRewardXp={(xpEarned, reason) => awardXp(xpEarned, reason)}
              />
            </>
          )}

          {active === 'laboratorios' && (
            <>
              <div className="page-banner">
                <span className="eyebrow">SIMULACIONES DE CAMPO</span>
                <h1>Laboratorios digitales</h1>
                <p>Resuelve escenarios realistas sin riesgo y desbloquea +100 XP por cada misión completada.</p>
              </div>

              <div className="lab-tabs">
                {labScenarios.map((lab, index) => {
                  const isDone = profile.completed_missions.includes(lab.id)
                  const isLockedLab = Boolean(lab.proOnly && !isPro)
                  return (
                    <button
                      key={lab.id}
                      type="button"
                      className={`lab-tab ${activeLab.id === lab.id ? 'active' : ''}`}
                      onClick={() => selectLab(lab.id)}
                    >
                      <span>0{index + 1}</span>
                      <strong>
                        {lab.title} {isLockedLab ? '👑' : ''}
                      </strong>
                      {isDone && <em className="tab-done">✓</em>}
                    </button>
                  )
                })}
              </div>

              <div className="lab-layout">
                <div className="panel lab-main">
                  <div className="lab-label"><span className="status-dot" /> {activeLab.badge}</div>
                  <h2>{activeLab.title}</h2>
                  <p>{activeLab.intro}</p>

                  <div className="email-window">
                    <div className="email-top">
                      <span>{activeLab.windowTitle}</span>
                      <span className="email-tag">{activeLab.windowTag}</span>
                    </div>
                    <div className="email-content">
                      <span className="email-field">{activeLab.senderOrContext}</span>
                      <span className="email-field">{activeLab.subjectOrTarget}</span>
                      <div className="email-divider" />
                      <h3>{activeLab.bodyTitle}</h3>
                      {activeLab.bodyLines.map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                      <div className="fake-link">{activeLab.highlightBox}</div>
                    </div>
                  </div>

                  {!labSubmitted ? (
                    <>
                      <h3 className="question-title">{activeLab.question}</h3>
                      <div className="choice-list">
                        {activeLab.options.map((option, index) => (
                          <button
                            key={index}
                            className={`choice ${labChoice === index ? 'selected' : ''}`}
                            onClick={() => setLabChoice(index)}
                          >
                            <span>{String.fromCharCode(65 + index)}</span> {option}
                          </button>
                        ))}
                      </div>
                      <button className="primary-button" disabled={labChoice === null} onClick={evaluateLabDecision}>
                        Ejecutar decisión →
                      </button>
                    </>
                  ) : (
                    <div className={`feedback-box ${labChoice === activeLab.correctIndex ? '' : 'feedback-warning'}`}>
                      <span className="feedback-icon">{labChoice === activeLab.correctIndex ? '✓' : '!'}</span>
                      <div>
                        <h3>
                          {labChoice === activeLab.correctIndex
                            ? '¡Misión completada con éxito!'
                            : isPro
                            ? 'Brecha detectada (Escudo PRO evitó perder vidas)'
                            : 'Brecha de seguridad detectada (-1 ❤️)'}
                        </h3>
                        <p>
                          {labChoice === activeLab.correctIndex
                            ? activeLab.successFeedback
                            : activeLab.failureFeedback}
                        </p>
                        <button
                          className="text-button"
                          onClick={() => {
                            setLabChoice(null)
                            setLabSubmitted(false)
                          }}
                        >
                          Intentar de nuevo ↻
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <aside className="panel lab-sidebar">
                  <span className="eyebrow">GUÍA DEL INVESTIGADOR</span>
                  <h3>{activeLab.objectiveTitle}</h3>
                  <p>{activeLab.objectiveText}</p>
                  {activeLab.tips.map((tip, idx) => (
                    <div className="tip-item" key={idx}>
                      <span>0{idx + 1}</span> {tip}
                    </div>
                  ))}
                  <div className="lab-reward">✦ Recompensa: +{activeLab.xpReward} XP</div>
                </aside>
              </div>
            </>
          )}

          {active === 'ranking' && (
            <>
              <div className="page-banner">
                <span className="eyebrow">CLASIFICACIÓN EN VIVO · POSTGRESQL</span>
                <h1>🏆 Liga de Agentes COAR</h1>
                <p>Tabla oficial sincronizada con todos los estudiantes registrados en Cyber Sleuth.</p>
              </div>

              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">TABLA DE POSICIONES · TEMPORADA 2026</span>
                    <h2>Top Investigadores ({leaderboard.length})</h2>
                  </div>
                  <button type="button" className="small-button" onClick={fetchLeaderboard}>
                    Actualizar ↻
                  </button>
                </div>

                <div className="ranking-list">
                  {leaderboard.map((entry, idx) => {
                    const isMe = entry.id === profile.id
                    const entryIsPro = isMe ? isPro : entry.plan === 'pro'
                    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`
                    const entryInitials =
                      entry.username
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map(part => part[0]?.toUpperCase() ?? '')
                        .join('') || 'AG'

                    const rankBadge =
                      idx === 0
                        ? { label: '👑 THE GOAT · DIOS CIBERDETECTIVE', tier: 'tier-goat' }
                        : idx === 1
                        ? { label: '⚡ THE BEST PLAYER', tier: 'tier-best' }
                        : idx === 2
                        ? { label: '🔥 LEYENDA CYBER', tier: 'tier-legend' }
                        : idx <= 4
                        ? { label: '🛡️ ÉLITE COAR', tier: 'tier-elite' }
                        : idx <= 9
                        ? { label: '🕵️ DETECTIVE PRO', tier: 'tier-pro' }
                        : { label: '🔍 AGENTE ACTIVO', tier: 'tier-agent' }

                    return (
                      <div
                        key={entry.id}
                        className={`ranking-row ${isMe ? 'is-me' : ''} ${idx === 0 ? 'is-top1' : ''}`}
                      >
                        <div className="rank-pos">{medal}</div>

                        <div className={`rank-avatar ${idx < 3 ? `top-${idx + 1}` : ''}`}>
                          {entry.avatar_url ? (
                            <img
                              src={entry.avatar_url}
                              alt={entry.username}
                              className="rank-avatar-img"
                            />
                          ) : (
                            <span>{entryInitials}</span>
                          )}
                        </div>

                        <div className="rank-user">
                          <div className="rank-name-line">
                            <strong>{entry.username} {isMe ? '(Tú)' : ''}</strong>
                            <span className={`rank-title-badge ${rankBadge.tier}`}>
                              {rankBadge.label}
                            </span>
                            {entryIsPro && (
                              <span className="rank-title-badge tier-elite">⚡ PRO</span>
                            )}
                          </div>
                          <span>{entry.institution}</span>
                        </div>
                        <div className="rank-streak">🔥 {entry.streak_days}d</div>
                        <div className="rank-xp">✦ {entry.xp} XP</div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          )}

          {active === 'configuracion' && (
            <SettingsPanel
              profile={profile}
              userEmail={session.user.email ?? ''}
              onProfileUpdated={(updated) => {
                setProfile((prev) => (prev ? { ...prev, ...updated } : prev))
                void fetchLeaderboard()
              }}
              onNotify={(msg) => showToast(msg)}
            />
          )}

          {active === 'progreso' && (
            <>
              <div className="page-banner">
                <span className="eyebrow">EXPEDIENTE EN LA NUBE</span>
                <h1>Mi progreso</h1>
                <p>Tus logros, medallas y rachas se sincronizan automáticamente con tu cuenta.</p>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-icon">✦</span>
                  <span className="stat-label">Experiencia total</span>
                  <strong>{profile.xp} XP</strong>
                  <span className="stat-note">Nivel {level} activo</span>
                </div>
                <div className="stat-card">
                  <span className="stat-icon">🔥</span>
                  <span className="stat-label">Racha diaria</span>
                  <strong>{profile.streak_days} {profile.streak_days === 1 ? 'día' : 'días'}</strong>
                  <span className="stat-note">Meta hoy: {profile.daily_xp}/{dailyGoal} XP</span>
                </div>
                <div className="stat-card">
                  <span className="stat-icon">⚡</span>
                  <span className="stat-label">Radar Infinito</span>
                  <strong>{profile.radar_solved_total}</strong>
                  <span className="stat-note">Récord: {profile.radar_best_streak} seguidas</span>
                </div>
              </div>

              <div className="dashboard-grid">
                <div className="panel">
                  <span className="eyebrow">AVANCE EN ACADEMIA</span>
                  <h2>Módulos completados</h2>
                  <div className="big-progress">{percentage}%</div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${percentage}%` }} />
                  </div>
                  <p className="level-caption">{completedCount} de {totalLessons} lecciones superadas</p>
                </div>

                <div className="panel">
                  <span className="eyebrow">INSIGNIAS DESBLOQUEADAS</span>
                  <h2>Vitrina de logros</h2>
                  <div className="badges-grid">
                    <div className={`achievement ${completedCount >= 1 ? 'unlocked' : ''}`}>
                      <span>📘</span><strong>Primer paso</strong><small>1 lección superada</small>
                    </div>
                    <div className={`achievement ${profile.radar_solved_total >= 5 ? 'unlocked' : ''}`}>
                      <span>⚡</span><strong>Ojo de Halcón</strong><small>5 casos en Radar</small>
                    </div>
                    <div className={`achievement ${profile.radar_best_streak >= 5 ? 'unlocked' : ''}`}>
                      <span>🔥</span><strong>Imparable</strong><small>Racha de 5 en Radar</small>
                    </div>
                    <div className={`achievement ${profile.completed_missions.includes('phishing') ? 'unlocked' : ''}`}>
                      <span>🕵️</span><strong>Anti-Phishing</strong><small>Supera Lab 01</small>
                    </div>
                    <div className={`achievement ${profile.completed_missions.includes('passwords') ? 'unlocked' : ''}`}>
                      <span>🔑</span><strong>Criptógrafo</strong><small>Supera Lab 02</small>
                    </div>
                    <div className={`achievement ${profile.completed_missions.includes('privacy') ? 'unlocked' : ''}`}>
                      <span>🛡️</span><strong>Escudo Total</strong><small>Supera Lab 03</small>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* MODAL DE LECCIÓN INTERACTIVA */}
          {selectedModule && (
            <div className="modal-backdrop" onClick={() => setSelectedModule(null)}>
              <div className="lesson-modal" onClick={event => event.stopPropagation()}>
                <div className="modal-header">
                  <span className="eyebrow">
                    {selectedModule.category} · {isPro ? '🛡️ ∞ PRO' : '❤️'.repeat(profile.hearts)}
                  </span>
                  <button className="close-button" onClick={() => setSelectedModule(null)}>×</button>
                </div>

                <div className="lesson-list">
                  {selectedModule.lessons.map((lesson, index) => (
                    <button
                      type="button"
                      className={`lesson-item lesson-item-btn ${index === lessonIndex ? 'current' : ''}`}
                      key={lesson.title}
                      onClick={() => {
                        setLessonIndex(index)
                        setLessonStep('read')
                        setLessonChoice(null)
                        setLessonFeedback(null)
                      }}
                    >
                      <span className="lesson-index">
                        {profile.completed_lessons.includes(`${selectedModule.id}-${index}`) ? '✓' : String(index + 1).padStart(2, '0')}
                      </span>
                      <span>{lesson.title}</span>
                      {index === lessonIndex && <span className="lesson-current">ACTUAL</span>}
                    </button>
                  ))}
                </div>

                {lessonStep === 'read' ? (
                  <div className="lesson-content">
                    <Mascot mood="pensando" size={88} />
                    <span className="eyebrow">PASO 1 DE 2 · BRIEFING</span>
                    <h3>{selectedModule.lessons[lessonIndex].title}</h3>
                    <p>{selectedModule.lessons[lessonIndex].summary}</p>
                    <div className="lesson-example">
                      <strong>Caso real:</strong> {selectedModule.lessons[lessonIndex].example}
                    </div>
                    <div className="lesson-tip">
                      <strong>Regla de oro:</strong> {selectedModule.lessons[lessonIndex].tip}
                    </div>

                    <button
                      className="primary-button lesson-complete"
                      onClick={() => setLessonStep('challenge')}
                    >
                      Pasar al reto práctico →
                    </button>
                  </div>
                ) : (
                  <div className="lesson-content">
                    <span className="eyebrow">PASO 2 DE 2 · RETO DE VERIFICACIÓN</span>
                    <h3>{selectedModule.lessons[lessonIndex].challengeQuestion}</h3>

                    <div className="choice-list">
                      {selectedModule.lessons[lessonIndex].challengeOptions.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className={`choice ${lessonChoice === idx ? 'selected' : ''}`}
                          onClick={() => {
                            setLessonChoice(idx)
                            setLessonFeedback(null)
                          }}
                        >
                          <span>{String.fromCharCode(65 + idx)}</span>
                          {opt}
                        </button>
                      ))}
                    </div>

                    {lessonFeedback && (
                      <div className={`feedback-box ${lessonFeedback.ok ? '' : 'feedback-warning'}`}>
                        <Mascot mood={lessonFeedback.ok ? 'celebrando' : 'triste'} size={76} />
                        <div>
                          <h3>{lessonFeedback.ok ? '¡Reto superado!' : 'Intenta de nuevo'}</h3>
                          <p>{lessonFeedback.text}</p>
                        </div>
                      </div>
                    )}

                    {!lessonFeedback?.ok ? (
                      <div className="lesson-challenge-actions">
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => setLessonStep('read')}
                        >
                          ← Repasar teoría
                        </button>
                        <button
                          type="button"
                          className="primary-button"
                          disabled={lessonChoice === null}
                          onClick={checkLessonChallenge}
                        >
                          Comprobar respuesta ✓
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="primary-button lesson-complete"
                        onClick={advanceLesson}
                      >
                        {lessonIndex === selectedModule.lessons.length - 1
                          ? 'Completar módulo 🏆'
                          : 'Siguiente lección →'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MODAL DE RECARGA DE VIDAS */}
          {recoveryOpen && (
            <div className="modal-backdrop" onClick={() => setRecoveryOpen(false)}>
              <div className="lesson-modal profile-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                  <span className="eyebrow">SISTEMA DE DEFENSA · RECARGA</span>
                  <button className="close-button" onClick={() => setRecoveryOpen(false)}>×</button>
                </div>
                <Mascot mood="triste" size={92} />
                <h2>Recarga tus 3 vidas ❤️</h2>
                <p className="modal-subtitle">
                  Responde correctamente este reto rápido para restaurar tus escudos al 100%.
                </p>

                <h3 className="question-title">{recoveryQuestions[recoveryIndex].q}</h3>
                <div className="choice-list">
                  {recoveryQuestions[recoveryIndex].options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`choice ${recoveryChoice === idx ? 'selected' : ''}`}
                      onClick={() => setRecoveryChoice(idx)}
                    >
                      <span>{String.fromCharCode(65 + idx)}</span>
                      {opt}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="primary-button lesson-complete"
                  disabled={recoveryChoice === null}
                  onClick={submitRecovery}
                >
                  Restaurar vidas ❤️❤️❤️
                </button>
              </div>
            </div>
          )}

          <footer className="footer">
            <div className="footer-brand">CYBER SLEUTH <span>© 2026</span></div>
            <span>PLATAFORMA INTERACTIVA DE CIBERSEGURIDAD · {profile.institution}</span>
          </footer>
        </section>
      </main>

      {profile && (
        <>
          <button
            type="button"
            onClick={() => setDailyDuelOpen(true)}
            style={{
              position: 'fixed',
              bottom: 24,
              right: 24,
              zIndex: 900,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              background: 'rgba(15, 23, 42, 0.92)',
              backdropFilter: 'blur(12px)',
              color: '#f8fafc',
              border: '1px solid rgba(16, 185, 129, 0.45)',
              borderRadius: 12,
              padding: '12px 18px',
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: '0.02em',
              cursor: 'pointer',
              boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(16, 185, 129, 0.12)',
              transition: 'all 0.2s ease',
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#10b981',
                boxShadow: '0 0 8px #10b981',
              }}
            />
            <span>Arena: Reto Diario y PvP</span>
          </button>

          <DailyDuelModal
            isOpen={dailyDuelOpen}
            onClose={() => setDailyDuelOpen(false)}
            userId={profile.id}
            username={profile.username}
            initialDuel={incomingDuel}
            playSound={playSound}
            onRewardXp={(xpEarned) => {
              setProfile((prev) =>
                prev
                  ? {
                      ...prev,
                      xp: prev.xp + xpEarned,
                      daily_xp: prev.daily_xp + xpEarned,
                    }
                  : prev
              )
            }}
          />

          <FreemiumModal
            isOpen={freemiumOpen}
            onClose={() => setFreemiumOpen(false)}
            currentPlan={isPro ? 'pro' : 'free'}
            onActivatePro={async () => {
              await syncProfile({ plan: 'pro', hearts: 3 })
              playSound('levelup')
              showToast('⚡ ¡Licencia Cyber Sleuth PRO activada!')
            }}
          />

          <FoxCoach activePage={active} username={profile.username} />
        </>
      )}
    </div>
  )
}

export default App
