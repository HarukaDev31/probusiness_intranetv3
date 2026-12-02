<template>
  <div class="">
    <div v-if="isDesktop || role === ROLES.DOCUMENTACION || roleEsComoJefeImportacion(role) || role === ROLES.FINANZAS || isAlmacen">
      <DataTable
        title="Carga Consolidada Abierta"
        icon=""
        :show-title="true"
        :data="consolidadoData"
        :show-pagination="true"
        :fill-viewport="false"
        :show-export="false"
        :columns="getColumns()"
        :loading="loading"
        :current-page="currentPage"
        :total-pages="totalPages"
        :total-records="totalRecords"
        :items-per-page="itemsPerPage"
        :pagination-options="[...ABIERTOS_PAGINATION_OPTIONS]"
        :search-query-value="search"
        :show-secondary-search="false"
        :show-filters="true"
        :prominent-toolbar="isAlmacen"
        :full-width="true"
        :keep-spanish-headers="isEncargadoChina"
        :filter-config="filterConfig"
        :filters-value="filters"
        empty-state-message="No se encontraron registros de contenedores."
        :hide-back-button="!backRoute"
        :previous-page-url="backRoute ?? undefined"
        @update:search-query="handleSearch"
        @update:primary-search="handleSearch"
        @page-change="handlePageChange"
        @items-per-page-change="handleItemsPerPageChange"
        @export="exportClientes"
        @filter-change="handleFilterChange"
      >
        <!-- Almacén / Encargado China: barra de filtros de la maqueta (multi-selección con conteo). -->
        <template #filters>
          <ConsolidadoFilterBar
            v-if="isAlmacen"
            :title="isEncargadoChina ? 'Carga Consolidada Abierta' : translateTableText('Carga Consolidada Abierta', currentRole)"
            :search="search"
            :filters="filters"
            :facets="facets"
            :total="totalRecords"
            :overall="facetsTotal"
            :english="usesEnglishTableHeaders(currentRole) && !isEncargadoChina"
            :status-labels="ESTADO_LABEL_MAP_ALMACEN"
            :hidden-statuses="['COMPLETADO']"
            :hide-back-button="!backRoute"
            @back="backRoute && navigateTo(backRoute)"
            @search="handleSearch"
            @change="handleFilterChange"
            @clear="clearBarFilters"
          />
          <!-- CFG-26-0064: cabecera codificada y barra de filtros (Mes · Año · Estado) para todos los perfiles. -->
          <ConsolidadoFilterBar
            v-else
            title="Carga Consolidada Abierta"
            :search="search"
            :filters="filters"
            :facets="facets"
            :total="totalRecords"
            :overall="facetsTotal"
            :english="false"
            :keys="barKeys"
            :extra-filters="barExtraFilters"
            :hidden-statuses="barHiddenStatuses"
            results-count
            @search="handleSearch"
            @change="handleBarChange"
            @clear="clearBarFilters"
          >
            <template #header>
              <div class="flex w-full flex-wrap items-start justify-between gap-4" data-testid="abiertos-cabecera">
                <div class="flex min-w-0 flex-col gap-1">
                  <div class="flex items-center gap-3">
                    <UButton v-if="backRoute" icon="i-heroicons-arrow-left" color="neutral" variant="ghost" aria-label="Volver" @click="navigateTo(backRoute)" />
                    <h1 class="m-0 flex items-center gap-3 text-2xl font-semibold leading-tight text-[#17233a] md:text-3xl dark:text-white">
                      <svg class="h-7 w-7 shrink-0 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 15l2 5h14l2-5" /><path d="M5 15V9h14v6" /><path d="M9 9V5h6v4" /><path d="M12 5V3" /></svg>
                      Carga Consolidada Abierta
                    </h1>
                  </div>
                  <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-gray-500 dark:text-gray-400" data-testid="abiertos-codificacion">
                    <span class="text-base">Fechas de consolidado</span>
                    <span class="h-4 w-px bg-gray-300 dark:bg-gray-600" aria-hidden="true" />
                    <span class="inline-flex flex-wrap items-center gap-x-2 text-xs">
                      <UIcon name="i-heroicons-document" class="h-3.5 w-3.5" />
                      <span class="font-mono font-semibold text-gray-700 dark:text-gray-200">PB-SGC-IMP-PRO-01-F11</span>
                      <span class="text-gray-300 dark:text-gray-600">|</span>
                      <span>Versión: 01</span>
                      <span class="text-gray-300 dark:text-gray-600">|</span>
                      <span>03/11/2026</span>
                    </span>
                  </div>
                </div>
                <CreateConsolidadoModal v-if="puedeGestionarConsolidado" :id="currentConsolidado" @submit="handleCreateConsolidado" />
              </div>
            </template>
          </ConsolidadoFilterBar>
        </template>
        <template #actions>
          <template v-if="puedeGestionarConsolidado">
            <CreateConsolidadoModal @submit="handleCreateConsolidado" :id="currentConsolidado" />
          </template>
        </template>
      </DataTable>
    </div>

    <!-- Mobile list view: visible only on small screens -->
    <div
      v-if="role !== ROLES.DOCUMENTACION && !roleEsComoJefeImportacion(role) && role !== ROLES.FINANZAS"
      class="sm:hidden mt-4"
    >
      <div class="flex flex-col gap-3">
        <template v-for="(row, idx) in consolidadoData" :key="row.id || idx">
          <button
            type="button"
            @click="handleViewSteps(row.id)"
            class="bg-white dark:bg-gray-800 shadow-sm rounded-lg p-4 flex items-center justify-between cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary"
          >
            <div class="flex-1">
              <div class="text-xs text-gray-500">{{ row.mes }}</div>
              <div class="font-semibold text-sm">Consolidado #{{ row.carga }}</div>
              <div class="text-xs text-gray-400 mt-1">{{ row.empresa }}</div>
              <div class="mt-1 text-xs text-gray-400 flex flex-col items-center gap-1">
                <span v-if="row.f_cierre">Cierre: {{ formatDateTimeToDmy(row.f_cierre) }}</span>
                <span v-if="row.fecha_arribo || row.f_puerto">Puerto: {{ formatDateTimeToDmy(row.fecha_arribo || row.f_puerto) }}</span>
                <span v-if="row.f_entrega">Entrega: {{ formatDateTimeToDmy(row.f_entrega) }}</span>
              </div>
            </div>
            <div class="ml-4 flex flex-col items-end">
              <div class="min-w-[110px]">
                <USelect
                  :model-value="row.estado_china"
                  variant="subtle"
                  disabled
                  :items="[
                    { label: 'PENDIENTE', value: 'PENDIENTE' },
                    { label: 'RECIBIENDO', value: 'RECIBIENDO' },
                    { label: 'COMPLETADO', value: 'COMPLETADO' }
                  ]"
                  :class="STATUS_BG_CLASSES[(row.estado_china) as keyof typeof STATUS_BG_CLASSES] + ' text-sm py-2 px-3 rounded-full'"
                />
              </div>
              <div class="mt-2 flex items-center gap-3 text-xs text-gray-500 dark:text-gray-300">
                <div class="flex items-center gap-2">
                  <img v-if="!isAlmacen" :src="flagUrlFromConsolidado(row)" alt="" class="w-4 h-2.5 object-contain">
                  <span v-else class="font-semibold">LATAM CBM</span>
                  <span class="whitespace-nowrap">{{ safeCbm(row, 'cbm_total_peru') }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <img :src="CUSTOMIZED_ICONS_URL.CHINA" alt="" class="w-4 h-2.5 object-contain">
                  <span class="whitespace-nowrap">{{ safeCbm(row, 'cbm_total_china') }}</span>
                </div>
              </div>
            </div>
          </button>
        </template>
      </div>
      <div v-if="totalRecords > 0" class="mt-4 flex flex-col items-center gap-3">
        <USelect
          :model-value="itemsPerPage"
          :items="[...ABIERTOS_PAGINATION_OPTIONS]"
          class="w-24"
          @update:model-value="(value: any) => handleItemsPerPageChange(Number(value))"
        />
        <UPagination
          :page="currentPage"
          :total="totalRecords"
          :items-per-page="itemsPerPage"
          @update:page="handlePageChange"
        />
      </div>
    </div>
    <ChinaStagesDrawer v-if="isEncargadoChina" :container="etapasSelected" :options="etapasOptions" :stage="etapaAbierta" @close="etapasId = null" @save="saveEtapas" />
  </div>
</template>

<script setup lang="ts">
import { ref, h, resolveComponent, onMounted, onUnmounted, computed, toRef } from 'vue'
import type { TableColumn, TableRow } from '@nuxt/ui'
import type { FilterConfig } from '~/types/data-table'
import type { ContenedorFacetKey } from '~/types/cargaconsolidada/contenedor'
import { useConsolidado } from '~/composables/cargaconsolidada/useConsolidado'
import { ESTADO_LABEL_MAP_ALMACEN } from '~/components/cargaconsolidada/consolidado/CargaConsolidadaCompletadosView/constants'
import ConsolidadoFilterBar from '~/components/cargaconsolidada/consolidado/ConsolidadoFilterBar.vue'
import { translateTableText, usesEnglishTableHeaders } from '~/constants/table-headers-i18n'
import { ConsolidadoService } from '~/services/cargaconsolidada/consolidadoService'
import { ID_ORGANIZACION_ADMIN, ROLES, esRolSocio, roleEsComoJefeImportacion } from '~/constants/roles'
import { useUserRole } from '~/composables/auth/useUserRole'
import { useSpinner } from '~/composables/commons/useSpinner'
import { useModal } from '~/composables/commons/useModal'
import { chinaNumeroColumn, useChinaStages } from '~/composables/china-caja/useChinaStages'
import ChinaStageCell from '~/components/china-caja/ChinaStageCell.vue'
import ChinaStagesDrawer from '~/components/china-caja/ChinaStagesDrawer.vue'
import CreateConsolidadoModal from '~/components/cargaconsolidada/consolidado/CreateConsolidadoModal/index.vue'
import PartirConsolidadoModal from '~/components/cargaconsolidada/consolidado/PartirConsolidadoModal/index.vue'
import { USelect } from '#components'
import { CUSTOMIZED_ICONS_URL, STATUS_BG_CLASSES } from '~/constants/ui'
import type { CargaConsolidadaAbiertaProps, ConsolidadoFormData } from './types'
import {
  ABIERTOS_PAGINATION_OPTIONS,
  ALMACEN_STATUS_OPTIONS,
  CHINA_STATUS_OPTIONS,
  DEFAULT_BASE_PATH,
  DOCUMENTACION_STATUS_OPTIONS,
  FINANZAS_STATUS_OPTIONS,
  GINO_USER_ID,
} from './constants'

const props = withDefaults(
  defineProps<CargaConsolidadaAbiertaProps>(),
  { backRoute: null, basePath: DEFAULT_BASE_PATH }
)

const { withSpinner } = useSpinner()
const { hasRole, currentId, getUserData, displayRole, currentRole } = useUserRole()
const { showSuccess, showConfirmation, showError } = useModal()

const isCoordinacion = computed(() => props.role === ROLES.COORDINACION)
const isAlmacen = computed(() => props.role === ROLES.CONTENEDOR_ALMACEN)
const bankCardOpen = ref(false)
const isFinanzas = computed(() => props.role === ROLES.FINANZAS)
// Socio (org ≠ 1) gestiona sus consolidados igual que Coordinación: crear, editar, partir y eliminar.
const puedeGestionarConsolidado = computed(() => isCoordinacion.value || esRolSocio(props.role))
const isOrgAdmin = computed(() => {
  const user = getUserData()
  return Number(user?.raw?.organizacion?.id || user?.organizacion?.id || 0) === ID_ORGANIZACION_ADMIN
})

const {
  consolidadoData,
  loading,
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
  handleSearch,
  handlePageChange,
  handleItemsPerPageChange,
  handleFilterChange,
  facets,
  facetsTotal,
  clearFilters,
  createConsolidado,
  deleteConsolidado,
  partirConsolidado,
  updateEstadoDocumentacion,
  updateEstadoFinanzas,
} = useConsolidado(toRef(props, 'role'))

/** Barra de Importaciones y demás perfiles (CFG-26-0064): Mes · Año · [País] · Estado, como el prototipo. */
const barKeys = computed<ContenedorFacetKey[]>(() => {
  const keys: ContenedorFacetKey[] = ['mes', 'anio']
  if (paisOptions.value.length > 2) keys.push('id_pais')
  if (!isFinanzas.value) keys.push('estado_china')
  return keys
})
const barExtraFilters = computed(() => {
  const extra: { key: string; label: string; options: { value: string; label: string }[] }[] = []
  if (isFinanzas.value) {
    extra.push({ key: 'estado_finanzas', label: 'Estado', options: FINANZAS_STATUS_OPTIONS.filter((o) => o.value !== 'todos').map((o) => ({ ...o })) })
  }
  if (isOrgAdmin.value && organizacionOptions.value.length > 2) {
    extra.push({ key: 'organizacion_id', label: 'Organización', options: organizacionOptions.value.filter((o) => o.value !== 'todos') })
  }
  return extra
})
// Documentación y Jefe de Importación listan por estado de documentación: ahí sí puede haber COMPLETADO en China.
const barHiddenStatuses = computed(() => (props.role === ROLES.DOCUMENTACION || roleEsComoJefeImportacion(props.role) ? [] : ['COMPLETADO']))
/** Organización admite un solo valor en el back: se queda con el último marcado. */
function handleBarChange(key: string, values: string[]) {
  if (key === 'organizacion_id') return handleFilterChange(key, values.at(-1) ?? 'todos')
  handleFilterChange(key, values)
}

/** «Clear» de la barra: quita búsqueda y filtros. */
function clearBarFilters() {
  search.value = ''
  clearFilters()
}

const flagUrlFromPais = (pais?: { Nu_Codigo_Sunat_ISO?: string, No_Pais?: string } | null) => {
  const iso = String(pais?.Nu_Codigo_Sunat_ISO || '').trim().toLowerCase()
  if (iso.length === 2) return `https://flagcdn.com/w40/${iso}.png`
  const iso3: Record<string, string> = { per: 'pe', ecu: 'ec', chl: 'cl', col: 'co', bol: 'bo', arg: 'ar', mex: 'mx' }
  if (iso.length === 3 && iso3[iso]) return `https://flagcdn.com/w40/${iso3[iso]}.png`
  const name = String(pais?.No_Pais || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  if (name.includes('ecuador')) return 'https://flagcdn.com/w40/ec.png'
  return CUSTOMIZED_ICONS_URL.PERU
}

const ECUADOR_FLAG_URL = 'https://flagcdn.com/w40/ec.png'

// País del consolidado (pais_flags.iso2); sin dato: admin deduce por catálogo, socio cae en Ecuador.
const flagUrlFromConsolidado = (c?: { pais_iso2?: string | null, pais?: { Nu_Codigo_Sunat_ISO?: string, No_Pais?: string } | null } | null) => {
  const iso2 = String(c?.pais_iso2 || '').trim().toLowerCase()
  if (iso2.length === 2) return `https://flagcdn.com/w40/${iso2}.png`
  if (isOrgAdmin.value) return flagUrlFromPais(c?.pais)
  // Sin consolidados (tabla vacía): país de la organización del socio.
  const user = getUserData()
  const orgIso2 = String(user?.raw?.organizacion?.pais_iso2 || user?.organizacion?.pais_iso2 || '').trim().toLowerCase()
  return orgIso2.length === 2 ? `https://flagcdn.com/w40/${orgIso2}.png` : ECUADOR_FLAG_URL
}

// CBM destino: bandera del país del consolidado principal.
const destinoCbmFlag = computed(() => flagUrlFromConsolidado(consolidadoData.value?.[0]))

const cbmFlagHeader = (flagSrc: { value: string } | string) => () => h('div', { class: 'inline-flex items-center gap-1.5' }, [
  h('img', {
    src: typeof flagSrc === 'string' ? flagSrc : flagSrc.value,
    alt: '',
    class: 'w-5 h-3.5 object-contain shrink-0',
  }),
  h('span', 'CBM'),
])

const overlay = useOverlay()
const modal = overlay.create(CreateConsolidadoModal)
const partirModal = overlay.create(PartirConsolidadoModal)
const currentConsolidado = ref<number | null>(null)

const isDesktop = ref(false)
const tableMeta = {
  class: {
    tr: (row: TableRow<{ value: number }>) => {
      return row?.original?.isVerified ? 'bg-green-500' : 'bg-white dark:bg-gray-800'
    },
  },
}
let resizeRafId: number | null = null
const updateIsDesktop = () => {
  if (resizeRafId) return
  resizeRafId = requestAnimationFrame(() => {
    resizeRafId = null
    try {
      isDesktop.value = window.innerWidth >= 640
    } catch (e) {
      isDesktop.value = true
    }
  })
}
onMounted(() => {
  updateIsDesktop()
  window.addEventListener('resize', updateIsDesktop, { passive: true })
})
onUnmounted(() => {
  try {
    window.removeEventListener('resize', updateIsDesktop)
    if (resizeRafId) {
      cancelAnimationFrame(resizeRafId)
      resizeRafId = null
    }
  } catch (e) {}
})

const UButton = resolveComponent('UButton')

const filterConfig = computed<FilterConfig[]>(() => {
  const baseConfig: FilterConfig[] = [
    {
      label: 'Año',
      key: 'anio',
      type: 'select',
      options: anioOptions.value,
      placeholder: 'Selecciona un año',
    },
  ]
  if (isAlmacen.value || paisOptions.value.length > 2) {
    baseConfig.push({
      label: 'País',
      key: 'id_pais',
      type: 'select',
      options: paisOptions.value,
      placeholder: 'Selecciona un país',
    })
  }
  if (isAlmacen.value) {
    baseConfig.push({
      label: 'Empresa',
      key: 'empresa',
      type: 'select',
      options: empresaOptions.value,
      placeholder: 'Selecciona una empresa',
    })
  } else if (isOrgAdmin.value && organizacionOptions.value.length > 1) {
    baseConfig.push({
      label: 'Organización',
      key: 'organizacion_id',
      type: 'select',
      options: organizacionOptions.value,
      placeholder: 'Selecciona una organización',
    })
  }
  if (isAlmacen.value) {
    baseConfig.push({
      label: 'Estado',
      key: 'estado_china',
      type: 'select',
      options: [
        ...ALMACEN_STATUS_OPTIONS,
      ],
      placeholder: 'Selecciona un estado',
    })
  } else if (isFinanzas.value) {
    baseConfig.push({
      label: 'Estado',
      key: 'estado_finanzas',
      type: 'select',
      options: [
        ...FINANZAS_STATUS_OPTIONS,
      ],
      placeholder: 'Selecciona un estado',
    })
  } else {
    baseConfig.push({
      label: 'Estado',
      key: 'estado_china',
      type: 'select',
      // En abiertos nunca hay COMPLETADO; el socio solo ve pendiente y recibiendo.
      options: esRolSocio(props.role)
        ? CHINA_STATUS_OPTIONS.filter(o => o.value !== 'COMPLETADO')
        : [...CHINA_STATUS_OPTIONS],
      placeholder: 'Selecciona un estado',
    })
  }
  return baseConfig
})

const handleCreateConsolidado = async (data: ConsolidadoFormData) => {
  try {
    const payload = {
      id: data.id,
      carga: data.carga,
      mes: data.mes,
      id_pais: data.pais,
      empresa: data.empresa,
      f_cierre: `${data.fechaCierre.year}-${data.fechaCierre.month}-${data.fechaCierre.day}`,
      f_puerto: `${data.fechaArribo.year}-${data.fechaArribo.month}-${data.fechaArribo.day}`,
      f_entrega: `${data.fechaEntrega.year}-${data.fechaEntrega.month}-${data.fechaEntrega.day}`,
      limite_cbm_imo: data.limiteCbmImo ?? null,
      tc_yuan: data.tcYuan ?? null,
    }
    await withSpinner(async () => {
      await createConsolidado(payload)
    })
    showSuccess('Carga consolidada creada correctamente', 'La carga consolidada se ha creado correctamente y ya está disponible en el sistema.')
    await getConsolidadoData()
  } catch (error) {
    showError('Error al crear carga consolidada', error instanceof Error ? error.message : 'No se pudo guardar el consolidado.')
  }
}

const safeCbm = (r: any, key: string) => {
  try {
    const val = (r && (r as any)[key]) ?? (r && (r as any).original && (r as any).original[key])
    return val != null ? formatNumber(val, 2) : 'N/A'
  } catch (e) {
    return 'N/A'
  }
}

const columns: TableColumn<any>[] = [
  { accessorKey: 'carga', header: 'Carga', cell: ({ row }) => `CARGA CONSOLIDADA #${row.getValue('carga')}` },
  { accessorKey: 'mes', header: 'Mes', cell: ({ row }) => row.getValue('mes') },
  { accessorKey: 'anio', header: 'Año', cell: ({ row }) => row.getValue('anio') },
  { accessorKey: 'pais', header: 'País', cell: ({ row }) => row.original.pais?.No_Pais || 'N/A' },
  { accessorKey: 'f_cierre', header: 'F. Cierre', cell: ({ row }) => formatDateTimeToDmy(row.getValue('f_cierre')) },
  {
    accessorKey: 'fecha_arribo',
    header: 'F. Arribo',
    cell: ({ row }) => {
      const fa = row.getValue('fecha_arribo') || row.original?.fecha_arribo || row.original?.f_puerto
      return fa ? formatDateTimeToDmy(fa) : 'N/A'
    },
  },
  { accessorKey: 'f_entrega', header: 'F. Entrega', cell: ({ row }) => formatDateTimeToDmy(row.getValue('f_entrega')) },
  { accessorKey: 'empresa', header: 'Empresa', cell: ({ row }) => row.getValue('empresa') },
  {
    accessorKey: 'estado_china',
    header: 'Estado',
    cell: ({ row }) => {
      const estado = row.getValue('estado_china') as string
      const color = getColorByEstado(estado)
      const selectNode = h(USelect as any, {
        modelValue: estado,
        variant: 'subtle',
        color: color,
        disabled: true,
        class: STATUS_BG_CLASSES[estado as keyof typeof STATUS_BG_CLASSES],
        items: [
          ...CHINA_STATUS_OPTIONS,
        ],
      })
      return selectNode
    },
  },
  { accessorKey: 'cbm_total_peru', header: cbmFlagHeader(destinoCbmFlag), cell: ({ row }) => formatNumber(row.getValue('cbm_total_peru'), 2) },
  { accessorKey: 'cbm_total_china', header: cbmFlagHeader(CUSTOMIZED_ICONS_URL.CHINA), cell: ({ row }) => formatNumber(row.getValue('cbm_total_china'), 2) },
  {
    accessorKey: 'limite_cbm_imo',
    header: 'Límite CBM IMO',
    cell: ({ row }) => {
      const raw = (row.original as any).limite_cbm_imo
      if (raw === null || raw === undefined || raw === '') return '—'
      const num = Number(raw)
      return Number.isNaN(num) ? '—' : formatNumber(num, 2)
    },
  },
  {
    id: 'actions',
    header: 'Acciones',
    cell: ({ row }) => {
      const original = row.original as { id: number; estado_china?: string; parte?: string | null }
      const estadoChina = String(original.estado_china || '').toUpperCase()
      const canDelete = estadoChina === 'PENDIENTE'
      const estaRecibiendo = estadoChina === 'RECIBIENDO' || estadoChina === 'RECEIVING'
      const puedePartir = !original.parte && (canDelete || (isOrgAdmin.value && estaRecibiendo))
      const actions = [
        h(UButton, {
          size: 'xs',
          icon: 'i-heroicons-eye',
          color: 'info',
          variant: 'ghost',
          onClick: () => handleViewSteps(original.id),
        }),
      ]
      if (puedeGestionarConsolidado.value) {
        actions.push(
          h(UButton, {
            size: 'xs',
            icon: 'i-heroicons-pencil',
            color: 'warning',
            variant: 'ghost',
            onClick: () => {
              currentConsolidado.value = original.id
              modal.open({
                id: original.id,
                onSubmit: (data: any) => {
                  handleCreateConsolidado(data)
                },
              })
            },
          }),
        )
        if (puedePartir) {
          actions.push(
            h(UButton, {
              size: 'xs',
              icon: 'i-heroicons-document-duplicate',
              color: 'primary',
              variant: 'ghost',
              title: 'Partir consolidado',
              onClick: () => handlePartirConsolidado(original.id),
            }),
          )
        }
        if (canDelete) {
          actions.push(
            h(UButton, {
              size: 'xs',
              icon: 'i-heroicons-trash',
              color: 'error',
              variant: 'ghost',
              onClick: () => handleDeleteCarga(original.id),
            }),
          )
        }
      }
      return h('div', { class: 'flex space-x-2' }, actions)
    },
  },
]

const finanzasColumns: TableColumn<any>[] = [
  { accessorKey: 'carga', header: 'Carga', cell: ({ row }) => `CARGA CONSOLIDADA #${row.getValue('carga')}` },
  { accessorKey: 'mes', header: 'Mes', cell: ({ row }) => row.getValue('mes') },
  { accessorKey: 'anio', header: 'Año', cell: ({ row }) => row.getValue('anio') },
  { accessorKey: 'pais', header: 'País', cell: ({ row }) => row.original.pais?.No_Pais || 'N/A' },
  { accessorKey: 'f_cierre', header: 'F. Cierre', cell: ({ row }) => formatDateTimeToDmy(row.getValue('f_cierre')) },
  { accessorKey: 'empresa', header: 'Empresa', cell: ({ row }) => row.getValue('empresa') },
  {
    accessorKey: 'estado_finanzas',
    header: 'Estado',
    cell: ({ row }) => {
      const estado = (row.original.estado_finanzas || 'PENDIENTE') as string
      const color = getColorByEstado(estado)
      return h(USelect as any, {
        modelValue: estado,
        variant: 'subtle',
        color,
        class: STATUS_BG_CLASSES[estado as keyof typeof STATUS_BG_CLASSES],
        items: [
          ...FINANZAS_STATUS_OPTIONS.filter((o) => o.value !== 'todos'),
        ],
        'onUpdate:modelValue': async (value: any) => {
          const previous = row.original.estado_finanzas || 'PENDIENTE'
          row.original.estado_finanzas = value
          try {
            await withSpinner(async () => {
              const response = await updateEstadoFinanzas({
                id: row.original.id,
                estado_finanzas: value,
              })
              if (!response?.success) {
                throw new Error(response?.message || 'No se pudo actualizar el estado de finanzas.')
              }
            }, 'Actualizando estado…')
            showSuccess('Estado actualizado', 'El estado de finanzas se actualizó correctamente.')
            await getConsolidadoData()
          } catch (error: any) {
            row.original.estado_finanzas = previous
            showError(
              'Error al actualizar',
              error?.data?.message || error?.message || 'No se pudo actualizar el estado de finanzas.',
            )
          }
        },
      })
    },
  },
  { accessorKey: 'cbm_total_peru', header: cbmFlagHeader(destinoCbmFlag), cell: ({ row }) => formatNumber(row.getValue('cbm_total_peru'), 2) },
  { accessorKey: 'cbm_total_china', header: cbmFlagHeader(CUSTOMIZED_ICONS_URL.CHINA), cell: ({ row }) => formatNumber(row.getValue('cbm_total_china'), 2) },
  {
    id: 'actions',
    header: 'Acciones',
    cell: ({ row }) => {
      return h('div', { class: 'flex space-x-2' }, [
        h(UButton, {
          size: 'xs',
          icon: 'i-heroicons-eye',
          color: 'info',
          variant: 'ghost',
          onClick: () => handleViewSteps(row.original.id),
        }),
      ])
    },
  },
]

const documentacionColumns: TableColumn<any>[] = [
  { accessorKey: 'carga', header: 'Carga', cell: ({ row }) => `CARGA CONSOLIDADA #${row.getValue('carga')}` },
  { accessorKey: 'mes', header: 'Mes', cell: ({ row }) => row.getValue('mes') },
  { accessorKey: 'pais', header: 'País', cell: ({ row }) => row.original.pais?.No_Pais || 'N/A' },
  { accessorKey: 'f_cierre', header: 'F. Cierre', cell: ({ row }) => formatDateTimeToDmy(row.getValue('f_cierre')) },
  { accessorKey: 'empresa', header: 'Empresa', cell: ({ row }) => row.getValue('empresa') },
  {
    accessorKey: 'estado',
    header: 'Estado',
    cell: ({ row }) => {
      const estado = row.original.estado_documentacion as string
      const color = getColorByEstado(estado)
      const selectNode = h(USelect as any, {
        modelValue: row.original.estado_documentacion,
        variant: 'subtle',
        color: color,
        class: STATUS_BG_CLASSES[estado as keyof typeof STATUS_BG_CLASSES],
        items: [
          ...DOCUMENTACION_STATUS_OPTIONS,
        ],
        'onUpdate:modelValue': async (value: any) => {
          row.original.estado_documentacion = value
          await withSpinner(async () => {
            try {
              const data = { id: row.original.id, estado_documentacion: value }
              const response = await updateEstadoDocumentacion(data)
              if (response.success) {
                showSuccess('Estado de documentación actualizado correctamente', 'El estado de documentación se ha actualizado correctamente.')
                await getConsolidadoData()
              } else {
                showError('Error al actualizar el estado de documentación', response.error)
              }
            } catch (error) {
              showError('Error al actualizar el estado de documentación', error as string)
            }
          })
        },
      })
      return selectNode
    },
  },
  { accessorKey: 'cbm_total_peru', header: cbmFlagHeader(destinoCbmFlag), cell: ({ row }) => formatNumber(row.getValue('cbm_total_peru'), 2) },
  { accessorKey: 'cbm_total_china', header: cbmFlagHeader(CUSTOMIZED_ICONS_URL.CHINA), cell: ({ row }) => formatNumber(row.getValue('cbm_total_china'), 2) },
  {
    accessorKey: 'actions',
    header: 'Acciones',
    cell: ({ row }) => {
      return h('div', { class: 'flex space-x-2' }, [
        h(UButton, {
          size: 'xs',
          icon: 'i-heroicons-eye',
          color: 'info',
          variant: 'ghost',
          onClick: () => handleViewSteps(row.original.id),
        }),
      ])
    },
  },
]

const cbmImoColumn: TableColumn<any> = {
  accessorKey: 'cbm_total_imo',
  header: 'CBM IMO',
  cell: ({ row }) => formatNumber(row.original.cbm_total_imo ?? 0, 2),
}

// Encargado China: avance de las 3 etapas; abre el panel.
const { isEncargadoChina, selected: etapasSelected, selectedId: etapasId, openStage: etapaAbierta, options: etapasOptions, loadStages, open: openEtapas, save: saveEtapas, containerOf } = useChinaStages()
const etapasColumn: TableColumn<any> = {
  id: 'etapas',
  header: 'Etapas',
  cell: ({ row }) => {
    const container = containerOf(row.original.id)
    return container ? h(ChinaStageCell, { container, onOpen: () => openEtapas(row.original.id) }) : '—'
  },
}
onMounted(loadStages)
const numeroColumn = chinaNumeroColumn(currentPage, itemsPerPage)

const getColumns = () => {
  let result: TableColumn<any>[]
  switch (props.role) {
    case ROLES.DOCUMENTACION:
      result = documentacionColumns
      break
    case ROLES.COORDINADOR_GENERAL:
    case ROLES.JEFE_IMPORTACIONES:
      result = documentacionColumns
      break
    case ROLES.FINANZAS:
      result = finanzasColumns
      break
    case ROLES.CONTENEDOR_ALMACEN:
      result = columns.map((col) => {
        const key = (col as { accessorKey?: string }).accessorKey
        if (key === 'limite_cbm_imo') return cbmImoColumn
        // Almacén: CBM de destino sin bandera, como "LATAM CBM".
        if (key === 'cbm_total_peru') return { ...col, header: 'LATAM CBM' }
        return col
      })
      break
    default:
      result = columns
  }
  // No mostrar el límite fijo del contenedor; mostrar la suma real de CBM IMO de los proveedores.
  if (props.role !== ROLES.CONTENEDOR_ALMACEN) {
    result = result.map((col) => (
      (col as { accessorKey?: string }).accessorKey === 'limite_cbm_imo' ? cbmImoColumn : col
    ))
  }
  if (isEncargadoChina.value) {
    const index = result.findIndex((col) => (col as { accessorKey?: string }).accessorKey === 'estado_china')
    const at = index === -1 ? result.length : index
    result = [...result.slice(0, at), etapasColumn, ...result.slice(at)]
    result = [numeroColumn, ...result]
  }
  return result
}

const getColorByEstado = (estado: string) => {
  if (!estado) return 'neutral'
  if (estado === 'PENDIENTE') return 'warning'
  if (estado === 'RECIBIENDO') return 'info'
  if (estado === 'COMPLETADO') return 'success'
  return 'neutral'
}

const handleViewSteps = (id: number) => {
  const base = props.basePath ?? DEFAULT_BASE_PATH
  if (String(displayRole.value || '').trim().toLowerCase() === ROLES.ENCARGADO_CHINA.toLowerCase()) {
    navigateTo(`${base}/pasos/${id}`)
    return
  }
  if (hasRole('ContenedorAlmacen')) {
    navigateTo(`${base}/cotizaciones/${id}?tab=embarque`)
  } else if (currentId.value !== GINO_USER_ID && props.role === ROLES.COTIZADOR) {
    navigateTo(`${base}/cotizaciones/${id}?tab=prospectos`)
  } else {
    navigateTo(`${base}/pasos/${id}`)
  }
}

const handleDeleteCarga = async (id: number) => {
  try {
    showConfirmation(
      '¿Eliminar esta carga consolidada?',
      'Se dará de baja el contenedor. Si queda un solo subconsolidado del grupo, vuelve a la normalidad.',
      async () => {
        await withSpinner(async () => {
          const response = await deleteConsolidado(id)
          if (response?.success) {
            showSuccess('Carga consolidada eliminada', 'El contenedor se dio de baja correctamente.')
            await getConsolidadoData()
          } else {
            showError(
              'No se pudo eliminar',
              (response as any)?.message || 'Solo se puede eliminar un consolidado en estado PENDIENTE.',
            )
          }
        }, 'Eliminando carga consolidada…')
      }
    )
  } catch (error: any) {
    showError(
      'Error al eliminar carga consolidada',
      error?.data?.message || error?.message || (error as string),
    )
  }
}

const handlePartirConsolidado = (id: number) => {
  partirModal.open({
    id,
    onConfirm: async ({ cantidad }: { id: number; cantidad: number }) => {
      try {
        await withSpinner(async () => {
          const response = await partirConsolidado(id, cantidad)
          if (!response?.success) {
            throw new Error(response?.message || 'No se pudo partir el consolidado')
          }
        }, 'Partiendo consolidado…')
        showSuccess(
          'Consolidado partido',
          `Se crearon ${cantidad} subconsolidados (A–${String.fromCharCode(64 + cantidad)}).`
        )
        await getConsolidadoData()
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : 'No se pudo partir el consolidado.'
        showError('Error al partir consolidado', msg)
      }
    },
  })
}

const exportClientes = async () => {
  try {
    // placeholder
  } catch (error) {
    console.error('Error al exportar:', error)
  }
}

onMounted(async () => {
  try {
    await getConsolidadoData()
  } catch (error) {
    console.error('Error al cargar datos:', error)
  }
})
</script>
