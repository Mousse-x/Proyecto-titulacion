/**
 * Cuestionario de evaluación heurística de usabilidad de SisTransp (Anexo Q)
 * Versión de una sola sesión: escala Likert 1–5 + NA por criterio y, según la
 * respuesta, ficha de hallazgo con severidad (1–3) o justificación (NA).
 *
 * CÓMO USARLO
 * 1. Abre https://script.google.com  →  «Nuevo proyecto».
 * 2. Borra el contenido de Código.gs y pega todo este archivo.
 * 3. Guarda, elige la función «crearCuestionario» y pulsa «Ejecutar».
 * 4. Autoriza los permisos (Formularios y Hojas de cálculo de tu cuenta).
 * 5. En «Registro de ejecución» aparecen los enlaces de edición, de respuesta
 *    y de la hoja de cálculo donde se guardan las respuestas.
 *
 * NAVEGACIÓN DE CADA CRITERIO
 *   1, 2 o 3  →  sección «Hallazgo» (problema, evidencia, efecto, recomendación, severidad 0–4)
 *   NA        →  sección «Justificación NA»
 *   4 o 5     →  siguiente criterio
 */

var ESCALA = {
  r1: '1 – Totalmente en desacuerdo',
  r2: '2 – En desacuerdo',
  r3: '3 – Ni de acuerdo ni en desacuerdo',
  r4: '4 – De acuerdo',
  r5: '5 – Totalmente de acuerdo',
  na: 'NA – No aplica'
};

var TEXTO_ESCALA =
  '1 = Totalmente en desacuerdo · 2 = En desacuerdo · 3 = Ni de acuerdo ni en desacuerdo · ' +
  '4 = De acuerdo · 5 = Totalmente de acuerdo · NA = No aplica';

var SEVERIDAD = [
  '0 – Sin problema: no se observa un problema de usabilidad',
  '1 – Cosmético: afectación visual o de presentación de baja prioridad',
  '2 – Menor: molestia o dificultad limitada; la tarea puede completarse',
  '3 – Mayor: dificulta significativamente una tarea importante',
  '4 – Crítico: impide completar una tarea esencial o produce un perjuicio grave'
];

var TAREAS = [
  'T1 – Iniciar sesión y navegar según el rol asignado',
  'T2 – Consultar o editar una universidad',
  'T3 – Cargar evidencias y verificar validaciones',
  'T4 – Ejecutar la evaluación nacional LOTAIP, seguir su progreso y consultar su resultado',
  'T5 – Consultar el resultado de la evaluación complementaria con apoyo de inteligencia artificial (generada previamente)',
  'T6 – Filtrar y comparar resultados de transparencia por universidad',
  'T7 – Revisar indicadores, fuentes y evidencias',
  'T8 – Generar reporte y consultar ayuda'
];

