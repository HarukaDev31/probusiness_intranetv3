<template>
    <div class="">
        <CubicajePendientePanel v-if="muestraCubicajePendiente" />
        <DataTable v-if="mountedTabs.prospectos" v-show="tab === 'prospectos'" class="inputs-deshabilitados" title="" icon="" :data="cotizaciones" :columns="getProespectosColumns()"
            :show-pagination="true" :loading="tabSwitching || loadingCotizaciones" :current-page="currentPageCotizaciones"
            :total-pages="totalPagesCotizaciones" :total-records="totalRecordsCotizaciones"
            :items-per-page="itemsPerPageCotizaciones"             :search-query-value="searchCotizaciones"
            :primary-search-placeholder="isOrgNoAdmin ? 'Cliente o código de proveedor' : undefined"
            :show-secondary-search="false" :show-filters="true" :filter-config="getFilterProspectosPerRole()"
            :show-export="showProspectosExport"
            empty-state-message="No se encontraron registros de prospectos."
            @update:primary-search="handleSearchProspectos" @page-change="handlePageChangeProspectos"
            @items-per-page-change="handleItemsPerPageChangeProspectos" @filter-change="handleFilterChangeProspectos"
            @export="exportData" :hide-back-button="!!scope"
            :previous-page-url="((currentRole == ROLES.COORDINACION || roleEsComoJefeImportacion(currentRole)) || currentId == ID_JEFEVENTAS || currentRole == ROLES.ADMINISTRACION || currentRole == ROLES.CONTABILIDAD || currentRole == ROLES.JEFE_MARKETING || currentRole == ROLES.RRHH || isOrgNoAdmin) ? `${backBasePath}/pasos/${id}` : `${basePath}`"
            :show-body-top="!scope || !!$slots.tabs">
            <template #body-top>
                <div class="flex flex-col gap-2 w-full">
                    <slot v-if="scope" name="tabs" />
                    <!-- CFG-26-0062: mismo encabezado que «Por embarcar» (título grande); la Lista de Embarque codificada va solo allá. -->
                    <h1 v-if="!scope && muestraCodificacionEmbarque" class="m-0 text-2xl md:text-3xl font-semibold leading-tight text-[#17233a] dark:text-white" data-testid="prospectos-titulo">Consolidado #{{ carga }}</h1>
                    <SectionHeader v-if="!scope" :title="muestraCodificacionEmbarque ? '' : `Contenedor #${carga}`" :headers="headersCotizaciones" :rows="kpiRows"
                        :loading="loadingCotizaciones || loadingHeaders" />
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <div class="flex flex-wrap items-center gap-3 min-w-0">
                            <UTabs v-model="tab" color="neutral" :items="tabs" size="sm" variant="pill"
                                class="mb-1 w-80 h-15 shrink-0" v-if="tabs.length > 1" />
                            <span v-if="(currentRole === ROLES.CONTABILIDAD || currentRole === ROLES.ADMINISTRACION) && fCierre"
                                class="text-xs md:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
                                F. Límite pago: {{ formatDateTimeToDmy(fCierre) }}
                            </span>
                        </div>
                    </div>
                    <div v-if="showDriveSeguimientoLink"
                        class="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-800/40 px-3 py-2.5">
                        <span class="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 shrink-0">
                            Excel seguimiento
                        </span>
                        <div class="flex flex-wrap items-center gap-2 sm:ml-auto">
                            <UButton v-if="driveSeguimientoStatus?.vinculado"
                                icon="i-simple-icons-googledrive"
                                label="Abrir en Drive" color="success" variant="outline" size="sm"
                                @click="openDriveSeguimiento" />
                            <span v-else class="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                                Generando Excel en Drive...
                            </span>
                        </div>
                    </div>
                </div>
            </template>
            <template #actions>
                <ReporteMarketingButton v-if="puedeReporteMarketing" :id-contenedor="Number(id)" :carga="carga"
                    :tipos="tiposReporteMarketing" />
                <UButton v-if="puedeCrearProspecto" icon="i-heroicons-plus" class="py-3 md:flex hidden"
                    label="Crear Prospecto" @click="handleAddProspecto" />
            </template>
        </DataTable>
        <DataTable v-if="mountedTabs.embarque" v-show="tab === 'embarque'" class="embarque-tabla inputs-deshabilitados" title="" icon="" :data="cotizacionProveedor" :show-pagination="false"
            :columns="getEmbarqueColumns()" :loading="tabSwitching || loading || loadingHeaders" :current-page="currentPage" :total-pages="totalPages"
            :total-records="totalRecords" :items-per-page="itemsPerPage" :search-query-value="search"
            :show-secondary-search="false" :show-filters="true" :filter-config="getFilterPerRole()" :show-export="showEmbarqueExport"
            :primary-search-placeholder="currentRole === ROLES.CONTENEDOR_ALMACEN ? 'Customer or supplier code' : 'Cliente o código de proveedor'"
            :prominent-toolbar="currentRole === ROLES.CONTENEDOR_ALMACEN"
            empty-state-message="No se encontraron registros de cursos." @update:primary-search="handleSearch"
            @page-change="handlePageChange" @items-per-page-change="handleItemsPerPageChange" @export="exportData"
            @filter-change="handleFilterChange" :show-body-top="true"
            :previous-page-url="((currentRole == ROLES.COORDINACION || roleEsComoJefeImportacion(currentRole)) || currentId == ID_JEFEVENTAS || currentRole == ROLES.ADMINISTRACION || currentRole == ROLES.CONTABILIDAD || currentRole == ROLES.JEFE_MARKETING || currentRole == ROLES.RRHH || isOrgNoAdmin) ? `${backBasePath}/pasos/${id}` : `${basePath}`"
            :hide-back-button="false">
            <template #body-top>
                <div class="flex flex-col gap-2 w-full">
                    <CustomersKpiCards
                        v-if="currentRole === ROLES.CONTENEDOR_ALMACEN"
                        class="w-full min-w-0"
                        :title="`Contenedor #${carga}`"
                        :headers="headersByKey"
                        :loading="loading || loadingHeaders"
                        @filter-nc="filterByNc"
                    />
                    <!-- CFG-26-0062: Lista de Embarque codificada (Ventas e Importaciones, solo en «Por embarcar»). -->
                    <div v-if="currentRole !== ROLES.CONTENEDOR_ALMACEN && muestraCodificacionEmbarque" class="flex flex-col gap-1" data-testid="embarque-codificacion">
                        <h1 class="m-0 text-2xl md:text-3xl font-semibold leading-tight text-[#17233a] dark:text-white">Consolidado #{{ carga }}</h1>
                        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-gray-600 dark:text-gray-300">
                            <span class="inline-flex items-center gap-1.5 text-sm md:text-base text-gray-500 dark:text-gray-400">
                                Lista de Embarque
                            </span>
                            <span class="text-gray-300 dark:text-gray-600">|</span>
                            <span class="inline-flex flex-wrap items-center gap-x-2 font-mono text-xs">
                                <UIcon name="i-heroicons-document-text" class="h-3.5 w-3.5" />
                                <span class="font-semibold text-gray-800 dark:text-gray-100">PB-SGC-COM-PRO-02-F05</span>
                                <span class="text-gray-300 dark:text-gray-600">|</span>
                                <span>Versión: 01</span>
                                <span class="text-gray-300 dark:text-gray-600">|</span>
                                <span>28/10/2026</span>
                            </span>
                        </div>
                    </div>
                    <SectionHeader
                        v-if="currentRole !== ROLES.CONTENEDOR_ALMACEN"
                        :title="muestraCodificacionEmbarque ? '' : `Contenedor #${carga}`"
                        :headers="headersCotizaciones" :rows="kpiRows"
                        :loading="loading || loadingHeaders"
                    />
                    <div class="flex items-center gap-4">
                        <UTabs v-model="tab" color="neutral" :items="tabs" size="sm" variant="pill" class="mb-1 w-80 h-15"
                            v-if="tabs.length > 1" />
                        <span v-if="(currentRole === ROLES.CONTABILIDAD || currentRole === ROLES.ADMINISTRACION) && fCierre"
                            class="text-xs md:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            F. Límite pago: {{ formatDateTimeToDmy(fCierre) }}
                        </span>
                    </div>
                </div>
            </template>
            <template #actions>
                <div class="flex items-center gap-2 relative w-full lg:w-auto">

                    <div ref="filtersButtonRef" class="w-full lg:w-auto">
                        <UButton label="Upload" icon="i-heroicons-arrow-up-tray" v-if="currentRole === ROLES.CONTENEDOR_ALMACEN"
                            color="primary"
                            class="h-12 px-4 text-base font-semibold w-full lg:w-auto hidden md:flex"
                            @click="showUploadPanel = !showUploadPanel" />
                    </div>
                    <div ref="filtersPanelRef" v-if="showUploadPanel && currentRole === ROLES.CONTENEDOR_ALMACEN"
                        class="absolute top-full right-0 mt-2 w-full lg:w-80 max-w-[90vw] lg:max-w-none bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 p-4 max-h-[80vh] overflow-y-auto"
                        @click.stop>
                        <div class="flex flex-col gap-1 w-full">
                            <div class="flex items-center gap-2 w-full">
                                <UButton v-if="!packingList" label="Packing China" variant="ghost" class="w-full justify-start"
                                    icon="i-heroicons-arrow-up-tray" color="secondary" @click="uploadPackingChina" />
                                <template v-else>
                                    <UButton label="Packing China" variant="ghost" class="flex-1 justify-start"
                                        icon="i-heroicons-arrow-down-tray" color="secondary" @click="downloadPackingList" />
                                    <UButton label="" variant="ghost" icon="i-heroicons-trash" color="error"
                                        @click="deletePackingList" />
                                </template>
                            </div>
                            <div class="flex items-center gap-2 w-full">
                                <UButton v-if="!packingReal" label="Packing Real" variant="ghost" class="w-full justify-start"
                                    icon="i-heroicons-arrow-up-tray" color="secondary" @click="uploadPackingReal" />
                                <template v-else>
                                    <UButton label="Packing Real" variant="ghost" class="flex-1 justify-start"
                                        icon="i-heroicons-arrow-down-tray" color="secondary" @click="downloadPackingReal" />
                                    <UButton label="" variant="ghost" icon="i-heroicons-trash" color="error"
                                        @click="deletePackingReal" />
                                </template>
                            </div>
                        </div>

                    </div>
                </div>
                <ReporteMarketingButton v-if="puedeReporteMarketing" :id-contenedor="Number(id)" :carga="carga"
                    :tipos="tiposReporteMarketing" />
                <UButton v-if="puedeCrearProspecto" icon="i-heroicons-plus" label="Crear Prospecto"
                    @click="handleAddProspecto" class="py-3 md:flex hidden" />
                <UButton v-if="(currentRole === ROLES.COORDINACION || roleEsComoJefeImportacion(currentRole)) || (currentRole == ROLES.CONTABILIDAD || currentRole == ROLES.ADMINISTRACION)" icon="i-heroicons-arrow-down-tray" color="success"
                    label="Descargar Embarque" @click="handleDownloadEmbarque" class="py-3 hidden md:flex" />
            </template>
        </DataTable>
        <DataTable v-if="mountedTabs.pagos" v-show="tab === 'pagos'" class="inputs-deshabilitados" title="" icon="" :data="cotizacionPagos" :columns="getPagosColumns()"
            :show-pagination="false" :loading="tabSwitching || loadingPagos || loadingHeaders" :current-page="currentPagePagos"
            :total-pages="totalPagesPagos" :total-records="totalRecordsPagos" :items-per-page="itemsPerPagePagos"
            :search-query-value="searchPagos" :show-secondary-search="false" :show-filters="(currentRole === ROLES.CONTABILIDAD || currentRole === ROLES.ADMINISTRACION)"
            :filter-config="getFilterConfigPagos()" :show-export="showPagosExport"
            empty-state-message="No se encontraron registros de pagos." @update:primary-search="handleSearchPagos"
            @page-change="handlePageChange" @items-per-page-change="handleItemsPerPageChange"
            @filter-change="handleFilterChangePagos" @export="handleExportPagosContabilidad" :show-body-top="true" :hide-back-button="false"
            :previous-page-url="((currentRole == ROLES.COORDINACION || roleEsComoJefeImportacion(currentRole)) || currentId == ID_JEFEVENTAS || (currentRole == ROLES.CONTABILIDAD || currentRole == ROLES.ADMINISTRACION) || currentRole == ROLES.RRHH || isOrgNoAdmin) ? `${backBasePath}/pasos/${id}` : `${basePath}`">
            <template #body-top>
                <div class="flex flex-col gap-2 w-full">
                    <SectionHeader :title="`Contenedor #${carga}`" :headers="headersPagos"
                        :loading="loadingPagos || loadingHeaders" />
                    <div class="flex items-center gap-4">
                        <UTabs v-model="tab" color="neutral" :items="tabs" size="sm" variant="pill" class="mb-1 w-80 h-15"
                            v-if="tabs.length > 1" />
                        <span v-if="(currentRole === ROLES.CONTABILIDAD || currentRole === ROLES.ADMINISTRACION) && fCierre"
                            class="text-xs md:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            F. Límite pago: {{ formatDateTimeToDmy(fCierre) }}
                        </span>
                    </div>
                </div>
            </template>
            <template #actions>
                <ReporteMarketingButton v-if="puedeReporteMarketing" :id-contenedor="Number(id)" :carga="carga"
                    :tipos="tiposReporteMarketing" />
                <UButton v-if="puedeCrearProspecto" icon="i-heroicons-plus" label="Crear Prospecto"
                    @click="handleAddProspecto" class="py-3" />
            </template>
        </DataTable>
        <DeleteCotizacionReasonModal
            v-model="showDeleteReasonModal"
            :handlers="deleteReasonModalHandlers"
        />
        <ReminderInicialModal
            v-model:open="reminderInicialModal.open"
            :id-cotizacion="reminderInicialModal.idCotizacion"
            :loading="reminderInicialModal.loading"
            @confirm="confirmReminderInicial"
        />
    </div>
</template>
<script setup lang="ts">
import type { CotizacionesViewProps } from './types'
import { h, nextTick, computed, reactive } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import { useCotizacionProveedor } from '~/composables/cargaconsolidada/useCotizacionProveedor'
import { useCotizacion } from '~/composables/cargaconsolidada/useCotizacion'
import { useCotizacionResumen } from '~/composables/cargaconsolidada/cotizacion-resumen'
import { formatDate, formatCurrency, formatDateTimeToDmy, formatSaldoDiferencia, saldoDiferenciaToneClass } from '~/utils/formatters'
import { formatDateForInput } from '~/utils/data-table'
import { cbmNormalDesdeTotal, cbmTotalConImo } from '~/utils/cargaconsolidada/cbm'
import { useSpinner } from '~/composables/commons/useSpinner'
import { ROLES, roleEsComoJefeImportacion, ID_JEFEVENTAS, COTIZADORES_WITH_PRIVILEGES, esRolSocio, esOrganizacionSocio } from '~/constants/roles'
import { USelect, UInput as UInputBase, UButton, UIcon, UBadge, UTooltip, UDropdownMenu } from '#components'
import { useUserRole } from '~/composables/auth/useUserRole'
import { useModal } from '~/composables/commons/useModal'
import CreateProspectoModal from '~/components/cargaconsolidada/cotizaciones/CreateProspectoModal/index.vue'
import CubicajePendientePanel from '~/components/cargaconsolidada/cubicaje/CubicajePendientePanel.vue'
import { useConsolidado } from '~/composables/cargaconsolidada/useConsolidado'
import MoveCotizacionModal from '~/components/shared/MoveCotizacionModal/index.vue'
import PartirCotizacionResumenModal from '~/components/cargaconsolidada/cotizaciones/PartirCotizacionResumenModal/index.vue'
import CreatePagoModal from '~/components/commons/CreatePagoModal.vue'
import ModalPreview from '~/components/commons/ModalPreview.vue'
import AdelantoPreviewModal from '~/components/commons/AdelantoPreviewModal.vue'
import SectionHeader from '~/components/commons/SectionHeader.vue'
import ReporteMarketingButton from '~/components/cargaconsolidada/consolidado/ReporteMarketingButton.vue'
import { wrapChinaColumnGroup } from '~/utils/cargaconsolidada/chinaColumnGroup'
import CustomersKpiCards from '~/components/cargaconsolidada/customers/CustomersKpiCards.vue'
import { useCotizacionPagos } from '~/composables/cargaconsolidada/useCotizacionPagos'
import { useReminderInicial } from '~/composables/cargaconsolidada/commons/useReminderInicial'
import { useCommons } from '~/composables/cargaconsolidada/commons/useCommons'
import ReminderInicialModal from '~/components/cargaconsolidada/cotizaciones/ReminderInicialModal/index.vue'
import { usePagos } from '~/composables/cargaconsolidada/clientes/usePagos'
import SelectTipoCargaModal from '~/components/cargaconsolidada/cotizaciones/SelectTipoCargaModal/index.vue'
import PagoGrid from '~/components/PagoGrid.vue'
import { ConsolidadoService } from '~/services/cargaconsolidada/consolidadoService'
import ModalAcciones from '~/components/cargaconsolidada/clientes/ModalAcciones/index.vue'
import DeleteCotizacionReasonModal from '~/components/cargaconsolidada/cotizaciones/DeleteCotizacionReasonModal/index.vue'
import type { DeleteCotizacionReasonModalHandlers } from '~/components/cargaconsolidada/cotizaciones/DeleteCotizacionReasonModal/types'
import { useSeguimientoDrive } from '~/composables/cargaconsolidada/seguimiento-drive'
import type { CotizacionesHeadersResponse } from '~/types/cargaconsolidada/cotizaciones'
import { useOrganizacionPortal } from '~/composables/organizacion/useOrganizacionPortal'

const UInput = ((props: any) => {
    const isDisabled = Boolean(props?.disabled)

    if (!isDisabled) {
        return h(UInputBase as any, props)
    }

    const rawValue = props?.modelValue ?? props?.value
    const displayValue = rawValue === null || rawValue === undefined || rawValue === '' ? '' : String(rawValue)

    return h('span', {
        class: [
            'inline-flex min-h-8 w-full items-center rounded-md px-2 py-1 text-sm text-gray-700 dark:text-gray-200 whitespace-normal break-words',
            props?.class
        ]
    }, displayValue)
}) as any

