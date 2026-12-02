export type LabScenario = {
  id: string
  badge: string
  difficulty: 'Básico' | 'Intermedio' | 'Avanzado' | 'Experto'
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

export const LAB_SCENARIOS: LabScenario[] = [
  {
    id: 'phishing',
    badge: 'LABORATORIO 01 · INGENIERÍA SOCIAL',
    difficulty: 'Básico',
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
    difficulty: 'Básico',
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
    proOnly: false,
  },
  {
    id: 'privacy',
    badge: 'LABORATORIO 03 · PRIVACIDAD DIGITAL',
    difficulty: 'Intermedio',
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
    xpReward: 120,
    proOnly: false,
  },
  {
    id: 'quishing',
    badge: 'LABORATORIO 04 · QUISHING (QR MALICIOSO)',
    difficulty: 'Intermedio',
    title: 'Operación: código QR alterado',
    intro: 'Encuentras una pegatina con un código QR sobre un afiche oficial de inscripción a un concurso nacional.',
    windowTitle: '📷 Escáner de vista previa URL',
    windowTag: 'INSPECCIÓN DE REDIRECCIÓN',
    senderOrContext: 'ORIGEN FÍSICO: Pegatina adhesiva superpuesta en el mural',
    subjectOrTarget: 'DESTINO DECODIFICADO: https://bit-redir.test/coar-registro',
    bodyTitle: 'Cadena de redirección HTTP detectada antes de abrir',
    bodyLines: [
      'Salto 1: https://bit-redir.test/coar-registro (302 Found)',
      'Salto 2: https://concurso-minedu-login.auth-portal.test/oauth',
      'La página solicita iniciar sesión con tu cuenta institucional para "validar asistencia".',
    ],
    highlightBox: 'Dominio raíz final: auth-portal.test (Subdominio engañoso: concurso-minedu-login)',
    question: '¿Cuál es el análisis técnico más preciso de este QR?',
    options: [
      'Es seguro porque la URL contiene las palabras "concurso-minedu-login" y usa HTTPS.',
      'Es un ataque de Quishing: la pegatina redirige a un subdominio falso en "auth-portal.test" para robar credenciales.',
      'Es seguro mientras no descargues ningún archivo PDF desde la página.',
    ],
    correctIndex: 1,
    successFeedback:
      '¡Exacto! El candado HTTPS solo cifra la conexión, pero el dominio real sigue siendo "auth-portal.test".',
    failureFeedback:
      'Error crítico: los atacantes usan subdominios con nombres oficiales y certificados HTTPS gratuitos para engañar.',
    objectiveTitle: 'Neutralizar ataques Quishing',
    objectiveText: 'Analiza el dominio raíz real detrás de acortadores y códigos QR.',
    tips: [
      'Desconfía de stickers pegados encima de afiches impresos.',
      'Lee el dominio justo antes de la primera barra (/).',
      'HTTPS no significa que el sitio sea legítimo.',
    ],
    xpReward: 140,
    proOnly: false,
  },
  {
    id: 'oauth-consent',
    badge: 'LABORATORIO 05 · SECUESTRO DE TOKENS OAUTH',
    difficulty: 'Avanzado',
    title: 'Operación: permiso OAuth abusivo',
    intro: 'Una herramienta gratuita para "convertir tareas a PDF con IA" pide vincularse con tu correo institucional.',
    windowTitle: '🔐 Pantalla de consentimiento de permisos',
    windowTag: 'AUDITORÍA DE SCOPES API',
    senderOrContext: 'APLICACIÓN: FastPDF-StudentHelper (Desarrollador no verificado)',
    subjectOrTarget: 'PERMISOS SOLICITADOS A TU CUENTA:',
    bodyTitle: 'FastPDF-StudentHelper desea acceder a tu cuenta:',
    bodyLines: [
      '• Ver tu dirección de correo y foto de perfil básica.',
      '• Leer, redactar, enviar y eliminar permanentemente todos tus correos (mail.full_access).',
      '• Administrar y compartir todos los archivos de tu nube (drive.readwrite.all).',
    ],
    highlightBox: 'Alerta: Solicita acceso total sin requerir tu contraseña (Token OAuth persistente)',
    question: '¿Por qué este ataque es más peligroso que un robo de contraseña tradicional?',
    options: [
      'Porque el token OAuth sigue funcionando aunque cambies tu contraseña, hasta que revoques el acceso.',
      'Porque instala automáticamente un virus en la tarjeta madre de la laptop.',
      'No es peligroso porque nunca te pidió escribir tu contraseña.',
    ],
    correctIndex: 0,
    successFeedback:
      '¡Nivel experto! Un token OAuth autorizado sobrevive al cambio de contraseña y ni siquiera pide 2FA cada vez.',
    failureFeedback:
      'Cuidado: autorizar apps de terceros con permisos totales otorga acceso continuo sin necesidad de tu clave.',
    objectiveTitle: 'Auditar permisos OAuth',
    objectiveText: 'Evalúa el principio de mínimo privilegio en aplicaciones conectadas.',
    tips: [
      'Un conversor PDF jamás necesita leer o borrar tus correos.',
      'Revisa periódicamente "Aplicaciones conectadas" en tu cuenta.',
      'Cambiar la clave no siempre revoca tokens OAuth activos.',
    ],
    xpReward: 160,
    proOnly: false,
  },
  {
    id: 'evil-twin',
    badge: 'LABORATORIO 06 · REDES INALÁMBRICAS',
    difficulty: 'Avanzado',
    title: 'Operación: Wi-Fi Gemelo Malvado',
    intro: 'En una biblioteca pública aparecen dos redes Wi-Fi con nombres casi idénticos. Tu laptop muestra una alerta.',
    windowTitle: '📡 Monitor de interfaz de red Wi-Fi',
    windowTag: 'ANÁLISIS DE CAPA DE ENLACE',
    senderOrContext: 'RED A: "Biblioteca_Publica_5G" (WPA2-Enterprise · Certificado válido)',
    subjectOrTarget: 'RED B: "Biblioteca_Publica_FREE" (Abierta · Portal cautivo)',
    bodyTitle: 'Comportamiento al conectar a RED B ("Biblioteca_Publica_FREE"):',
    bodyLines: [
      'Al abrir el navegador aparece una ventana: "Error de certificado de seguridad. Descarga WiFi_Cert_Update.exe para navegar".',
      'Además, la dirección MAC del punto de acceso cambia cada 2 minutos y su señal es anormalmente fuerte.',
    ],
    highlightBox: 'Indicador: Portal cautivo exigiendo ejecutar un binario (.exe) para dar internet',
    question: '¿Qué está ocurriendo en la RED B y cómo debes actuar?',
    options: [
      'Es el mantenimiento normal del router; debes ejecutar el archivo para actualizar los drivers.',
      'Es un ataque Evil Twin + distribución de malware; desconéctate y olvida la red de inmediato.',
      'Conéctate a la RED B pero activa el modo incógnito del navegador para estar protegido.',
    ],
    correctIndex: 1,
    successFeedback:
      '¡Impecable! Ningún portal cautivo legítimo te pide instalar ejecutables ni certificados raíz manuales.',
    failureFeedback:
      'El modo incógnito solo borra historial local; no te protege contra malware ni interceptación en redes falsas.',
    objectiveTitle: 'Detectar Evil Twin Wi-Fi',
    objectiveText: 'Identifica puntos de acceso falsos y portales cautivos maliciosos.',
    tips: [
      'Jamás instales ejecutables o certificados desde un portal Wi-Fi.',
      'Desactiva "Conectar automáticamente" en redes abiertas.',
      'El modo incógnito no cifra ni oculta tu tráfico en la red.',
    ],
    xpReward: 160,
    proOnly: false,
  },
  {
    id: 'bec-homograph',
    badge: 'LABORATORIO 07 · FRAUDE DEL CEO Y PUNYCODE',
    difficulty: 'Experto',
    title: 'Operación: dominio homógrafo (IDN)',
    intro: 'Como coordinador de un proyecto estudiantil, recibes un correo urgente pidiendo la base de datos de participantes.',
    windowTitle: '🔍 Inspector de cabeceras SMTP y DNS',
    windowTag: 'ANÁLISIS FORENSE DE CABECERA',
    senderOrContext: 'FROM VISIBLE: Dirección Académica <direccion@coar-peru.edu.test>',
    subjectOrTarget: 'RETURN-PATH REAL: <admin@xn--car-peru-0za.edu.test>',
    bodyTitle: 'Cabecera técnica del mensaje recibido:',
    bodyLines: [
      'Authentication-Results: spf=fail; dkim=none; dmarc=fail',
      'Cuerpo: "Necesito el padrón completo con DNI y teléfonos antes de las 2:00 PM. No llames, estoy en reunión."',
    ],
    highlightBox: 'Punycode detectado: xn--car-peru-0za.edu.test (usa una letra cirílica "о" en lugar de "o")',
    question: '¿Qué combinación de pruebas confirma que es una suplantación sofisticada?',
    options: [
      'El Return-Path en Punycode (xn--) con carácter cirílico + fallo de SPF/DMARC + aislamiento ("no llames").',
      'Únicamente el hecho de que el correo fue enviado antes de las 2:00 PM.',
      'Es legítimo porque en el campo From visible aparece exactamente "direccion@coar-peru.edu.test".',
    ],
    correctIndex: 0,
    successFeedback:
      '¡Análisis forense de 10/10! Combinaste inspección DNS Punycode, validación SPF/DMARC y análisis conductual.',
    failureFeedback:
      'El campo "From" visible puede falsificarse fácilmente; siempre manda el Return-Path, SPF/DMARC y verificación por llamada.',
    objectiveTitle: 'Inspeccionar cabeceras y Punycode',
    objectiveText: 'Detecta dominios homógrafos y fallos de autenticación SPF/DMARC.',
    tips: [
      'Los dominios que empiezan con "xn--" usan caracteres internacionales (Punycode).',
      'spf=fail y dmarc=fail indican que el servidor remitente no está autorizado.',
      'Cuando pidan confidencialidad extrema ("no llames"), confirma por otra vía.',
    ],
    xpReward: 180,
    proOnly: false,
  },
  {
    id: 'deepfake-vishing',
    badge: 'LABORATORIO 08 · IA GENERATIVA Y VISHING',
    difficulty: 'Experto',
    title: 'Operación: clonación de voz en vivo',
    intro: 'Recibes una videollamada breve con mala señal y luego un audio de WhatsApp de un docente pidiendo un código SMS.',
    windowTitle: '🎙️ Análisis de incidente multimodal',
    windowTag: 'INGENIERÍA SOCIAL CON IA',
    senderOrContext: 'LLAMADA ENTRANTE: Número desconocido (+51 900-000-000)',
    subjectOrTarget: 'SOLICITUD: Código de 6 dígitos que acaba de llegar por SMS',
    bodyTitle: 'Secuencia de eventos registrados en 40 segundos:',
    bodyLines: [
      '1. En el video de 3 segundos, la boca del docente no sincroniza bien y el fondo se distorsiona al mover la cabeza.',
      '2. Llega un SMS oficial: "Tu código de recuperación de cuenta es 849201. No lo compartas con nadie."',
      '3. El audio con su voz exacta dice: "Se bloqueó mi panel, pásame ese código para entrar rápido."',
    ],
    highlightBox: 'Vector: Clonación de voz con IA + Robo de código OTP de recuperación',
    question: '¿Qué está intentando hacer realmente el atacante?',
    options: [
      'Está intentando restablecer TU contraseña usando tu código OTP de 6 dígitos.',
      'Está intentando sincronizar la hora de su teléfono con el tuyo.',
      'Es una prueba de sonido oficial del departamento de soporte.',
    ],
    correctIndex: 0,
    successFeedback:
      '¡Brillante! El atacante activó "Olvidé mi contraseña" en TU cuenta y usa una voz clonada para que le dictes tu código.',
    failureFeedback:
      'Nunca compartas un código SMS de 6 dígitos: ese código es la llave maestra para tomar control de tu propia cuenta.',
    objectiveTitle: 'Detectar estafas con IA de voz',
    objectiveText: 'Reconoce artefactos de deepfake y protege tus códigos OTP.',
    tips: [
      'Los códigos SMS de recuperación son solo para tu propio inicio de sesión.',
      'Las voces clonadas suelen carecer de pausas naturales de respiración.',
      'Cuelga y llama tú al número guardado en tu agenda.',
    ],
    xpReward: 180,
    proOnly: false,
  },
  {
    id: 'double-extension',
    badge: 'LABORATORIO 09 · ANÁLISIS DE ADJUNTOS',
    difficulty: 'Experto',
    title: 'Operación: doble extensión y macros',
    intro: 'En un grupo abierto comparten un archivo comprimido con los supuestos "Resultados Finales del Concurso".',
    windowTitle: '🗂️ Inspector de archivos descargados',
    windowTag: 'CUARENTENA DE SANDBOX',
    senderOrContext: 'ARCHIVO ZIP: Resultados_Finales_2026.zip (420 KB)',
    subjectOrTarget: 'CONTENIDO: Lista_Ganadores_COAR.pdf.lnk',
    bodyTitle: 'Propiedades reales del archivo extraído:',
    bodyLines: [
      'Nombre completo con extensiones visibles: Lista_Ganadores_COAR.pdf.lnk',
      'Destino del acceso directo: powershell.exe -WindowStyle Hidden -EncodedCommand JABjAGwAaQBlAG4AdAA...',
      'Nota: Windows oculta por defecto las extensiones conocidas, mostrando solo "Lista_Ganadores_COAR.pdf".',
    ],
    highlightBox: 'Extensión real: .lnk (Acceso directo de Windows ejecutando PowerShell oculto)',
    question: '¿Por qué este archivo es un cargador de malware (Dropper)?',
    options: [
      'Porque pesa 420 KB y los documentos PDF oficiales siempre pesan más de 10 MB.',
      'Porque usa doble extensión (.pdf.lnk) para disfrazar un acceso directo que ejecuta comandos ocultos.',
      'Porque los archivos comprimidos .zip están prohibidos en todos los sistemas operativos.',
    ],
    correctIndex: 1,
    successFeedback:
      '¡Detección quirúrgica! Activar "Mostrar extensiones de nombre de archivo" expone al instante trampas .pdf.lnk o .pdf.exe.',
    failureFeedback:
      'Un PDF real jamás termina en .lnk ni invoca intérpretes de comandos ocultos como PowerShell.',
    objectiveTitle: 'Identificar adjuntos maliciosos',
    objectiveText: 'Detecta técnicas de doble extensión y ejecución oculta de scripts.',
    tips: [
      'Activa siempre las extensiones de archivo en tu explorador.',
      'Desconfía de archivos .lnk, .vbs, .js o .exe dentro de un .zip.',
      'Sube archivos dudosos a un analizador multi-motor antes de abrirlos.',
    ],
    xpReward: 190,
    proOnly: false,
  },
  {
    id: 'exif-osint',
    badge: 'LABORATORIO 10 · METADATOS EXIF Y OSINT',
    difficulty: 'Experto',
    title: 'Operación: fuga silenciosa de metadatos',
    intro: 'Antes de subir la foto original de un prototipo de laboratorio a un repositorio público, auditas sus metadatos.',
    windowTitle: '🔬 Visor de metadatos EXIF / XMP',
    windowTag: 'AUDITORÍA DE PRIVACIDAD AVANZADA',
    senderOrContext: 'ARCHIVO: IMG_20261202_114502.jpg (Original sin comprimir)',
    subjectOrTarget: 'ETIQUETAS INCRUSTADAS DETECTADAS:',
    bodyTitle: 'Datos ocultos dentro de la cabecera binaria de la imagen:',
    bodyLines: [
      '• GPSLatitude / GPSLongitude: -12.046374, -77.042793 (Precisión: 3 metros)',
      '• DeviceSerialNumber / OwnerName: "Laptop-Lab-Norte-04"',
      '• DocumentHistory: Ruta local "C:\\Users\\Piero\\Documentos\\Privado\\Claves_Servidor.txt"',
    ],
    highlightBox: 'Riesgo: Exposición de coordenadas exactas, nombres de usuario internos y rutas privadas',
    question: '¿Qué medida elimina los metadatos antes de publicar imágenes o documentos?',
    options: [
      'Cambiar el nombre del archivo a "foto_final.jpg" antes de subirlo.',
      'Limpiar los metadatos EXIF/propiedades del archivo (o exportar una copia limpia) antes de compartir.',
      'Comprimir la imagen en una carpeta .rar con el mismo archivo original adentro.',
    ],
    correctIndex: 1,
    successFeedback:
      '¡Laboratorio Maestro completado! Renombrar o comprimir conserva intactos los metadatos; hay que depurarlos explícitamente.',
    failureFeedback:
      'Cambiar el nombre del archivo no borra los bloques EXIF/XMP incrustados dentro de la imagen.',
    objectiveTitle: 'Sanitizar metadatos (OPSEC)',
    objectiveText: 'Previene fugas de ubicación GPS y rutas internas mediante limpieza EXIF.',
    tips: [
      'Las fotos enviadas como "Documento" conservan todo su GPS original.',
      'Usa "Quitar propiedades e información personal" antes de publicar.',
      'Revisa también las propiedades de autor en archivos Word y PDF.',
    ],
    xpReward: 200,
    proOnly: false,
  },
]
