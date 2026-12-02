/*
 * Ayuda y documentación de SisTransp (H10.1, H10.2, H10.3).
 * PAGE_HELP: ayuda contextual por pantalla (clave = último segmento de la ruta).
 * GLOSSARY, DIMENSIONS, STATUS_HELP, ERROR_HELP y FAQ alimentan el Centro de ayuda.
 */

export const DIMENSIONS = [
  { code: 'D1', name: 'Gobierno e información institucional', desc: 'Estructura, identidad, autoridades, órganos colegiados, normativa y entidades vinculadas.' },
  { code: 'D2', name: 'Planificación, integridad y rendición de cuentas', desc: 'Planes, seguimiento, rendición de cuentas, código ético, canal de denuncias y compromisos de servicio.' },
  { code: 'D3', name: 'Personal y gestión de talento humano', desc: 'Directorio, remuneraciones, licencias, contratos colectivos, selección y perfil del personal.' },
  { code: 'D4', name: 'Estudiantes, oferta y servicios universitarios', desc: 'Oferta académica, admisiones, becas, trámites, orientación y derechos estudiantiles.' },
  { code: 'D5', name: 'Gestión económica, financiera y contratación', desc: 'Presupuesto, ejecución, auditorías, contratación pública, deuda, viáticos y estados financieros.' },
  { code: 'D6', name: 'Resultados académicos, investigación y vinculación', desc: 'Investigación, rendimiento académico, satisfacción y empleabilidad. Proviene de referentes internacionales.' },
  { code: 'D7', name: 'Participación, colaboración y acceso a la información', desc: 'Acceso a la información, información reservada, audiencias, peticiones y participación.' },
  { code: 'D8', name: 'Transparencia digital, accesibilidad y datos abiertos', desc: 'Accesibilidad web, histórico, metadatos, interoperabilidad y catálogo de datos abiertos.' },
];

export const GLOSSARY = [
  { term: 'ITI · Índice de Transparencia Institucional', def: 'Resultado único (0–100 %) de una universidad. Integra el componente nacional LOTAIP y el componente internacional en ocho dimensiones (D1–D8). Se calcula como ITI = Σ (peso de la dimensión × puntaje de la dimensión). Es «Provisional» mientras falten indicadores por resolver.' },
  { term: 'Componente nacional (LOTAIP)', def: 'Cumplimiento de los 24 numerales del artículo 19 de la Ley Orgánica de Transparencia y Acceso a la Información Pública, evaluado sobre los documentos publicados en el Portal Nacional de Transparencia de la Defensoría del Pueblo (DPE).' },
  { term: 'Componente internacional (complementario)', def: 'Indicadores derivados de referentes internacionales (Dyntra, Fundación Haz, OGP, OCDE OURdata, WCAG 2.2, Open Data Charter) verificados con evidencia web citada. Se evalúa una vez al año y se aplica a todos los meses de ese año.' },
  { term: 'SITA', def: 'Índice de transparencia activa LOTAIP: promedio de CTA, ETA, RP y CI. SITA = (CTA + ETA + RP + CI) / 4.' },
  { term: 'CTA', def: 'Información completa y actualizada: el formato publicado contiene los datos exigidos por la norma.' },
  { term: 'ETA', def: 'Estructura de datos abiertos: el conjunto de datos, metadatos y diccionario respetan la estructura oficial.' },
  { term: 'RP', def: 'Registro dentro del plazo: la información se publicó dentro del período establecido.' },
  { term: 'CI', def: 'Calidad de la información: los datos son legibles, consistentes y sin errores de contenido.' },
  { term: 'Literal / numeral', def: 'Cada una de las obligaciones del artículo 19 de la LOTAIP (por ejemplo, «6 Presupuesto»). Los documentos se cargan vinculados a un literal.' },
  { term: 'Evidencia o documento', def: 'Archivo (PDF, XLSX, DOCX, CSV) o enlace que demuestra el cumplimiento de un literal o indicador.' },
  { term: 'Período', def: 'Año evaluado. Dentro de un período se pueden consultar los resultados de un mes concreto o de todos los meses.' },
  { term: 'Indicador', def: 'Criterio concreto que se califica con 0 (no cumple), 0,5 (parcial) o 1 (cumple). El ITI tiene 58 indicadores.' },
  { term: 'Ponderación', def: 'Peso que cada dimensión tiene en el ITI y cada indicador dentro de su dimensión. Ambos conjuntos deben sumar 100 %.' },
  { term: 'Escala de clasificación', def: 'Alto: 90 % o más · Medio: 70–89 % · Bajo: 40–69 % · Crítico: menos de 40 %.' },
];