function getPermisoEstadoClass(estado: string): string {
    const k = estado as keyof typeof STATUS_BG_CLASSES
    if (STATUS_BG_CLASSES[k]) return STATUS_BG_CLASSES[k]
    if (estado === 'Completo') return STATUS_BG_CLASSES.Completado
    if (estado === 'Pendiente') return STATUS_BG_CLASSES.Pendiente
    if (estado === 'EN_TRAMITE' || estado === 'SD') return STATUS_BG_CLASSES.COTIZADO
    return STATUS_BG_CLASSES.WAIT
}
function renderEstadoPermisoPorTipo(list: Array<{ id_tipo_permiso?: number; nombre_permiso: string; estado: string }>, idTramite?: number) {
    if (!list?.length) return null
    return h('div', { class: 'flex flex-col gap-1 mt-1' }, list.map((p) => {
        const content = h(USelect as any, {
            modelValue: p.estado,
            disabled: true,
            items: [{ label: `${p.nombre_permiso}: ${p.estado}`, value: p.estado }],
            class: ['min-w-36 text-xs', getPermisoEstadoClass(p.estado)].filter(Boolean).join(' '),
        })
        if (idTramite != null && p.id_tipo_permiso != null) {
            return h('div', {
                class: 'cursor-pointer hover:opacity-80 transition-opacity',
                onClick: () => navigateTo(`/basedatos/permisos/documentos/${idTramite}?tab=${p.id_tipo_permiso}`),
            }, [content])
        }
        return content
    }))
}

const props = withDefaults(defineProps<CotizacionesViewProps>(), {
    backBasePath: undefined,
    scope: undefined
})
const scopeAgregado = computed(() => props.scope)

const { getCotizacionProveedor,
    updateProveedorEstado,
    updateProveedor,
    updateArriveDate,
    cotizacionProveedor,
    loading,
    currentPage,
    totalPages,
    totalRecords,
    itemsPerPage,
    search,
    filterConfig,
    handleSearch,
    handlePageChange,
    handleItemsPerPageChange,
    handleFilterChange,
    filters: filtrosEmbarque,
    handleSortChange,
    sortBy: embarqueSortBy,
    sortOrder: embarqueSortOrder,
    resetFiltersProveedor,
    exportData: exportEmbarqueData,
    refreshRotuladoStatus,
    downloadEmbarque,
    sendRotulado,
    validarRotulado
} = useCotizacionProveedor()
const { cotizaciones,
    refreshCotizacionFile,
    deleteCotizacion,
    getDeleteReasons,
    createDeleteReason,
    updateDeleteReason,
    deleteDeleteReason,
    deleteCotizacionFile,
    sendRecordatorioFirmaContrato,
    updateEstadoCotizacionCotizador,
    loading: loadingCotizaciones,
    error: errorCotizaciones,
    pagination: paginationCotizaciones,
    search: searchCotizaciones,
    itemsPerPage: itemsPerPageCotizaciones,
    totalPages: totalPagesCotizaciones,
    totalRecords: totalRecordsCotizaciones,
    currentPage: currentPageCotizaciones,
    filters: filtersCotizaciones,
    getCotizaciones,
    headersCotizaciones,
    headersByKey,
    headersPagos,
    getHeaders,
    carga,
    loadingHeaders,
    resetFiltersCotizacion,
    packingList,
    packingReal,
    exportData: exportProspectosData,
    fCierre,
    urlClientes,
} = useCotizacion({ scope: scopeAgregado })
const { updateEstado: updateEstadoResumen } = useCotizacionResumen()
const { forceSendInspection } = useCommons()
const {
    cotizacionPagos,
    loadingPagos,
    error: errorPagos,
    paginationPagos,
    searchPagos,
    itemsPerPagePagos,
    totalPagesPagos,
    totalRecordsPagos,
    currentPagePagos,
    filtersPagos,
    getCotizacionPagos,
    handleSearchPagos,
    handleFilterChange: handleFilterChangePagos,
    exportContabilidadPagos,
} = useCotizacionPagos()

// Registrar/eliminar pagos para el grid de adelantos
const { registrarPago, deletePago } = usePagos()
const { sendReminderInicial } = useReminderInicial()

const reminderInicialModal = reactive({
    open: false,
    idCotizacion: null as number | null,
    idContainer: null as number | null,
    loading: false,
})

const openReminderInicial = (idCotizacion: number) => {
    reminderInicialModal.idCotizacion = idCotizacion
    reminderInicialModal.idContainer = Number(id)
    reminderInicialModal.open = true
}

const confirmReminderInicial = async () => {
    if (!reminderInicialModal.idCotizacion || !reminderInicialModal.idContainer) return
    reminderInicialModal.loading = true
    try {
        await withSpinner(async () => {
            const res = await sendReminderInicial(
                reminderInicialModal.idCotizacion as number,
                reminderInicialModal.idContainer as number
            )
            if (res && res.success) {
                showSuccess('Recordatorio en camino', res.message || 'Se está enviando al cliente por WhatsApp.')
                reminderInicialModal.open = false
                await getCotizacionPagos(Number(id))
                await getHeaders(Number(id))
            } else {
                showError('Error', res?.message || 'No se pudo enviar el recordatorio')
            }
        }, 'Enviando recordatorio...')
    } catch (err) {
        console.error('Error send reminder:', err)
        showError('Error', 'Error al enviar recordatorio')
    } finally {
        reminderInicialModal.loading = false
    }
}

const showUploadPanel = ref(false)

const { withSpinner } = useSpinner()
import { STATUS_BG_PAGOS_CLASSES } from '~/constants/ui'
const route = useRoute()
// En la vista agregada (Jefe de Ventas) no hay contenedor: el back usa `alcance` y ignora el id.
const id = props.scope ? '0' : (Array.isArray(route.params.id) ? route.params.id[0] : route.params.id)
const { showConfirmation, showSuccess, showError } = useModal()

// Función para copiar al portapapeles
const copyToClipboard = async (text: string, successMessage: string = 'Copiado al portapapeles') => {
    try {
        await navigator.clipboard.writeText(text)
        showSuccess('Éxito', successMessage)
    } catch (error) {
        showError('Error al copiar', 'No se pudo copiar al portapapeles')
    }
}

// Función para construir el URL de firma usando el UUID
const { urlFirmaAcuerdo } = useOrganizacionPortal()
const getSignUrl = (uuid: string): string => {
    return urlFirmaAcuerdo(uuid, urlClientes.value)
}

const tabFromQuery = () => {
    const t = route.query.tab
    if (typeof t === 'string') return t
    if (Array.isArray(t) && typeof t[0] === 'string') return t[0]
    return ''
}
const tab = ref(tabFromQuery())
const showPagosExport = computed(() =>
    (currentRole.value === ROLES.CONTABILIDAD || currentRole.value === ROLES.ADMINISTRACION) && tab.value === 'pagos'
)
const handleExportPagosContabilidad = async () => {
    try {
        await withSpinner(async () => {
            await exportContabilidadPagos(Number(id))
            showSuccess('Descarga lista', 'Excel de pagos descargado correctamente')
        }, 'Generando Excel...')
    } catch {
        showError('Error', 'No se pudo descargar el Excel de pagos')
    }
}
const showDeleteReasonModal = ref(false)
const deleteTargetCotizacionId = ref<number | null>(null)
const openDeleteReasonModal = (idCotizacion: number) => {
    deleteTargetCotizacionId.value = idCotizacion
    showDeleteReasonModal.value = true
}
const deleteReasonModalHandlers: DeleteCotizacionReasonModalHandlers = {
    fetchReasons: async () => {
        const response = await getDeleteReasons()
        return response?.data || []
    },
    createReason: async (name: string) => {
        await withSpinner(async () => {
            await createDeleteReason(name)
        }, 'Creando motivo...')
    },
    updateReason: async (idReason: number, name: string) => {
        await withSpinner(async () => {
            await updateDeleteReason(idReason, name)
        }, 'Actualizando motivo...')
    },
    deleteReason: async (idReason: number) => {
        await withSpinner(async () => {
            await deleteDeleteReason(idReason)
        }, 'Eliminando motivo...')
    },
    confirmDeleteCotizacion: async (reasonId: number) => {
        if (!deleteTargetCotizacionId.value) {
            throw new Error('Cotización no encontrada')
        }
        await withSpinner(async () => {
            const response = await deleteCotizacion(deleteTargetCotizacionId.value as number, reasonId)
            if (response?.success) {
                showSuccess('Cotización eliminada correctamente', 'La cotización se ha eliminado correctamente.')
                showDeleteReasonModal.value = false
                await getCotizaciones(Number(id))
                return
            }
            throw new Error('No se pudo eliminar la cotización')
        }, 'Eliminando cotización...')
    }
}
const tabSwitching = ref(false)
const tabSwitchToken = ref(0)
const mountedTabs = ref({
    prospectos: false,
    embarque: false,
    pagos: false
})
import { STATUS_BG_CLASSES, CUSTOMIZED_ICONS } from '~/constants/ui'
const { currentRole: authCurrentRole, currentId, getUserData } = useUserRole()
const {
    driveSeguimientoStatus,
    syncDriveFromHeaders,
    teardownDriveSeguimiento,
    isDriveLinkPending,
} = useSeguimientoDrive()
const showDriveSeguimientoLink = computed(() =>
    tab.value === 'prospectos'
    && Boolean(driveSeguimientoStatus.value?.vinculado || isDriveLinkPending.value)
)
const openDriveSeguimiento = () => {
    if (driveSeguimientoStatus.value?.drive_link) {
        window.open(driveSeguimientoStatus.value.drive_link, '_blank')
    }
}
const syncDriveSeguimientoFromHeaders = (
    headersResponse: CotizacionesHeadersResponse | null | undefined
) => {
    if (!headersResponse?.excel_seguimiento_drive) return
    syncDriveFromHeaders(Number(id), headersResponse.excel_seguimiento_drive)
}

const currentRole = computed(() => props.role || authCurrentRole.value)
const isSocio = computed(() => esRolSocio(currentRole.value))
const isOrgNoAdmin = computed(() => {
    const orgId = getUserData()?.raw?.organizacion?.id
    return isSocio.value || esOrganizacionSocio(orgId)
})
const puedeCrearProspecto = computed(() => !props.scope && (currentRole.value === ROLES.COTIZADOR || isSocio.value))
const basePath = computed(() => props.basePath)
const muestraCubicajePendiente = computed(() => String(props.basePath || '').includes('/abiertos'))
const backBasePath = computed(() => props.backBasePath || props.basePath)
// Reporte de marketing: abiertos solo cotización preliminar; completados preliminar y final.
const puedeReporteMarketing = computed(() => !props.scope
    && (currentRole.value === ROLES.MARKETING || currentRole.value === ROLES.JEFE_MARKETING))
const tiposReporteMarketing = computed<Array<'preliminar' | 'final'>>(() => (
    String(basePath.value || '').includes('/completados') ? ['preliminar', 'final'] : ['preliminar']
))
const tabs = ref([])
/** CFG-26-0062: perfiles de Ventas e Importaciones ven la Lista de Embarque codificada en «Por embarcar». */
const muestraCodificacionEmbarque = computed(() => [ROLES.COTIZADOR, ROLES.COORDINACION, ROLES.JEFE_IMPORTACIONES, ROLES.COORDINADOR_GENERAL].includes(currentRole.value as any)
    || roleEsComoJefeImportacion(currentRole.value))
import SimpleUploadFileModal from '~/components/commons/SimpleUploadFile.vue'
import StatusOptionsModal from '~/components/cargaconsolidada/cotizaciones/StatusOptionsModal/index.vue'
const loadTabs = () => {
    if (props.scope) {
        tabs.value = [{ label: 'Prospectos', value: 'prospectos' }]
        return
    }
    switch (currentRole.value) {
        case ROLES.ADMINISTRACION:
        case ROLES.CONTABILIDAD:
            tabs.value = [
                {
                    label: 'Pagos',
                    value: 'pagos'
                },
                {
                    label: 'Prospectos',
                    value: 'prospectos'
                }
            ]
            break
        case ROLES.COORDINACION:
        case ROLES.COORDINADOR_GENERAL:
        case ROLES.JEFE_IMPORTACIONES:
            tabs.value = [
                {
                    label: 'Prospectos',
                    value: 'prospectos'
                },
                {
                    label: 'Por Embarcar',
                    value: 'embarque'
                },
                {
                    label: 'Pagos',
                    value: 'pagos'
                }
            ]
            break
        case ROLES.COTIZADOR:
        case ROLES.SOCIO:
            tabs.value = [
                {
                    label: 'Prospectos',
                    value: 'prospectos'
                },
                {
                    label: 'Por Embarcar',
                    value: 'embarque'
                }
            ]
            break
        case ROLES.JEFE_MARKETING:
            tabs.value = [
                {
                    label: 'Prospectos',
                    value: 'prospectos'
                },
                {
                    label: 'Por Embarcar',
                    value: 'embarque'
                }
            ]
            break
        default:
            tabs.value = [
                {
                    label: 'Por Embarcar',
                    value: 'embarque'
                }
            ]
            break
    }
}
const showProspectosExport = computed(() =>
    currentRole.value === ROLES.JEFE_MARKETING
    || currentId.value == ID_JEFEVENTAS
    || currentRole.value === ROLES.RRHH
    || COTIZADORES_WITH_PRIVILEGES.includes(Number(currentId.value))
    || isSocio.value
)
const showEmbarqueExport = computed(() => isSocio.value)
const overlay = useOverlay()
const modalAcciones = overlay.create(ModalAcciones)
const simpleUploadFileModal = overlay.create(SimpleUploadFileModal)
const statusOptionsModal = overlay.create(StatusOptionsModal)
const exportData = async () => {
    if (tab.value === 'prospectos') {
        await exportProspectosData()
    } if (tab.value === 'embarque') {
        await exportEmbarqueData()
    }
}

