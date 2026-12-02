import type { Contenedor, ContenedorPasosResponse, ContenedorResponse, ValidContainersDocumentacionResponse } from '../../types/cargaconsolidada/contenedor'
import { BaseService } from '../base/BaseService'
export interface ConsolidadoParams {
    page?: number
    limit?: number
    search?: string
    estado_china?: string | string[]
    /** Año de f_inicio del consolidado. */
    anio?: string | string[]
    /** Estado finanzas del consolidado. */
    estado_finanzas?: string | string[]
    /** Mes del consolidado (ENERO…). */
    mes?: string | string[]
    completado?: boolean | false
    /** Filtrar por estado de documentación (ej. PENDIENTE). */
    estado_documentacion?: string
    /** Rol de vista (ej. Coordinación, Documentacion). Si el token es Jefe Importación, el backend usará este rol. */
    role?: string
    /** Org 1: filtrar por organización. */
    organizacion_id?: string
    /** Almacén: filtrar por empresa del consolidado. */
    empresa?: string | string[]
    /** Filtrar por país del consolidado. */
    id_pais?: string | string[]
}

/** Varios valores van como `clave[]` (PHP los recibe como lista); uno solo, como antes. */
function putFilter(target: Record<string, unknown>, key: string, value: string | string[] | undefined) {
    if (Array.isArray(value)) {
        const values = value.map((item) => String(item).trim()).filter((item) => item && item !== 'todos')
        if (values.length) target[`${key}[]`] = values
        return
    }
    if (value && value.trim() && value !== 'todos') target[key] = value.trim()
}

export class ConsolidadoService extends BaseService {
    private static baseUrl = 'api/carga-consolidada/contenedor'
    private static instance: ConsolidadoService
    private constructor() {
        super()
    }
    public static getInstance(): ConsolidadoService {
        if (!ConsolidadoService.instance) {
          ConsolidadoService.instance = new ConsolidadoService()
        }
        return ConsolidadoService.instance
      }
    /** Exporta a Excel el listado de consolidados con los mismos filtros de la tabla (todas las páginas). */
    static async exportConsolidadoList(params: ConsolidadoParams = {}): Promise<Blob> {
        try {
            const query = new URLSearchParams()
            Object.entries(params).forEach(([key, value]) => {
                if (key === 'page' || key === 'limit') return
                if (value === undefined || value === null) return
                if (Array.isArray(value)) {
                    value.map((item) => String(item).trim()).filter((item) => item && item !== 'todos').forEach((item) => query.append(`${key}[]`, item))
                    return
                }
                const text = String(value).trim()
                if (text === '' || text === 'todos') return
                query.append(key, text)
            })
            return await this.apiCall<Blob>(`${this.baseUrl}/export-list?${query.toString()}`, {
                method: 'GET',
                responseType: 'blob',
                headers: {
                    Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                }
            })
        } catch (error) {
            console.error('Error en ConsolidadoService.exportConsolidadoList:', error)
            throw error
        }
    }

    /** Reporte de marketing (Excel) de un contenedor: logística de cotización preliminar o final. */
    static async downloadReporteMarketing(id: number, tipo: 'preliminar' | 'final'): Promise<Blob> {
        try {
            return await this.apiCall<Blob>(`${this.baseUrl}/${id}/reporte-marketing?tipo=${tipo}`, {
                method: 'GET',
                responseType: 'blob',
                headers: {
                    Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                }
            })
        } catch (error) {
            console.error('Error en ConsolidadoService.downloadReporteMarketing:', error)
            throw error
        }
    }

    static async getConsolidadoData(params: ConsolidadoParams = {}): Promise<ContenedorResponse> {
        try {
            // Validar y limpiar parámetros
            const cleanParams: any = {}

            if (params.page && params.page > 0) {
                cleanParams.page = params.page
            }

            if (params.limit && params.limit > 0) {
                cleanParams.limit = params.limit
            }

            if (params.search && params.search.trim()) {
                cleanParams.search = params.search.trim()
            }

            putFilter(cleanParams, 'estado_china', params.estado_china)

            putFilter(cleanParams, 'anio', params.anio)

            putFilter(cleanParams, 'estado_finanzas', params.estado_finanzas)

            putFilter(cleanParams, 'mes', params.mes)

            if (params.completado !== undefined && params.completado !== null) {
                cleanParams.completado = params.completado
            }

            if (params.estado_documentacion && params.estado_documentacion.trim()) {
                cleanParams.estado_documentacion = params.estado_documentacion.trim()
            }

            if (params.role && params.role.trim()) {
                cleanParams.role = params.role.trim()
            }

            if (params.organizacion_id && params.organizacion_id.trim() && params.organizacion_id !== 'todos') {
                cleanParams.organizacion_id = params.organizacion_id.trim()
            }

            putFilter(cleanParams, 'empresa', params.empresa)

            putFilter(cleanParams, 'id_pais', params.id_pais)

            const response = await this.apiCall<ContenedorResponse>(`${this.baseUrl}`, {
                method: 'GET',
                params: cleanParams
            })

            return response
        } catch (error) {
            console.error('Error en ConsolidadoService.getConsolidadoData:', error)
            throw error
        }
    }