var HEURISTICAS = [
  { id: 'H1', nombre: 'Visibilidad del estado del sistema', criterios: [
    ['H1.1', '¿La interfaz muestra un indicador de carga o progreso cuando se está procesando algo?'],
    ['H1.2', '¿Recibe el usuario una confirmación visual o un mensaje cuando una acción se completa exitosamente?'],
    ['H1.3', '¿Se destacan claramente los errores o problemas que ocurren en el sistema?']
  ]},
  { id: 'H2', nombre: 'Correspondencia entre el sistema y el mundo real', criterios: [
    ['H2.1', '¿Los términos y etiquetas utilizados en la aplicación son comprensibles para el usuario promedio?'],
    ['H2.2', '¿Los íconos y elementos visuales representan objetos o acciones que los usuarios ya conocen?'],
    ['H2.3', '¿El flujo de navegación sigue una lógica natural, como en experiencias del mundo real?']
  ]},
  { id: 'H3', nombre: 'Control y libertad del usuario', criterios: [
    ['H3.1', '¿Se pueden deshacer acciones importantes, como eliminar un archivo?'],
    ['H3.2', '¿Los usuarios pueden cancelar un proceso en cualquier momento si cambian de opinión?'],
    ['H3.3', '¿Existe una opción para volver atrás o regresar a un estado anterior?']
  ]},
  { id: 'H4', nombre: 'Consistencia y estándares', criterios: [
    ['H4.1', '¿Los botones, menús y acciones funcionan y se ven de la misma manera en todas las secciones de la aplicación?'],
    ['H4.2', '¿Los colores y símbolos tienen el mismo significado en toda la aplicación?'],
    ['H4.3', '¿Los elementos interactivos (botones, enlaces, íconos) tienen un comportamiento predecible?']
  ]},
  { id: 'H5', nombre: 'Prevención de errores', criterios: [
    ['H5.1', '¿El sistema evita que el usuario envíe formularios incompletos o con datos incorrectos?'],
    ['H5.2', '¿Se pide una confirmación antes de acciones irreversibles, como eliminar una cuenta o un archivo?'],
    ['H5.3', '¿El sistema evita acciones destructivas sin confirmación, como cerrar una pestaña sin guardar los cambios?']
  ]},
  { id: 'H6', nombre: 'Reconocimiento antes que recuerdo', criterios: [
    ['H6.1', '¿Los nombres de los botones y menús son claros y fáciles de entender sin adivinar su función?'],
    ['H6.2', '¿El usuario puede ver las opciones y acciones disponibles sin tener que recordar dónde están?'],
    ['H6.3', '¿Existen sugerencias, mensajes emergentes (tooltips) o ejemplos visuales que ayuden al usuario a completar tareas sin esfuerzo?']
  ]},
  { id: 'H7', nombre: 'Flexibilidad y eficiencia de uso', criterios: [
    ['H7.1', '¿Existen atajos de teclado o accesos rápidos para usuarios frecuentes o avanzados?'],
    ['H7.2', '¿El usuario puede personalizar opciones para adaptar la experiencia a sus necesidades?'],
    ['H7.3', '¿El sistema ofrece sugerencias o automatización para agilizar tareas repetitivas?']
  ]},
  { id: 'H8', nombre: 'Diseño estético y minimalista', criterios: [
    ['H8.1', '¿La interfaz evita el exceso de texto o de elementos visuales innecesarios?'],
    ['H8.2', '¿Los colores, tipografías y elementos gráficos siguen una jerarquía clara que destaca lo importante?'],
    ['H8.3', '¿Los colores e imágenes ayudan a comprender la información?']
  ]},
  { id: 'H9', nombre: 'Ayudar a reconocer, diagnosticar y recuperarse de errores', criterios: [
    ['H9.1', '¿Los mensajes de error explican claramente qué pasó y cómo solucionarlo?'],
    ['H9.2', '¿Los errores pueden corregirse sin perder datos ni reiniciar el proceso desde cero?'],
    ['H9.3', '¿El sistema sugiere soluciones o enlaces a ayuda cuando ocurre un problema?']
  ]},
  { id: 'H10', nombre: 'Ayuda y documentación', criterios: [
    ['H10.1', '¿Existe una sección de ayuda o de preguntas frecuentes accesible en la interfaz?'],
    ['H10.2', '¿Las instrucciones y guías están bien organizadas y son fáciles de entender?'],
    ['H10.3', '¿El usuario puede buscar soluciones dentro de la aplicación sin salir a otro sitio web?']
  ]}
];