const filterConfigProspectosCoordinacion = ref([
    {
        label: 'Fecha Inicio',
        key: 'fecha_inicio',
        type: 'date',
        placeholder: 'Selecciona una fecha',
        options: []
    },

    {
        label: 'Fecha Fin',
        key: 'fecha_fin',
        type: 'date',
        placeholder: 'Selecciona una fecha',
        options: []
    },

    {
        key: 'estado_coordinacion',
        label: 'Estado',
        type: 'select',
        placeholder: 'Seleccionar estado',
        options: [
            { label: 'Todos', value: 'todos', inrow: false },
            { label: 'ROTULADO', value: 'ROTULADO', inrow: true },
            { label: 'DATOS PROVEEDOR', value: 'DATOS PROVEEDOR', inrow: true },
            { label: 'INSPECCIONADO', value: 'INSPECCIONADO', inrow: true },
            { label: 'RESERVADO', value: 'RESERVADO', inrow: true}

        ]
    },
    {
        key: 'estado_china',
        multipleAsCsv: true,
        label: 'Estado Proveedor',
        type: 'select',
        placeholder: 'Seleccionar estado',
        options: [
            { label: 'Todos', value: 'todos', inrow: false },
            { label: 'WAIT', value: 'WAIT', inrow: true },
            { label: 'NC', value: 'NC', inrow: true },
            { label: 'NP', value: 'NP', inrow: true },
            { label: 'WN', value: 'WN', inrow: true },
            { label: 'NR', value: 'NR', inrow: true },
            { label: 'C', value: 'C', inrow: true },
            { label: 'R', value: 'R', inrow: true },
            { label: 'INSPECTION', value: 'INSPECTION', inrow: true },
            { label: 'LOADED', value: 'LOADED', inrow: true },
            { label: 'NO LOADED', value: 'NO LOADED', inrow: true }
        ]
    }
])
const filterConfigProspectosAlmacen = ref([
    {
        label: 'Fecha Inicio',
        key: 'fecha_inicio',
        type: 'date',
        placeholder: 'Selecciona una fecha',
        options: []
    },

    {
        label: 'Fecha Fin',
        key: 'fecha_fin',
        type: 'date',
        placeholder: 'Selecciona una fecha',
        options: []
    },


    {
        key: 'estado_china',
        multipleAsCsv: true,
        label: 'Estado Proveedor',
        type: 'select',
        placeholder: 'Seleccionar estado',
        options: [
            { label: 'Todos', value: 'todos', inrow: false },
            { label: 'WAIT', value: 'WAIT', inrow: true },
            { label: 'NC', value: 'NC', inrow: true },
            { label: 'NP', value: 'NP', inrow: true },
            { label: 'WN', value: 'WN', inrow: true },
            { label: 'NR', value: 'NR', inrow: true },
            { label: 'C', value: 'C', inrow: true },
            { label: 'NS', value: 'NS', inrow: true },
            { label: 'R', value: 'R', inrow: true },
            { label: 'INSPECTION', value: 'INSPECTION', inrow: true },
            { label: 'LOADED', value: 'LOADED', inrow: true },
            { label: 'NO LOADED', value: 'NO LOADED', inrow: true }
        ]
    }
])
const filterConfigProspectos = ref([
    {
        label: 'Fecha Inicio',
        key: 'fecha_inicio',
        type: 'date',
        placeholder: 'Selecciona una fecha',
        options: []
    },

    {
        label: 'Fecha Fin',
        key: 'fecha_fin',
        type: 'date',
        placeholder: 'Selecciona una fecha',
        options: []
    },
    {
        key: 'estado_cotizador',
        label: 'Estado Cotizador',
        type: 'select',
        placeholder: 'Seleccionar estado',
        options: [
            { label: 'Todos', value: 'todos', inrow: false },
            { label: 'PENDIENTE', value: 'PENDIENTE', inrow: true },
            { label: 'CONTACTADO', value: 'CONTACTADO', inrow: false },
            { label: 'CONFIRMADO', value: 'CONFIRMADO', inrow: true }
        ]
    },
    {
        key: 'estado_china',
        multipleAsCsv: true,
        label: 'Estado Proveedor',
        type: 'select',
        placeholder: 'Seleccionar estado',
        options: [
            { label: 'Todos', value: 'todos', inrow: false },
            { label: 'WAIT', value: 'WAIT', inrow: true },
            { label: 'NC', value: 'NC', inrow: true },
            { label: 'NP', value: 'NP', inrow: true },
            { label: 'WN', value: 'WN', inrow: true },
            { label: 'NR', value: 'NR', inrow: true },
            { label: 'C', value: 'C', inrow: true },
            { label: 'R', value: 'R', inrow: true },
            { label: 'INSPECTION', value: 'INSPECTION', inrow: true },
            { label: 'LOADED', value: 'LOADED', inrow: true },
            { label: 'NO LOADED', value: 'NO LOADED', inrow: true }
        ]
    },
    {
        key: 'estado_coordinacion',
        label: 'Estado',
        type: 'select',
        placeholder: 'Seleccionar estado',
        options: [
            { label: 'Todos', value: 'todos', inrow: false },
            { label: 'ROTULADO', value: 'ROTULADO', inrow: true },
            { label: 'DATOS PROVEEDOR', value: 'DATOS PROVEEDOR', inrow: true },
            { label: 'INSPECCIONADO', value: 'INSPECCIONADO', inrow: true },
            { label: 'RESERVADO', value: 'RESERVADO', inrow: true}

        ]
    }

])
const ESTADO_SOCIO_OPTIONS = [
    { label: 'Todos', value: 'todos', inrow: false },
    { label: 'COTIZADO', value: 'COTIZADO', inrow: true },
    { label: 'CONFIRMADO', value: 'CONFIRMADO', inrow: true }
]
const filterConfigProspectosSocio = [
    {
        label: 'Fecha Inicio',
        key: 'fecha_inicio',
        type: 'date',
        placeholder: 'Selecciona una fecha',
        options: []
    },
    {
        label: 'Fecha Fin',
        key: 'fecha_fin',
        type: 'date',
        placeholder: 'Selecciona una fecha',
        options: []
    },
    {
        key: 'estado_china',
        multipleAsCsv: true,
        label: 'Estado Proveedor',
        type: 'select',
        placeholder: 'Seleccionar estado',
        options: [
            { label: 'Todos', value: 'todos', inrow: false },
            { label: 'WAIT', value: 'WAIT', inrow: true },
            { label: 'NC', value: 'NC', inrow: true },
            { label: 'NP', value: 'NP', inrow: true },
            { label: 'WN', value: 'WN', inrow: true },
            { label: 'NR', value: 'NR', inrow: true },
            { label: 'C', value: 'C', inrow: true },
            { label: 'R', value: 'R', inrow: true },
            { label: 'INSPECTION', value: 'INSPECTION', inrow: true },
            { label: 'LOADED', value: 'LOADED', inrow: true },
            { label: 'NO LOADED', value: 'NO LOADED', inrow: true }
        ]
    }
]
const filterConfigProspectosSocioConEstado = [
    ...filterConfigProspectosSocio,
    {
        key: 'estado_cotizador',
        label: 'Estado',
        type: 'select',
        placeholder: 'Seleccionar estado',
        options: ESTADO_SOCIO_OPTIONS
    }
]
// Filtros tab Pagos (solo Contabilidad): inspección y estado de pago
const filterConfigPagos = ref([
    {
        key: 'estado_inspeccion',
        label: 'Inspección',
        type: 'select',
        placeholder: 'Seleccionar inspección',
        options: [
            { label: 'Todos', value: 'todos', inrow: true },
            { label: 'Pendiente', value: 'Pendiente', inrow: true },
            { label: 'Inspeccionado', value: 'Inspeccionado', inrow: true },
            { label: 'Completado', value: 'Completado', inrow: true }
        ]
    },
    {
        key: 'estado_pago',
        label: 'Estado de pago',
        type: 'select',
        placeholder: 'Seleccionar estado',
        options: [
            { label: 'Todos', value: 'todos', inrow: true },
            { label: 'PENDIENTE', value: 'PENDIENTE', inrow: true },
            { label: 'PAGADO', value: 'PAGADO', inrow: true },
            { label: 'ADELANTO', value: 'ADELANTO', inrow: true },
            { label: 'SOBREPAGO', value: 'SOBREPAGO', inrow: true }
        ]
    }
])
const getFilterConfigPagos = () => {
    if ((currentRole.value === ROLES.CONTABILIDAD || currentRole.value === ROLES.ADMINISTRACION)) return filterConfigPagos.value
    return []
}
const getFilterPerRole = () => {
    if (isOrgNoAdmin.value) {
        return filterConfigProspectosSocio
    }
    if (currentRole.value === ROLES.JEFE_MARKETING) {
        return filterConfigProspectosCoordinacion.value.filter(
            (f: { key?: string }) => f.key !== 'estado_coordinacion' && f.key !== 'estado_cotizador'
        )
    }
    if ((currentRole.value === ROLES.COORDINACION || roleEsComoJefeImportacion(currentRole.value)) || (currentRole.value === ROLES.CONTABILIDAD || currentRole.value === ROLES.ADMINISTRACION)) {
        return filterConfigProspectosCoordinacion.value
    } else if (currentRole.value === ROLES.CONTENEDOR_ALMACEN) {
        return filterConfigProspectosAlmacen.value
    } else if (currentRole.value === ROLES.COTIZADOR) {
        return filterConfigProspectos.value
    }
    else {
        return filterConfigProspectos.value
    }
}

const getFilterProspectosPerRole = () => {
    if (isOrgNoAdmin.value) {
        return filterConfigProspectosSocioConEstado
    }
    return getFilterPerRole()
}

const abrirCargaPacking = (titulo: string, onSave: (file: File) => Promise<void>) => {
    simpleUploadFileModal.open({
        title: titulo,
        maxFileSize: 400 * 1024 * 1024,
        onClose: () => simpleUploadFileModal.close(),
        onSave: async (data: { file: File }) => {
            await onSave(data.file)
        }
    })
}

const subirPackingChina = async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('idContenedor', id)
    await withSpinner(async () => {
        const result = await ConsolidadoService.uploadPackingList(formData)
        if (result.success) {
            showSuccess('Packing China subido', 'El contenedor queda cerrado en China.')
        } else {
            showError('Error', result.error || 'No se pudo subir Packing China')
        }
    })
    await getHeaders(Number(id))
}

const subirPackingReal = async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('idContenedor', id)
    await withSpinner(async () => {
        const result = await ConsolidadoService.uploadPackingReal(formData)
        if (result.success) {
            showSuccess('Packing Real subido', 'Quedó en la documentación del socio.')
        } else {
            showError('Error', result.error || 'No se pudo subir Packing Real')
        }
    })
    await getHeaders(Number(id))
}

const uploadPackingChina = () => {
    showUploadPanel.value = false
    abrirCargaPacking('Packing China', subirPackingChina)
}

const uploadPackingReal = () => {
    showUploadPanel.value = false
    abrirCargaPacking('Packing Real', subirPackingReal)
}

const downloadPackingList = () => {
    if (packingList.value) window.open(packingList.value, '_blank')
}

const downloadPackingReal = () => {
    if (packingReal.value) window.open(packingReal.value, '_blank')
}

const deletePackingList = () => {
    showUploadPanel.value = false
    showConfirmation('Eliminar Packing China', '¿Eliminar el Packing China? Esta acción no se puede deshacer.', async () => {
        await withSpinner(async () => {
            const result = await ConsolidadoService.deletePackingList(Number(id))
            if (result.success) {
                showSuccess('Packing China eliminado', 'Se quitó el packing de China.')
            }
        }, 'Eliminando Packing China...')
        await getHeaders(Number(id))
    })
}

const deletePackingReal = () => {
    showUploadPanel.value = false
    showConfirmation('Eliminar Packing Real', '¿Eliminar el Packing Real? Esta acción no se puede deshacer.', async () => {
        await withSpinner(async () => {
            const result = await ConsolidadoService.deletePackingReal(Number(id))
            if (result.success) {
                showSuccess('Packing Real eliminado', 'Se quitó el packing real.')
            }
        }, 'Eliminando Packing Real...')
        await getHeaders(Number(id))
    })
}

const prospectosCoordinacionColumns = ref<TableColumn<any>[]>([
    {
        accessorKey: 'index',
        header: 'N°',
        cell: ({ row }: { row: any }) => {
            return row.index + 1
        }
    },
    {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ row }: { row: any }) => {
            const fecha = row.getValue('fecha')
            return fecha ? formatDateTimeToDmy(fecha) : ''
        }
    },
    {
        accessorKey: 'contacto',
        header: 'Contacto',
        cell: ({ row }: { row: any }) => {
            const pick = (keys: string[]) => {
                for (const k of keys) {
                    const v = row.original?.[k]
                    if (v !== undefined && v !== null && String(v).trim() !== '') return v
                    // nested cliente object fallback
                    const nested = row.original?.cliente
                    if (nested && nested[k] && String(nested[k]).trim() !== '') return nested[k]
                }
                return ''
            }

            const nombre = String(pick(['nombre', 'razon_social', 'name', 'cliente_nombre', 'clienteName']) || '')
            const documento = String(pick(['documento', 'dni', 'ruc', 'numero_documento']) || '')
            const telefono = String(pick(['telefono', 'whatsapp', 'celular', 'phone']) || '')
            const correo = String(pick(['correo', 'email', 'mail']) || '')
            const cod_contract = String(pick(['cod_contract']) || '')
            const cotizacion_contrato_firmado_url = String(pick(['cotizacion_contrato_firmado_url']) || '')
            const cotizacion_contrato_url = String(pick(['cotizacion_contrato_url']) || '')
            const cotizacion_contrato_autosigned_url = String(pick(['cotizacion_contrato_autosigned_url']) || '')
            const cod_cotizacion = String(pick(['cod_contract_calculator']) || '')
            const permisoBlock = ((currentRole.value === ROLES.COORDINACION || roleEsComoJefeImportacion(currentRole.value)) || (currentRole.value === ROLES.CONTABILIDAD || currentRole.value === ROLES.ADMINISTRACION) || (roleEsComoJefeImportacion(currentRole.value) && route.path.includes('coordinacion')))
                ? renderEstadoPermisoPorTipo(row.original.estado_permiso_por_tipo ?? [], row.original.id_tramite)
                : null
            return h('div', { class: '' }, [
                h('div', { class: 'font-medium whitespace-normal break-words max-w-[260px]' }, nombre ? (nombre.toUpperCase ? nombre.toUpperCase() : nombre) : ''),
                documento ? h('div', { class: 'text-sm text-gray-500' }, documento) : null,
                telefono ? h('div', { class: 'text-sm text-gray-500' }, telefono) : null,
                correo ? h('div', { class: 'text-sm text-gray-500' }, correo) : null,
                cod_contract ? h('div', { class: 'text-sm text-gray-500' }, [
                    (cotizacion_contrato_firmado_url
                        ? h('a', { 
                            href: cotizacion_contrato_firmado_url,
                            target: '_blank',
                            class: 'text-success-400 font-medium hover:underline' 
                        }, `Contrato: ${cod_contract}`)
                        : (cotizacion_contrato_autosigned_url
                            ? h('a', { 
                                href: cotizacion_contrato_autosigned_url,
                                target: '_blank',
                                class: 'text-warning-400 font-medium hover:underline' 
                            }, `Contrato: ${cod_contract}`)
                            : (cotizacion_contrato_url
                                ? h('a', { 
                                    href: cotizacion_contrato_url,
                                    target: '_blank',
                                    class: 'text-secondary-700 dark:text-secondary-400 font-medium hover:underline' 
                                }, `Contrato: ${cod_contract}`)
                                : `Contrato: ${cod_contract}`
                            )
                        )
                    )
                ]) : null ,
                cod_cotizacion ? h('div', { class: 'text-sm text-gray-500' }, `Cotización: ${cod_cotizacion}`) : null,
                permisoBlock
            ].filter(Boolean))
        }
    },
    {
        accessorKey: 'estado_cliente',
        header: 'T. Cliente',
        cell: ({ row }: { row: any }) => row.original.tipo_cliente || 'Sin estado'
    },
    {
        accessorKey: 'volumen',
        header: 'Volumen',
        cell: ({ row }: { row: any }) => row.getValue('volumen')
    },
    {
        accessorKey: 'qty_item',
        header: 'Qty Item',
        cell: ({ row }: { row: any }) => row.getValue('qty_item') || '0'
    },
    {
        accessorKey: 'fob',
        header: 'Fob',
        cell: ({ row }: { row: any }) => {
            const fob = parseFloat(row.original.fob)
            return formatCurrency(fob, 'USD')
        }
    },
    {
        accessorKey: 'logistica',
        header: 'Logistica',
        cell: ({ row }: { row: any }) => {
            const logistica = parseFloat(row.original.monto)
            return formatCurrency(logistica, 'USD')
        }
    },
    {
        accessorKey: 'impuestos',
        header: 'Impuesto',
        cell: ({ row }: { row: any }) => {
            const impuestos = parseFloat(row.getValue('impuestos'))
            return formatCurrency(impuestos, 'USD')
        }
    },
    {
        accessorKey: 'tarifa',
        header: 'Tarifa',
        cell: ({ row }: { row: any }) => {
            const tarifa = parseFloat(row.getValue('tarifa'))
            return formatCurrency(tarifa, 'USD')
        }
    },
    {
        accessorKey: 'descuento',
        header: 'Descuento',
        cell: ({ row }: { row: any }) => {
            const v = row.original.tarifa_descuento ?? row.original.descuento
            const n = parseFloat(v)
            return formatCurrency(Number.isFinite(n) ? n : 0, 'USD')
        }
    },
    {
        accessorKey: 'cargos_extra',
        header: 'Cargos extra',
        cell: ({ row }: { row: any }) => {
            if (!row.original.from_calculator) return 'N/A'
            const v = row.original.cargos_extra
            if (v === undefined || v === null || v === '') return formatCurrency(0, 'USD')
            return formatCurrency(parseFloat(v), 'USD')
        }
    },
    {
        accessorKey: 'cotizacion',
        header: 'Cotizacion',
        cell: ({ row }: { row: any }) => {
            const isCotizador = currentRole.value === ROLES.COTIZADOR
            const noFromCalculator = !row.original.from_calculator
            const showBorrarResubir = isCotizador && noFromCalculator
            return h('div', { class: 'flex flex-row gap-2 flex-wrap items-center' }, [
                row.original.url_cotizacion_pdf ? h('div', {
                    innerHTML: CUSTOMIZED_ICONS.PDF,
                    class: 'cursor-pointer',
                    onClick: () => {
                        downloadFile(row.original.url_cotizacion_pdf, row.original.nombre)
                    }
                }) : null,
                row.original.cotizacion_file_url ? h('div', {
                    innerHTML: CUSTOMIZED_ICONS.EXCEL,
                    class: 'cursor-pointer',
                    onClick: () => {
                        downloadFile(row.original.cotizacion_file_url, row.original.nombre)
                    }
                }) : null,
                showBorrarResubir && !row.original.cotizacion_file_url ? h(UButton, {
                    icon: 'i-heroicons-arrow-up-tray',
                    variant: 'ghost',
                    size: 'xs',
                    color: 'primary',
                    title: 'Subir cotización',
                    onClick: () => {
                        handleUpdateCotizacion(row.original.id)
                    }
                }) : null,
                showBorrarResubir && row.original.cotizacion_file_url ? h(UButton, {
                    icon: 'i-heroicons-trash',
                    variant: 'ghost',
                    size: 'xs',
                    color: 'error',
                    title: 'Eliminar archivo de cotización',
                    onClick: () => {
                        handleDeleteFile(row.original.id)
                    }
                }) : null
            ])
        }
    },
    //action cols borrar cot
    {
        accessorKey: 'action',
        header: 'Acciones',
        cell: ({ row }: { row: any }) => {
            return h('div', { class: 'flex gap-2' }, [
                h(UButton, {
                    icon: 'i-heroicons-document-text',
                    variant: 'ghost',
                    color: 'primary',
                    size: 'xs',
                    title: 'Enviar recordatorio de firma',
                    onClick: () => {
                        handleSendRecordatorioFirma(row.original.id)
                    }
                }),
                (row.original.cotizacion_contrato_url || row.original.cotizacion_contrato_autosigned_url || row.original.cotizacion_contrato_firmado_url) ? h(UButton, {
                    icon: 'i-heroicons-document-duplicate',
                    variant: 'ghost',
                    size: 'xs',
                    color: 'info',
                    title: 'Copiar enlace de firma',
                    onClick: () => {
                        copyToClipboard(getSignUrl(row.original.uuid), 'Enlace de firma copiado')
                    }
                }) : null,
                h(UButton, {
                    icon: 'i-heroicons-eye',
                    variant: 'ghost',
                    size: 'xs',
                    color: 'info',
                    title: 'Ver documentación cotizadores',
                    onClick: () => {
                        navigateTo(`${basePath.value}/cotizaciones/documentacion/${row.original.id}`)
                    }
                }),
                (currentRole.value !== ROLES.CONTABILIDAD && currentRole.value !== ROLES.ADMINISTRACION && currentRole.value !== ROLES.COORDINACION) ? h(UButton, {
                    icon: 'i-heroicons-trash',
                    variant: 'ghost',
                    activeColor: 'error',
                    size: 'xs',
                    title: 'Eliminar cotización',
                    onClick: () => {
                        handleDelete(row.original.id)
                    }
                }) : null
            ])
        }
    }
])