    static async getConsolidadoById(id: number): Promise<Contenedor> {
        try {
            const response = await this.apiCall<{ success: boolean, data: Contenedor }>(`${this.baseUrl}/${id}`, {
                method: 'GET'
            })
            return response.data
        } catch (error) {
            console.error('Error en ConsolidadoService.getConsolidadoById:', error)
            throw error
        }
    }

    static async getConsolidadoPasos(id: number, role?: string, completado?: boolean): Promise<ContenedorPasosResponse> {
        try {
            const params: Record<string, string> = {}
            if (role && role.trim()) params.role = role.trim()
            if (completado) params.completado = '1'
            const qs = Object.keys(params).length ? '?' + new URLSearchParams(params).toString() : ''
            const response = await this.apiCall<ContenedorPasosResponse>(`${this.baseUrl}/pasos/${id}${qs}`, {
                method: 'GET'
            })
            return response
        } catch (error) {
            console.error('Error en ConsolidadoService.getConsolidadoPasos:', error)
            throw error
        }
    }

    static async getEmpresasCreadas(): Promise<{ success: boolean; data: { label: string; value: string }[] }> {
        const response = await this.apiCall<{ success: boolean; data: { label: string; value: string }[] }>(
            `${this.baseUrl}/empresas`,
            { method: 'GET' }
        )
        return response
    }

    /** Números de carga del año indicado (la numeración reinicia cada año); sin año, el actual. */
    static async getValidContainers(anio?: number): Promise<any> {
        try {
            const query = anio ? `?anio=${anio}` : ''
            const response = await this.apiCall<any>(`${this.baseUrl}/valid-containers${query}`, {
                method: 'GET'
            })
            return response
        } catch (error) {
            console.error('Error en ConsolidadoService.getValidContainers:', error)
            throw error
        }
    }

    /**
     * Consolidados con documentación no completada (modal crear/editar trámite).
     * GET api/carga-consolidada/contenedor/valid-containers-documentacion
     */
    static async getValidContainersDocumentacion(): Promise<ValidContainersDocumentacionResponse> {
        const response = await this.apiCall<ValidContainersDocumentacionResponse>(`${this.baseUrl}/valid-containers-documentacion`, {
            method: 'GET'
        })
        return response
    }

    /** GET TC Yuan global (barra superior vista consolidados). */
    static async getTcYuanGlobal(): Promise<{ success: boolean; tc_yuan: number | null }> {
        const response = await this.apiCall<{ success: boolean; tc_yuan: number | null }>(`${this.baseUrl}/tc-yuan-global`, { method: 'GET' })
        return response
    }

    /** POST TC Yuan global (guardar desde barra superior). */
    static async updateTcYuanGlobal(tcYuan: number | null): Promise<{ success: boolean; tc_yuan: number | null }> {
        const response = await this.apiCall<{ success: boolean; tc_yuan: number | null }>(`${this.baseUrl}/tc-yuan-global`, {
            method: 'POST',
            body: { tc_yuan: tcYuan }
        })
        return response
    }

    static async getPaisesHabilitados(): Promise<{ success: boolean; data: { value: number; label: string }[] }> {
        try {
            return await this.apiCall<{ success: boolean; data: { value: number; label: string }[] }>(`${this.baseUrl}/paises`, {
                method: 'GET'
            })
        } catch (error) {
            console.error('Error en ConsolidadoService.getPaisesHabilitados:', error)
            throw error
        }
    }

