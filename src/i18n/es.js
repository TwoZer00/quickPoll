export default {
  nav: {
    lastPolls: 'Últimas encuestas',
    createPoll: 'Crear encuesta',
    home: 'Inicio',
    lightMode: 'Modo claro',
    darkMode: 'Modo oscuro',
    installApp: 'Instalar app'
  },
  pwa: {
    installPrompt: 'Instala QuickPoll para acceso rápido'
  },
  home: {
    title: 'Encuestas instantáneas, resultados reales',
    subtitle: 'Sin cuenta, sin pagos. Crea una encuesta en segundos y compártela con cualquiera.',
    createBtn: 'Crear encuesta',
    features: {
      anonymous: { label: 'Sin cuenta', desc: 'Gratis para siempre, sin registro' },
      blind: { label: 'Resultados en vivo', desc: 'Mira los votos llegar en tiempo real' },
      selfDestruct: { label: 'Todo incluido', desc: 'QR, embed, CSV — todo gratis' }
    }
  },
  create: {
    pageTitle: 'Crear encuesta',
    title: 'Crear encuesta',
    subtitle: 'Agrega un título y al menos dos opciones para comenzar.',
    titleLabel: 'Título',
    optionLabel: 'Opción {{n}}',
    addOption: 'Agregar opción',
    addImage: 'Agregar imagen',
    durationNote: 'Votación abierta por <b>{{min}} min</b> después de la creación.',
    durationLabel: 'Duración de la votación',
    durationOption: '{{min}} min',
    durationOptions: {
      15: { label: 'Rápida', time: '15m' },
      30: { label: 'Normal', time: '30m' },
      60: { label: 'Larga', time: '1h' }
    },
    pollTypeLabel: 'Tipo de encuesta',
    pollTypeMultiple: 'Opción múltiple',
    pollTypeWordCloud: 'Nube de palabras',
    wordCloudHint: 'Los participantes escribirán una palabra o frase corta. Los resultados aparecen como una nube de palabras.',
    advancedOptions: 'Opciones avanzadas',
    anonymousLabel: 'Anónima',
    anonymousPoll: 'Sin dueño — nadie puede cerrarla antes de tiempo',
    blindLabel: 'Ciega',
    blindPoll: 'Resultados ocultos hasta que cierre la encuesta',
    selfDestructLabel: 'Autodestrucción',
    selfDestructDesc: 'La encuesta y todos sus datos se eliminan permanentemente al cerrar',
    selfDestructOnClose: 'Al cerrar',
    selfDestructHours: '{{n}}h después',
    selfDestructOnCloseWarning: 'Los datos se borrarán inmediatamente al cerrar — los resultados no serán visibles después.',
    customDuration: 'Personalizada',
    customDurationUntil: 'Hasta el {{date}}',
    descriptionLabel: 'Descripción (opcional)',
    addDescription: 'Agregar descripción',
    webhookLabel: 'URL del Webhook',
    webhookHint: 'Recibe un POST con los resultados cuando la encuesta cierre',
    webhookDisabledAnonymous: 'Los webhooks no están disponibles para encuestas anónimas',
    webhookPlaceholder: 'https://hooks.zapier.com/...',
    webhookSecretCopied: 'Copiado al portapapeles',
    webhookSecretTitle: 'Webhook registrado — guarda estas credenciales',
    webhookSecretHint: 'El secreto se muestra solo una vez. Úsalo para verificar los requests entrantes.',
    createBtn: 'Crear encuesta',
    confirmTitle: '¿Publicar encuesta?',
    confirmBody: 'Una vez publicada no se puede editar.',
    confirmDuration: 'Abierta por {{label}} · {{time}} — cierra a las {{closeTime}}',
    termsPrefix: 'He leído y acepto los',
    termsLink: 'Términos de Servicio',
    termsAnd: 'y la',
    privacyLink: 'Política de Privacidad',
    edit: 'Editar',
    publish: 'Publicar',
    successTitle: 'Encuesta creada',
    successBody: 'Tu encuesta está lista. Compártela para empezar a recibir votos.',
    close: 'Cerrar',
    viewPoll: 'Ver encuesta',
    errors: {
      titleMin: 'El título debe tener al menos 3 caracteres',
      titleMax: 'El título debe tener como máximo 200 caracteres',
      optionEmpty: 'La opción no puede estar vacía',
      duplicate: 'Opción duplicada',
      fixErrors: 'Por favor corrige los errores',
      imageType: 'Solo se permiten archivos de imagen',
      imageSize: 'La imagen debe pesar menos de 5MB',
      createFailed: 'Error al crear la encuesta',
      webhookInvalid: 'Ingresa una URL https:// válida'
    }
  },
  poll: {
    voteOn: 'Vota en: {{title}}',
    vote: 'Votar',
    changeVote: 'Cambiar voto',
    changeVoteHint: 'Selecciona otra opción para cambiar tu voto',
    voteHint: '¡Selecciona una opción y emite tu voto!',
    voted: 'Votaste',
    closed: 'Encuesta cerrada',
    justClosed: 'Esta encuesta acaba de cerrar',
    created: 'Creada el {{date}}',
    seeResults: 'Ver resultados',
    backToVote: 'Volver a votar',
    ctaBtn: 'Crea tu propia encuesta',
    deletingSoon: 'Borrando pronto',
    deletingAt: 'Se borra a las {{time}}',
    blindActive: 'Resultados ocultos — se revelarán cuando cierre la encuesta',
    blindLabel: 'Ciega',
    selfDestructLabel: 'Autodestrucción',
    noVotesYet: 'Sin votos aún',
    wordCloudPlaceholder: 'Escribe una palabra o frase corta…',
    wordCloudViewCloud: 'Nube',
    wordCloudViewList: 'Lista',
    wordCloudSend: 'Enviar',
    wordCloudUpdate: 'Actualizar',
    closePoll: 'Cerrar encuesta',
    closedByAuthor: 'Encuesta cerrada',
    closeConfirmTitle: '¿Cerrar encuesta?',
    closeConfirmBody: 'Esto detendrá la votación inmediatamente. Esta acción no se puede deshacer.',
    extendSuccess: 'Encuesta extendida',
    extendPoll: 'Extender encuesta',
    extendConfirmTitle: '¿Extender encuesta?',
    extendConfirmBody: 'Agrega más tiempo para mantener la votación abierta.',
    showMore: 'Ver más',
    showLess: 'Ver menos'
  },
  share: {
    copyLink: 'Copiar enlace',
    copyBars: 'Copiar como gráfico de barras',
    copyPie: 'Copiar como gráfico circular',
    downloadCSV: 'Descargar CSV',
    shareX: 'Compartir en X',
    shareWhatsApp: 'Compartir en WhatsApp',
    copied: 'enlace copiado al portapapeles',
    copiedEmbed: 'código de inserción copiado al portapapeles',
    voteText: '¡Vota en esta encuesta!',
    embedPoll: 'Insertar encuesta',
    presentMode: 'Modo presentación',
    qrCode: 'Código QR',
    downloadQR: 'Descargar PNG'
  },
  time: {
    minLeft: '{{n}} min restantes',
    secLeft: '{{n}}s restantes',
    hourLeft: '{{h}}h {{m}}m restantes',
    dayLeft: '{{d}}d {{h}}h restantes',
    justNow: 'Ahora mismo',
    minsAgo: 'hace {{n}}m',
    hoursAgo: 'hace {{n}}h',
    voted: 'votado'
  },
  chart: {
    votes: 'votos',
    sortAsc: 'Ordenar ascendente'
  },
  mock: {
    title: '¿Cuál es el mejor lenguaje de programación?',
    images: 'Imágenes',
    voteTooltip: '¡Pruébalo! Emite tu voto',
    tryIt: 'Pruébalo',
    reset: 'Reiniciar'
  },
  error: {
    tryAgain: 'Intenta volver atrás o recargar la página.',
    goHome: 'Ir al inicio',
    pollNotFoundHint: 'Esta encuesta no existe o el enlace es incorrecto.',
    createNew: 'Crear encuesta'
  },
  terms: {
    pageTitle: 'Términos de Servicio',
    description: 'Lee los Términos de Servicio de QuickPoll.'
  },
  privacy: {
    pageTitle: 'Política de Privacidad',
    description: 'Lee la Política de Privacidad de QuickPoll.'
  },
  status: {
    up: 'Operacional',
    down: 'Degradado',
    banner: 'Algunos servicios pueden estar experimentando problemas. Estamos trabajando para resolverlos.'
  },
  footer: {
    madeBy: 'Hecho por'
  },
  common: {
    cancel: 'Cancelar'
  },
  errors: {
    15: 'encuesta no encontrada',
    16: 'encuesta cerrada',
    17: 'error al cargar la encuesta',
    'not-found': 'página no encontrada',
    'permission-denied': 'no tienes permiso para hacer eso',
    unavailable: 'el servicio no está disponible, intenta de nuevo',
    unauthenticated: 'autenticación fallida, recarga la página'
  }
}
