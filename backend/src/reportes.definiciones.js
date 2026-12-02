// Definicion de los 8 reportes estrategicos (Entrega 1, seccion 1.5 y 2.2).
// Cada reporte llama a una funcion de la base de datos (db/05_consultas.sql).
//
// COMO AGREGAR O AJUSTAR UN REPORTE
//   codigo    identificador en la URL (rep-01 ... rep-08)
//   titulo    titulo de la cabecera del reporte
//   perfiles  quien puede verlo
//   funcion   nombre de la funcion SQL y sus parametros (en el mismo orden que la funcion)
//   columnas  columnas del cuerpo: campo (nombre que devuelve la funcion), titulo y tipo de formato
//   totales   agregados del pie: { campo, fn: 'sum' | 'avg' | 'max' | 'min' }
//   orden     columna por la que se ordena al inicio
//
// Tipos de parametro: fecha | entero | texto | estado (lista de estados) | categoria (lista de categorias)
//                     | opciones (lista fija: se indica en "opciones")
// Tipos de columna:   texto | numero | decimal | moneda | porcentaje | fecha | fechahora | estado

const NIVELES = ['bajo', 'medio', 'crítico'];

export const REPORTES = [
  {
    codigo: 'rep-01',
    titulo: 'Afluencia y demanda por hito y ruta',
    descripcion: 'Qué atractivos concentran visitantes, para priorizar inversión y conservación.',
    perfiles: ['funcionario', 'admin'],
    funcion: 'rep_afluencia_hito',
    params: [
      { nombre: 'desde', etiqueta: 'Desde', tipo: 'fecha' },
      { nombre: 'hasta', etiqueta: 'Hasta', tipo: 'fecha' },
      { nombre: 'id_estado', etiqueta: 'Estado', tipo: 'estado' },
      { nombre: 'id_cat', etiqueta: 'Categoría', tipo: 'categoria' },
    ],
    columnas: [
      { campo: 'ranking', titulo: 'Ranking', tipo: 'numero' },
      { campo: 'hito', titulo: 'Hito', tipo: 'texto' },
      { campo: 'estado', titulo: 'Estado', tipo: 'texto' },
      { campo: 'municipio', titulo: 'Municipio', tipo: 'texto' },
      { campo: 'n_evaluaciones', titulo: 'Evaluaciones verificadas', tipo: 'numero' },
      { campo: 'n_canjes', titulo: 'Credenciales canjeadas', tipo: 'numero' },
      { campo: 'calificacion_promedio', titulo: 'Calificación promedio', tipo: 'decimal' },
    ],
    totales: [
      { campo: 'n_evaluaciones', fn: 'sum' }, { campo: 'n_canjes', fn: 'sum' },
      { campo: 'calificacion_promedio', fn: 'avg' },
    ],
    orden: 'ranking',
  },
  {
    codigo: 'rep-02',
    titulo: 'Estado de conservación de hitos',
    descripcion: 'Hitos en restauración o clausurados, para planificar el mantenimiento.',
    perfiles: ['funcionario', 'admin'],
    funcion: 'rep_conservacion_hitos',
    params: [
      { nombre: 'estado_operativo', etiqueta: 'Estado operativo', tipo: 'opciones',
        opciones: ['disponible', 'en restauración', 'clausurado temporalmente', 'cerrado permanentemente'] },
      { nombre: 'id_estado', etiqueta: 'Estado federal', tipo: 'estado' },
    ],
    columnas: [
      { campo: 'hito', titulo: 'Hito', tipo: 'texto' },
      { campo: 'estado', titulo: 'Estado', tipo: 'texto' },
      { campo: 'categorias', titulo: 'Categorías', tipo: 'texto' },
      { campo: 'estado_operativo', titulo: 'Estado operativo', tipo: 'estado' },
      { campo: 'incidencias_activas', titulo: 'Incidencias activas', tipo: 'numero' },
      { campo: 'dias_en_estado', titulo: 'Días en el estado actual', tipo: 'numero' },
    ],
    totales: [{ campo: 'incidencias_activas', fn: 'sum' }],
    orden: 'dias_en_estado',
  },
  {
    codigo: 'rep-03',
    titulo: 'Incidencias por severidad y vía',
    descripcion: 'Priorizar incidencias críticas y detectar las vencidas sin prórroga.',
    perfiles: ['funcionario', 'admin'],
    funcion: 'rep_incidencias',
    params: [
      { nombre: 'nivel', etiqueta: 'Severidad', tipo: 'opciones', opciones: NIVELES },
      { nombre: 'estado_reporte', etiqueta: 'Estado del reporte', tipo: 'opciones', opciones: ['preliminar', 'activo', 'resuelto'] },
      { nombre: 'desde', etiqueta: 'Desde', tipo: 'fecha' },
      { nombre: 'hasta', etiqueta: 'Hasta', tipo: 'fecha' },
    ],
    columnas: [
      { campo: 'num_reporte', titulo: 'Nº de reporte', tipo: 'numero' },
      { campo: 'tipo_objeto', titulo: 'Tipo', tipo: 'texto' },
      { campo: 'objeto', titulo: 'Hito o vía', tipo: 'texto' },
      { campo: 'nivel', titulo: 'Severidad', tipo: 'estado' },
      { campo: 'estado_reporte', titulo: 'Estado', tipo: 'estado' },
      { campo: 'reportado_por', titulo: 'Reportado por', tipo: 'texto' },
      { campo: 'fecha_deteccion', titulo: 'Fecha', tipo: 'fechahora' },
      { campo: 'resolucion_estimada', titulo: 'Resolución estimada', tipo: 'fechahora' },
      { campo: 'dias_atraso', titulo: 'Días de atraso', tipo: 'numero' },
    ],
    totales: [{ campo: 'dias_atraso', fn: 'max' }],
    orden: 'num_reporte',
  },
  {
    codigo: 'rep-04',
    titulo: 'Ranking de rutas por calidad y seguridad',
    descripcion: 'Orienta la elección de rutas y detecta las de baja seguridad percibida.',
    perfiles: ['visitante', 'funcionario', 'admin'],
    funcion: 'rep_ranking_rutas',
    params: [
      { nombre: 'id_cat', etiqueta: 'Categoría', tipo: 'categoria' },
      { nombre: 'id_estado', etiqueta: 'Estado de origen', tipo: 'estado' },
      { nombre: 'min_evaluaciones', etiqueta: 'Mínimo de evaluaciones', tipo: 'entero', porDefecto: 1 },
    ],
    columnas: [
      { campo: 'ranking', titulo: 'Ranking', tipo: 'numero' },
      { campo: 'ruta', titulo: 'Ruta', tipo: 'texto' },
      { campo: 'estado_origen', titulo: 'Estado de origen', tipo: 'texto' },
      { campo: 'municipio_origen', titulo: 'Municipio de origen', tipo: 'texto' },
      { campo: 'calificacion_promedio', titulo: 'Calificación promedio', tipo: 'decimal' },
      { campo: 'seguridad_promedio', titulo: 'Seguridad percibida', tipo: 'decimal' },
      { campo: 'n_evaluaciones', titulo: 'Evaluaciones', tipo: 'numero' },
    ],
    totales: [{ campo: 'n_evaluaciones', fn: 'sum' }],
    orden: 'ranking',
  },
  {
    codigo: 'rep-05',
    titulo: 'Desempeño de guías',
    descripcion: 'Certificar y contratar guías con base en resultados.',
    perfiles: ['funcionario', 'comercio', 'admin'],
    funcion: 'rep_desempeno_guias',
    params: [
      { nombre: 'zona', etiqueta: 'Zona', tipo: 'texto' },
      { nombre: 'idioma', etiqueta: 'Idioma', tipo: 'texto' },
      { nombre: 'especialidad', etiqueta: 'Especialidad', tipo: 'texto' },
    ],
    columnas: [
      { campo: 'nrtn', titulo: 'RTN', tipo: 'texto' },
      { campo: 'licencia', titulo: 'Licencia', tipo: 'texto' },
      { campo: 'zona', titulo: 'Zona', tipo: 'texto' },
      { campo: 'acreditacion', titulo: 'Acreditación', tipo: 'texto' },
      { campo: 'anios_trayectoria', titulo: 'Años de trayectoria', tipo: 'numero' },
      { campo: 'tarifa_hora', titulo: 'Tarifa por hora', tipo: 'moneda' },
      { campo: 'idiomas', titulo: 'Idiomas', tipo: 'texto' },
      { campo: 'rutas_dirigidas', titulo: 'Rutas dirigidas', tipo: 'numero' },
      { campo: 'experiencias', titulo: 'Experiencias', tipo: 'numero' },
      { campo: 'calificacion_promedio', titulo: 'Calificación promedio', tipo: 'decimal' },
      { campo: 'puntaje_reputacion', titulo: 'Puntaje de reputación', tipo: 'decimal' },
    ],
    totales: [{ campo: 'rutas_dirigidas', fn: 'sum' }, { campo: 'puntaje_reputacion', fn: 'avg' }],
    orden: 'puntaje_reputacion',
    ordenDesc: true,
  },
  {
    codigo: 'rep-06',
    titulo: 'Ventas de credenciales e ingresos',
    descripcion: 'Medir ingresos y tasas de canje, cancelación y vencimiento.',
    perfiles: ['comercio', 'funcionario', 'admin'],
    funcion: 'rep_ventas_credenciales',
    params: [
      { nombre: 'desde', etiqueta: 'Desde', tipo: 'fecha' },
      { nombre: 'hasta', etiqueta: 'Hasta', tipo: 'fecha' },
      { nombre: 'id_comercio', etiqueta: 'Comercio (id)', tipo: 'entero' },
      { nombre: 'tipo', etiqueta: 'Hito o servicio', tipo: 'opciones', opciones: ['hito', 'servicio'] },
    ],
    columnas: [
      { campo: 'tipo_objeto', titulo: 'Tipo', tipo: 'texto' },
      { campo: 'objeto', titulo: 'Hito o servicio', tipo: 'texto' },
      { campo: 'emitidas', titulo: 'Emitidas', tipo: 'numero' },
      { campo: 'canjeadas', titulo: 'Canjeadas', tipo: 'numero' },
      { campo: 'canceladas', titulo: 'Canceladas', tipo: 'numero' },
      { campo: 'vencidas', titulo: 'Vencidas', tipo: 'numero' },
      { campo: 'ingreso_total', titulo: 'Ingreso total', tipo: 'moneda' },
      { campo: 'tasa_canje', titulo: 'Tasa de canje', tipo: 'porcentaje' },
    ],
    totales: [
      { campo: 'emitidas', fn: 'sum' }, { campo: 'canjeadas', fn: 'sum' }, { campo: 'canceladas', fn: 'sum' },
      { campo: 'vencidas', fn: 'sum' }, { campo: 'ingreso_total', fn: 'sum' },
    ],
    orden: 'ingreso_total',
    ordenDesc: true,
  },
  {
    codigo: 'rep-07',
    titulo: 'Accesibilidad y estado del transporte',
    descripcion: 'Paradas sin adecuación para discapacidad o con vía cerrada.',
    perfiles: ['funcionario', 'admin'],
    funcion: 'rep_accesibilidad_transporte',
    params: [
      { nombre: 'modalidad', etiqueta: 'Modalidad', tipo: 'opciones', opciones: ['metro', 'autobús', 'embarcadero', 'teleférico'] },
      { nombre: 'estado', etiqueta: 'Estado', tipo: 'opciones', opciones: ['activa', 'en mantenimiento', 'fuera de servicio'] },
      { nombre: 'adecuacion', etiqueta: 'Adecuación', tipo: 'opciones', opciones: ['total', 'parcial', 'ninguna'] },
    ],
    columnas: [
      { campo: 'cod_parada', titulo: 'Código', tipo: 'texto' },
      { campo: 'nombre_descrip', titulo: 'Parada', tipo: 'texto' },
      { campo: 'modalidad', titulo: 'Modalidad', tipo: 'texto' },
      { campo: 'tarifa', titulo: 'Tarifa', tipo: 'moneda' },
      { campo: 'nivel_adecuacion', titulo: 'Adecuación', tipo: 'estado' },
      { campo: 'estado_operativo', titulo: 'Estado', tipo: 'estado' },
      { campo: 'tipo_via', titulo: 'Tipo de vía', tipo: 'texto' },
      { campo: 'condicion_via', titulo: 'Condición de la vía', tipo: 'texto' },
      { campo: 'alerta', titulo: 'Alerta', tipo: 'texto' },
    ],
    totales: [],
    orden: 'cod_parada',
  },
  {
    codigo: 'rep-08',
    titulo: 'Cobertura de realidad aumentada',
    descripcion: 'Qué hitos tienen anclajes y recursos 3D, y cuánto almacenamiento usan.',
    perfiles: ['admin'],
    funcion: 'rep_cobertura_ra',
    params: [
      { nombre: 'id_estado', etiqueta: 'Estado', tipo: 'estado' },
      { nombre: 'id_cat', etiqueta: 'Categoría', tipo: 'categoria' },
    ],
    columnas: [
      { campo: 'hito', titulo: 'Hito', tipo: 'texto' },
      { campo: 'estado', titulo: 'Estado', tipo: 'texto' },
      { campo: 'n_anclajes', titulo: 'Anclajes', tipo: 'numero' },
      { campo: 'n_recursos', titulo: 'Recursos 3D', tipo: 'numero' },
      { campo: 'formatos', titulo: 'Formatos', tipo: 'texto' },
      { campo: 'bytes_total', titulo: 'Tamaño total (bytes)', tipo: 'numero' },
    ],
    totales: [
      { campo: 'n_anclajes', fn: 'sum' }, { campo: 'n_recursos', fn: 'sum' }, { campo: 'bytes_total', fn: 'sum' },
    ],
    orden: 'n_anclajes',
    ordenDesc: true,
  },
];