export const STATUS_HELP = [
  { label: 'Cumple', kind: 'success', def: 'Se encontró evidencia suficiente y válida para el criterio.' },
  { label: 'Cumple parcialmente', kind: 'warning', def: 'Hay evidencia, pero incompleta o desactualizada (puntúa 0,5).' },
  { label: 'No cumple', kind: 'danger', def: 'Resultado de incumplimiento: la evidencia existe y fue revisada, pero no satisface el criterio.' },
  { label: 'Sin evidencia / No presentado', kind: 'subtle', def: 'Ausencia de evidencias: la universidad no publicó o no cargó el documento. No es un error del sistema.' },
  { label: 'Pendiente de comprobación', kind: 'warning', def: 'La evaluación no pudo confirmarse automáticamente y espera reintento o revisión manual.' },
  { label: 'Error técnico', kind: 'danger', def: 'Falla del procesamiento (enlace caído, archivo ilegible, servicio de IA no disponible). Se puede reintentar sin modificar los datos.' },
  { label: 'Provisional / Definitivo', kind: 'info', def: 'Provisional: aún hay indicadores sin resolver. Definitivo: todos los indicadores tienen resultado.' },
];

/*
 * Grupos de perfil: el contenido de la ayuda se adapta a cada uno.
 *  admin      → Administrador del Sistema (rol 1)
 *  university → Administrador Universitario y Responsable de Unidad (roles 2 y 3)
 *  auditor    → Auditor / Visualizador (rol 4): solo consulta
 * Un elemento sin `roles` se muestra a todos los perfiles.
 */
export function roleGroup(roleId) {
  const id = Number(roleId);
  if (id === 1) return 'admin';
  if (id === 4) return 'auditor';
  return 'university';
}

export const forRole = (items, group) => items.filter((item) => !item.roles || item.roles.includes(group));

export const ERROR_HELP = [
  { msg: 'Revisa los datos ingresados', fix: 'Algún campo obligatorio está vacío o tiene un formato inválido. Corrige los campos marcados en rojo.', roles: ['admin', 'university'] },
  { msg: 'Formato de archivo no permitido', fix: 'Solo se aceptan PDF, XLSX, XLS, DOCX, DOC o CSV. Convierte el archivo y vuelve a cargarlo.', roles: ['admin', 'university'] },
  { msg: 'El archivo supera 50 MB', fix: 'Divide o comprime el documento antes de cargarlo.', roles: ['admin', 'university'] },
  { msg: 'No hay documentos para la selección', fix: 'Carga los documentos LOTAIP o impórtalos desde el portal DPE para esa universidad, año y mes.', roles: ['admin'] },
  { msg: 'No hay documentos para la selección', fix: 'Esa universidad aún no tiene documentos para ese año y mes. Cárgalos o impórtalos desde el portal DPE en «Documentos LOTAIP».', roles: ['university'] },
  { msg: 'No hay resultados para la selección', fix: 'La universidad todavía no fue evaluada en ese período. Elige otro mes o consulta con el Administrador del Sistema cuándo se ejecutará la evaluación.', roles: ['auditor'] },
  { msg: 'Ya existe una evaluación en curso', fix: 'Espera a que termine o pulsa «Detener evaluación» y vuelve a iniciarla.', roles: ['admin', 'university'] },
  { msg: 'Sin conexión con el servidor', fix: 'Error técnico: verifica tu conexión o que el servidor esté activo y pulsa «Reintentar».' },
  { msg: 'Tu sesión expiró', fix: 'Vuelve a iniciar sesión. Los datos guardados se conservan.' },
  { msg: 'No tienes permiso', fix: 'Tu perfil no permite la acción. Solicítala al Administrador del Sistema.', roles: ['university', 'auditor'] },
];