const prospectosColumns = ref<TableColumn<any>[]>([
    {
        accessorKey: 'index',
        header: 'N°',
        cell: ({ row }: { row: any }) => {
            return row.index + 1
        }
    },
    {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ row }: { row: any }) => {
            const fecha = row.getValue('fecha')
            return fecha ? formatDateTimeToDmy(fecha) : ''
        }
    },
    {
        accessorKey: 'contacto',
        header: 'Contacto',
        cell: ({ row }: { row: any }) => {
            const pick = (keys: string[]) => {
                for (const k of keys) {
                    const v = row.original?.[k]
                    if (v !== undefined && v !== null && String(v).trim() !== '') return v
                    const nested = row.original?.cliente
                    if (nested && nested[k] && String(nested[k]).trim() !== '') return nested[k]
                }
                return ''
            }

            const nombre = String(pick(['nombre', 'razon_social', 'name', 'cliente_nombre', 'clienteName']) || '')
            const documento = String(pick(['documento', 'dni', 'ruc', 'numero_documento']) || '')
            const telefono = String(pick(['telefono', 'whatsapp', 'celular', 'phone']) || '')
            const correo = String(pick(['correo', 'email', 'mail']) || '')
            const cod_contract = String(pick(['cod_contract']) || '')
            const cotizacion_contrato_firmado_url = String(pick(['cotizacion_contrato_firmado_url']) || '')
            const cotizacion_contrato_url = String(pick(['cotizacion_contrato_url']) || '')
            const cotizacion_contrato_autosigned_url = String(pick(['cotizacion_contrato_autosigned_url']) || '')
            const cod_cotizacion = String(pick(['cod_contract_calculator']) || '')
            return h('div', { class: 'py-2' }, [
                h('div', { class: 'font-medium whitespace-normal break-words max-w-[260px]' }, nombre ? (nombre.toUpperCase ? nombre.toUpperCase() : nombre) : ''),
                documento ? h('div', { class: 'text-sm text-gray-500' }, documento) : null,
                telefono ? h('div', { class: 'text-sm text-gray-500' }, telefono) : null,
                correo ? h('div', { class: 'text-sm text-gray-500' }, correo) : h('div', { class: 'text-sm text-gray-500' }, 'Sin correo'),
                cod_contract ? h('div', { class: 'text-sm text-gray-500' }, [
                    (cotizacion_contrato_firmado_url
                        ? h('a', { 
                            href: cotizacion_contrato_firmado_url,
                            target: '_blank',
                            class: 'text-success-400 font-medium hover:underline' 
                        }, `Contrato: ${cod_contract}`)
                        : (cotizacion_contrato_autosigned_url
                            ? h('a', { 
                                href: cotizacion_contrato_autosigned_url,
                                target: '_blank',
                                class: 'text-warning-400 font-medium hover:underline' 
                            }, `Contrato: ${cod_contract}`)
                            : (cotizacion_contrato_url
                                ? h('a', { 
                                    href: cotizacion_contrato_url,
                                    target: '_blank',
                                    class: 'text-secondary-700 dark:text-secondary-400 font-medium hover:underline' 
                                }, `Contrato: ${cod_contract}`)
                                : `Contrato: ${cod_contract}`
                            )
                        )
                    )
                ]) : null ,
                cod_cotizacion ? h('div', { class: 'text-sm text-gray-500' }, `Cotización: ${cod_cotizacion}`) : null
            ])
        }
        },
    {
        accessorKey: 'estado_cliente',
        header: 'T. Cliente',
        cell: ({ row }: { row: any }) => row.original.tipo_cliente || 'Sin estado'
    },
    {
        accessorKey: 'volumen',
        header: 'Volumen',
        cell: ({ row }: { row: any }) => row.getValue('volumen')
    },
    {
        accessorKey: 'qty_item',
        header: 'Qty Item',
        cell: ({ row }: { row: any }) => row.getValue('qty_item') || '0'
    },
    {
        accessorKey: 'fob',
        header: 'Fob',
        cell: ({ row }: { row: any }) => {
            const fob = parseFloat(row.original.fob)
            return formatCurrency(fob, 'USD')
        }
    },
    {
        accessorKey: 'logistica',
        header: 'Logistica',
        cell: ({ row }: { row: any }) => {
            // Campo calculado o por defecto
            const monto = parseFloat(row.original.monto)
            return formatCurrency(monto, 'USD')
        }
    },
    {
        accessorKey: 'impuestos',
        header: 'Impuesto',
        cell: ({ row }: { row: any }) => {
            // Campo calculado o por defecto
            const impuestos = parseFloat(row.original.impuestos)
            return formatCurrency(impuestos, 'USD')
        }
    },
    {
        accessorKey: 'tarifa',
        header: 'Tarifa',
        cell: ({ row }: { row: any }) => {
            return formatCurrency(parseFloat(row.original.tarifa), 'USD')
        }
    },
    {
        accessorKey: 'descuento',
        header: 'Descuento',
        cell: ({ row }: { row: any }) => {
            const v = row.original.tarifa_descuento ?? row.original.descuento
            const n = parseFloat(v)
            return formatCurrency(Number.isFinite(n) ? n : 0, 'USD')
        }
    },
    {
        accessorKey: 'cotizacion_calculator',
        header: 'Cotizacion',
        cell: ({ row }: { row: any }) => {
            const isCotizador = currentRole.value === ROLES.COTIZADOR
            const noFromCalculator = !row.original.from_calculator
            const showBorrarResubir = isCotizador && noFromCalculator
            return h('div', { class: 'flex flex-row gap-2 flex-wrap items-center' }, [
                row.original.url_cotizacion_pdf ? h('div', {
                    innerHTML: CUSTOMIZED_ICONS.PDF,
                    class: 'cursor-pointer',
                    onClick: () => {
                        downloadFile(row.original.url_cotizacion_pdf, row.original.nombre)
                    }
                }) : null,
                row.original.cotizacion_file_url ? h('div', {
                    innerHTML: CUSTOMIZED_ICONS.EXCEL,
                    class: 'cursor-pointer',
                    onClick: () => {
                        downloadFile(row.original.cotizacion_file_url, row.original.nombre)
                    }
                }) : null,
                showBorrarResubir && !row.original.cotizacion_file_url ? h(UButton, {
                    icon: 'i-heroicons-arrow-up-tray',
                    variant: 'ghost',
                    size: 'xs',
                    color: 'primary',
                    title: 'Subir cotización',
                    onClick: () => {
                        handleUpdateCotizacion(row.original.id)
                    }
                }) : null,
                showBorrarResubir && row.original.cotizacion_file_url ? h(UButton, {
                    icon: 'i-heroicons-trash',
                    variant: 'ghost',
                    size: 'xs',
                    color: 'error',
                    title: 'Eliminar archivo de cotización',
                    onClick: () => {
                        handleDeleteFile(row.original.id)
                    }
                }) : null
            ])
        }
    },
    {
        accessorKey: 'estado_cotizador',
        header: 'Estado',

        cell: ({ row }: { row: any }) => {
            const estadoCotizador = row.getValue('estado_cotizador')
            const estado = isOrgNoAdmin.value
                ? (row.original.estado_resumen || (estadoCotizador === 'CONFIRMADO' ? 'CONFIRMADO' : 'COTIZADO'))
                : estadoCotizador
            const color = getEstadoColor(estado)

            const estadoItems = isOrgNoAdmin.value
                ? ESTADO_SOCIO_OPTIONS.filter((option) => option.inrow)
                : filterConfigProspectos.value
                    .find((filter: any) => filter.key === 'estado_cotizador')?.options
                    .filter((option: any) => option.inrow) || []
            const selectNode = h(USelect as any, {
                items: estadoItems,
                placeholder: 'Seleccionar estado',
                modelValue: estado,
                color: color,
                class: ['min-w-36', STATUS_BG_CLASSES[estado as keyof typeof STATUS_BG_CLASSES]].join(' '),
                'onUpdate:modelValue': (value: any) => {
                    if (value && value !== estado) {
                        handleUpdateEstadoCotizacion(row.original.id, value)
                    }
                }
            })
            const permisoBlock = currentRole.value === ROLES.COTIZADOR
                ? renderEstadoPermisoPorTipo(row.original.estado_permiso_por_tipo ?? [], row.original.id_tramite)
                : null
            return h('div', { class: 'flex flex-col' }, [ selectNode, permisoBlock ].filter(Boolean))
        }
    },
    {
        accessorKey: 'action',
        header: 'Acciones',
        cell: ({ row }: { row: any }) => {
            return h('div', {
                class: 'flex flex-row gap-2'
            }, [
                row.original.cotizacion_file_url ? h(UButton, {
                    icon: 'i-heroicons-arrow-path',
                    variant: 'ghost',
                    size: 'xs',
                    color: 'secondary',
                    onClick: () => {
                        handleRefresh(row.original.id)
                    }
                }) : null,
                row.original.estado_cotizador !== 'CONFIRMADO' && (currentId.value === ID_JEFEVENTAS || currentRole.value === ROLES.RRHH) && (currentRole.value !== ROLES.CONTABILIDAD && currentRole.value !== ROLES.ADMINISTRACION) ? h(UButton, {
                icon: 'i-heroicons-trash',
                variant: 'ghost',
                activeColor: 'error',
                size: 'xs',
                title: 'Eliminar cotización',
                onClick: () => {
                    handleDelete(row.original.id)
                }
            }) : null,
                (row.original.cotizacion_contrato_url || row.original.cotizacion_contrato_autosigned_url || row.original.cotizacion_contrato_firmado_url) ? h(UButton, {
                    icon: 'i-heroicons-document-duplicate',
                    variant: 'ghost',
                    size: 'xs',
                    color: 'info',
                    title: 'Copiar enlace de firma',
                    onClick: () => {
                        copyToClipboard(getSignUrl(row.original.uuid), 'Enlace de firma copiado')
                    }
                }) : null,
                h(UButton, {
                    icon: 'i-heroicons-eye',
                    variant: 'ghost',
                    size: 'xs',
                    color: 'primary',
                    title: 'Documentación',
                    onClick: () => {
                        navigateTo(`${basePath.value}/cotizaciones/documentacion/${row.original.id}`)
                    }
                }),
                h(UButton, {
                    icon: 'i-heroicons-arrow-right',
                    variant: 'ghost',
                    size: 'xs',
                    color: 'info',
                    onClick: () => {
                        handleMoveCotizacion(row.original.id)
                    }
                })
            ])
        }
    }
])
// Columnas tab Pagos: N° Contacto T. Cliente Acciones Inspección Estado Concepto Importe Pagado Diferencia Adelantos
const getPagosColumns = () => {
    const isContabilidad = (currentRole.value === ROLES.CONTABILIDAD || currentRole.value === ROLES.ADMINISTRACION)
    const columns = [
        {
            accessorKey: 'index',
            header: 'N°',
            cell: ({ row }: { row: any }) => row.index + 1
        },
        {
            accessorKey: 'contacto',
            header: 'Contacto',
            cell: ({ row }: { row: any }) => {
                const nombre = row.original?.nombre || ''
                const documento = row.original?.documento || ''
                const telefono = row.original?.telefono || ''
                const correo = row.original?.correo || ''
                return h('div', { class: 'py-2' }, [
                    h('div', { class: 'font-medium whitespace-normal break-words max-w-[260px]' }, nombre?.toUpperCase()),
                    h('div', { class: 'text-sm text-gray-500' }, documento),
                    h('div', { class: 'text-sm text-gray-500' }, telefono),
                    h('div', { class: 'text-sm text-gray-500' }, correo || 'Sin correo')
                ])
            }
        },
        {
            accessorKey: 'tipo_cliente',
            header: 'T. Cliente',
            cell: ({ row }: { row: any }) => row.original.tipo_cliente
        },
        {
            accessorKey: 'acciones',
            header: 'Acciones',
            cell: ({ row }: { row: any }) => {
                return h('div', { class: 'flex items-center' }, [
                    h(UTooltip, { text: 'Enviar recordatorio de inicial', placement: 'top' }, {
                        default: () => h(UButton, {
                            icon: 'material-symbols:send-outline',
                            color: 'primary',
                            variant: 'ghost',
                            onClick: () => openReminderInicial(row.original.id_cotizacion)
                        })
                    })
                ])
            }
        },
        ...(isContabilidad ? [{
            accessorKey: 'estado_inspeccion',
            header: 'Inspección',
            cell: ({ row }: { row: any }) => {
                const estado = row.original.estado_inspeccion || 'Pendiente'
                const INSPECCION_CLASSES: Record<string, string> = {
                    Pendiente: 'bg-gray-500 text-white dark:bg-gray-500 dark:text-white',
                    Inspeccionado: 'bg-blue-500 text-white dark:bg-blue-500 dark:text-white',
                    Completado: 'bg-green-500 text-white dark:bg-green-500 dark:text-white'
                }
                const cls = INSPECCION_CLASSES[estado] || INSPECCION_CLASSES.Pendiente
                return h(USelect as any, {
                    modelValue: estado,
                    disabled: true,
                    items: [
                        { label: 'Pendiente', value: 'Pendiente' },
                        { label: 'Inspeccionado', value: 'Inspeccionado' },
                        { label: 'Completado', value: 'Completado' }
                    ],
                    class: cls
                })
            }
        }] : []),
        {
            accessorKey: 'estado_pago',
            header: 'Estado',
            cell: ({ row }: { row: any }) => h(USelect as any, {
                modelValue: row.original.estado_pago,
                disabled: true,
                items: [
                    { label: 'PENDIENTE', value: 'PENDIENTE' },
                    { label: 'PAGADO', value: 'PAGADO' },
                    { label: 'ADELANTO', value: 'ADELANTO' },
                    { label: 'SOBREPAGO', value: 'SOBREPAGO' },
                ],
                class: STATUS_BG_PAGOS_CLASSES[row.original.estado_pago as keyof typeof STATUS_BG_PAGOS_CLASSES],
            })
        },
        {
            accessorKey: 'concepto',
            header: 'Concepto',
            cell: ({ row }: { row: any }) => row.original.tipo_pago
        },
        {
            accessorKey: 'importe',
            header: 'Importe',
            cell: ({ row }: { row: any }) => formatCurrency(row.original.monto)
        },
        {
            accessorKey: 'pagado',
            header: 'Pagado',
            cell: ({ row }: { row: any }) => formatCurrency(row.original.total_pagos)
        },
        {
            accessorKey: 'diferencia',
            header: 'Diferencia',
            cell: ({ row }: { row: any }) => {
                const diff = row.original.diferencia ?? (Number(row.original.total_pagos) - Number(row.original.monto))
                return h('span', { class: saldoDiferenciaToneClass(diff) }, formatSaldoDiferencia(diff))
            }
        },
        {
            accessorKey: 'adelantos',
            header: 'Adelantos',
            cell: ({ row }: { row: any }) => {
                const pagos = row.original.pagos || []
                const showGrid = row.original.id_contenedor_pago == id || row.original.id_contenedor_pago == null
                if (!showGrid) return null
                const canShowPagoGrid = Number(row.original.show_pagos_grid ?? 1) === 1
                if (!canShowPagoGrid) {
                    return null
                }
                return h(PagoGrid, {
                    numberOfPagos: 4,
                    pagoDetails: pagos,
                    clienteNombre: row.original.nombre,
                    currency: 'USD',
                    showDelete: true,
                    onSave: (data) => {
                        const formData = new FormData()
                        for (const key in data) {
                            if (data[key] !== undefined && data[key] !== null) {
                                formData.append(key, data[key])
                            }
                        }
                        formData.append('idPedido', row.original.id_cotizacion)
                        formData.append('idContenedor', row.original.id_contenedor)
                        formData.append('idCotizacion', row.original.id_cotizacion)
                        withSpinner(async () => {
                            const response = await registrarPago(formData)
                            if (response.success) {
                                showSuccess('Pago registrado', 'Pago registrado correctamente', { duration: 3000 })
                                getCotizacionPagos(Number(id))
                                getHeaders(Number(id))
                            } else {
                                showError('Error al registrar pago', response.error, { persistent: true })
                            }
                        }, 'registrarPago')
                    },
                    onDelete: (pagoId: number) => {
                        showConfirmation(
                            'Confirmar eliminación',
                            '¿Está seguro de que desea eliminar el pago? Esta acción no se puede deshacer.',
                            async () => {
                                try {
                                    await withSpinner(async () => {
                                        const response = await deletePago(pagoId)
                                        if (response.success) {
                                            await getCotizacionPagos(Number(id))
                                            showSuccess('Eliminación Exitosa', 'El pago se ha eliminado correctamente.')
                                            getHeaders(Number(id))
                                        }
                                    }, 'Eliminando pago...')
                                } catch (error) {
                                    console.error('Error al eliminar el pago:', error)
                                    showError('Error de Eliminación', 'Error al eliminar el pago')
                                }
                            }
                        )
                    }
                })
            }
        }
    ]
    if (currentRole.value === ROLES.JEFE_MARKETING) return toReadOnlyColumns(columns as TableColumn<any>[])
    return columns
}

const buildEmbarqueContactoColumn = (cellClass = 'w-70 whitespace-normal', label = 'Contacto'): TableColumn<any> => ({
    accessorKey: 'contacto',
    header: () => {
        const isActive = embarqueSortBy.value === 'nombre'
        const isAsc = embarqueSortOrder.value === 'asc'
        return h(UButton, {
            color: 'neutral',
            variant: 'ghost',
            label,
            icon: isActive
                ? (isAsc ? 'i-lucide-arrow-up-narrow-wide' : 'i-lucide-arrow-down-wide-narrow')
                : 'i-lucide-arrow-up-down',
            class: '-mx-2.5',
            onClick: () => handleSortChange('nombre')
        })
    },
    cell: ({ row }: { row: any }) => {
        const nombre = row.original?.nombre || row.original?.cliente?.nombre || ''
        const telefono = row.original?.telefono || row.original?.cliente?.telefono || ''
        return h('div', { class: cellClass }, [
            h('div', { class: 'font-medium whitespace-normal break-words max-w-[260px]' }, nombre ? (typeof nombre === 'string' ? nombre.toUpperCase() : nombre) : ''),
            telefono ? h('div', { class: 'text-sm text-gray-500' }, telefono) : null
        ])
    }
})

