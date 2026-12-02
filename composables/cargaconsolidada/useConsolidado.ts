import { ref, computed, onMounted, onBeforeUnmount, type Ref, type ComputedRef } from 'vue'
import { ConsolidadoService } from '../../services/cargaconsolidada/consolidadoService'
import type { PaginationInfo } from '../../types/data-table'
import type { Contenedor, ContenedorFacets, ContenedorFilters, ContenedorPasos } from '../../types/cargaconsolidada/contenedor'

export const useConsolidado = (roleRef?: Ref<string> | ComputedRef<string>) => {
    const consolidadoData = ref<Contenedor[]>([])
    const loading = ref(false)
    const error = ref<string | null>(null)
    const pagination = ref<PaginationInfo>({
        current_page: 1,
        last_page: 1,
        per_page: 20,
        total: 0,
        from: 0,
        to: 0
    })
    const search = ref('')
    const itemsPerPage = ref(20)
    const totalPages = computed(() => pagination.value.last_page || Math.ceil(pagination.value.total / itemsPerPage.value) || 1)
    const totalRecords = computed(() => pagination.value.total)
    const currentPage = computed(() => pagination.value.current_page)
    const filters = ref<ContenedorFilters>({
        estado_china: 'todos',
        anio: 'todos',
        estado_finanzas: 'todos',
        organizacion_id: 'todos',
        empresa: 'todos',
        id_pais: 'todos',
        mes: 'todos',
        completado: false
    })
    const anioOptions = ref<{ label: string; value: string }[]>([
        { label: 'Todos', value: 'todos' },
    ])
    const organizacionOptions = ref<{ label: string; value: string }[]>([
        { label: 'Todas', value: 'todos' },
    ])
    const empresaOptions = ref<{ label: string; value: string }[]>([
        { label: 'Todas', value: 'todos' },
    ])
    const paisOptions = ref<{ label: string; value: string }[]>([
        { label: 'Todos', value: 'todos' },
    ])
    const pasos=ref<ContenedorPasos[]>([])
    const validContainers=ref<any[]>([])
    const empresasCreadas = ref<{ label: string; value: string }[]>([])
    const paisesHabilitados = ref<{ label: string; value: number }[]>([])
    /** Barra de filtros de Almacén China: opciones con conteo y total sin filtros. */
    const facets = ref<ContenedorFacets | null>(null)
    const facetsTotal = ref(0)
    const getConsolidadoData = async (roleOverride?: string) => {
        try {
            loading.value = true
            error.value = null
            const role = roleOverride ?? (roleRef && 'value' in roleRef ? roleRef.value : undefined)
            const params: any = {
                page: pagination.value.current_page,
                limit: itemsPerPage.value
            }
            if (role && String(role).trim()) params.role = String(role).trim()

            // Agregar búsqueda si existe
            if (search.value.trim()) {
                params.search = search.value.trim()
            }

            // Agregar filtros si existen
            if (filters.value.estado_china) {
                params.estado_china = filters.value.estado_china
            }
            if (filters.value.anio && filters.value.anio !== 'todos') {
                params.anio = filters.value.anio
            }
            if (filters.value.estado_finanzas && filters.value.estado_finanzas !== 'todos') {
                params.estado_finanzas = filters.value.estado_finanzas
            }
            if (filters.value.completado) {
                params.completado = filters.value.completado
            }
            if (filters.value.organizacion_id && filters.value.organizacion_id !== 'todos') {
                params.organizacion_id = filters.value.organizacion_id
            }
            if (filters.value.empresa && filters.value.empresa !== 'todos') {
                params.empresa = filters.value.empresa
            }
            if (filters.value.id_pais && filters.value.id_pais !== 'todos') {
                params.id_pais = filters.value.id_pais
            }
            if (filters.value.mes && filters.value.mes !== 'todos') {
                params.mes = filters.value.mes
            }

            const response = await ConsolidadoService.getConsolidadoData(params)
            consolidadoData.value = response.data
            pagination.value = response.pagination

            const anios = response.filters?.anios ?? []
            anioOptions.value = [
                { label: 'Todos', value: 'todos' },
                ...anios.map((year) => ({
                    label: String(year),
                    value: String(year),
                })),
            ]
            const organizaciones = response.filters?.organizaciones ?? []
            organizacionOptions.value = [
                { label: 'Todas', value: 'todos' },
                ...organizaciones.map((org) => ({
                    label: org.nombre,
                    value: String(org.id),
                })),
            ]
            const empresas = response.filters?.empresas ?? []
            empresaOptions.value = [
                { label: 'Todas', value: 'todos' },
                ...empresas.map((nombre) => ({
                    label: String(nombre),
                    value: String(nombre),
                })),
            ]
            paisOptions.value = [
                { label: 'Todos', value: 'todos' },
                ...(response.filters?.paises ?? []),
            ]
            facets.value = response.facets ?? null
            facetsTotal.value = response.facets_total ?? response.pagination?.total ?? 0
        } catch (err: any) {
            error.value = err?.message || 'Error al cargar los datos'
            console.error('Error en getConsolidadoData:', err)
        } finally {
            loading.value = false
        }
    }

    const exportConsolidadoList = async (roleOverride?: string): Promise<{ success: boolean; error?: string }> => {
        try {
            const role = roleOverride ?? (roleRef && 'value' in roleRef ? roleRef.value : undefined)
            const params: any = {
                search: search.value,
                estado_china: filters.value.estado_china,
                anio: filters.value.anio,
                estado_finanzas: filters.value.estado_finanzas,
                completado: filters.value.completado,
                organizacion_id: filters.value.organizacion_id,
                empresa: filters.value.empresa,
                id_pais: filters.value.id_pais,
            }
            if (role && String(role).trim()) params.role = String(role).trim()

            const blob = await ConsolidadoService.exportConsolidadoList(params)
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = `consolidados_${new Date().toISOString().split('T')[0]}.xlsx`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            window.URL.revokeObjectURL(url)
            return { success: true }
        } catch (err: any) {
            console.error('Error al exportar consolidados:', err)
            return { success: false, error: err?.message || 'Error al exportar' }
        }
    }

    const handleSearch = (value: string) => {
        search.value = value
        pagination.value.current_page = 1 // Reset a la primera página
        getConsolidadoData()
    }

    const handlePageChange = (value: number) => {
        pagination.value.current_page = value
        getConsolidadoData()
    }

    const handleItemsPerPageChange = (value: number) => {
        itemsPerPage.value = value
        pagination.value.current_page = 1 // Reset a la primera página
        getConsolidadoData()
    }

    const handleFilterChange = (filterType: string, value: string | string[]) => {
        const filterKey = filterType as keyof ContenedorFilters

        if (Array.isArray(value)) {
            // Selección múltiple (barra de filtros): lista vacía = todos.
            ;(filters.value as Record<string, unknown>)[filterKey] = value.length ? value : 'todos'
        } else if (value === 'todos') {
            if (filterKey === 'estado_china' || filterKey === 'anio' || filterKey === 'estado_finanzas' || filterKey === 'organizacion_id' || filterKey === 'empresa' || filterKey === 'id_pais' || filterKey === 'mes') {
                filters.value[filterKey] = 'todos'
            } else {
                delete filters.value[filterKey]
            }
        } else {
            filters.value[filterKey] = value
        }
        
   
        
        pagination.value.current_page = 1
        getConsolidadoData()
    }

    const clearFilters = () => {
        filters.value = {
            estado_china: 'todos',
            anio: 'todos',
            estado_finanzas: 'todos',
            organizacion_id: 'todos',
            empresa: 'todos',
            id_pais: 'todos',
            mes: 'todos',
            completado: filters.value.completado,
        }
        pagination.value.current_page = 1
        getConsolidadoData()
    }

    // Listen for global clear-all-filters to reset and refetch consolidado
    if (typeof window !== 'undefined') {
        const globalClearHandler = () => {
            filters.value = {
                estado_china: 'todos',
                anio: 'todos',
                estado_finanzas: 'todos',
                organizacion_id: 'todos',
                empresa: 'todos',
                id_pais: 'todos',
                mes: 'todos',
                completado: filters.value.completado,
            }
            pagination.value.current_page = 1
            getConsolidadoData()
        }
        onMounted(() => window.addEventListener('probusiness:clear-all-filters', globalClearHandler as EventListener))
        onBeforeUnmount(() => window.removeEventListener('probusiness:clear-all-filters', globalClearHandler as EventListener))
    }

    const resetSearch = () => {
        search.value = ''
        pagination.value.current_page = 1
        getConsolidadoData()
    }
    const setCompletado = (completado: boolean) => {
        filters.value.completado = completado
    }
    const getConsolidadoPasos = async (id: number, roleOverride?: string, completado?: boolean) => {
        try {
            loading.value = true
            const role = roleOverride ?? (roleRef && 'value' in roleRef ? roleRef.value : undefined)
            const response = await ConsolidadoService.getConsolidadoPasos(id, role, completado)
            pasos.value = response.data
            loading.value = false
        } catch (error) {
            console.error('Error en getConsolidadoPasos:', error)
        }
    }
    const getValidContainers = async (anio?: number) => {
        try {
            const response = await ConsolidadoService.getValidContainers(anio)
            validContainers.value = response.data
            return response
        } catch (error) {
            console.error('Error en getValidContainers:', error)
        }
    }
    const getPaisesHabilitados = async () => {
        try {
            const response = await ConsolidadoService.getPaisesHabilitados()
            paisesHabilitados.value = Array.isArray(response?.data) ? response.data : []
            return response
        } catch (error) {
            console.error('Error en getPaisesHabilitados:', error)
            paisesHabilitados.value = []
        }
    }
    const getEmpresasCreadas = async () => {
        try {
            const response = await ConsolidadoService.getEmpresasCreadas()
            empresasCreadas.value = Array.isArray(response?.data) ? response.data : []
            return response
        } catch (error) {
            console.error('Error en getEmpresasCreadas:', error)
            empresasCreadas.value = []
        }
    }
    const getContenedoresDisponibles = async (params?: { id_pais?: number; id_contenedor_origen?: number }) => {
        try {
            const response = await ConsolidadoService.getContenedoresDisponibles(params)
            return response
        } catch (error) {
            console.error('Error en getContenedoresDisponibles:', error)
        }
    }
    const moveCotizacion = async (payload: any) => {
        return ConsolidadoService.moveCotizacion(payload)
    }
    const createConsolidado = async (payload: any) => {
        return await ConsolidadoService.createConsolidado(payload)
    }
    const getConsolidadoById = async (id: number) => {
        try {
            const response = await ConsolidadoService.getConsolidadoById(id)
            return response
        } catch (error) {
            console.error('Error en getConsolidadoById:', error)
        }
    }
    const deleteConsolidado = async (id: number) => {
        try {
            const response = await ConsolidadoService.deleteConsolidado(id)
            return response
        } catch (error) {
            console.error('Error en deleteConsolidado:', error)
        }
    }
    const partirConsolidado = async (id: number, cantidad: number) => {
        const response = await ConsolidadoService.partirConsolidado(id, cantidad)
        return response
    }
    const updateEstadoDocumentacion = async (data: any) => {
        try {
            const response = await ConsolidadoService.updateEstadoDocumentacion(data)
            return response
        } catch (error) {
            console.error('Error en updateEstadoDocumentacion:', error)
        }
    }

    const updateEstadoFinanzas = async (data: { id: number; estado_finanzas: string }) => {
        try {
            return await ConsolidadoService.updateEstadoFinanzas(data)
        } catch (error) {
            console.error('Error en updateEstadoFinanzas:', error)
            throw error
        }
    }

    return {
        consolidadoData,
        loading,
        error,
        pagination,
        search,
        itemsPerPage,
        totalPages,
        totalRecords,
        currentPage,
        filters,
        anioOptions,
        organizacionOptions,
        empresaOptions,
        paisOptions,
        getConsolidadoData,
        exportConsolidadoList,
        handleSearch,
        handlePageChange,
        handleItemsPerPageChange,
        handleFilterChange,
        facets,
        facetsTotal,
        clearFilters,
        resetSearch,
        setCompletado,
        getConsolidadoPasos,
        pasos,
        getValidContainers,
        validContainers,
        getEmpresasCreadas,
        empresasCreadas,
        getPaisesHabilitados,
        paisesHabilitados,
        createConsolidado,
        getConsolidadoById,
        deleteConsolidado,
        partirConsolidado,
        updateEstadoDocumentacion,
        updateEstadoFinanzas,
        getContenedoresDisponibles,
        moveCotizacion
    }
}