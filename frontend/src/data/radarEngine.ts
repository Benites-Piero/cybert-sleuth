// Motor del Radar infinito de Cyber Sleuth.
// Genera casos nuevos combinando plantillas (marca + gancho + tipo de enlace + dificultad).
// - 50 % seguros y 50 % amenazas, sin más de 2 seguidos del mismo tipo.
// - No repite los últimos casos y se enfoca en los temas donde el jugador falla más.
// - Todos los dominios y teléfonos son ficticios (.test, .example, .invalid).
//
// Uso en App.tsx:
//   const radarEngine = createRadarEngine()                    // fuera del componente
//   const caso = radarEngine.next(difficultyFor(racha, nivel)) // pedir un caso
//   radarEngine.report(caso, acerto)                           // avisar el resultado

export type Difficulty = 1 | 2 | 3

export type RadarCase = {
  id: string
  family: string // tema del caso; sirve para estadísticas y para reforzar lo que falla
  category: string
  source: string
  message: string
  isSafe: boolean
  explanation: string
  difficulty: Difficulty
}

type Rng = () => number
type Built = Pick<RadarCase, 'category' | 'source' | 'message' | 'explanation'> & { key: string }
type Family = { id: string; safe: boolean; min: Difficulty; build: (level: Difficulty, rng: Rng) => Built }

// ---------- Utilidades ----------
const pick = <T>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)]
const int = (min: number, max: number, rng: Rng) => min + Math.floor(rng() * (max - min + 1))
const soles = (n: number) => `S/ ${Number.isInteger(n) ? n : n.toFixed(2)}`
const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
const smsNumber = (rng: Rng) => `+51 900-000-${int(100, 999, rng)}`
const sixDigits = (rng: Rng) => String(int(100000, 999999, rng))

const swapLetters = (s: string, rng: Rng) => {
  const i = int(1, s.length - 2, rng)
  const out = s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2)
  return out === s ? `${s}${s[s.length - 1]}` : out
}

const BANKS = ['BCP', 'BBVA', 'Interbank', 'Scotiabank'] as const
const WALLETS = ['Yape', 'Plin'] as const
const TLDS = ['.test', '.example', '.invalid'] as const

// ---------- Enlaces falsos (la dificultad cambia qué tan disimulados son) ----------
type Link = { url: string; host: string; tell: string }

function fakeLink(brand: string, level: Difficulty, rng: Rng): Link {
  const b = slug(brand)
  const tld = pick(TLDS, rng)
  if (level === 1) {
    if (rng() < 0.4) {
      const code = Math.floor(rng() * 36 ** 6).toString(36).padStart(6, 'x')
      return {
        url: `http://bit.ly/${code}`,
        host: 'bit.ly',
        tell: 'El enlace acortado esconde el destino real y ni siquiera usa https.',
      }
    }
    const host = `${b}-${pick(['seguridad', 'verifica', 'alerta', 'soporte'], rng)}-${pick(['urgente', 'oficial', 'online'], rng)}${tld}`
    return {
      url: `http://${host}/login`,
      host,
      tell: `El dominio real es «${host}»: un nombre largo con guiones que no es el de ${brand}.`,
    }
  }
  if (level === 2) {
    const host = `${b}.com.pe.${pick(['acceso', 'portal', 'clientes'], rng)}-seguro${tld}`
    return {
      url: `https://${host}/inicio`,
      host,
      tell: `Empieza como «${b}.com.pe», pero el dominio real es lo que queda justo antes de la primera barra, leído de derecha a izquierda: aquí termina en «${tld}».`,
    }
  }
  const swapped = swapLetters(b, rng)
  const host = `www.${swapped}${tld}`
  return {
    url: `https://${host}/portal`,
    host,
    tell: `Escribe «${swapped}» en lugar de «${b}»: dos letras intercambiadas que casi nadie nota.`,
  }
}