export const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], desc: 'Abrir la búsqueda rápida de pantallas y universidades' },
  { keys: ['Alt', 'H'], desc: 'Abrir la ayuda de la pantalla actual' },
  { keys: ['Alt', 'I'], desc: 'Ir al inicio (dashboard) del perfil' },
  { keys: ['Esc'], desc: 'Cerrar ventanas, ayuda o búsqueda' },
];

export const FAQ = [
  // ── Administrador del Sistema ──
  { roles: ['admin'], q: '¿Cómo agrego una universidad nueva para evaluarla?', a: 'En «Universidades» pulsa «Nueva universidad», completa los datos y el ID DPE (el número que aparece después de /entidades/ en el portal de la Defensoría). Luego importa sus documentos en «Documentos LOTAIP» y ejecuta la evaluación.' },
  { roles: ['admin'], q: '¿Cómo creo la cuenta de una persona de una universidad?', a: 'En «Usuarios» pulsa «Nuevo usuario», elige el rol «Administrador Universitario» o «Responsable de Unidad» y asígnale su universidad.' },
  { roles: ['admin'], q: 'Si cambio las ponderaciones, ¿cambian las evaluaciones anteriores?', a: 'No. Cada resultado guarda los pesos con los que se calculó. Los nuevos pesos se aplican a las evaluaciones que se ejecuten después de guardarlos.' },
  { roles: ['admin'], q: '¿Por qué el ITI de una universidad aparece como «Provisional»?', a: 'Falta ejecutar la evaluación nacional, la internacional o hay indicadores sin resolver. Abre «Evaluación de transparencia», revisa la cobertura y ejecuta la evaluación que falta.' },
  { roles: ['admin'], q: '¿Dónde veo quién hizo un cambio en el sistema?', a: 'En «Auditoría». Cada registro indica quién, qué acción y cuándo; puedes filtrar por usuario, módulo o fecha y exportar el resultado.' },
  // ── Administrador universitario (operador de carga y evaluación) ──
  { roles: ['university'], q: '¿Por qué una universidad tiene una nota baja?', a: 'Abre «Evaluación de transparencia», elige la universidad y el mes, y revisa los criterios que no cumple. Los documentos son los oficiales del portal de la Defensoría: no se modifican aquí, la universidad mejora su publicación. Si un documento tuvo un error técnico, reintenta la evaluación; si falta uno que sí está en el portal, vuelve a importarlo.' },
  { roles: ['university'], q: 'Volví a importar un documento, ¿cuándo cambia la nota?', a: 'Cuando se vuelve a ejecutar la evaluación de esa universidad y ese mes. Hazlo desde «Evaluación de transparencia» con «Evaluar LOTAIP»; al terminar, el índice y los resultados se actualizan.' },
  { roles: ['university'], q: '¿Por qué el ITI de una universidad aparece como «Provisional»?', a: 'Porque todavía hay indicadores sin resolver: falta la evaluación de algún mes o la internacional, o hay resultados «Pendiente de comprobación». Revisa la cobertura en «Evaluación de transparencia» y ejecuta lo que falte.' },
  { roles: ['university'], q: '¿Cuál es la forma más rápida de cargar los documentos de un mes?', a: 'En «Documentos LOTAIP» usa «Importar desde portal DPE»: elige la universidad, el año y el mes, y el sistema descarga los literales que ya están publicados en el Portal Nacional de Transparencia. Luego solo sube a mano los que falten.' },
  { roles: ['university'], q: '¿Dónde veo lo que los usuarios reportan sobre los resultados?', a: 'En «Comentarios». Ahí llegan los comentarios de tipo «Transparencia»: dudas o reclamos sobre la información evaluada. Puedes filtrarlos y cambiar su estado a medida que los atiendes. Los de tipo «Sistema» (fallos de la aplicación) los atiende el Administrador del Sistema.' },
  // ── Auditor ──
  { roles: ['auditor'], q: '¿Puedo modificar documentos o resultados?', a: 'No. Tu perfil es de consulta: puedes ver y descargar documentos, revisar indicadores, fuentes y resultados, y exportar reportes, pero no cargar archivos ni ejecutar evaluaciones.' },
  { roles: ['auditor'], q: '¿Cómo verifico de dónde sale un puntaje?', a: 'En «Índice de Transparencia» pulsa «Ver desglose de indicadores y evidencias», o abre «Evaluación de transparencia»: cada criterio muestra su resultado, el documento o página revisada y la explicación.' },
  { roles: ['auditor'], q: '¿Por qué una universidad aparece como «Provisional»?', a: 'Porque aún tiene indicadores sin resolver; el resultado puede cambiar cuando se complete su evaluación. Considéralo al comparar instituciones.' },
  { roles: ['auditor'], q: '¿Cómo reporto un problema o una duda sobre un resultado?', a: 'Usa el formulario «Tu opinión cuenta» al pie de «Inicio». Elige «Transparencia» para dudas sobre los resultados o «Sistema» para fallos de la aplicación; el comentario llega al Administrador del Sistema.' },
  { roles: ['auditor'], q: '¿Cómo obtengo la información para mi informe?', a: 'En «Reportes» elige el tipo (ranking, cumplimiento por dimensión, LOTAIP por literal, internacional, documentos o catálogo), filtra y pulsa «Exportar». Los documentos originales se descargan desde «Documentos LOTAIP».' },
  // ── Todos ──
  { q: '¿Qué diferencia hay entre «No cumple», «Sin evidencia» y «Error técnico»?', a: '«No cumple» significa que la evidencia se revisó y no satisface el criterio. «Sin evidencia» indica que no se publicó o cargó documento. «Error técnico» es una falla del procesamiento que se puede reintentar.' },
  { roles: ['admin', 'university'], q: '¿Cómo corrijo un documento cargado por error?', a: 'En «Documentos LOTAIP» abre la carpeta del documento y usa «Editar» para cambiar el título o «Reemplazar» para subir el archivo correcto. Si lo eliminas por error, pulsa «Deshacer» en el aviso durante 10 segundos.' },
  { roles: ['admin', 'university'], q: '¿Puedo abandonar una evaluación en curso?', a: 'Sí. Pulsa «Detener evaluación»; los resultados anteriores se conservan. Puedes volver a ejecutarla cuando quieras.' },
  { q: '¿Cómo genero un reporte?', a: 'En «Reportes» elige el tipo, la universidad y el mes, revisa la vista previa y pulsa «Exportar». Los filtros aplicados aparecen en el archivo.' },
  { q: '¿Cómo encuentro rápidamente una universidad o pantalla?', a: 'Pulsa Ctrl + K (o el botón «Buscar» del encabezado) y escribe el nombre o las siglas.' },
  { q: '¿Puedo agrandar el texto o compactar las tablas?', a: 'Sí. Abre el menú de tu cuenta (ícono de usuario, arriba a la derecha) y elige «Preferencias»: tamaño del texto, densidad de las tablas, contraste y animaciones. Se recuerdan para la próxima vez.' },
];

