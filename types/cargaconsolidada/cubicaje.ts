export interface CubicajeOpcion {
  label: string
  value: string
  cbm: number
}

export interface CubicajePendiente {
  id: number
  carga: string
  f_cierre: string
  dias_para_cierre: number
  cbm_confirmado: number
  cubicaje_maximo: number
  tipo_contenedor: string | null
}

export interface CubicajePendientesResponse {
  success: boolean
  data: CubicajePendiente[]
  opciones: CubicajeOpcion[]
  message?: string
}

export interface CubicajeDefinido {
  id: number
  tipo_contenedor: string
  cubicaje_maximo: number
  cbm_confirmado: number
  progreso: number
}

export interface CubicajeDefinirResponse {
  success: boolean
  data: CubicajeDefinido
  message?: string
}