// ---------- AMENAZAS ----------
const THREATS: Family[] = [
  {
    id: 'paquete', safe: false, min: 1,
    build: (level, rng) => {
      const courier = pick(['Olva Courier', 'Shalom', 'Serpost', 'DHL Perú'], rng)
      const link = fakeLink(courier, level, rng)
      const code = `${pick(['OL', 'SH', 'SP'], rng)}${int(100000, 999999, rng)}`
      const message =
        level === 1
          ? `${courier}: Tu paquete ${code} está retenido. Paga ${soles(pick([3.5, 4.5, 6, 8.9], rng))} aquí: ${link.url}`
          : level === 2
            ? `${courier}: Intentamos entregar tu pedido ${code} y no había nadie. Reprograma la entrega en ${link.url}`
            : `${courier}: Tu pedido ${code} tiene la dirección incompleta. Confirma tus datos antes de que lo devolvamos: ${link.url}`
      return {
        key: `${courier}|${level}`,
        category: 'MENSAJE SMS',
        source: smsNumber(rng),
        message,
        explanation: `Smishing de paquetería. ${link.tell} Para revisar un envío, entra tú mismo a la web oficial de ${courier} con tu código de seguimiento.`,
      }
    },
  },
  {
    id: 'banco', safe: false, min: 1,
    build: (level, rng) => {
      const bank = pick(BANKS, rng)
      const link = fakeLink(bank, level, rng)
      const message =
        level === 1
          ? `${bank}: Detectamos un acceso inusual. Tu cuenta se bloqueará en ${int(10, 45, rng)} minutos. Verifica ahora: ${link.url}`
          : level === 2
            ? `${bank} Alerta: se intentó una compra de ${soles(pick([189, 450, 899, 1250], rng))} en ${pick(['Temu', 'AliExpress', 'una tienda en línea'], rng)}. Si no fuiste tú, anúlala aquí: ${link.url}`
            : `Notificación de ${bank}: actualiza tu token digital antes del ${int(2, 28, rng)} de ${pick(['diciembre', 'enero', 'febrero'], rng)} para seguir usando tu app. Ingresa desde ${link.url}`
      return {
        key: `${bank}|${level}`,
        category: level === 1 ? 'MENSAJE SMS' : 'CORREO ELECTRÓNICO',
        source: level === 1 ? smsNumber(rng) : `alertas@${link.host}`,
        message,
        explanation: `Suplantación bancaria. ${link.tell} Un banco no te pide anular operaciones ni actualizar el token desde un enlace: abre tú mismo la app oficial.`,
      }
    },
  },
  {
    id: 'premio', safe: false, min: 1,
    build: (level, rng) => {
      const brand = pick(['Yape', 'Plin', 'Claro', 'Movistar', 'Mercado Libre'], rng)
      const link = fakeLink(brand, level, rng)
      const amount = soles(pick([500, 1000, 2500, 5000], rng))
      const message =
        level === 1
          ? `¡Felicidades! Ganaste ${amount} en el sorteo de ${brand}. Reclama tu premio hoy mismo en ${link.url}`
          : level === 2
            ? `Responde 3 preguntas sobre ${brand} y recibe ${amount} de regalo: ${link.url}`
            : `${brand}: tienes un reembolso pendiente de ${soles(pick([38, 64, 120], rng))}. Ingresa tus datos para recibirlo: ${link.url}`
      return {
        key: `${brand}|${level}`,
        category: 'PREMIOS Y SORTEOS',
        source: smsNumber(rng),
        message,
        explanation: `Nadie regala dinero por sorteos en los que no participaste: el premio es el anzuelo para robar tus datos. ${link.tell}`,
      }
    },
  },
  {
    id: 'sunat', safe: false, min: 2,
    build: (level, rng) => {
      const link = fakeLink('SUNAT', level, rng)
      return {
        key: `sunat|${level}`,
        category: 'CORREO ELECTRÓNICO',
        source: `notificaciones@${link.host}`,
        message: `Notificación electrónica pendiente: tienes una resolución por ${soles(pick([320, 780, 1450], rng))}. Ingresa con tu clave SOL en ${link.url} para evitar embargos.`,
        explanation: `Suplantación de una entidad pública con amenaza de sanción. ${link.tell} Las notificaciones se revisan entrando tú mismo a la web oficial, no desde un enlace recibido.`,
      }
    },
  },
  {
    id: 'social', safe: false, min: 1,
    build: (level, rng) => {
      const net = pick(['Instagram', 'TikTok', 'Facebook'], rng)
      const link = fakeLink(net, level, rng)
      const hook = pick(
        [
          `detectamos derechos de autor en tu video. Apela aquí o borramos tu cuenta en ${int(6, 48, rng)} horas`,
          `tu cuenta califica para la insignia de verificación. Confirma tu usuario y contraseña aquí`,
          `varias personas reportaron tu perfil. Evita la suspensión verificándote en`,
        ],
        rng,
      )
      return {
        key: `${net}|${hook.slice(0, 18)}`,
        category: 'REDES SOCIALES',
        source: level === 1 ? 'Mensaje directo de cuenta recién creada' : `Cuenta «${slug(net)}_soporte_oficial» (sin verificar)`,
        message: `¡Hola! Soy del soporte de ${net}: ${hook} ${link.url}`,
        explanation: `El soporte real no te escribe por mensaje directo ni te pide la contraseña. ${link.tell}`,
      }
    },
  },
  {
    id: 'familiar', safe: false, min: 1,
    build: (level, rng) => {
      const rel = pick(['tu mamá', 'tu tío', 'tu primo', 'tu mejor amigo'], rng)
      const voice = level >= 2 && rng() < 0.5
      return {
        key: `${rel}|${voice}`,
        category: voice ? 'AUDIO / IA' : 'MENSAJE DE WHATSAPP',
        source: 'Número desconocido por WhatsApp',
        message: voice
          ? `Nota de voz con la voz de ${rel}: «Perdí mi celular, deposita ${soles(pick([200, 350, 600], rng))} a esta cuenta nueva y no le digas a nadie».`
          : `Hola, soy ${rel}, cambié de número. Necesito ${soles(pick([150, 300, 500], rng))} urgente para un trámite y te los devuelvo hoy. No le cuentes a nadie.`,
        explanation: voice
          ? 'Posible clonación de voz con IA: bastan unos segundos de audio público. Llama al número que ya tienes guardado, o usen una palabra clave familiar.'
          : 'Suplantación de un familiar: urgencia, dinero y pedido de secreto. Confirma llamando al número que ya tienes guardado.',
      }
    },
  },
  {
    id: 'codigo', safe: false, min: 1,
    build: (_level, rng) => {
      const who = pick(['un amigo', 'una compañera de clase', 'tu primo'], rng)
      return {
        key: who,
        category: 'MENSAJE DE WHATSAPP',
        source: `Contacto guardado (${who}), posiblemente hackeado`,
        message: `Hola, te envié por error un código de 6 dígitos por SMS. ¿Me lo reenvías? Es urgente.`,
        explanation: 'Ese código es la llave de TU cuenta: así roban WhatsApp. Aunque el contacto sea real, su cuenta puede estar hackeada; confirma por llamada y nunca compartas códigos.',
      }
    },
  },
  {
    id: 'venta', safe: false, min: 1,
    build: (_level, rng) => {
      const wallet = pick(WALLETS, rng)
      return {
        key: wallet,
        category: 'MARKETPLACE',
        source: 'Chat de Marketplace · comprador nuevo',
        message: `Comprador: «Me interesa, ya te pago por ${wallet}. Solo dime el código de 6 dígitos que te llegó para confirmar el pago».`,
        explanation: 'Para RECIBIR dinero nunca hace falta dar un código. Los códigos sirven para entrar a tu cuenta o autorizar pagos desde ella.',
      }
    },
  },
  {
    id: 'captura', safe: false, min: 2,
    build: (_level, rng) => {
      const wallet = pick(WALLETS, rng)
      return {
        key: wallet,
        category: 'PAGOS DIGITALES',
        source: 'Cliente en el chat de tu venta',
        message: `Te envían una captura de pantalla de un ${wallet} de ${soles(pick([40, 90, 150], rng))} y piden que entregues el producto ya, porque «el dinero está por llegar».`,
        explanation: `Las capturas se falsifican. Entrega solo cuando veas el movimiento dentro de tu propia app de ${wallet}.`,
      }
    },
  },
  {
    id: 'adjunto', safe: false, min: 1,
    build: (level, rng) => {
      const name = pick(['factura_pendiente', 'boleta_de_pago', 'cv_actualizado', 'notas_finales'], rng)
      if (level === 3) {
        return {
          key: `zip|${name}`,
          category: 'ARCHIVO ADJUNTO',
          source: 'Correo de tu «profesor» (cuenta externa)',
          message: `«Adjunto las notas. Abre ${name}.zip e ingresa la contraseña 1234».`,
          explanation: 'Un ZIP con contraseña impide que el antivirus lo revise. Un docente real usa la plataforma del colegio, no cuentas externas.',
        }
      }
      const ext = pick(['.pdf.exe', '.docx.scr', '.jpg.apk', '.xlsx.js'], rng)
      return {
        key: `${name}|${ext}`,
        category: 'ARCHIVO ADJUNTO',
        source: `${name}${ext}`,
        message: level === 1 ? 'Un remitente desconocido te envía un comprobante listo para ejecutar.' : 'Un amigo (con la cuenta hackeada) te comparte «un archivo que tienes que ver» sin explicar de qué trata.',
        explanation: `La doble extensión (${ext}) es un programa disfrazado de documento. Revisa siempre la extensión real antes de abrir.`,
      }
    },
  },
  {
    id: 'permisos', safe: false, min: 1,
    build: (_level, rng) => {
      const [app, perm] = pick(
        [
          ['Linterna LED Gratis', 'leer tus SMS, contactos y ubicación en segundo plano'],
          ['Calculadora Pro', 'grabar audio y acceder a tu cámara'],
          ['Fondos de pantalla HD', 'leer tus mensajes y llamadas'],
          ['Editor de fotos Fácil', 'ver tu registro de llamadas y contactos'],
          ['Puzzle Aventura', 'instalar otras aplicaciones sin avisarte'],
        ] as const,
        rng,
      )
      return {
        key: app,
        category: 'PERMISOS DE APP',
        source: `App «${app}»`,
        message: `Esta aplicación solicita permiso para ${perm}.`,
        explanation: 'El permiso no tiene relación con lo que hace la app. Aplica el principio de mínimo privilegio: niega o desinstala.',
      }
    },
  },
  {
    id: 'wifi', safe: false, min: 1,
    build: (level, rng) => {
      if (level === 3) {
        return {
          key: 'gemela',
          category: 'CONEXIÓN WI-FI',
          source: 'Dos redes «COAR_Estudiantes» en la lista',
          message: 'Junto a la red oficial (con contraseña) aparece otra con el mismo nombre, abierta y sin contraseña.',
          explanation: 'Red gemela: un atacante copia el nombre de la red real para interceptar tu tráfico. Conéctate solo a la que protege el colegio.',
        }
      }
      const prov = pick(['Google', 'Facebook', 'Microsoft'], rng)
      return {
        key: prov,
        category: 'CONEXIÓN WI-FI',
        source: `Red «${pick(['WiFi_Gratis_Aeropuerto_VIP', 'Internet_Gratis_Terminal', 'Cafe_Central_FREE'], rng)}»`,
        message: `Red abierta sin contraseña que te pide iniciar sesión con tu cuenta de ${prov} para darte internet.`,
        explanation: 'Portal falso diseñado para robar credenciales. En redes públicas usa tus datos móviles para cuentas importantes.',
      }
    },
  },
  {
    id: 'soporte', safe: false, min: 1,
    build: (_level, rng) => ({
      key: 'popup',
      category: 'VENTANA EMERGENTE',
      source: 'Ventana emergente en el navegador',
      message: `¡Tu equipo tiene ${int(5, 19, rng)} virus! No apagues. Llama ahora al soporte técnico de Microsoft: +1 800-000-${int(1000, 9999, rng)}.`,
      explanation: 'Los avisos del navegador no detectan virus. Es una estafa de falso soporte técnico: cierra la pestaña y no llames.',
    }),
  },
  {
    id: 'inversion', safe: false, min: 1,
    build: (_level, rng) => {
      const amount = pick([100, 200, 500], rng)
      return {
        key: String(amount),
        category: 'INVERSIONES',
        source: 'Grupo de Telegram «Cripto Perú VIP»',
        message: `Invierte ${soles(amount)} y recibe ${soles(amount * 3)} en 24 horas. Cupos limitados, solo hoy.`,
        explanation: 'Ganancias rápidas y garantizadas, presión de tiempo y cupos limitados: es el patrón típico de las estafas piramidales.',
      }
    },
  },
  {
    id: 'qr', safe: false, min: 2,
    build: (_level, rng) => ({
      key: 'qr',
      category: 'CÓDIGO QR',
      source: pick(['Mesa de un restaurante', 'Poste del paradero', 'Puerta de una tienda'], rng),
      message: `Un QR que dice «Escanea y paga ${soles(pick([10, 15, 25], rng))}» parece una calcomanía pegada encima del QR original.`,
      explanation: 'Quishing: pegan un QR falso sobre el real. Antes de pagar, revisa que no esté pegado encima y verifica el nombre del comercio en tu app.',
    }),
  },
  {
    id: 'mod', safe: false, min: 1,
    build: (_level, rng) => ({
      key: 'mod',
      category: 'VIDEOJUEGOS',
      source: 'Chat público de partida',
      message: `Descarga este ${pick(['mod', 'hack', 'generador de skins', 'crack'], rng)} gratis y desactiva el antivirus porque lo detecta por error.`,
      explanation: 'Pedir que desactives el antivirus es señal directa de malware.',
    }),
  },
  {
    id: 'beca', safe: false, min: 2,
    build: (level, rng) => {
      const link = fakeLink('Becas', level, rng)
      return {
        key: `beca|${level}`,
        category: 'CORREO ELECTRÓNICO',
        source: `convocatoria@${link.host}`,
        message: `Fuiste preseleccionado para una ${pick(['beca internacional de ciencias', 'beca de intercambio en el extranjero', 'beca de tecnología'], rng)}. Confirma tus datos y la clave de tu correo en ${link.url} antes de perder tu cupo.`,
        explanation: `Ninguna convocatoria real pide la clave de tu correo. ${link.tell}`,
      }
    },
  },
]