/* Perfil de cada rol: qué hace, qué puede y no puede hacer, y su flujo de trabajo. */
export const ROLE_PROFILES = {
  admin: {
    title: 'Administrador del Sistema',
    intro: 'Configuras el modelo de evaluación, gestionas usuarios y universidades y ejecutas las evaluaciones de todas las instituciones.',
    can: [
      'Crear, editar, desactivar y eliminar usuarios y universidades.',
      'Definir indicadores, plantillas LOTAIP y ponderaciones del ITI.',
      'Cargar o importar documentos de cualquier universidad.',
      'Ejecutar, detener y reintentar evaluaciones nacionales e internacionales.',
      'Consultar rankings, reportes, comentarios y la auditoría del sistema.',
    ],
    cannot: [],
    workflow: [
      { page: 'universities', text: 'Registra la universidad y su ID DPE.' },
      { page: 'users', text: 'Crea las cuentas institucionales y de auditoría.' },
      { page: 'documents', text: 'Importa o carga los documentos LOTAIP del período.' },
      { page: 'validation', text: 'Ejecuta la evaluación LOTAIP y la internacional.' },
      { page: 'rankings', text: 'Revisa los resultados y exporta los reportes.' },
    ],
    searchHint: 'usuario, ponderación, evaluación, reporte…',
  },
  university: {
    title: 'Administrador universitario',
    intro: 'Eres el responsable operativo: cargas los documentos LOTAIP de las universidades, ejecutas las evaluaciones, revisas sus resultados y atiendes los comentarios sobre transparencia.',
    can: [
      'Cargar, importar, reemplazar y eliminar documentos LOTAIP de las universidades.',
      'Ejecutar, detener y reintentar las evaluaciones y consultar sus resultados.',
      'Revisar y atender los comentarios sobre transparencia (dudas o reclamos sobre los resultados).',
      'Consultar rankings y comparativas y exportar reportes.',
    ],
    cannot: [
      'Gestionar usuarios, indicadores o ponderaciones.',
      'Ver la auditoría del sistema.',
      'Ver los comentarios de tipo «Sistema» (fallos de la aplicación); los atiende el Administrador del Sistema.',
    ],
    workflow: [
      { page: 'documents', text: 'Importa o carga los documentos LOTAIP del mes de cada universidad.' },
      { page: 'validation', text: 'Ejecuta la evaluación de la universidad y el mes.' },
      { page: 'validation', text: 'Revisa los criterios que no cumple cada documento.' },
      { page: 'validation', text: 'Reintenta los errores técnicos o vuelve a importar lo que faltó y evalúa de nuevo.' },
      { page: 'feedback', text: 'Atiende los comentarios pendientes sobre transparencia.' },
    ],
    searchHint: 'importar documentos, evaluar, resultado, comentario…',
  },
  auditor: {
    title: 'Auditor',
    intro: 'Consultas y verificas los resultados de transparencia de las universidades. Tu perfil es de solo lectura.',
    can: [
      'Consultar el Índice de Transparencia de cada universidad.',
      'Comparar instituciones en «Comparativas» y «Rankings».',
      'Revisar indicadores, criterios, fuentes y documentos de cada resultado.',
      'Descargar documentos y exportar reportes.',
      'Enviar comentarios desde el formulario al pie de «Inicio».',
    ],
    cannot: [
      'Cargar, editar o eliminar documentos.',
      'Ejecutar evaluaciones o cambiar indicadores y ponderaciones.',
    ],
    workflow: [
      { page: 'index', text: 'Elige una universidad y revisa su ITI y sus dimensiones.' },
      { page: 'validation', text: 'Verifica el detalle de cada criterio y su fuente.' },
      { page: 'documents', text: 'Descarga los documentos originales si los necesitas.' },
      { page: 'comparatives', text: 'Compara instituciones o revisa el ranking.' },
      { page: 'reports', text: 'Exporta los reportes para tu informe.' },
    ],
    searchHint: 'ITI, provisional, desglose, comparar, reporte…',
  },
};