const embarqueCotizadorColumns = ref<TableColumn<any>[]>([
    //Asesor	Status	N.	Buyer	Whatsapp	Estado	Productos	Qty Box	CBM t.	Weight	Supplier	C. Supplier	P. Number	Qty Box.	CBM Ch.	Arrive Date	Acciones
    {
        accessorKey: 'asesor',
        header: 'Asesor',
        cell: ({ row }: { row: any }) => {
            const asesor = row.original.No_Nombres_Apellidos
            return h('div', {
                class: 'max-w-25 whitespace-normal',
            }, asesor)
        }
    },
    {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores

            const div = h('div',
                {
                    class: 'flex flex-col gap-2 min-w-36 w-36'
                },
                proveedores.map((proveedor: any) => {
                    // Transformar las opciones para incluir clases de color
                    const optionsWithClasses = filterConfig.value
                        .find((filter: any) => filter.key === 'estado_china')?.options
                        .map((option: any) => ({
                            ...option,
                            class: option.value !== 'todos' ? STATUS_BG_CLASSES[option.value as keyof typeof STATUS_BG_CLASSES] : ''
                        }))

                    return h(USelect as any, {
                        items: optionsWithClasses,
                        placeholder: 'Seleccionar estado',
                        value: proveedor.estados_proveedor,
                        class: `${STATUS_BG_CLASSES[proveedor.estados_proveedor as keyof typeof STATUS_BG_CLASSES] || ''} min-w-36 w-36`,
                        disabled: currentRole.value !== ROLES.CONTENEDOR_ALMACEN,
                        modelValue: proveedor.estados_proveedor,
                        'onUpdate:modelValue': (value: any) => {
                            proveedor.estados_proveedor = value
                            handleUpdateProveedorEstado(proveedor.id, value, row.original.id)
                        }
                    })
                }))
            return div

        }
    },
    {
        accessorKey: 'n',
        header: 'N.',
        cell: ({ row }: { row: any }) => {
            //return index + 1
            return row.index + 1
        }
    },
    buildEmbarqueContactoColumn(),
    {
        accessorKey: 'estado',
        header: 'Estado',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const estados = [
                {
                    label: 'Seleccionar',
                    value: 'PENDIENTE',
                    disabled: true
                },
                {
                    label: 'ROTULADO',
                    value: 'ROTULADO',
                },
                {
                    label: 'DATOS PROVEEDOR',
                    value: 'DATOS PROVEEDOR',
                    disabled: true
                },
                {
                    label: 'INSPECCIONADO',
                    value: 'INSPECCIONADO',
                    disabled: true
                },
                {
                    label: 'RESERVADO',
                    value: 'RESERVADO',
                },


            ]
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(USelect as any, {
                    items: estados,
                    placeholder: 'Seleccionar estado',
                    modelValue: proveedor.estados,
                    class: 'w-full w-30',
                    disabled: (currentRole.value !== ROLES.COORDINACION && !roleEsComoJefeImportacion(currentRole.value)) && (currentRole.value !== ROLES.CONTABILIDAD && currentRole.value !== ROLES.ADMINISTRACION),
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.estados = value
                        handleUpdateProveedorEstado(proveedor.id, value, row.original.id)
                    }
                })
            }))
            return div

        }
    },
    {
        accessorKey: 'tipo_rotulado',
        header: 'Tipo Rotulado',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                let tipoRotulado = proveedor.tipo_rotulado || proveedor.tipo_rotulacion || ''
               
                let formattedValue = tipoRotulado
                    .toUpperCase()
                    .replace(/_/g, ' ')
                    .trim() || '-'
                if (formattedValue === 'ROTULADO') {
                    formattedValue = 'GENERAL';
                }
                return h(UBadge as any, {
                    label: formattedValue,
                    color: 'gray',
                    variant: 'soft'
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'productos',
        header: 'Productos',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                const canEditProducts = currentRole.value === ROLES.COTIZADOR
                const value = proveedor.products ?? ''
                if (canEditProducts) {
                    return h(UInput as any, {
                        modelValue: value,
                        class: 'w-full w-40',
                        'onUpdate:modelValue': (newValue: any) => {
                            proveedor.products = newValue
                        }
                    })
                }
                return h('div', { class: 'relative' }, [h('div', { class: 'products-scroll w-44 max-w-44', style: { overflowX: 'auto', overflowY: 'hidden' } }, [
                    h('span', {
                        class: 'inline-block min-w-max whitespace-nowrap px-2 py-1 text-sm text-gray-700 dark:text-gray-200'
                    }, String(value || ''))
                ])])
            }))
            return div
        }
    },
    {
        accessorKey: 'fecha_llegada',
        header: 'F. llegada',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                const isChinaDate = !!proveedor.arrive_date_china
                const rawValue = proveedor.arrive_date_china || proveedor.arrive_date || ''
                const rawDatePart = rawValue && String(rawValue).includes('T') ? String(rawValue).split('T')[0] : (rawValue && String(rawValue).includes(' ') ? String(rawValue).split(' ')[0] : rawValue)
                const displayedValue = formatDateForInput(rawDatePart)
                const editable = !isChinaDate && (currentRole.value === ROLES.COTIZADOR || (currentRole.value === ROLES.COORDINACION || roleEsComoJefeImportacion(currentRole.value)) || (currentRole.value === ROLES.CONTABILIDAD || currentRole.value === ROLES.ADMINISTRACION))

                return h('div', { class: 'flex flex-col gap-1' }, [
                    h(UInput as any, {
                        type: 'date',
                        modelValue: displayedValue,
                        class: 'min-w-36',
                        'onUpdate:modelValue': (value: string) => handleUpdateProveedorFechaLlegada(proveedor.id_proveedor, isChinaDate ? 'arrive_date_china' : 'arrive_date', value),
                        disabled: !editable
                    })
                ])
            }))
        }
    },
    {
        accessorKey: 'qty_box',
        header: 'Qty Box',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.qty_box,
                    class: 'w-full w-10',
                    disabled: true,
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.qty_box = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'cbm_total',
        header: 'CBM t.',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2 min-w-28'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: cbmTotalConImo(proveedor),
                    class: 'w-28 min-w-28',
                    disabled: true,
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.cbm_total = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'peso',
        header: 'Weight',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.peso,
                    class: 'w-full w-15',
                    disabled: true,
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.peso = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'supplier',
        header: 'Supplier',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.supplier,
                    class: 'w-full w-25',
                    disabled: !COTIZADORES_WITH_PRIVILEGES.includes(currentId.value as number),
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.supplier = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'code_supplier',
        header: 'Code Supplier',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.code_supplier,
                    class: 'w-full min-w-40 w-40',
                    disabled: (currentRole.value !== ROLES.COORDINACION && !roleEsComoJefeImportacion(currentRole.value)) && (currentRole.value !== ROLES.CONTABILIDAD && currentRole.value !== ROLES.ADMINISTRACION),
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.code_supplier = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'supplier_phone',
        header: 'Supplier Phone',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.supplier_phone,
                    class: 'w-full w-30',
                    disabled: (currentRole.value !== ROLES.COORDINACION && !roleEsComoJefeImportacion(currentRole.value)) && (currentRole.value !== ROLES.CONTABILIDAD && currentRole.value !== ROLES.ADMINISTRACION) && !COTIZADORES_WITH_PRIVILEGES.includes(currentId.value as number),
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.supplier_phone = value
                    }
                })
            }))
            return div
        }
    },
    wrapChinaColumnGroup({
        id: 'china_supplier_group_default',
        header: () => h('div', { class: 'flex items-center justify-center gap-2 px-2 py-1 rounded-md bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/40 text-red-700 dark:text-red-200' }, [
            h(UIcon as any, {
                name: 'flagpack:cn',
                class: 'w-5 h-4'
            }),
            h('span', 'Supplier')
        ]),
        columns: [
            {
                accessorKey: 'qty_box_supplier',
                header: 'QTY Box',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.qty_box_china,
                            class: 'w-full w-10',
                            disabled: true
                        })
                    }))
                }
            },
            {
                accessorKey: 'qty_pallet_supplier',
                header: 'QTY Pallet',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.qty_pallet_china ?? 0,
                            class: 'w-full w-10',
                            disabled: true
                        })
                    }))
                }
            },
            {
                accessorKey: 'qty_total_supplier',
                header: 'QTY Total',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        const qtyBox = Number(proveedor.qty_box_china ?? 0)
                        const qtyPallet = Number(proveedor.qty_pallet_china ?? 0)
                        const qtyTotal = qtyBox + qtyPallet
                        return h(UInput as any, {
                            modelValue: qtyTotal,
                            class: 'w-full w-10',
                            disabled: true
                        })
                    }))
                }
            },
            {
                accessorKey: 'cbm_total_supplier',
                header: 'CBM Total',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.cbm_total_china,
                            class: 'w-full w-20',
                            disabled: true
                        })
                    }))
                }
            },
            {
                accessorKey: 'peso_china_supplier',
                header: 'Total Weight',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.peso_china ?? 0,
                            class: 'w-full w-20',
                            disabled: true
                        })
                    }))
                }
            },
            {
                accessorKey: 'arrive_date',
                header: 'Arrive Date',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.arrive_date_china,
                            class: 'w-full w-40',
                            disabled: true
                        })
                    }))
                }
            }
        ]
    }),
    {
        accessorKey: 'actions',
        header: 'Actions',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores

            return h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h('div', {
                    class: 'flex flex-row gap-2'
                }, [
                    h(UButton, {
                        icon: 'i-heroicons-eye',
                        variant: 'ghost',
                        color: 'info',
                        size: 'md',
                        onClick: () => {
                            navigateTo(`${basePath.value}/cotizaciones/proveedor/documentacion/${proveedor.id}`)
                        }
                    }),
                    h(UButton, {
                        icon: 'material-symbols:save-sharp',
                        variant: 'ghost',
                        color: 'primary',
                        size: 'md',
                        onClick: () => {
                            updateProveedorData(proveedor)
                        }
                    })
                ])
            }))
        }
    }
])