    static async getContenedoresDisponibles(params?: { id_pais?: number; id_contenedor_origen?: number }): Promise<any> {
        try {
            const query: Record<string, string> = {}
            if (params?.id_pais) query.id_pais = String(params.id_pais)
            if (params?.id_contenedor_origen) query.id_contenedor_origen = String(params.id_contenedor_origen)
            const qs = Object.keys(query).length ? '?' + new URLSearchParams(query).toString() : ''
            const response = await this.apiCall<any>(`${this.baseUrl}/cargas-disponibles${qs}`, {
                method: 'GET'
            })
            return response
        } catch (error) {
            console.error('Error en ConsolidadoService.getContenedoresDisponibles:', error)
            throw error
        }
    }
    static async moveCotizacion(payload: any): Promise<any> {
        try {
            if(payload.isFromCalculadora){
                const response = await this.apiCall<any>(`${this.baseUrl}/move-cotizacion-calculadora`, {
                    method: 'POST',
                    body: payload
                })
                return response
            }
            const response = await this.apiCall<any>(`${this.baseUrl}/move-cotizacion`, {
                method: 'POST',
                body: payload
            })
            return response
        } catch (error) {
            console.error('Error en ConsolidadoService.moveCotizacion:', error)
            throw error
        }
    }
    static async createConsolidado(payload: any): Promise<any> {
        try {
            const response = await this.apiCall<any>(`${this.baseUrl}`, {
                method: 'POST',
                body: payload
            })
            return response
        } catch (error) {
            console.error('Error en ConsolidadoService.createConsolidado:', error)
            throw error
        }
    }

    static async deleteConsolidado(id: number): Promise<{ success: boolean }> {
        try {
            const response = await this.apiCall<{ success: boolean }>(`${this.baseUrl}/${id}`, {
                method: 'DELETE'
            })
            return response
        } catch (error) {
            console.error('Error en ConsolidadoService.deleteConsolidado:', error)
            throw error
        }
    }

    /** Parte el contenedor en N subconsolidados (2–10). Sin cotizaciones/proveedores. */
    static async partirConsolidado(id: number, cantidad: number): Promise<{
        success: boolean
        message?: string
        data?: {
            original: { id: number; carga: string; parte: string }
            contenedores: Array<{ id: number; carga: string; parte: string }>
        }
    }> {
        const response = await this.apiCall<{
            success: boolean
            message?: string
            data?: {
                original: { id: number; carga: string; parte: string }
                contenedores: Array<{ id: number; carga: string; parte: string }>
            }
        }>(`${this.baseUrl}/${id}/partir`, {
            method: 'POST',
            body: { cantidad }
        })
        return response
    }

    static async updateEstadoDocumentacion(data: any): Promise<any> {
        try {
            const response = await this.apiCall<any>(`${this.baseUrl}/estado-documentacion`, {
                method: 'POST',
                body: data
            })
            return response
        }
        catch (error) {
            console.error('Error en ConsolidadoService.updateEstadoDocumentacion:', error)
            throw error
        }
    }

    static async updateEstadoFinanzas(data: { id: number; estado_finanzas: string }): Promise<{
        success: boolean
        message?: string
        data?: { id: number; estado_finanzas: string }
    }> {
        try {
            return await this.apiCall(`${this.baseUrl}/estado-finanzas`, {
                method: 'POST',
                body: data,
            })
        } catch (error) {
            console.error('Error en ConsolidadoService.updateEstadoFinanzas:', error)
            throw error
        }
    }

    static async uploadPackingList(data: any): Promise<any> {
        try {
            const response = await this.apiCall<any>(`${this.baseUrl}/packing-list`, {
                method: 'POST',
                
                body: data
            })
            return response
        }
        catch (error) {
            console.error('Error en ConsolidadoService.uploadPackingList:', error)
            throw error
        }
    }
    static async uploadPackingReal(data: FormData): Promise<any> {
        try {
            return await this.apiCall<any>(`${this.baseUrl}/packing-real`, {
                method: 'POST',
                body: data
            })
        } catch (error) {
            console.error('Error en ConsolidadoService.uploadPackingReal:', error)
            throw error
        }
    }
    static async deletePackingReal(id: number): Promise<any> {
        try {
            return await this.apiCall<any>(`${this.baseUrl}/packing-real/${id}`, {
                method: 'DELETE'
            })
        } catch (error) {
            console.error('Error en ConsolidadoService.deletePackingReal:', error)
            throw error
        }
    }
    static async deletePackingList(id: number): Promise<any> {
        try {
            const response = await this.apiCall<any>(`${this.baseUrl}/packing-list/${id}`, {
                method: 'DELETE'
            })
            return response
        }
        catch (error) {
            console.error('Error en ConsolidadoService.deletePackingList:', error)
            throw error
        }
    }
}

export default ConsolidadoService 