const DOCUMENTS_HELP = {
  title: 'Documentos LOTAIP',
  purpose: 'Gestiona las evidencias LOTAIP organizadas en carpetas: universidad → año → mes → literal.',
  steps: [
    'Usa el buscador o los filtros de universidad y mes para localizar documentos.',
    'Pulsa «Subir documento», completa los campos marcados con * y arrastra o selecciona el archivo.',
    'Formatos aceptados: PDF, XLSX, XLS, DOCX, DOC y CSV, hasta 50 MB. El sistema valida tipo, tamaño, universidad y literal antes de aceptarlo.',
    'Para corregir un documento usa «Editar» (título) o «Reemplazar» (archivo). Eliminar pide confirmación y, después, el aviso «Deshacer» permite recuperar el documento durante 10 segundos.',
    '«Importar desde portal DPE» descarga automáticamente los literales publicados por la universidad en el Portal Nacional de Transparencia.',
  ],
  tips: ['El recorrido de carpetas (migas de pan) permite volver a cualquier nivel sin perder los filtros.'],
  byRole: {
    university: {
      purpose: 'Evidencias LOTAIP de las universidades organizadas en carpetas: universidad → año → mes → literal.',
      steps: [
        'Abre la carpeta de la universidad, el año y el mes que vas a cargar.',
        'Pulsa «Subir documento», elige el literal, completa los campos marcados con * y arrastra o selecciona el archivo.',
        'Formatos aceptados: PDF, XLSX, XLS, DOCX, DOC y CSV, hasta 50 MB. El sistema valida tipo, tamaño y literal antes de aceptarlo.',
        '«Importar desde portal DPE» trae automáticamente lo que la universidad ya publicó en el Portal Nacional de Transparencia.',
        'Los documentos son los oficiales del portal de la Defensoría: «Reemplazar» solo sirve si se cargó un archivo equivocado. Si un documento no cumple, la universidad lo corrige en su publicación.',
      ],
      tips: ['Si eliminas un documento por error, pulsa «Deshacer» en el aviso durante 10 segundos.'],
    },
    auditor: {
      purpose: 'Consulta las evidencias LOTAIP de cada universidad organizadas en carpetas: universidad → año → mes → literal.',
      steps: [
        'Usa el buscador o recorre las carpetas para localizar un documento.',
        'Pulsa «Vista previa» para leerlo sin descargarlo, o «Descargar» para guardar el original.',
        'Para saber cómo se calificó un documento, abre «Evaluación de transparencia» con la misma universidad, año y mes.',
      ],
      tips: ['Tu perfil es de consulta: no puedes cargar, editar ni eliminar documentos.'],
    },
  },
};