const handleUpdateProveedorFechaLlegada = async (idProveedor: number, _field: string, value: string) => {
    try {
        await withSpinner(async () => {
            const response = await updateArriveDate(idProveedor, value || '')
            if (response?.success) {
                showSuccess('Fecha actualizada', 'La fecha de llegada se ha actualizado correctamente.')
                await getCotizacionProveedor(Number(id))
            } else {
                showError('Error', response?.error || 'No se pudo actualizar la fecha')
            }
        }, 'Actualizando fecha...')
    } catch (error) {
        showError('Error al actualizar fecha', error)
    }
}
const embarqueCoordinacionColumns = ref<TableColumn<any>[]>([
    //Asesor	Status	N.	Buyer	Whatsapp	Estado	Productos	Qty Box	CBM t.	Weight	Supplier	C. Supplier	P. Number	Qty Box.	CBM Ch.	Arrive Date	Acciones
    {
        accessorKey: 'asesor',
        header: 'Asesor',
        cell: ({ row }: { row: any }) => {
            const asesor = row.original.No_Nombres_Apellidos
            return h('div', {
                class: 'max-w-25 whitespace-normal',
            }, asesor)
        }
    },
    {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores

            const div = h('div',
                {
                    class: 'flex flex-col gap-2 min-w-36 w-36'
                },
                proveedores.map((proveedor: any) => {
                    // Transformar las opciones para incluir clases de color
                    const optionsWithClasses = filterConfig.value
                        .find((filter: any) => filter.key === 'estado_china')?.options
                        .map((option: any) => ({
                            ...option,
                            class: option.value !== 'todos' ? STATUS_BG_CLASSES[option.value as keyof typeof STATUS_BG_CLASSES] : ''
                        }))

                    return h(USelect as any, {
                        items: optionsWithClasses,
                        placeholder: 'Seleccionar estado',
                        value: proveedor.estados_proveedor,
                        class: `${STATUS_BG_CLASSES[proveedor.estados_proveedor as keyof typeof STATUS_BG_CLASSES] || ''} min-w-36 w-36`,
                        disabled: currentRole.value !== ROLES.CONTENEDOR_ALMACEN,
                        modelValue: proveedor.estados_proveedor,
                        'onUpdate:modelValue': (value: any) => {
                            proveedor.estados_proveedor = value
                            handleUpdateProveedorEstado(proveedor.id, value, row.original.id)
                        }
                    })
                }))
            return div

        }
    },
    {
        accessorKey: 'n',
        header: 'N.',
        cell: ({ row }: { row: any }) => {
            //return index + 1
            return row.index + 1
        }
    },
    buildEmbarqueContactoColumn(),
    {
        accessorKey: 'estado',
        header: 'Estado',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const estados = [
                {
                    label: 'Seleccionar',
                    value: 'PENDIENTE',
                    disabled: true
                },
                {
                    label: 'ROTULADO',
                    value: 'ROTULADO',
                },
                {
                    label: 'DATOS PROVEEDOR',
                    value: 'DATOS PROVEEDOR',
                    disabled: true
                },
                {
                    label: 'INSPECCIONADO',
                    value: 'INSPECCIONADO',
                    disabled: true
                },
                {
                    label: 'RESERVADO',
                    value: 'RESERVADO',
                },


            ]
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(USelect as any, {
                    items: estados,
                    placeholder: 'Seleccionar estado',
                    modelValue: proveedor.estados,
                    class: 'w-full w-30',
                    disabled: (currentRole.value !== ROLES.COORDINACION && !roleEsComoJefeImportacion(currentRole.value)) && (currentRole.value !== ROLES.CONTABILIDAD && currentRole.value !== ROLES.ADMINISTRACION),
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.estados = value
                        handleUpdateProveedorEstado(proveedor.id, value, row.original.id)
                    }
                })
            }))
            return div

        }
    },
    {
        accessorKey: 'tipo_rotulado',
        header: 'Tipo Rotulado',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                const tipoRotulado = proveedor.tipo_rotulado || proveedor.tipo_rotulacion || ''
                let formattedValue = tipoRotulado
                    .toUpperCase()
                    .replace(/_/g, ' ')
                    .trim() || '-'
                if (formattedValue === 'ROTULADO') {
                    formattedValue = 'GENERAL';
                }
                return h(UBadge as any, {
                    label: formattedValue,
                    color: 'gray',
                    variant: 'soft'
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'productos',
        header: 'Productos',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                const canEditProducts = currentRole.value === ROLES.COTIZADOR
                const value = proveedor.products ?? ''
                if (canEditProducts) {
                    return h(UInput as any, {
                        modelValue: value,
                        class: 'w-full w-40',
                        'onUpdate:modelValue': (newValue: any) => {
                            proveedor.products = newValue
                        }
                    })
                }
                return h('div', { class: 'relative' }, [h('div', { class: 'products-scroll w-44 max-w-44', style: { overflowX: 'auto', overflowY: 'hidden' } }, [
                    h('span', {
                        class: 'inline-block min-w-max whitespace-nowrap px-2 py-1 text-sm text-gray-700 dark:text-gray-200'
                    }, String(value || ''))
                ])])
            }))
            return div
        }
    },
    {
        accessorKey: 'fecha_llegada',
        header: 'F. llegada',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                const isChinaDate = !!proveedor.arrive_date_china
                const rawValue = proveedor.arrive_date_china || proveedor.arrive_date || ''
                const rawDatePart = rawValue && String(rawValue).includes('T') ? String(rawValue).split('T')[0] : (rawValue && String(rawValue).includes(' ') ? String(rawValue).split(' ')[0] : rawValue)
                const displayedValue = formatDateForInput(rawDatePart)
                const editable = !isChinaDate && (currentRole.value === ROLES.COTIZADOR || (currentRole.value === ROLES.COORDINACION || roleEsComoJefeImportacion(currentRole.value)) || (currentRole.value === ROLES.CONTABILIDAD || currentRole.value === ROLES.ADMINISTRACION))

                return h('div', { class: 'flex flex-col gap-1' }, [
                    h(UInput as any, {
                        type: 'date',
                        modelValue: displayedValue,
                        class: 'min-w-36',
                        'onUpdate:modelValue': (value: string) => handleUpdateProveedorFechaLlegada(proveedor.id_proveedor, isChinaDate ? 'arrive_date_china' : 'arrive_date', value),
                        disabled: !editable
                    })
                ])
            }))
        }
    },
    {
        accessorKey: 'qty_box',
        header: 'Qty Box',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.qty_box,
                    class: 'w-full w-10',
                    disabled: true,
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.qty_box = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'cbm_total',
        header: 'CBM t.',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2 min-w-28'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: cbmTotalConImo(proveedor),
                    class: 'w-28 min-w-28',
                    disabled: true,
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.cbm_total = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'peso',
        header: 'Weight',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.peso,
                    class: 'w-full w-15',
                    disabled: true,
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.peso = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'supplier',
        header: 'Supplier',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.supplier,
                    class: 'w-full w-25',
                    disabled: (currentRole.value !== ROLES.COORDINACION && !roleEsComoJefeImportacion(currentRole.value)) && (currentRole.value !== ROLES.CONTABILIDAD && currentRole.value !== ROLES.ADMINISTRACION),
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.supplier = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'code_supplier',
        header: 'Code Supplier',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.code_supplier,
                    class: 'w-full min-w-40 w-40',
                    disabled: (currentRole.value !== ROLES.COORDINACION && !roleEsComoJefeImportacion(currentRole.value)) && (currentRole.value !== ROLES.CONTABILIDAD && currentRole.value !== ROLES.ADMINISTRACION),
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.code_supplier = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'supplier_phone',
        header: 'Supplier Phone',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.supplier_phone,
                    class: 'w-full w-30',
                    disabled: (currentRole.value !== ROLES.COORDINACION && !roleEsComoJefeImportacion(currentRole.value)) && (currentRole.value !== ROLES.CONTABILIDAD && currentRole.value !== ROLES.ADMINISTRACION),
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.supplier_phone = value
                    }
                })
            }))
            return div
        }
    },
    wrapChinaColumnGroup({
        id: 'china_supplier_group_coord',
        header: () => h('div', { class: 'flex items-center justify-center gap-2 px-2 py-1 rounded-md bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/40 text-red-700 dark:text-red-200' }, [
            h(UIcon as any, {
                name: 'flagpack:cn',
                class: 'w-5 h-4'
            }),
            h('span', 'Supplier')
        ]),
        columns: [
            {
                accessorKey: 'qty_box_supplier',
                header: 'QTY Box',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.qty_box_china,
                            class: 'w-full w-10',
                            disabled: true
                        })
                    }))
                }
            },
            {
                accessorKey: 'qty_pallet_supplier',
                header: 'QTY Pallet',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.qty_pallet_china ?? 0,
                            class: 'w-full w-10',
                            disabled: true
                        })
                    }))
                }
            },
            {
                accessorKey: 'qty_total_supplier',
                header: 'QTY Total',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        const qtyBox = Number(proveedor.qty_box_china ?? 0)
                        const qtyPallet = Number(proveedor.qty_pallet_china ?? 0)
                        const qtyTotal = qtyBox + qtyPallet
                        return h(UInput as any, {
                            modelValue: qtyTotal,
                            class: 'w-full w-10',
                            disabled: true
                        })
                    }))
                }
            },
            {
                accessorKey: 'cbm_total_supplier',
                header: 'CBM Total',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.cbm_total_china,
                            class: 'w-full w-20',
                            disabled: true
                        })
                    }))
                }
            },
            {
                accessorKey: 'peso_china_supplier',
                header: 'Total Weight',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.peso_china ?? 0,
                            class: 'w-full w-20',
                            disabled: true
                        })
                    }))
                }
            },
            {
                accessorKey: 'arrive_date',
                header: 'Arrive Date',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.arrive_date_china,
                            class: 'w-full w-40',
                            disabled: true
                        })
                    }))
                }
            }
        ]
    }),
    {
        accessorKey: 'actions',
        header: 'Actions',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores

            return h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h('div', {
                    class: 'flex flex-row gap-2'
                }, [
                    h(UButton, {
                        icon: 'i-heroicons-eye',
                        variant: 'ghost',
                        color: 'info',
                        size: 'md',
                        onClick: () => {
                            navigateTo(`${basePath.value}/cotizaciones/proveedor/documentacion/${proveedor.id}`)
                        }
                    }),
                    h(UButton, {
                        icon: 'material-symbols:save-sharp',
                        variant: 'ghost',
                        color: 'primary',
                        size: 'md',
                        onClick: () => {
                            updateProveedorData(proveedor)
                        }
                    }),

                    row.original.estado_cotizador === 'CONFIRMADO' ? h(UButton, {
                        icon: 'iconamoon:menu-burger-horizontal',
                        variant: 'ghost',
                        color: 'success',
                        size: 'md',
                        onClick: () => {
                            statusOptionsModal.open({
                                idCotizacion: row.original.id,
                                idContainer: row.original.id_contenedor,
                                onSuccess: () => {
                                    getCotizacionProveedor(Number(id))
                                }
                            });
                        }
                    }) : null,
                    h(UButton, {
                        icon: 'material-symbols:send-outline',
                        variant: 'ghost',
                        color: 'primary',
                        size: 'md',
                        onClick: () => {
                            modalAcciones.open({
                                show: true,
                                clienteId: row.original.id,
                                clienteName: row.original.nombre,
                                onSelected: (_data: any) => {},
                                validateMaxDate:false
                            })
                        }
                    })
                ])
            }))
        }
    },
    
])
const embarqueCotizadorColumnsAlmacen = ref<TableColumn<any>[]>([
    //	Status	N.	Buyer	Productos	Qty Box	CBM t.	Weight	Supplier	C. Supplier	P. Number	Qty Box.	CBM Ch.	Arrive Date	Acciones
    {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores

            const div = h('div',
                {
                    class: 'flex flex-col gap-2 min-w-36 w-36'
                },
                proveedores.map((proveedor: any) => {
                    // Transformar las opciones para incluir clases de color
                    const optionsWithClasses = filterConfig.value
                        .find((filter: any) => filter.key === 'estado_china')?.options
                        .map((option: any) => ({
                            ...option,
                            class: option.value !== 'todos' ? STATUS_BG_CLASSES[option.value as keyof typeof STATUS_BG_CLASSES] : ''
                        }))

                    return h(USelect as any, {
                        items: optionsWithClasses,
                        placeholder: 'Seleccionar estado',
                        value: proveedor.estados_proveedor,
                        class: `${STATUS_BG_CLASSES[proveedor.estados_proveedor as keyof typeof STATUS_BG_CLASSES] || ''} min-w-36 w-36`,
                        disabled: currentRole.value !== ROLES.CONTENEDOR_ALMACEN,
                        modelValue: proveedor.estados_proveedor,
                        'onUpdate:modelValue': (value: any) => {
                            proveedor.estados_proveedor = value
                            handleUpdateProveedorEstado(proveedor.id, value, row.original.id)
                        }
                    })
                }))
            return div

        }
    },
    {
        accessorKey: 'n',
        header: 'N.',
        cell: ({ row }: { row: any }) => {
            //return index + 1
            return row.index + 1
        }
    },
    buildEmbarqueContactoColumn('w-40 whitespace-normal', 'Customer'),
    {
        accessorKey: 'productos',
        header: 'Productos',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                const canEditProducts = currentRole.value === ROLES.COTIZADOR
                const value = proveedor.products ?? ''
                if (canEditProducts) {
                    return h(UInput as any, {
                        modelValue: value,
                        class: 'w-full w-40',
                        'onUpdate:modelValue': (newValue: any) => {
                            proveedor.products = newValue
                        }
                    })
                }
                return h('div', { class: 'relative' }, [h('div', { class: 'products-scroll w-44 max-w-44', style: { overflowX: 'auto', overflowY: 'hidden' } }, [
                    h('span', {
                        class: 'inline-block min-w-max whitespace-nowrap px-2 py-1 text-sm text-gray-700 dark:text-gray-200'
                    }, String(value || ''))
                ])])
            }))
            return div
        }
    },
    {
        accessorKey: 'qty_box',
        header: 'Qty Box',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.qty_box,
                    class: 'w-full w-10',
                    disabled: true,
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.qty_box = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'cbm_total',
        header: 'CBM t.',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2 min-w-28'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: cbmTotalConImo(proveedor),
                    class: 'w-28 min-w-28',
                    disabled: true,
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.cbm_total = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'peso',
        header: 'Weight',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.peso,
                    class: 'w-full',
                    disabled: true,
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.peso = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'supplier',
        header: 'Supplier',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {

                return h(UInput as any, {
                    modelValue: proveedor.supplier,
                    class: 'w-full',
                    disabled: (currentRole.value !== ROLES.COORDINACION && !roleEsComoJefeImportacion(currentRole.value)) && (currentRole.value !== ROLES.CONTABILIDAD && currentRole.value !== ROLES.ADMINISTRACION) && !COTIZADORES_WITH_PRIVILEGES.includes(currentId.value as number),
                    'onUpdate:modelValue': (value: string) => {
                        proveedor.supplier = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'code_supplier',
        header: 'Code Supplier',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2 min-w-40 w-40'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.code_supplier,
                    class: 'w-full',
                    disabled: (currentRole.value !== ROLES.COORDINACION && !roleEsComoJefeImportacion(currentRole.value)) && (currentRole.value !== ROLES.CONTABILIDAD && currentRole.value !== ROLES.ADMINISTRACION),
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.code_supplier = value
                    }
                })
            }))
            return div
        }
    },
    {
        accessorKey: 'supplier_phone',
        header: 'Supplier Phone',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores
            const div = h('div', {
                class: 'flex flex-col gap-2 w-35'
            }, proveedores.map((proveedor: any) => {
                return h(UInput as any, {
                    modelValue: proveedor.supplier_phone,
                    class: 'w-full',
                    disabled: (currentRole.value !== ROLES.COORDINACION && !roleEsComoJefeImportacion(currentRole.value)) && (currentRole.value !== ROLES.CONTABILIDAD && currentRole.value !== ROLES.ADMINISTRACION) && !COTIZADORES_WITH_PRIVILEGES.includes(currentId.value as number),
                    'onUpdate:modelValue': (value: any) => {
                        proveedor.supplier_phone = value
                    }
                })
            }))
            return div
        }
    },
    wrapChinaColumnGroup({
        id: 'china_supplier_group',
        header: () => h('div', { class: 'flex items-center justify-center gap-2 px-2 py-1 rounded-md bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/40 text-red-700 dark:text-red-200' }, [
            h(UIcon as any, {
                name: 'flagpack:cn',
                class: 'w-5 h-4'
            }),
            h('span', 'Supplier')
        ]),
        columns: [
            {
                accessorKey: 'qty_box_supplier',
                header: 'QTY Box',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    const div = h('div', {
                        class: 'flex flex-col gap-2'
                    }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.qty_box_china,
                            class: 'w-full w-10',
                            disabled: false,
                            'onUpdate:modelValue': (value: any) => {
                                proveedor.qty_box_china = value
                            }
                        })
                    }))
                    return div
                }
            },
            {
                accessorKey: 'qty_pallet_supplier',
                header: 'QTY Pallet',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.qty_pallet_china ?? 0,
                            class: 'w-full w-10',
                            disabled: false,
                            'onUpdate:modelValue': (value: any) => {
                                proveedor.qty_pallet_china = value
                            }
                        })
                    }))
                }
            },
            {
                accessorKey: 'qty_total_supplier',
                header: 'QTY Total',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        const qtyBox = Number(proveedor.qty_box_china ?? 0)
                        const qtyPallet = Number(proveedor.qty_pallet_china ?? 0)
                        const qtyTotal = qtyBox + qtyPallet
                        return h(UInput as any, {
                            modelValue: qtyTotal,
                            class: 'w-full w-10',
                            disabled: true
                        })
                    }))
                }
            },
            {
                accessorKey: 'cbm_total_supplier',
                header: 'CBM Total',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    const div = h('div', {
                        class: 'flex flex-col gap-2'
                    }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.cbm_total_china,
                            class: 'w-full min-w-24',
                            disabled: false,
                            'onUpdate:modelValue': (value: any) => {
                                proveedor.cbm_total_china = value
                            }
                        })
                    }))
                    return div
                }
            },
            {
                accessorKey: 'peso_china_supplier',
                header: 'Total Weight',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    return h('div', { class: 'flex flex-col gap-2' }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.peso_china ?? 0,
                            class: 'w-full min-w-24',
                            disabled: false,
                            'onUpdate:modelValue': (value: any) => {
                                proveedor.peso_china = value
                            }
                        })
                    }))
                }
            },
            {
                accessorKey: 'arrive_date',
                header: 'Arrive Date',
                cell: ({ row }: { row: any }) => {
                    const proveedores = row.original.proveedores
                    const div = h('div', {
                        class: 'flex flex-col gap-2'
                    }, proveedores.map((proveedor: any) => {
                        return h(UInput as any, {
                            modelValue: proveedor.arrive_date_china,
                            class: 'w-full min-w-32',
                            type: 'date',
                            disabled: false,
                            'onUpdate:modelValue': (value: any) => {
                                proveedor.arrive_date_china = value
                            }
                        })
                    }))
                    return div
                }
            }
        ]
    }),
    {
        accessorKey: 'actions',
        header: 'Actions',
        cell: ({ row }: { row: any }) => {
            const proveedores = row.original.proveedores

            return h('div', {
                class: 'flex flex-col gap-2'
            }, proveedores.map((proveedor: any) => {
                return h('div', {
                    class: 'flex flex-row gap-2'
                }, [
                    h(UButton, {
                        icon: 'i-heroicons-eye',
                        variant: 'ghost',
                        color: 'info',
                        size: 'md',
                        onClick: () => {
                            navigateTo(`${basePath.value}/cotizaciones/proveedor/documentacion/${proveedor.id}`)
                        }
                    }),
                    h(UButton, {
                        //save icon
                        icon: 'material-symbols:save-sharp',
                        variant: 'ghost',
                        color: 'primary',
                        size: 'md',
                        onClick: () => {
                            updateProveedorData(proveedor)
                        }
                    })
                ])
            }))
        }
    }
])
const handleRefreshRotuladoStatus = async (proveedor: any) => {
    try {
        showConfirmation('¿Estás seguro de querer actualizar el estado del proveedor?', 'Esta acción no se puede deshacer.', async () => {
            await withSpinner(async () => {
                await refreshRotuladoStatus(proveedor.id_proveedor)
            }, 'Actualizando estado del proveedor...')
        })
    } catch (error) {
        showError('Error al actualizar el estado del proveedor', error)
    }
}
const handleAddProspecto = async () => {
    if (isSocio.value) {
        await navigateTo(`/cotizaciones/resumen/crear?contenedor=${id}`)
        return
    }
    const modal = overlay.create(CreateProspectoModal)
    modal.open({
        idConsolidado: Number(id),
        idCotizacion: null,
        onSuccess: () => {
            getCotizaciones(Number(id))
        },

    })
}
const handleDownloadEmbarque = async () => {
    try {
        await withSpinner(async () => {
            const response = await downloadEmbarque(Number(id))
            //return blobs
            if (response) {
                //download file type excel
                const blob = new Blob([response], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = `embarque_${id}.xlsx`
                document.body.appendChild(a)
                a.click()
                document.body.removeChild(a)
                showSuccess('Embarque descargado correctamente', 'El embarque se ha descargado correctamente.')
            }
            else {
                showError('Error al descargar embarque', 'No se pudo descargar el embarque')
            }
        }, 'Descargando embarque...')
    } catch (error) {
        showError('Error al descargar embarque', error)
    }
}
const handleMoveCotizacion = async (idCotizacion: number) => {
    const modal = overlay.create(MoveCotizacionModal)
    modal.open({
        show: true,
        cotizacionId: idCotizacion,
        idConsolidado: id,
        onMoved: () => {
            getCotizaciones(Number(id))
            getHeaders(Number(id))
        }
    })
}
const handleRefresh = async (idCotizacion: number) => {
    try {
        showConfirmation('¿Estás seguro de querer actualizar la cotización?', 'Esta acción no se puede deshacer.', async () => {
            await withSpinner(async () => {
                await refreshCotizacionFile(idCotizacion)
                showSuccess('Cotización actualizada correctamente', 'La cotización se ha actualizado correctamente.')
                await getCotizaciones(Number(id))
            }, 'Actualizando cotización...')
        })
    } catch (error) {
        showError('Error al actualizar la cotización', error)
    }
}
const handleUpdateEstadoCotizacion = async (idCotizacion: number, estado: string) => {
    if (currentRole.value === ROLES.JEFE_MARKETING) return
    try {
        await withSpinner(async () => {
            try {
                const response = isOrgNoAdmin.value
                    ? await updateEstadoResumen(idCotizacion, estado as 'COTIZADO' | 'CONFIRMADO')
                    : await updateEstadoCotizacionCotizador(idCotizacion, { estado })
                if (response?.success) {
                    showSuccess('Estado actualizado correctamente', 'El estado se ha actualizado correctamente.')
                    await getCotizaciones(Number(id))
                } else if (isOrgNoAdmin.value) {
                    showError('Error al actualizar el estado de la cotización', (response as any)?.message || 'Intenta nuevamente.')
                }
            } catch (error: any) {

                showError('Error al actualizar el estado de la cotización', error)
            }
        }, 'Actualizando estado de la cotización...')
    } catch (error) {
        showError('Error al actualizar el estado de la cotización', error)
    }
}

const handleUpdateProveedorEstado = async (idProveedor: number, estado: string, idCotizacion: number) => {
    try {
        await withSpinner(async () => {
            if (estado === 'ROTULADO') {
                const modal = overlay.create(SelectTipoCargaModal)
                modal.open({
                    show: true,
                    cotizacionId: idCotizacion,
                    onSelected: async (data: any) => {
                        await withSpinner(async () => {
                            try {
                                const response = await sendRotulado(data)
                                if (response?.success) {
                                    showSuccess('Rotulado enviado correctamente', 'El rotulado se ha enviado correctamente.')
                                    await getCotizacionProveedor(Number(id))
                                }
                                else {
                                    showError('Error al enviar el rotulado', response?.message)
                                }
                                return;
                            } catch (error: any) {
                                showError('Error al enviar el rotulado', error?.data?.message || error?.message || error)
                                return;
                            }
                        }, 'Enviando rotulado...')
                    }
                })
                return;
            }
            await updateProveedorEstado({ id: idProveedor, estado })
            showSuccess('Estado actualizado correctamente', 'El estado se ha actualizado correctamente.')
            await getCotizacionProveedor(Number(id))
        }, 'Actualizando estado del proveedor...')
    } catch (error) {
        showError('Error al actualizar el estado del proveedor', error)
    }
}
const handleUpdateCotizacion = async (idCotizacion: number) => {
    const modal = overlay.create(CreateProspectoModal)
    modal.open({
        idCotizacion: idCotizacion,
        idConsolidado: null,
        onSuccess: () => {
            getCotizaciones(Number(id))
        },
    })
}
const handleDeleteFile = async (idCotizacion: number) => {
    try {
        showConfirmation('¿Estás seguro de querer eliminar el archivo de esta cotización?', 'Esta acción no se puede deshacer.', async () => {
            await withSpinner(async () => {
                const response = await deleteCotizacionFile(idCotizacion)
                if (response?.success) {
                    showSuccess('Archivo eliminado correctamente', 'El archivo se ha eliminado correctamente.')
                    await getCotizaciones(Number(id))
                }
            }, 'Eliminando archivo...')
        })
    } catch (error) {
        showError('Error al eliminar el archivo de la cotización', error)
    }
}

const estadoResumenFila = (row: any) => {
    const estadoCotizador = String(row?.estado_cotizador || '')
    return String(row?.estado_resumen || (estadoCotizador === 'CONFIRMADO' ? 'CONFIRMADO' : 'COTIZADO'))
}

const copyContractLink = (row: any) => {
    if (!row?.uuid) {
        showError('No hay link de contrato', 'Esta cotización aún no tiene enlace de contrato.')
        return
    }
    copyToClipboard(getSignUrl(row.uuid), 'Link de contrato copiado')
}

const handleDelete = async (idCotizacion: number) => {
    if (isOrgNoAdmin.value) {
        const row = (cotizaciones.value || []).find((c: any) => Number(c.id) === Number(idCotizacion))
        if (row && estadoResumenFila(row) !== 'COTIZADO') {
            showError('No se puede eliminar', 'Solo se puede eliminar una cotización en estado COTIZADO.')
            return
        }
    }
    await openDeleteReasonModal(idCotizacion)
}

const handleSendRecordatorioFirma = async (idCotizacion: number) => {
    try {
        showConfirmation('¿Deseas enviar el recordatorio de firma de contrato?', 'Se enviará un mensaje de WhatsApp al cliente.', async () => {
            await withSpinner(async () => {
                const response = await sendRecordatorioFirmaContrato(idCotizacion)
                if (response?.success) {
                    showSuccess('Recordatorio enviado', 'El recordatorio de firma se ha enviado correctamente.')
                } else {
                    showError('Error', response?.error || 'No se pudo enviar el recordatorio')
                }
            }, 'Enviando recordatorio...')
        })
    } catch (error) {
        showError('Error al enviar recordatorio', error)
    }
}
const READ_ONLY_COLUMN_KEYS = new Set(['acciones', 'action', 'actions'])
const toReadOnlyColumns = (columns: TableColumn<any>[]) => {
    return columns.filter((column: any) => {
        const key = String(column?.accessorKey ?? column?.id ?? '').toLowerCase()
        return !READ_ONLY_COLUMN_KEYS.has(key)
    })
}

const origenMarketingColumn = (): TableColumn<any> => ({
    accessorKey: 'origen_marketing',
    header: 'Origen marketing',
    cell: ({ row }: { row: any }) => {
        const value = row.original.origen_marketing
        return h('span', { class: 'text-sm text-gray-700 dark:text-gray-200 whitespace-nowrap' }, value || '—')
    }
})

const toMarketingProspectosColumns = (columns: TableColumn<any>[]) => {
    const mapped = columns.map((column: any) => {
        const key = String(column?.accessorKey ?? column?.id ?? '').toLowerCase()
        if (!READ_ONLY_COLUMN_KEYS.has(key)) return column
        return {
            ...column,
            header: 'Acciones',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-row gap-2' }, [
                h(UButton, {
                    icon: 'i-heroicons-eye',
                    variant: 'ghost',
                    size: 'xs',
                    color: 'primary',
                    title: 'Documentación',
                    onClick: () => {
                        navigateTo(`${basePath.value}/cotizaciones/documentacion/${row.original.id}`)
                    }
                })
            ])
        }
    })

    const result: TableColumn<any>[] = []
    let inserted = false
    for (const column of mapped) {
        result.push(column)
        const key = String((column as any)?.accessorKey ?? (column as any)?.id ?? '').toLowerCase()
        if (!inserted && (key === 'estado_cliente' || key === 'tipo_cliente')) {
            result.push(origenMarketingColumn())
            inserted = true
        }
    }
    if (!inserted) result.push(origenMarketingColumn())
    return result
}
const PROSPECTOS_SOCIO_HEADERS: Record<string, string> = {
    index: 'Nº',
    fecha: 'Fecha',
    contacto: 'Contacto',
    estado_cliente: 'T.Cliente',
    volumen: 'Volumen',
    fob: 'Fob',
    isd: 'ISD',
    logistica: 'Logística',
    impuestos: 'Impuestos',
    tarifa: 'Tarifa',
    descuento: 'Descuento',
    cotizacion_calculator: 'Cotización',
    estado_cotizador: 'Estado',
    action: 'Acciones',
}

