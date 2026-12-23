import type { Pais } from '../types/commons/location'
import type { PaginationInfo } from '../types/data-table'
export interface Contenedor {
    id: number
    mes: string
    id_pais: number
    carga: string
    /** Parte del consolidado partido: A | B | … | J. Null = no partido. */
    parte?: string | null
    /** Id del consolidado original (parte A). Null = normal. */
    id_contenedor_origen?: number | null
    f_puerto: string
    f_entrega: string
    empresa: string
    estado: string
    f_cierre: string
    lista_embarque_url: string
    bl_file_url: string
    factura_general_url: string
    estado_china: string
    estado_documentacion: string
    /** Estado del flujo Finanzas (PENDIENTE | COMPLETADO). */
    estado_finanzas?: string
    tipo_carga: string  
    naviera: string
    tipo_contenedor: string
    cubicaje_maximo?: number
    canal_control: string
    numero_dua: string
    fecha_zarpe: string
    fecha_arribo: string
    fecha_declaracion: string
    fecha_levante: string
    valor_fob: string
    valor_flete: string
    costo_destino: string
    ajuste_valor: string
    multa: string
    observaciones: string
    limite_cbm_imo?: number
    /** CBM IMO calculado (org 1: calculadora; socios: proveedores resumen). */
    cbm_total_imo?: number | string
    /** TC Yuan vigente del consolidado (Coordinación). */
    tc_yuan?: number | null
    pais: Pais
    organizacion_id?: number
    organizacion?: {
        id: number
        nombre: string
    } | null
    /** Estado del permiso por tipo (backend puede enviar cuando role=Coordinación/Documentación). */
    estado_permiso_por_tipo?: Array<{ id_tipo_permiso?: number; nombre_permiso: string; estado: string }>
}
export interface ContenedorResponse {
    success: boolean
    data: Contenedor[],
    pagination: PaginationInfo
    filters?: {
        anios?: number[]
        organizaciones?: Array<{ id: number; nombre: string }>
        empresas?: string[]
        paises?: Array<{ label: string; value: string }>
    }
    /** Opciones de año, país, empresa y estado con su conteo (con los demás filtros aplicados). */
    facets?: ContenedorFacets
    /** Total antes de los filtros de la barra (el «X de Y»). */
    facets_total?: number
}

export interface ContenedorFacetOption {
    value: string
    label: string
    count: number
}

export type ContenedorFacetKey = 'anio' | 'id_pais' | 'empresa' | 'estado_china' | 'mes'

export type ContenedorFacets = Record<ContenedorFacetKey, ContenedorFacetOption[]>

/** Item del endpoint valid-containers-documentacion (dropdown permisos). */
export interface ValidContainersDocumentacionItem {
    id: number
    carga?: string | number
}

/** Respuesta GET .../contenedor/valid-containers-documentacion */
export interface ValidContainersDocumentacionResponse {
    success?: boolean
    data: ValidContainersDocumentacionItem[]
}

export interface ContenedorFilters {
   /** Uno o varios estados (barra de filtros de Almacén China: selección múltiple). */
   estado_china?: string | string[]
   /** Año de f_inicio del consolidado (`todos` = sin filtro). */
   anio?: string | string[]
   /** Estado finanzas (`todos` = sin filtro). */
   estado_finanzas?: string | string[]
   /** Mes del consolidado (ENERO…), uno o varios (`todos` = sin filtro). */
   mes?: string | string[]
   /** Org 1: filtrar consolidados por organización (`todos` = sin filtro). */
   organizacion_id?: string
   /** Almacén: filtrar por empresa del consolidado (`todos` = sin filtro). */
   empresa?: string | string[]
   /** Filtrar por país del consolidado (`todos` = sin filtro). */
   id_pais?: string | string[]
   search?: string
   completado?: boolean|false
}
export interface ContenedorPasos {
    id: number
    name:string
    status:string
    iconURL:string
}
export interface ContenedorPasosResponse {
    success: boolean
    data: ContenedorPasos[]
}