const VALIDATION_HELP = {
  title: 'Evaluación de transparencia',
  purpose: 'Ejecuta y consulta por separado la evaluación nacional (LOTAIP) y la internacional; juntas forman el ITI.',
  steps: [
    'Elige universidad, año y mes (opcional). Se muestra cuántos documentos hay disponibles.',
    '«Evaluar LOTAIP» analiza los documentos nacionales y calcula CTA, ETA, RP, CI y SITA.',
    '«Evaluar internacionales» busca y verifica evidencia web con apoyo de IA para los 34 indicadores complementarios.',
    'Durante la evaluación verás la fase, el porcentaje y los subprocesos. Puedes detenerla en cualquier momento.',
    'Al terminar aparece un aviso de «Completada», «Detenida» o «Fallida». Si falla, pulsa «Reintentar».',
  ],
  tips: [
    'Las pestañas «Nacional · LOTAIP» e «Internacional» muestran por separado el detalle de criterios y sus fuentes.',
    '«Error técnico» se puede reintentar indicador por indicador; «Sin evidencia» no es un error del sistema.',
  ],
  byRole: {
    university: {
      purpose: 'Ejecuta la evaluación de cada universidad y consulta el resultado nacional (LOTAIP) e internacional.',
      steps: [
        'Elige la universidad, el año y el mes (opcional). Se muestra cuántos documentos hay disponibles.',
        '«Evaluar LOTAIP» analiza sus documentos y calcula CTA, ETA, RP, CI y SITA.',
        'Durante la evaluación verás la fase y el porcentaje; puedes detenerla en cualquier momento.',
        'Revisa los criterios que no cumplen. Si hubo un error técnico, reintenta; si faltó un documento que sí está en el portal, vuelve a importarlo y evalúa de nuevo.',
      ],
    },
    auditor: {
      purpose: 'Consulta el resultado nacional (LOTAIP) e internacional de cada universidad y verifica sus fuentes.',
      steps: [
        'Elige universidad, año y mes.',
        'La pestaña «Nacional · LOTAIP» muestra cada literal con CTA, ETA, RP, CI y SITA.',
        'La pestaña «Internacional» muestra cada indicador con la evidencia web citada.',
        'Abre un criterio para ver el documento o la página revisada y la explicación del resultado.',
      ],
      tips: ['Tu perfil es de consulta: no puedes ejecutar evaluaciones. Si falta una, coordínalo con el Administrador del Sistema.'],
    },
  },
};