// Bolivia: sin ISD ni Tarifa; Fob, Comision, Logistica (USD) e Impuestos, Despacho, Genuino (Bs).
const formatBsMonto = (amount: unknown) =>
    'Bs ' + new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(amount) || 0)

const esFormatoBolivia = computed(() =>
    kpiRows.value === 2 || (cotizaciones.value || []).some((c: any) => c?.bolivia)
)

const prospectosBoliviaColumns = (): TableColumn<any>[] => [
    {
        accessorKey: 'fob',
        header: 'Fob',
        cell: ({ row }: { row: any }) => formatCurrency(Number(row.original.bolivia?.fob_usd ?? row.original.fob) || 0, 'USD'),
    },
    {
        accessorKey: 'comision_giro',
        header: 'Comision',
        cell: ({ row }: { row: any }) => formatCurrency(Number(row.original.bolivia?.comision_giro_usd) || 0, 'USD'),
    },
    {
        accessorKey: 'logistica',
        header: 'Logistica',
        cell: ({ row }: { row: any }) => formatCurrency(Number(row.original.bolivia?.logistica_usd ?? row.original.monto) || 0, 'USD'),
    },
    {
        accessorKey: 'impuestos',
        header: 'Impuestos',
        cell: ({ row }: { row: any }) => formatBsMonto(row.original.bolivia?.impuesto_bs),
    },
    {
        accessorKey: 'despacho',
        header: 'Despacho',
        cell: ({ row }: { row: any }) => formatBsMonto(row.original.bolivia?.despacho_bs),
    },
    {
        accessorKey: 'genuino',
        header: 'Genuino',
        cell: ({ row }: { row: any }) => formatBsMonto(row.original.bolivia?.comision_genuino_bs),
    },
]

const toProspectosSocioColumns = (columns: TableColumn<any>[]) => {
    const allowed = new Set(Object.keys(PROSPECTOS_SOCIO_HEADERS))
    const mapped = columns
        .filter((column: any) => allowed.has(String(column?.accessorKey ?? '')))
        .map((column: any) => {
            if (column.accessorKey === 'action') {
                return {
                    ...column,
                    header: PROSPECTOS_SOCIO_HEADERS.action,
                    cell: ({ row }: { row: any }) => {
                        const puedeBorrar = estadoResumenFila(row.original) === 'COTIZADO'
                        const confirmada = estadoResumenFila(row.original) === 'CONFIRMADO'
                        const tieneContrato = Boolean(
                            row.original.uuid
                            || row.original.cotizacion_contrato_url
                            || row.original.cotizacion_contrato_autosigned_url
                            || row.original.cotizacion_contrato_firmado_url
                        )
                        return h('div', { class: 'flex flex-row gap-2' }, [
                            row.original.cotizacion_file_url ? h(UButton, {
                                icon: 'i-heroicons-arrow-path',
                                variant: 'ghost',
                                size: 'xs',
                                color: 'secondary',
                                title: 'Actualizar cotización',
                                onClick: () => handleRefresh(row.original.id)
                            }) : null,
                            tieneContrato ? h(UButton, {
                                icon: 'i-heroicons-document-duplicate',
                                variant: 'ghost',
                                size: 'xs',
                                color: 'info',
                                title: 'Copiar link de contrato',
                                onClick: () => copyContractLink(row.original)
                            }) : null,
                            h(UButton, {
                                icon: 'i-heroicons-document-text',
                                variant: 'ghost',
                                size: 'xs',
                                color: 'primary',
                                title: 'Enviar recordatorio de firma',
                                onClick: () => handleSendRecordatorioFirma(row.original.id)
                            }),
                            confirmada ? h(UButton, {
                                icon: 'i-heroicons-eye',
                                variant: 'ghost',
                                size: 'xs',
                                color: 'primary',
                                title: 'Documentación',
                                onClick: () => {
                                    navigateTo(`${basePath.value}/cotizaciones/documentacion/${row.original.id}`)
                                }
                            }) : null,
                            h(UButton, {
                                icon: 'i-heroicons-arrow-right',
                                variant: 'ghost',
                                size: 'xs',
                                color: 'info',
                                title: 'Mover cotización',
                                onClick: () => handleMoveCotizacion(row.original.id)
                            }),
                            puedeBorrar
                                ? h(UButton, {
                                    icon: 'i-heroicons-trash',
                                    variant: 'ghost',
                                    size: 'xs',
                                    color: 'error',
                                    title: 'Eliminar cotización',
                                    onClick: () => handleDelete(row.original.id)
                                })
                                : null
                        ])
                    }
                }
            }
            return {
                ...column,
                header: PROSPECTOS_SOCIO_HEADERS[column.accessorKey] ?? column.header,
            }
        })

    if (esFormatoBolivia.value) {
        const montos = new Set(['fob', 'isd', 'logistica', 'impuestos', 'tarifa'])
        const sinMontos = mapped.filter((column: any) => !montos.has(String(column?.accessorKey ?? '')))
        const volumenIndex = sinMontos.findIndex((column: any) => column.accessorKey === 'volumen')
        sinMontos.splice(volumenIndex === -1 ? sinMontos.length : volumenIndex + 1, 0, ...prospectosBoliviaColumns())
        return sinMontos
    }

    // OPLOGISTICS no usa ISD: el back no manda ese KPI.
    const kpis: any[] = headersCotizaciones.value || []
    if (kpis.length > 0 && !kpis.some(item => item?.label === 'Total ISD')) return mapped

    const isdColumn: TableColumn<any> = {
        accessorKey: 'isd',
        header: PROSPECTOS_SOCIO_HEADERS.isd,
        cell: ({ row }: { row: any }) => formatCurrency(parseFloat(row.original.isd) || 0, 'USD'),
    }
    const fobIndex = mapped.findIndex((column: any) => column.accessorKey === 'fob')
    if (fobIndex === -1) {
        mapped.push(isdColumn)
    } else {
        mapped.splice(fobIndex + 1, 0, isdColumn)
    }
    return mapped
}

const contenedorAgregadoColumn: TableColumn<any> = {
    accessorKey: 'carga',
    header: 'Contenedor',
    cell: ({ row }: { row: any }) => h('div', { class: 'font-medium whitespace-nowrap' }, row.original.carga ? `#${row.original.carga}` : '-'),
}

const getProespectosColumns = () => {
    const columns = getProespectosColumnsPorRol()
    return props.scope ? [contenedorAgregadoColumn, ...columns] : columns
}

const getProespectosColumnsPorRol = () => {
    if (isOrgNoAdmin.value) return toProspectosSocioColumns(prospectosColumns.value)
    if (currentRole.value === ROLES.JEFE_MARKETING) return toMarketingProspectosColumns(prospectosCoordinacionColumns.value)
    switch (currentRole.value) {
        case ROLES.COORDINACION:
        case ROLES.COORDINADOR_GENERAL:
        case ROLES.JEFE_IMPORTACIONES:
        case ROLES.ADMINISTRACION:
        case ROLES.CONTABILIDAD:
            return prospectosCoordinacionColumns.value
        default:
            return prospectosColumns.value
    }
}
const TIPO_ROTULADO_SOCIO_OPTIONS = [
    { label: 'PENDIENTE', value: 'PENDIENTE' },
    { label: 'GENERAL', value: 'GENERAL' },
]

const socioRotuladoValue = (proveedor: any) => {
    const tipo = String(proveedor?.tipo_rotulado || 'pendiente').toUpperCase().replace(/_/g, ' ')
    if (tipo === 'PENDIENTE' || tipo === '') return 'PENDIENTE'
    if (tipo === 'GENERAL' || tipo === 'ROTULADO') return 'GENERAL'
    return 'PENDIENTE'
}

const openSocioEnviarRotulado = async (idCotizacion: number, proveedorId?: number) => {
    try {
        const check = await validarRotulado(idCotizacion)
        if (!check?.success) {
            showError('No se puede cambiar a rotulado', check?.message || 'La cotización debe estar confirmada para cambiar a rotulado.')
            return
        }
    } catch (error: any) {
        showError('No se puede cambiar a rotulado', error?.data?.message || error?.message || 'La cotización debe estar confirmada para cambiar a rotulado.')
        return
    }

    const modal = overlay.create(SelectTipoCargaModal)
    modal.open({
        show: true,
        cotizacionId: idCotizacion,
        usarTipoGuardado: true,
        soloPendienteGeneral: true,
        prefillProveedorId: proveedorId,
        onSelected: async (data: any) => {
            try {
                await withSpinner(async () => {
                    const response = await sendRotulado(data)
                    if (response?.success) {
                        showSuccess('Rotulado enviado', 'Se envió el rotulado de los proveedores seleccionados.')
                        await getCotizacionProveedor(Number(id))
                    } else {
                        showError('Error al enviar el rotulado', response?.message || 'Intenta nuevamente.')
                    }
                }, 'Enviando rotulado…')
            } catch (error: any) {
                showError('Error al enviar el rotulado', error?.data?.message || error?.message || error)
            }
        },
    })
}

const handleSocioTipoRotulado = async (idCotizacion: number, proveedor: any, value: string) => {
    const proveedorId = Number(proveedor?.id || proveedor?.id_proveedor)
    if (!proveedorId) return
    if (value === 'GENERAL') {
        openSocioEnviarRotulado(idCotizacion, proveedorId)
        return
    }
    const tipo = 'pendiente'
    proveedor.tipo_rotulado = tipo
    try {
        await withSpinner(async () => {
            const formData = new FormData()
            formData.append('id', String(proveedorId))
            formData.append('tipo_rotulado', tipo)
            await updateProveedor(formData)
            await updateProveedorEstado({ id: proveedorId, estado: 'PENDIENTE' })
            showSuccess('Rotulado actualizado', 'El proveedor quedó en PENDIENTE.')
            await getCotizacionProveedor(Number(id))
        }, 'Guardando rotulado…')
    } catch (error: any) {
        showError('Error al actualizar el rotulado', error?.data?.message || error?.message || error)
    }
}

const openSocioModalAcciones = (row: any, action: 'pedir_documentos' | 'recordatorio') => {
    modalAcciones.open({
        show: true,
        clienteId: row.id,
        clienteName: row.nombre,
        initialAction: action,
        onSelected: () => {},
        validateMaxDate: false,
        modoPorProveedor: true,
    })
}

const openSocioPartirCotizacion = (row: any) => {
    const modal = overlay.create(PartirCotizacionResumenModal)
    modal.open({
        idCotizacion: row.id,
        idContenedor: row.id_contenedor,
        onSuccess: () => getCotizacionProveedor(Number(id)),
    })
}

const handleSocioEnviarInspeccion = async (row: any, proveedor: any) => {
    const proveedorId = Number(proveedor?.id || proveedor?.id_proveedor)
    showConfirmation(
        '¿Enviar inspección?',
        'Se enviará la inspección de este proveedor, igual que en el consolidado de Probusiness.',
        async () => {
            try {
                await withSpinner(async () => {
                    const response = await forceSendInspection({
                        idCotizacion: row.id,
                        idContainer: row.id_contenedor,
                        proveedores: [proveedorId],
                    })
                    if (response?.success) {
                        showSuccess('Inspección enviada', 'Se envió la inspección correctamente.')
                        await getCotizacionProveedor(Number(id))
                    } else {
                        showError('Error al enviar la inspección', 'Intenta nuevamente.')
                    }
                }, 'Enviando inspección…')
            } catch (error) {
                showError('Error al enviar la inspección', error)
            }
        }
    )
}

const socioProveedorInput = (proveedor: any, field: string, extra: Record<string, any> = {}) => h(UInput as any, {
    modelValue: proveedor[field],
    class: extra.class || 'w-full',
    disabled: extra.disabled ?? false,
    type: extra.type,
    'onUpdate:modelValue': (value: any) => {
        proveedor[field] = value
    },
})

const socioProveedorCbmTotalInput = (proveedor: any, extra: Record<string, any> = {}) => h(UInput as any, {
    modelValue: cbmTotalConImo(proveedor),
    class: extra.class || 'w-full',
    disabled: extra.disabled ?? false,
    type: extra.type,
    'onUpdate:modelValue': (value: any) => {
        proveedor.cbm_total = cbmNormalDesdeTotal(value, proveedor.cbm_imo)
    },
})

const socioChinaInput = (value: unknown, className = 'w-full') => h(UInput as any, {
    modelValue: value === null || value === undefined ? '' : value,
    class: className,
    disabled: true,
})

const socioChinaDateInput = (value: unknown, className = 'w-full w-40') => {
    if (!value) return socioChinaInput('', className)
    const formatted = formatDateTimeToDmy(String(value))
    return socioChinaInput(formatted || value, className)
}

const getEmbarqueSocioChinaGroup = (): TableColumn<any> => wrapChinaColumnGroup({
    id: 'china_supplier_group_socio',
    header: () => h('div', { class: 'flex items-center justify-center gap-2 px-2 py-1 rounded-md bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/40 text-red-700 dark:text-red-200' }, [
        h(UIcon as any, { name: 'flagpack:cn', class: 'w-5 h-4' }),
        h('span', 'Supplier'),
    ]),
    columns: [
        {
            accessorKey: 'qty_box_supplier',
            header: 'QTY Box',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) =>
                socioChinaInput(proveedor.qty_box_china ?? 0, 'w-full w-10')
            )),
        },
        {
            accessorKey: 'qty_pallet_supplier',
            header: 'QTY Pallet',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) =>
                socioChinaInput(proveedor.qty_pallet_china ?? 0, 'w-full w-10')
            )),
        },
        {
            accessorKey: 'qty_total_supplier',
            header: 'QTY Total',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) => {
                const qtyTotal = Number(proveedor.qty_box_china ?? 0) + Number(proveedor.qty_pallet_china ?? 0)
                return socioChinaInput(qtyTotal, 'w-full w-10')
            })),
        },
        {
            accessorKey: 'cbm_total_supplier',
            header: 'CBM Total',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) =>
                socioChinaInput(proveedor.cbm_total_china ?? 0, 'w-full w-20')
            )),
        },
        {
            accessorKey: 'peso_china_supplier',
            header: 'Total Weight',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) =>
                socioChinaInput(proveedor.peso_china ?? 0, 'w-full w-20')
            )),
        },
        {
            accessorKey: 'arrive_date',
            header: 'Arrive Date',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) =>
                socioChinaDateInput(proveedor.arrive_date_china)
            )),
        },
    ],
})