function crearCuestionario() {
  var form = FormApp.create('Cuestionario de evaluación heurística de usabilidad de SisTransp');
  form.setDescription(
    'Instrumento para la inspección individual de la interfaz de SisTransp por evaluadores expertos ' +
    '(Anexo Q). Basado en las diez heurísticas de Nielsen; la escala Likert de cinco niveles es una ' +
    'adaptación metodológica de la investigación.\n\n' +
    'Los resultados se registran con su código de experto (EXP1–EXP6) y se usan únicamente con fines académicos.'
  );
  form.setCollectEmail(false);
  form.setProgressBar(true);
  form.setAllowResponseEdits(true);
  form.setConfirmationMessage('Gracias. Sus respuestas fueron registradas.');

  // ---------- Sección 1: consentimiento e identificación ----------
  form.addMultipleChoiceItem()
    .setTitle('Consentimiento informado')
    .setHelpText('He sido informado/a del objetivo de la evaluación, las tareas, la duración aproximada, ' +
                 'el tratamiento codificado de mis registros y el uso académico de los resultados.')
    .setChoiceValues(['Acepto participar de forma voluntaria'])
    .setRequired(true);

  form.addSectionHeaderItem().setTitle('A. Identificación del evaluador');
  form.addListItem().setTitle('Código del experto')
    .setChoiceValues(['EXP1', 'EXP2', 'EXP3', 'EXP4', 'EXP5', 'EXP6']).setRequired(true);
  form.addTextItem().setTitle('Área de experiencia').setRequired(true);
  form.addTextItem().setTitle('Versión de SisTransp evaluada').setRequired(true);
  form.addDateItem().setTitle('Fecha de la inspección').setRequired(true);
  form.addCheckboxItem().setTitle('Perfil(es) utilizado(s) en la inspección')
    .setChoiceValues(['Administrador del Sistema', 'Administrador Universitario / Responsable de Unidad', 'Auditor'])
    .setRequired(true);
  form.addTextItem().setTitle('Navegador y resolución de pantalla')
    .setHelpText('Ejemplo: Chrome 131, 1920×1080').setRequired(true);

  // ---------- Sección 2: instrucciones y tareas ----------
  form.addPageBreakItem().setTitle('B. Instrucciones y C. Tareas de referencia')
    .setHelpText(
      'Ejecute las tareas autorizadas para el perfil asignado. Cada criterio aparece en su propia sección. ' +
      'En esta inspección solo se ejecuta en vivo la evaluación nacional LOTAIP (T4). La evaluación ' +
      'complementaria internacional (T5) se revisa sobre resultados generados previamente: no la inicie, ' +
      'ya que depende de la cuota de servicios externos de búsqueda.\n\n' +
      'Marque UNA opción según su grado de acuerdo con que la interfaz lo satisface:\n' +
      TEXTO_ESCALA + '.\n\n' +
      'Según su respuesta, el formulario le mostrará:\n' +
      '• 1, 2 o 3 → una ficha de hallazgo: describa el problema, su evidencia, el efecto sobre la tarea, ' +
      'una recomendación y su severidad de 0 a 4.\n' +
      '• NA → un campo para justificar por qué el criterio no aplica.\n' +
      '• 4 o 5 → el siguiente criterio (con 4 puede dejar una observación opcional).\n\n' +
      'Si un mismo problema ya lo registró en otro criterio, indíquelo en el campo «¿Es el mismo problema ' +
      'que el registrado en otro criterio?» (por ejemplo: H5.2) para no contarlo dos veces.\n\n' +
      'Escala de severidad: 0 = Sin problema · 1 = Cosmético · 2 = Menor · 3 = Mayor · 4 = Crítico. ' +
      'Considere la frecuencia, el impacto y la persistencia del problema.'
    );
  form.addCheckboxItem().setTitle('Tareas de referencia realizadas')
    .setChoiceValues(TAREAS).setRequired(true);

  // ---------- D. Criterios: una sección por criterio + hallazgo + NA ----------
  var bloques = [];
  HEURISTICAS.forEach(function (h) {
    h.criterios.forEach(function (c) {
      var cod = c[0];

      // Sección del criterio
      var pagCriterio = form.addPageBreakItem()
        .setTitle('D. ' + cod + ' · ' + h.id + '. ' + h.nombre)
        .setHelpText('Escala: ' + TEXTO_ESCALA + '.');
      var likert = form.addMultipleChoiceItem()
        .setTitle(cod + '. ' + c[1])
        .setRequired(true);
      form.addParagraphTextItem()
        .setTitle(cod + ' – Observación (opcional)')
        .setHelpText('Solo si marcó 4 y desea registrar una observación menor.');

      // Sección de hallazgo (respuestas 1–3)
      var pagHallazgo = form.addPageBreakItem()
        .setTitle(cod + ' – Hallazgo')
        .setHelpText('Usted valoró ' + cod + ' con 1, 2 o 3. Documente el problema que motiva la valoración.');
      form.addCheckboxItem().setTitle(cod + ' – Tarea(s) donde se observó')
        .setChoiceValues(TAREAS).setRequired(true);
      form.addTextItem().setTitle(cod + ' – Perfil y pantalla')
        .setHelpText('Ejemplo: Auditor – Reportes').setRequired(true);
      form.addParagraphTextItem().setTitle(cod + ' – Descripción del problema').setRequired(true);
      form.addParagraphTextItem().setTitle(cod + ' – Evidencia: pasos para reproducirlo').setRequired(true);
      form.addTextItem().setTitle(cod + ' – Enlace a la captura de pantalla')
        .setHelpText('Enlace de Drive u otro servicio (opcional).');
      form.addCheckboxItem().setTitle(cod + ' – Efecto sobre la tarea')
        .setChoiceValues(['Retraso', 'Error', 'Abandono de la tarea', 'Confusión'])
        .showOtherOption(true).setRequired(true);
      form.addParagraphTextItem().setTitle(cod + ' – Recomendación de corrección').setRequired(true);
      form.addMultipleChoiceItem().setTitle(cod + ' – Severidad del problema (0 a 4)')
        .setHelpText('Considere la frecuencia, el impacto y la persistencia del problema.')
        .setChoiceValues(SEVERIDAD).setRequired(true);
      form.addTextItem().setTitle(cod + ' – ¿Es el mismo problema que el registrado en otro criterio?')
        .setHelpText('Opcional. Escriba el código del criterio donde ya lo describió (ej.: H5.2). ' +
                     'Si son varios, sepárelos con comas.')
        .setValidation(FormApp.createTextValidation()
          .requireTextMatchesPattern('^\\s*H(10|[1-9])\\.[1-3](\\s*,\\s*H(10|[1-9])\\.[1-3])*\\s*$')
          .setHelpText('Use el formato H5.2 (o H5.2, H9.1 si son varios).')
          .build());

      // Sección de justificación (respuesta NA)
      var pagNA = form.addPageBreakItem()
        .setTitle(cod + ' – Justificación de No aplica')
        .setHelpText('Usted marcó NA en ' + cod + '.');
      form.addParagraphTextItem()
        .setTitle(cod + ' – ¿Por qué el criterio no aplica a la función o perfil evaluado?')
        .setRequired(true);

      bloques.push({ pagCriterio: pagCriterio, likert: likert, pagHallazgo: pagHallazgo, pagNA: pagNA });
    });
  });

  // ---------- Cierre ----------
  var cierre = form.addPageBreakItem().setTitle('Comentarios finales');
  form.addParagraphTextItem().setTitle('Observaciones generales sobre la usabilidad de SisTransp (opcional)');

  // ---------- Navegación condicional ----------
  bloques.forEach(function (b, i) {
    var siguiente = (i + 1 < bloques.length) ? bloques[i + 1].pagCriterio : cierre;
    var q = b.likert;
    q.setChoices([
      q.createChoice(ESCALA.r1, b.pagHallazgo),
      q.createChoice(ESCALA.r2, b.pagHallazgo),
      q.createChoice(ESCALA.r3, b.pagHallazgo),
      q.createChoice(ESCALA.r4, siguiente),
      q.createChoice(ESCALA.r5, siguiente),
      q.createChoice(ESCALA.na, b.pagNA)
    ]);
    // En Google Forms el salto de una sección se define en el salto de página que la sigue:
    // al terminar la ficha de hallazgo se omite la sección NA y se pasa al siguiente criterio.
    b.pagNA.setGoToPage(siguiente);
    // La sección NA continúa de forma lineal al siguiente criterio (o al cierre).
  });

  // ---------- Hoja de respuestas ----------
  var hoja = SpreadsheetApp.create('Respuestas – Cuestionario heurístico SisTransp');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, hoja.getId());

  Logger.log('Editar formulario: ' + form.getEditUrl());
  Logger.log('Enlace para los expertos: ' + form.getPublishedUrl());
  Logger.log('Hoja de respuestas: ' + hoja.getUrl());
}