const INDEX_HELP = {
  title: 'Índice de Transparencia Institucional',
  purpose: 'Muestra el ITI de una universidad, su clasificación y el puntaje por cada una de las ocho dimensiones.',
  steps: [
    'Selecciona la universidad en la lista superior.',
    'El índice nacional corresponde a LOTAIP; el ITI integra lo nacional y lo internacional.',
    'Las barras D1–D8 muestran el aporte de cada dimensión; pasa el cursor para ver el valor.',
    'Pulsa «Ver desglose de indicadores y evidencias» para revisar cada criterio y su fuente.',
  ],
};

const RANKINGS_HELP = {
  title: 'Rankings',
  purpose: 'Clasifica a las universidades por su ITI en el período seleccionado.',
  steps: [
    'Elige el período en la lista superior.',
    'Selecciona una universidad de la tabla para ver su detalle por dimensión.',
    'Usa «Ver desglose» para ir directamente a sus indicadores y evidencias.',
  ],
};

const COMPARATIVES_HELP = {
  title: 'Análisis comparativo',
  purpose: 'Compara dos universidades por índice, componentes LOTAIP y dimensiones.',
  steps: ['Elige las universidades en cada selector.', 'Revisa los gráficos y la tabla de valores para comparar cada componente.'],
};

const REPORTS_HELP = {
  title: 'Reportes',
  purpose: 'Genera y exporta informes con los datos reales del sistema.',
  steps: [
    'Elige el tipo de reporte: Ranking ITI, Cumplimiento por dimensión, Evaluación LOTAIP por literal, Evaluación internacional, Documentos o Catálogo de indicadores.',
    'Selecciona el período; los reportes por universidad piden elegir una universidad y el mes solo aplica donde tiene sentido.',
    'Revisa la vista previa: muestra exactamente lo que se exportará.',
    'Pulsa «Exportar». Si no hay datos para los filtros, el botón se desactiva y se explica el motivo.',
  ],
};

const FEEDBACK_HELP = {
  title: 'Comentarios',
  purpose: 'Revisa y gestiona los comentarios y sugerencias que envían los usuarios.',
  steps: ['Filtra por tipo o estado, o busca por texto.', 'Cambia el estado de cada comentario a medida que lo atiendes.'],
  byRole: {
    university: {
      purpose: 'Revisa y atiende los comentarios sobre transparencia: dudas o reclamos de los usuarios sobre la información evaluada.',
      steps: ['Filtra por estado o busca por texto.', 'Revisa quién lo envió, cuándo y sobre qué universidad o resultado.', 'Cambia su estado a medida que lo atiendes (por ejemplo, tras corregir un documento y volver a evaluar).'],
      tips: ['Los comentarios de tipo «Sistema» (fallos de la aplicación) no aparecen aquí: los atiende el Administrador del Sistema.'],
    },
  },
};

const DASHBOARD_HELP = {
  title: 'Panel de inicio',
  purpose: 'Resumen del estado de la transparencia: índices, documentos y evaluaciones del período.',
  steps: [
    'Cambia el período para actualizar todas las cifras.',
    'Usa el menú lateral para ir a cada módulo o pulsa Ctrl + K para buscar una pantalla o universidad.',
  ],
  byRole: {
    university: {
      purpose: 'Resumen del período: índice de cada universidad y su posición en el ranking.',
      steps: [
        'Cambia el período para actualizar las cifras.',
        'Pulsa una universidad para ver su información de transparencia.',
        'Si el índice de una universidad bajó, abre «Evaluación de transparencia» para ver qué criterios no cumple.',
      ],
    },
    auditor: {
      purpose: 'Resumen del estado de transparencia de las universidades en el período.',
      steps: [
        'Cambia el período para actualizar las cifras.',
        'Pulsa una universidad para abrir su Índice de Transparencia.',
        'Usa Ctrl + K para buscar una universidad por nombre o siglas.',
      ],
    },
  },
};

