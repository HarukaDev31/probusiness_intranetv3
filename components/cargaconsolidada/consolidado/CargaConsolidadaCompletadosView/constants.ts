export const DEFAULT_BASE_PATH = '/cargaconsolidada/completados'
export const GINO_USER_ID = 28791

/** Paginación de Completados para Almacén consolidado. */
export const ALMACEN_PAGINATION_OPTIONS = [10] as const
export const ALMACEN_ITEMS_PER_PAGE = 10

export const ALMACEN_STATUS_OPTIONS = [
  { label: 'Todos', value: 'todos' },
  { label: 'WAITING', value: 'WAITING' },
  { label: 'RECEIVING', value: 'RECEIVING' },
  { label: 'FINISH', value: 'FINISH' },
  // Completados con las 3 etapas listas (el back lo marca con china_cerrado_at).
  { label: 'CLOSED', value: 'CERRADO' },
] as const

export const CHINA_STATUS_OPTIONS = [
  { label: 'PENDIENTE', value: 'PENDIENTE' },
  { label: 'RECIBIENDO', value: 'RECIBIENDO' },
  { label: 'COMPLETADO', value: 'COMPLETADO' },
] as const

export const FINANZAS_STATUS_OPTIONS = [
  { label: 'Todos', value: 'todos' },
  { label: 'PENDIENTE', value: 'PENDIENTE' },
  { label: 'COMPLETADO', value: 'COMPLETADO' },
] as const

export const ESTADO_LABEL_MAP_ALMACEN: Record<string, string> = {
  PENDIENTE: 'WAITING',
  RECIBIENDO: 'RECEIVING',
  COMPLETADO: 'FINISH',
  CERRADO: 'CLOSED',
  WAITING: 'WAITING',
  RECEIVING: 'RECEIVING',
  FINISH: 'FINISH',
  CLOSED: 'CLOSED',
}

export const ESTADO_LABEL_MAP_DEFAULT: Record<string, string> = {
  WAITING: 'PENDIENTE',
  RECEIVING: 'RECIBIENDO',
  FINISH: 'COMPLETADO',
  PENDIENTE: 'PENDIENTE',
  RECIBIENDO: 'RECIBIENDO',
  COMPLETADO: 'COMPLETADO',
  CERRADO: 'CERRADO',
}

/** Encargado China ve los mismos estados del almacén, en español. */
export const ESTADO_LABEL_MAP_ENCARGADO: Record<string, string> = ESTADO_LABEL_MAP_DEFAULT