// ---------- SEGUROS (algunos parecen sospechosos, pero no lo son) ----------
const SAFES: Family[] = [
  {
    id: 'recordatorio', safe: true, min: 1,
    build: (_level, rng) => ({
      key: pick(['a', 'b', 'c'], rng),
      category: 'NOTIFICACIÓN INTERNA',
      source: 'Plataforma académica oficial (sesión iniciada por ti)',
      message: `Recordatorio: la entrega de ${pick(['Ciencias', 'Matemática', 'Comunicación', 'Inglés', 'Física', 'Programación'], rng)} vence el ${pick(['jueves', 'viernes', 'lunes'], rng)} a las ${pick(['8:00', '18:00', '23:59'], rng)}.`,
      explanation: 'Aviso informativo dentro de tu sesión oficial, sin enlaces externos ni pedido de claves.',
    }),
  },
  {
    id: 'codigo_pedido', safe: true, min: 2,
    build: (_level, rng) => {
      const service = pick(['Google', 'Instagram', 'tu banco', 'Yape'], rng)
      return {
        key: service,
        category: 'MENSAJE SMS',
        source: `SMS de ${service} · llegó justo después de que intentaste iniciar sesión`,
        message: `Tu código de verificación es ${sixDigits(rng)}. No lo compartas con nadie.`,
        explanation: 'Es un código que tú mismo pediste y que no te pide reenviarlo ni abrir enlaces. Lo peligroso sería que alguien te lo pidiera a ti.',
      }
    },
  },
  {
    id: 'banco_sin_enlace', safe: true, min: 2,
    build: (_level, rng) => {
      const bank = pick(BANKS, rng)
      return {
        key: bank,
        category: 'MENSAJE SMS',
        source: `SMS del banco · sin enlaces`,
        message: `${bank}: se realizó una compra de ${soles(pick([35, 89, 120], rng))} con tu tarjeta. Si no la reconoces, abre tu app oficial o llama al número impreso en tu tarjeta.`,
        explanation: 'Informa sin apurarte y te manda a canales oficiales que tú ya conoces, sin enlaces para «anular».',
      }
    },
  },
  {
    id: 'actualizacion', safe: true, min: 1,
    build: (_level, rng) => {
      const os = pick(['Android', 'iOS', 'Windows'], rng)
      const message = pick(
        [
          'Hay una actualización de seguridad disponible en Ajustes del sistema para corregir vulnerabilidades críticas.',
          'Tu navegador se actualizó solo a la última versión. Reinícialo para aplicar los cambios.',
          'Tu teléfono te recuerda instalar la actualización esta noche mientras carga, desde Ajustes.',
        ],
        rng,
      )
      return {
        key: `${os}|${message.slice(0, 12)}`,
        category: 'BUENAS PRÁCTICAS',
        source: `Actualización de ${os}`,
        message,
        explanation: 'Instalar parches desde los Ajustes oficiales protege tu dispositivo. Lo sospechoso sería que te llegue por un enlace.',
      }
    },
  },
  {
    id: 'gestor', safe: true, min: 1,
    build: (_level, rng) => {
      const [fake, real] = pick(
        [
          ['g00gle.com', 'google.com'],
          ['faceb00k.com', 'facebook.com'],
          ['instagrarn.com', 'instagram.com'],
        ] as const,
        rng,
      )
      return {
        key: real,
        category: 'GESTOR DE CLAVES',
        source: 'Autocompletado del navegador',
        message: `Tu navegador no autocompleta la contraseña porque la dirección es «${fake}» y no «${real}».`,
        explanation: 'El gestor te está protegiendo: detectó que el dominio no coincide con el verdadero. Confía en esa alerta.',
      }
    },
  },
  {
    id: 'cuenta_confirma', safe: true, min: 1,
    build: (_level, rng) => {
      const [source, message] = pick(
        [
          ['Google Security (accounts.google.com)', 'Activaste la verificación en dos pasos en este dispositivo hace un minuto.'],
          ['Microsoft (account.microsoft.com)', 'Iniciaste sesión desde este dispositivo hace un minuto. Si fuiste tú, no tienes que hacer nada.'],
          ['Google Security (accounts.google.com)', 'Cambiaste tu foto de perfil hace un momento.'],
          ['Microsoft (account.microsoft.com)', 'Agregaste este teléfono como método de verificación hace un minuto.'],
        ] as const,
        rng,
      )
      return {
        key: message.slice(0, 14),
        category: 'SEGURIDAD DE CUENTA',
        source,
        message,
        explanation: 'Dominio oficial y confirma una acción que tú acabas de hacer, sin pedirte nada más.',
      }
    },
  },
  {
    id: 'pedido', safe: true, min: 1,
    build: (_level, rng) => {
      const store = pick(['Mercado Libre', 'Falabella', 'Ripley'], rng)
      const message = pick(
        [
          'Tu compra llegó. Cuando la recibas, califica al vendedor desde la sección «Compras» de la app.',
          'Tu pedido salió a reparto. Puedes seguirlo desde «Mis pedidos» en la app.',
          'Tu pedido fue entregado. Si hay algún problema, abre «Ayuda» dentro de la app.',
        ],
        rng,
      )
      return {
        key: `${store}|${message.slice(0, 12)}`,
        category: 'COMPRAS EN LÍNEA',
        source: `Notificación dentro de la app de ${store}`,
        message,
        explanation: 'Está dentro de la app oficial, sin enlaces externos y sin pedirte datos ni pagos.',
      }
    },
  },
  {
    id: 'reset', safe: true, min: 3,
    build: (_level, rng) => ({
      key: pick(['google', 'instagram'], rng),
      category: 'CORREO ELECTRÓNICO',
      source: 'Correo del servicio · llegó justo después de pulsar «Olvidé mi contraseña»',
      message: 'Pediste restablecer tu contraseña. Si fuiste tú, usa el enlace de este correo (vence en 30 minutos). Si no, ignóralo.',
      explanation: 'Lo pediste tú hace un instante y no te apura ni te amenaza. Si no hubieras pedido el cambio, sería sospechoso.',
    }),
  },
  {
    id: 'permiso_ok', safe: true, min: 1,
    build: (_level, rng) => {
      const [app, perm] = pick(
        [
          ['Mapas', 'tu ubicación mientras la app está abierta'],
          ['Cámara', 'acceso a la cámara para tomar fotos'],
          ['Notas de voz', 'el micrófono mientras grabas'],
        ] as const,
        rng,
      )
      return {
        key: app,
        category: 'PERMISOS DE APP',
        source: `App «${app}»`,
        message: `Esta aplicación solicita permiso para usar ${perm}.`,
        explanation: 'El permiso coincide con lo que hace la app y solo se usa cuando lo necesita.',
      }
    },
  },
  {
    id: 'wifi_ok', safe: true, min: 1,
    build: () => ({
      key: 'coar',
      category: 'CONEXIÓN WI-FI',
      source: 'Red «COAR_Estudiantes»',
      message: 'Red protegida con contraseña (WPA2) que te entregó el colegio. No te pide iniciar sesión con redes sociales.',
      explanation: 'Es la red oficial, con contraseña entregada por la institución y sin portales raros.',
    }),
  },
  {
    id: 'archivo_aula', safe: true, min: 1,
    build: (_level, rng) => ({
      key: pick(['a', 'b', 'c'], rng),
      category: 'ARCHIVO ADJUNTO',
      source: 'Aula virtual del colegio (entraste tú)',
      message: `Tu docente comparte «${pick(['guia-laboratorio', 'resumen-unidad', 'rubrica-proyecto'], rng)}.pdf» dentro de la plataforma del colegio.`,
      explanation: 'Llegó por el canal oficial, con extensión real (.pdf) y lo abriste tú entrando a la plataforma.',
    }),
  },
  {
    id: 'url_escrita', safe: true, min: 1,
    build: (_level, rng) => {
      const domain = pick(['sunat.gob.pe', 'gob.pe', 'mercadolibre.com.pe', 'yape.com.pe'], rng)
      return {
        key: domain,
        category: 'NAVEGACIÓN',
        source: 'Barra de direcciones',
        message: `Escribiste tú mismo «${domain}» y aparece el candado con el dominio exacto.`,
        explanation: 'Escribir la dirección tú mismo es la forma más segura de entrar. El candado indica conexión cifrada.',
      }
    },
  },
  {
    id: 'aviso_colegio', safe: true, min: 3,
    build: () => ({
      key: 'aviso',
      category: 'MENSAJE INTERNO',
      source: 'Plataforma del colegio (sesión iniciada por ti)',
      message: 'Aviso: «Nunca te pediremos tu contraseña por mensajes. Para cambiarla usa Configuración > Seguridad dentro de la plataforma».',
      explanation: 'Refuerza una buena práctica, no trae enlaces y te manda a una sección que tú abres solo.',
    }),
  },
  {
    id: 'pago_en_app', safe: true, min: 1,
    build: (_level, rng) => {
      const wallet = pick(WALLETS, rng)
      return {
        key: wallet,
        category: 'PAGOS DIGITALES',
        source: `Tu propia app de ${wallet}`,
        message: `Ves el movimiento de ${soles(pick([40, 90, 150], rng))} recibido dentro de tu app, con el nombre y el monto correctos.`,
        explanation: 'El dinero aparece en tu app oficial. Esa es la única prueba de pago confiable, no una captura.',
      }
    },
  },
]