export const PAGE_HELP = {
  dashboard: DASHBOARD_HELP,
  users: {
    title: 'Gestión de usuarios',
    purpose: 'Crea, edita, activa/desactiva y elimina cuentas y asigna su perfil.',
    steps: [
      'Pulsa «Nuevo usuario», completa nombre, correo y rol (campos con *).',
      'El correo debe tener un formato válido; se indica el error junto al campo.',
      'Desactivar una cuenta es reversible; eliminarla pide confirmación y, después, el aviso «Deshacer» permite recuperarla durante 10 segundos.',
    ],
    tips: ['Tu propia cuenta y la del superadministrador están protegidas.'],
  },
  universities: {
    title: 'Universidades',
    purpose: 'Consulta y mantiene el registro de instituciones evaluadas.',
    steps: [
      'Usa el buscador de la tabla para localizar una universidad por siglas, nombre, ciudad o provincia.',
      'Pulsa «Editar», modifica los datos y «Guardar». Si cierras con cambios sin guardar, se te pedirá confirmación.',
      'El ID DPE es el número que aparece después de /entidades/ en el portal de la Defensoría (botón «Ayuda» del formulario).',
    ],
    byRole: {
      university: {
        purpose: 'Consulta las universidades registradas y mantén actualizados sus datos.',
        steps: [
          'Usa el buscador de la tabla para localizar una universidad por siglas, nombre, ciudad o provincia.',
          'Pulsa «Ver detalle» para revisar sus datos y su resultado.',
          'Si un dato está desactualizado (por ejemplo, el ID DPE), pulsa «Editar», corrígelo y «Guardar».',
        ],
      },
    },
  },
  indicators: {
    title: 'Indicadores de transparencia',
    purpose: 'Catálogo en cuatro pestañas: indicadores nacionales, mixtos y complementarios (agrupados por dimensión) y, al final, los documentos base LOTAIP con su plantilla.',
    steps: ['Elige la pestaña del tipo de indicador.', 'En LOTAIP, pulsa la etiqueta de la columna «Plantilla base» para subir, descargar o reemplazar la plantilla.', 'Nacionales, mixtos y complementarios se agrupan por dimensión: abre una dimensión o usa el buscador; eliminar pide confirmación y se puede deshacer durante 10 segundos.'],
    byRole: {
      auditor: {
        purpose: 'Consulta el catálogo de indicadores con los que se evalúa a las universidades.',
        steps: ['Elige la pestaña del tipo de indicador.', 'En LOTAIP, la columna «Plantilla base» permite ver o descargar la plantilla oficial de cada literal.', 'Nacionales, mixtos y complementarios se agrupan por dimensión: abre una dimensión o usa el buscador.'],
      },
    },
  },
  weightings: {
    title: 'Ponderaciones',
    purpose: 'Define el peso de cada dimensión en el ITI y de cada indicador dentro de su dimensión.',
    steps: ['Los pesos de las ocho dimensiones deben sumar 100 %.', 'Los pesos de los indicadores de cada dimensión también deben sumar 100 %.', 'Los cambios no alteran evaluaciones históricas: cada resultado guarda los pesos usados.'],
  },
  rankings: RANKINGS_HELP,
  reports: REPORTS_HELP,
  audit: {
    title: 'Auditoría',
    purpose: 'Registro de las acciones realizadas en el sistema para su trazabilidad.',
    steps: ['Filtra por usuario, acción o fecha.', 'Cada registro indica quién, qué y cuándo.'],
  },
  feedback: FEEDBACK_HELP,
  documents: DOCUMENTS_HELP,
  validation: VALIDATION_HELP,
  index: INDEX_HELP,
  comparatives: COMPARATIVES_HELP,
  ayuda: {
    title: 'Centro de ayuda',
    purpose: 'Guía de uso, glosario del índice, significado de estados y solución a mensajes de error.',
    steps: ['Usa el índice de la izquierda o el buscador para encontrar un tema.'],
  },
};

/** Ayuda de una pantalla adaptada al perfil (las variantes por rol reemplazan los campos generales). */
export function pageHelpFor(key, group) {
  const base = PAGE_HELP[key];
  if (!base) return null;
  const { byRole, ...general } = base;
  return { ...general, ...(byRole?.[group] || {}) };
}

export function helpForPath(pathname = '', roleId) {
  const key = pathname.split('/').filter(Boolean).pop() || 'dashboard';
  return pageHelpFor(key, roleGroup(roleId)) || pageHelpFor('dashboard', roleGroup(roleId));
}