const getEmbarqueSocioColumns = (): TableColumn<any>[] => {
    return [
        {
            accessorKey: 'asesor',
            header: 'Asesor',
            cell: ({ row }: { row: any }) => h('div', { class: 'max-w-25 whitespace-normal' }, row.original.No_Nombres_Apellidos),
        },
        {
            accessorKey: 'status',
            header: 'Status China',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2 min-w-32 w-32' }, (row.original.proveedores || []).map((proveedor: any) => {
                const estado = proveedor.estados_proveedor || '—'
                return h(UBadge as any, {
                    label: estado,
                    color: 'neutral',
                    variant: 'soft',
                    class: `${STATUS_BG_CLASSES[estado as keyof typeof STATUS_BG_CLASSES] || ''} min-w-32 w-32 justify-center`,
                })
            })),
        },
        {
            accessorKey: 'n',
            header: 'N',
            cell: ({ row }: { row: any }) => row.index + 1,
        },
        buildEmbarqueContactoColumn('w-max min-w-48 whitespace-nowrap'),
        {
            accessorKey: 'tipo_rotulado_socio',
            header: 'T.Rotulado',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) => {
                const value = socioRotuladoValue(proveedor)
                return h(USelect as any, {
                    items: TIPO_ROTULADO_SOCIO_OPTIONS,
                    modelValue: value,
                    class: ['min-w-32', value === 'GENERAL' ? STATUS_BG_CLASSES.CONFIRMADO : STATUS_BG_CLASSES.PENDIENTE].join(' '),
                    'onUpdate:modelValue': (next: string) => {
                        if (next && next !== value) handleSocioTipoRotulado(row.original.id, proveedor, next)
                    },
                })
            })),
        },
        {
            accessorKey: 'productos',
            header: 'Productos',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) =>
                socioProveedorInput(proveedor, 'products', { class: 'w-full w-40' })
            )),
        },
        {
            accessorKey: 'fecha_llegada',
            header: 'F. Llegada',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) => {
                const isChinaDate = !!proveedor.arrive_date_china
                const rawValue = proveedor.arrive_date_china || proveedor.arrive_date || ''
                const rawDatePart = rawValue && String(rawValue).includes('T')
                    ? String(rawValue).split('T')[0]
                    : (rawValue && String(rawValue).includes(' ') ? String(rawValue).split(' ')[0] : rawValue)
                if (isChinaDate) return socioChinaDateInput(rawDatePart, 'min-w-36')
                return h(UInput as any, {
                    type: 'date',
                    modelValue: formatDateForInput(rawDatePart),
                    class: 'min-w-36',
                    'onUpdate:modelValue': (value: string) => handleUpdateProveedorFechaLlegada(proveedor.id_proveedor, 'arrive_date', value),
                })
            })),
        },
        {
            accessorKey: 'qty_box',
            header: 'Qty box',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) =>
                socioProveedorInput(proveedor, 'qty_box', { class: 'w-full w-16' })
            )),
        },
        {
            accessorKey: 'cbm_total',
            header: 'CBM total',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) =>
                socioProveedorCbmTotalInput(proveedor, { class: 'w-full w-16' })
            )),
        },
        {
            accessorKey: 'peso',
            header: 'Weight',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) =>
                socioProveedorInput(proveedor, 'peso', { class: 'w-full w-16' })
            )),
        },
        {
            accessorKey: 'supplier',
            header: 'Supplier',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) =>
                socioProveedorInput(proveedor, 'supplier', { class: 'w-full w-25' })
            )),
        },
        {
            accessorKey: 'code_supplier',
            header: 'Code supplier',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) =>
                socioProveedorInput(proveedor, 'code_supplier', { class: 'w-full min-w-40 w-40', disabled: true })
            )),
        },
        {
            accessorKey: 'supplier_phone',
            header: 'Supplier phone',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) =>
                socioProveedorInput(proveedor, 'supplier_phone', { class: 'w-full w-30' })
            )),
        },
        getEmbarqueSocioChinaGroup(),
        {
            accessorKey: 'actions',
            header: 'Acciones',
            cell: ({ row }: { row: any }) => h('div', { class: 'flex flex-col gap-2' }, (row.original.proveedores || []).map((proveedor: any) => h('div', { class: 'flex flex-row gap-1' }, [
                h(UButton, {
                    icon: 'i-heroicons-eye',
                    variant: 'ghost',
                    color: 'info',
                    size: 'md',
                    title: 'Documentación',
                    onClick: () => {
                        navigateTo(`${basePath.value}/cotizaciones/proveedor/documentacion/${proveedor.id}`)
                    },
                }),
                h(UButton, {
                    icon: 'material-symbols:save-sharp',
                    variant: 'ghost',
                    color: 'primary',
                    size: 'md',
                    title: 'Guardar',
                    onClick: () => updateProveedorData(proveedor),
                }),
                h(UDropdownMenu as any, {
                    items: [[
                        {
                            label: 'Enviar rotulado',
                            icon: 'i-heroicons-paper-airplane',
                            onSelect: () => openSocioEnviarRotulado(row.original.id),
                        },
                        ...((row.original.proveedores || []).length >= 2 ? [{
                            label: 'Partir cotización',
                            icon: 'i-heroicons-arrows-right-left',
                            onSelect: () => openSocioPartirCotizacion(row.original),
                        }] : []),
                        {
                            label: 'Pedir documentos',
                            icon: 'i-heroicons-document-plus',
                            onSelect: () => openSocioModalAcciones(row.original, 'pedir_documentos'),
                        },
                        {
                            label: 'Recordatorio',
                            icon: 'i-heroicons-bell',
                            onSelect: () => openSocioModalAcciones(row.original, 'recordatorio'),
                        },
                        {
                            label: 'Enviar inspección',
                            icon: 'i-heroicons-clipboard-document-check',
                            onSelect: () => handleSocioEnviarInspeccion(row.original, proveedor),
                        },
                    ]],
                }, {
                    default: () => h(UButton, {
                        icon: 'i-heroicons-bars-3',
                        variant: 'ghost',
                        color: 'success',
                        size: 'md',
                        title: 'Acciones',
                    }),
                }),
            ]))),
        },
    ]
}

// Bolivia trae 10 KPI: se reparten en dos filas (mitad arriba, mitad abajo) en vez de una sola fila estirada.
const kpiRows = computed<1 | 2>(() => (headersCotizaciones.value || []).some((h: any) => h?.label === 'Genuino') ? 2 : 1)

const getEmbarqueColumns = () => {
    if (isOrgNoAdmin.value) return getEmbarqueSocioColumns()
    if (currentRole.value === ROLES.JEFE_MARKETING) return toReadOnlyColumns(embarqueCoordinacionColumns.value)
    switch (currentRole.value) {
        case ROLES.CONTENEDOR_ALMACEN:
            return embarqueCotizadorColumnsAlmacen.value
        case ROLES.COORDINACION:
        case ROLES.COORDINADOR_GENERAL:
        case ROLES.JEFE_IMPORTACIONES:
        case ROLES.ADMINISTRACION:
        case ROLES.CONTABILIDAD:
            return embarqueCoordinacionColumns.value
        default:
            return embarqueCotizadorColumns.value
    }
}
// Función para obtener el color del estado
const getEstadoColor = (estado: string) => {
    switch (estado) {
        case 'PENDIENTE':
            return 'bg-yellow-100 text-yellow-800 border-yellow-200'
        case 'COTIZADO':
            return 'bg-blue-100 text-blue-800 border-blue-200'
        case 'CONFIRMADO':
            return 'bg-green-100 text-green-800 border-green-200'
        default:
            return 'bg-gray-100 text-gray-800 border-gray-200'
    }
}
const getEstadoPago = (estado: string) => {
    //PENDIENTE, PAGADO,ADELANTO,SOBREPAGADO
    switch (estado) {
        case 'PENDIENTE':
            return 'bg-yellow-100 text-yellow-800 border-yellow-200'
        case 'PAGADO':
            return 'bg-green-100 text-green-800 border-green-200'
        case 'ADELANTO':
            return 'bg-blue-100 text-blue-800 border-blue-200'
        case 'SOBREPAGADO':
            return 'bg-red-100 text-red-800 border-red-200'
        default:
            return 'bg-gray-100 text-gray-800 border-gray-200'
    }
}
// Nombre de descarga: "NOMBRE CLIENTE #19A.pdf" (carga ya viene con la parte si está partido)
const buildDownloadName = (fileUrl: string, nombre?: string | null) => {
    const ext = (fileUrl.split('?')[0].match(/\.[a-z0-9]{2,5}$/i)?.[0] ?? '').toLowerCase()
    const base = [String(nombre ?? '').trim(), carga.value ? `#${carga.value}` : '']
        .filter(Boolean)
        .join(' ')
        .replace(/[\\/:*?"<>|]+/g, '')
    return `${base || 'archivo'}${ext}`
}

const downloadFile = async (fileUrl: string, nombre?: string | null) => {
    const fileName = buildDownloadName(fileUrl, nombre)
    try {
        await withSpinner(async () => {
            const a = document.createElement('a')
            let objectUrl: string | null = null
            try {
                // El atributo download no aplica a URLs de otro origen (CDN): bajar como blob para poder nombrarlo
                const res = await fetch(fileUrl)
                if (!res.ok) throw new Error(`HTTP ${res.status}`)
                objectUrl = window.URL.createObjectURL(await res.blob())
                a.href = objectUrl
            } catch {
                a.href = fileUrl
                a.target = '_blank'
            }
            a.download = fileName
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            if (objectUrl) window.URL.revokeObjectURL(objectUrl)
        }, 'Descargando archivo...')
    } catch (error) {
        showError('Error al descargar archivo', error as string)
    }
}
// Manejadores para prospectos
const handleSearchProspectos = (value: string) => {
    searchCotizaciones.value = value
    paginationCotizaciones.value.current_page = 1
    // Eliminar idCotizacion de la query string cuando se usa el buscador
    if (route.query.idCotizacion) {
        const query = { ...route.query }
        delete query.idCotizacion
        navigateTo({ path: route.path, query }, { replace: true })
    }
    getCotizaciones(Number(id))
}

const handlePageChangeProspectos = (value: number) => {
    paginationCotizaciones.value.current_page = value
    getCotizaciones(Number(id))
}

const handleItemsPerPageChangeProspectos = (value: number) => {
    itemsPerPageCotizaciones.value = value
    paginationCotizaciones.value.current_page = 1
    getCotizaciones(Number(id))
}

const handleFilterChangeProspectos = async (filterType: string, value: string) => {
    filtersCotizaciones.value = {
        ...filtersCotizaciones.value,
        [filterType]: value
    }
    paginationCotizaciones.value.current_page = 1
    // Eliminar idCotizacion de la query string cuando se usa un filtro
    if (route.query.idCotizacion) {
        const query = { ...route.query }
        delete query.idCotizacion
        navigateTo({ path: route.path, query }, { replace: true })
    }
    await getCotizaciones(Number(id))
}

// Clic en TOTAL NC: filtra; si ya está filtrado, lo quita.
const filterByNc = async () => {
    await handleFilterChange('estado_china', filtrosEmbarque.value.estado_china === 'NC' ? 'todos' : 'NC')
}

const syncTabRoute = async (targetTab: 'prospectos' | 'embarque' | 'pagos') => {
    if (props.scope) return
    const currentTab = typeof route.query.tab === 'string' ? route.query.tab : ''
    const query = { ...route.query, tab: targetTab }
    if (currentTab && currentTab !== targetTab) {
        delete query.idCotizacion
    }
    const sameTab = currentTab === targetTab
    const sameId = String(route.query.idCotizacion ?? '') === String(query.idCotizacion ?? '')
    if (sameTab && sameId) return

    await navigateTo({ path: route.path, query }, { replace: true })
}



// Watch inmediato para la carga inicial
watch(() => tab.value, async (newVal) => {
    if (newVal && newVal !== '') {
        if (newVal === 'prospectos' || newVal === 'embarque' || newVal === 'pagos') {
            mountedTabs.value[newVal] = true
        }
        const switchToken = ++tabSwitchToken.value
        tabSwitching.value = true
        await nextTick()
        try {
            resetFilters()
            if (newVal === 'prospectos') {
                await syncTabRoute('prospectos')
                // reset search to avoid sending stale query param to backend
                try { searchCotizaciones.value = '' } catch (e) { /* ignore */ }
                const headersRes = await getHeaders(Number(id))
                await getCotizaciones(Number(id))
                syncDriveSeguimientoFromHeaders(headersRes)
            } else {
                teardownDriveSeguimiento()
            }
            if (newVal === 'embarque') {
                await syncTabRoute('embarque')
                try { search.value = '' } catch (e) { /* ignore */ }
                await Promise.all([
                    getCotizacionProveedor(Number(id)),
                    getHeaders(Number(id))
                ])
            } else if (newVal === 'pagos') {
                await syncTabRoute('pagos')
                try { searchPagos.value = '' } catch (e) { /* ignore */ }
                await Promise.all([
                    getCotizacionPagos(Number(id)),
                    getHeaders(Number(id))
                ])
            }
        } catch (error) {
            console.error('Error en carga inicial:', error)
        } finally {
            if (switchToken === tabSwitchToken.value) {
                tabSwitching.value = false
            }
        }
    }
}, { immediate: true })

watch(
    () => String(route.query.idCotizacion ?? ''),
    async (idCotizacion, prev) => {
        if (idCotizacion === prev) return
        const containerId = Number(id)
        if (!containerId) return
        if (tab.value === 'embarque') {
            await getCotizacionProveedor(containerId)
        } else if (tab.value === 'prospectos') {
            await getCotizaciones(containerId)
        } else if (tab.value === 'pagos') {
            await getCotizacionPagos(containerId)
        }
    }
)



const updateProveedorData = async (row: any) => {
    const data: any = {
        id: row.id_proveedor,

    }
    const formData = new FormData()

    if (isOrgNoAdmin.value) {
        formData.append('products', row.products ?? '')
        formData.append('qty_box', row.qty_box ?? '')
        formData.append('cbm_total', row.cbm_total ?? '')
        formData.append('peso', row.peso ?? '')
        formData.append('supplier', row.supplier ?? '')
        formData.append('supplier_phone', row.supplier_phone ?? '')
    }
    if (currentRole.value === ROLES.COTIZADOR) {
        data.products = row.products ?? []
        formData.append('products', data.products)
        if (COTIZADORES_WITH_PRIVILEGES.includes(currentId.value as number)) {
            data.supplier = row.supplier ?? []
            data.supplier_phone = row.supplier_phone ?? []
            formData.append('supplier', data.supplier)
            formData.append('supplier_phone', data.supplier_phone)
        }
    }
    if ((currentRole.value === ROLES.COORDINACION || roleEsComoJefeImportacion(currentRole.value)) || (currentRole.value === ROLES.CONTABILIDAD || currentRole.value === ROLES.ADMINISTRACION)) {
        data.supplier = row.supplier ?? []
        data.code_supplier = row.code_supplier ?? []
        data.supplier_phone = row.supplier_phone ?? []
        formData.append('supplier', data.supplier)
        formData.append('code_supplier', data.code_supplier)
        formData.append('supplier_phone', data.supplier_phone)
    }
    if (currentRole.value === ROLES.CONTENEDOR_ALMACEN) {
        data.qty_box_china = row.qty_box_china ?? []
        data.qty_pallet_china = row.qty_pallet_china ?? 0
        data.cbm_total_china = row.cbm_total_china ?? []
        data.peso_china = row.peso_china ?? 0
        data.arrive_date = row.arrive_date_china ?? []
        formData.append('qty_box_china', data.qty_box_china)
        formData.append('qty_pallet_china', data.qty_pallet_china)
        formData.append('cbm_total_china', data.cbm_total_china)
        formData.append('peso_china', data.peso_china)
        formData.append('arrive_date_china', data.arrive_date)
    }
    formData.append('id', data.id)

    // Almacén (China) trabaja en inglés; el resto de roles en español.
    const isAlmacen = currentRole.value === ROLES.CONTENEDOR_ALMACEN
    const showSaveProveedorError = (detail?: string) => {
        if (isAlmacen) {
            showError(
                'Supplier was not saved',
                'The changes were NOT saved. Please check the values (boxes, pallets, CBM, weight and arrive date) and try again. If the problem continues, contact IT support.'
            )
            return
        }
        const extra = detail ? ` Detalle: ${detail}` : ''
        showError(
            'No se guardó el proveedor',
            `Los cambios NO se guardaron. Revisa los valores (cajas, pallets, CBM, peso y fecha) e inténtalo de nuevo.${extra}`
        )
    }

    try {
        await withSpinner(async () => {
            const response = await updateProveedor(formData)
            if (response?.success) {
                showSuccess('Proveedor actualizado correctamente', 'El proveedor se ha actualizado correctamente.')
                await getCotizacionProveedor(Number(id))
            } else {
                showSaveProveedorError(response?.message)
            }
        }, 'Actualizando proveedor...')

    } catch (error: any) {
        showSaveProveedorError(error?.message)
    }

}
const resetFilters = () => {
    resetFiltersCotizacion()
    resetFiltersProveedor()
}
onMounted(() => {
    loadTabs();

    const tabQuery = props.scope ? 'prospectos' : tabFromQuery()

    if (tabQuery) {
        tab.value = tabQuery
    } else if ((currentRole.value === ROLES.CONTABILIDAD || currentRole.value === ROLES.ADMINISTRACION)) {
        tab.value = 'pagos'
    } else {
        tab.value = (tabs.value && tabs.value.length > 0) ? tabs.value[0].value : ''
    }
    if (tab.value === 'prospectos' || tab.value === 'embarque' || tab.value === 'pagos') {
        mountedTabs.value[tab.value] = true
    }
    if (tab.value === 'prospectos') {
        getHeaders(Number(id)).then((res) => syncDriveSeguimientoFromHeaders(res))
    }
})

onUnmounted(() => {
    teardownDriveSeguimiento()
})
</script>
<style scoped>
:deep(.products-scroll) {
    scrollbar-width: thin;
    scrollbar-color: transparent transparent;
}

:deep(.products-scroll:hover) {
    scrollbar-color: #94a3b8 transparent;
}

:deep(.products-scroll::-webkit-scrollbar) {
    height: 4px;
}

:deep(.products-scroll::-webkit-scrollbar-button) {
    display: none;
    width: 0;
    height: 0;
}

:deep(.products-scroll::-webkit-scrollbar-button:single-button),
:deep(.products-scroll::-webkit-scrollbar-button:horizontal:decrement),
:deep(.products-scroll::-webkit-scrollbar-button:horizontal:increment) {
    display: none !important;
    width: 0 !important;
    height: 0 !important;
}

:deep(.products-scroll::-webkit-scrollbar-track) {
    background: transparent;
}

:deep(.products-scroll::-webkit-scrollbar-thumb) {
    background-color: transparent;
    border-radius: 9999px;
}

:deep(.products-scroll:hover::-webkit-scrollbar-thumb) {
    background-color: #94a3b8;
}

:deep(.dark .products-scroll:hover::-webkit-scrollbar-thumb) {
    background-color: #64748b;
}


/* Prospectos, Embarque y Pagos (todos los roles): los inputs deshabilitados (solo lectura) se distinguen de los editables. */
.inputs-deshabilitados :deep(input:disabled) {
    background-color: #f3f4f6;
    color: #6b7280;
    cursor: not-allowed;
}

.dark .inputs-deshabilitados :deep(input:disabled) {
    background-color: #1f2937;
    color: #9ca3af;
}
</style>