// ---------- Motor ----------
export type RadarEngine = {
  next: (level: Difficulty) => RadarCase
  report: (played: RadarCase, correct: boolean) => void
}

export function createRadarEngine(options: { memory?: number; rng?: Rng } = {}): RadarEngine {
  const memory = options.memory ?? 14
  const rng = options.rng ?? Math.random
  const recent: string[] = []
  const recentMessages: string[] = []
  const mistakes = new Map<string, number>()
  let run = 0 // >0: seguros seguidos, <0: amenazas seguidas

  const recentFamilies: string[] = [] // enfriamiento: evita repetir el mismo tema en los últimos casos

  const weightedPick = (families: Family[], level: Difficulty): Family => {
    const weights = families.map(
      f => (1 + Math.min(3, mistakes.get(f.id) ?? 0)) * (f.min === level ? 2 : 1),
    )
    let roll = rng() * weights.reduce((a, b) => a + b, 0)
    for (let i = 0; i < families.length; i++) {
      roll -= weights[i]
      if (roll <= 0) return families[i]
    }
    return families[families.length - 1]
  }

  return {
    next(level) {
      const wantSafe = run >= 2 ? false : run <= -2 ? true : rng() < 0.5
      run = wantSafe ? (run > 0 ? run + 1 : 1) : run < 0 ? run - 1 : -1

      const allowed = (wantSafe ? SAFES : THREATS).filter(f => f.min <= level)
      const fresh = allowed.filter(f => !recentFamilies.includes(f.id))
      let family = weightedPick(fresh.length > 0 ? fresh : allowed, level)
      let built = family.build(level, rng)
      for (let attempt = 0; attempt < 10; attempt++) {
        const repeated =
          recentMessages.includes(built.message) || recent.includes(`${family.id}:${built.key}`)
        if (!repeated) break
        // si este tema ya no tiene variantes nuevas, cambia de tema
        if (attempt % 2 === 1) family = weightedPick(fresh.length > 0 ? fresh : allowed, level)
        built = family.build(level, rng)
      }

      recentFamilies.push(family.id)
      if (recentFamilies.length > 8) recentFamilies.shift()
      const id = `${family.id}:${built.key}`
      recent.push(id)
      if (recent.length > memory) recent.shift()
      recentMessages.push(built.message)
      if (recentMessages.length > memory) recentMessages.shift()

      const { key: _key, ...content } = built
      return { id, family: family.id, isSafe: wantSafe, difficulty: level, ...content }
    },
    report(played, correct) {
      const current = mistakes.get(played.family) ?? 0
      if (!correct) mistakes.set(played.family, Math.min(5, current + 1))
      else if (current > 0) mistakes.set(played.family, current - 1)
    },
  }
}

// Dificultad según tu racha dentro del Radar y tu nivel de jugador.
export function difficultyFor(streak: number, playerLevel: number): Difficulty {
  const base = playerLevel >= 8 ? 2 : 1
  const bump = streak >= 8 ? 2 : streak >= 4 ? 1 : 0
  return Math.min(3, base + bump) as Difficulty
}
// ---------- Semilla determinista para Reto del Día y Duelos PvP ----------
export function createSeededRng(seed: string): Rng {
  let h = 2166136261 >>> 0
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h += 0x6d2b79f5
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function generateSeededDeck(seed: string, count = 10): RadarCase[] {
  const engine = createRadarEngine({ memory: count + 4, rng: createSeededRng(seed) })
  const deck: RadarCase[] = []
  for (let i = 0; i < count; i++) {
    const level: Difficulty = i < 3 ? 1 : i < 7 ? 2 : 3
    deck.push(engine.next(level))
  }
  return deck
}

export function getTodaySeed(): string {
  // Fecha local YYYY-MM-DD para que todos jueguen el mismo reto del día
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `DAILY-${y}-${m}-${d}`
}

export function createDuelSeed(): string {
  return `DUEL-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
}