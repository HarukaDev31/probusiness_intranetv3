<template>
  <!-- CFG-26-0064: mismo formato que Abiertos (margen, cabecera codificada y barra de filtros); Almacén conserva su vista. -->
  <div :class="isAlmacen ? '' : 'px-2 pt-4 md:px-6 md:pt-6'">
    <div v-if="isDesktop || role === ROLES.DOCUMENTACION || roleEsComoJefeImportacion(role) || role === ROLES.FINANZAS || isAlmacen">
      <DataTable
        title="Carga Consolidada Completada"
        :show-pagination="true"
        :fill-viewport="false"
        icon=""
        :show-title="true"
        :data="consolidadoData"
        :columns="getColumns()"
        :loading="loading"
        :current-page="currentPage"
        :total-pages="totalPages"
        :total-records="totalRecords"
        :items-per-page="itemsPerPage"
        :pagination-options="isAlmacen ? [...ALMACEN_PAGINATION_OPTIONS] : undefined"
        :search-query-value="search"
        :show-secondary-search="false"
        :show-filters="true"
        :prominent-toolbar="isAlmacen"
        :full-width="true"
        :keep-spanish-headers="isEncargadoChina"
        :filter-config="filterConfig"
        :filters-value="filters"
        :show-export="true"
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
            :title="isEncargadoChina ? 'Carga Consolidada Completada' : translateTableText('Carga Consolidada Completada', currentRole)"
            :search="search"
            :filters="filters"
            :facets="facets"
            :total="totalRecords"
            :overall="facetsTotal"
            :english="usesEnglishTableHeaders(currentRole) && !isEncargadoChina"
            :status-labels="isEncargadoChina ? ESTADO_LABEL_MAP_ENCARGADO : ESTADO_LABEL_MAP_ALMACEN"
            :hidden-statuses="['PENDIENTE', 'RECIBIENDO']"
            :hide-back-button="!backRoute"
            @back="backRoute && navigateTo(backRoute)"
            @search="handleSearch"
            @change="handleFilterChange"
            @clear="clearBarFilters"
          />
          <!-- Encargado China: mismos indicadores de estado que Operaciones. -->
          <div v-if="isEncargadoChina" class="mb-4 grid grid-cols-3 overflow-hidden rounded-2xl bg-default shadow-[0_6px_20px_rgba(30,42,59,.06)]">
            <button
              v-for="item in estadoIndicadores"
              :key="item.value"
              type="button"
              class="flex flex-col gap-1.5 border-b-[3px] border-r border-default px-5 py-4 text-left transition-colors hover:bg-elevated last:border-r-0"
              :class="estadoActivo(item.value) ? 'border-b-primary bg-primary/10' : 'border-b-transparent'"
              :aria-pressed="estadoActivo(item.value)"
              @click="selectEstado(item.value)"
            >
              <span class="flex items-center gap-2 text-[13px] text-toned"><span class="size-2.5 flex-none rounded-full" :class="item.dot" />{{ item.label }}</span>
              <span class="text-[26px] font-bold leading-none text-highlighted">{{ item.count }}</span>
            </button>
          </div>
          <ConsolidadoFilterBar
            v-else
            title="Carga Consolidada Completada"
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
              <ConsolidadoCodificadoHeader title="Carga Consolidada Completada">
                <UButton icon="i-heroicons-arrow-up-tray" label="Exportar" color="neutral" variant="outline" class="h-11 px-4" :ui="{ leadingIcon: 'text-primary' }" @click="exportClientes" />
                <CreateConsolidadoModal v-if="role === ROLES.COORDINACION" :id="currentConsolidado" @submit="handleCreateConsolidado" />
              </ConsolidadoCodificadoHeader>
            </template>
          </ConsolidadoFilterBar>
        </template>
      </DataTable>
    </div>

    <!-- Mobile list view -->
    <div v-if="role !== ROLES.DOCUMENTACION && role !== ROLES.FINANZAS" class="md:hidden mt-4">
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
                  <img data-v-f8957c9e="" src="https://upload.wikimedia.org/wikipedia/commons/c/cf/Flag_of_Peru.svg" alt="icon" class="w-4 h-2.5">
                  <span class="whitespace-nowrap">{{ safeCbm(row, 'cbm_total_peru') }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <img data-v-f8957c9e="" src="https://upload.wikimedia.org/wikipedia/commons/f/fa/Flag_of_the_People%27s_Republic_of_China.svg" alt="icon" class="w-4 h-2.5">
                  <span class="whitespace-nowrap">{{ safeCbm(row, 'cbm_total_china') }}</span>
                </div>
              </div>
            </div>
          </button>
        </template>
      </div>
    </div>
    <ChinaStagesDrawer v-if="isEncargadoChina" :container="etapasSelected" :options="etapasOptions" :stage="etapaAbierta" @close="etapasId = null" @save="saveEtapas" />
  </div>
</template>

<script setup lang="ts">
import { ref, h, resolveComponent, onMounted, onUnmounted, computed, toRef } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { FilterConfig } from '~/types/data-table'
import type { ContenedorFacetKey } from '~/types/cargaconsolidada/contenedor'
import { useConsolidado } from '~/composables/cargaconsolidada/useConsolidado'
import ConsolidadoFilterBar from '~/components/cargaconsolidada/consolidado/ConsolidadoFilterBar.vue'
import ConsolidadoCodificadoHeader from '~/components/cargaconsolidada/consolidado/ConsolidadoCodificadoHeader.vue'
import { translateTableText, usesEnglishTableHeaders } from '~/constants/table-headers-i18n'
import { ConsolidadoService } from '~/services/cargaconsolidada/consolidadoService'
import { ID_ORGANIZACION_ADMIN, ROLES, esOrganizacionSocio, roleEsComoJefeImportacion } from '~/constants/roles'
import { useUserRole } from '~/composables/auth/useUserRole'
import { useSpinner } from '~/composables/commons/useSpinner'
import { useModal } from '~/composables/commons/useModal'
import { chinaNumeroColumn, useChinaStages } from '~/composables/china-caja/useChinaStages'
import ChinaStageCell from '~/components/china-caja/ChinaStageCell.vue'
import ChinaStagesDrawer from '~/components/china-caja/ChinaStagesDrawer.vue'
import CreateConsolidadoModal from '~/components/cargaconsolidada/consolidado/CreateConsolidadoModal/index.vue'
import TextModal from '~/components/commons/TextModal.vue'
import { USelect } from '#components'
import { CUSTOMIZED_ICONS_URL, STATUS_BG_CLASSES } from '~/constants/ui'
import type { CargaConsolidadaCompletadosProps, ConsolidadoFormData } from './types'
import {
  ALMACEN_ITEMS_PER_PAGE,
  ALMACEN_PAGINATION_OPTIONS,
  ALMACEN_STATUS_OPTIONS,
  CHINA_STATUS_OPTIONS,
  DEFAULT_BASE_PATH,
  ESTADO_LABEL_MAP_ALMACEN,
  ESTADO_LABEL_MAP_DEFAULT,
  ESTADO_LABEL_MAP_ENCARGADO,
  FINANZAS_STATUS_OPTIONS,
  GINO_USER_ID,
} from './constants'

const props = withDefaults(
  defineProps<CargaConsolidadaCompletadosProps>(),
  { backRoute: null, basePath: DEFAULT_BASE_PATH }
)

const { withSpinner } = useSpinner()
const { hasRole, currentId, getUserData, displayRole, currentRole } = useUserRole()
const { showSuccess, showConfirmation, showError } = useModal()

const isCoordinacion = computed(() => props.role === ROLES.COORDINACION)
const isAlmacen = computed(() => props.role === ROLES.CONTENEDOR_ALMACEN)
const isFinanzas = computed(() => props.role === ROLES.FINANZAS)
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
  exportConsolidadoList,
  handleSearch,
  handlePageChange,
  handleItemsPerPageChange,
  handleFilterChange,
  facets,
  facetsTotal,
  clearFilters,
  createConsolidado,
  deleteConsolidado,
  updateEstadoFinanzas,
} = useConsolidado(toRef(props, 'role'))

/** Barra de filtros (CFG-26-0064): Mes · Año · [País] · Estado, igual que Abiertos. */
const barKeys = computed<ContenedorFacetKey[]>(() => {
  const keys: ContenedorFacetKey[] = ['mes', 'anio']
  if (paisOptions.value.length > 2) keys.push('id_pais')
  // Socio (org ≠ 1) solo ve consolidados completados: el filtro de estado no aporta nada.
  if (!isFinanzas.value && isOrgAdmin.value) keys.push('estado_china')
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
// Documentación y Jefe de Importación listan por estado de documentación: ahí el estado China puede variar.
const barHiddenStatuses = computed(() => (props.role === ROLES.DOCUMENTACION || roleEsComoJefeImportacion(props.role) ? [] : ['PENDIENTE', 'RECIBIENDO']))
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

const estadoIndicadores = computed(() => {
  const conteo = Object.fromEntries((facets.value?.estado_china ?? []).map((item) => [item.value, item.count]))
  const completados = conteo.COMPLETADO ?? 0
  const cerrados = conteo.CERRADO ?? 0
  return [
    { value: 'todos', label: 'Todos', count: completados + cerrados || facetsTotal.value, dot: 'bg-inverted' },
    { value: 'COMPLETADO', label: 'Completados', count: completados, dot: 'bg-success' },
    { value: 'CERRADO', label: 'Cerrados', count: cerrados, dot: 'bg-green-700' },
  ]
})

function estadoActivo(estado: string) {
  const actual = filters.value.estado_china
  const values = Array.isArray(actual) ? actual.map((item) => String(item).toUpperCase()) : []
  const unico = values.length === 1 ? values[0] : (typeof actual === 'string' ? actual.toUpperCase() : '')
  if (estado === 'todos') return !unico || unico === 'TODOS'
  return unico === estado
}

function selectEstado(estado: string) {
  handleFilterChange('estado_china', estado === 'todos' ? 'todos' : estado)
}

const flagUrlFromPais = (pais?: { Nu_Codigo_Sunat_ISO?: string, No_Pais?: string } | null) => {
  const iso = String(pais?.Nu_Codigo_Sunat_ISO || '').trim().toLowerCase()
  if (iso.length === 2) return `https://flagcdn.com/w40/${iso}.png`
  const iso3: Record<string, string> = { per: 'pe', ecu: 'ec', chl: 'cl', col: 'co', bol: 'bo', arg: 'ar', mex: 'mx' }
  if (iso.length === 3 && iso3[iso]) return `https://flagcdn.com/w40/${iso3[iso]}.png`
  const name = String(pais?.No_Pais || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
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
const textModal = overlay.create(TextModal)
const currentConsolidado = ref<number | null>(null)


const isDesktop = ref(false)
let resizeRafId: number | null = null
const updateIsDesktop = () => {
  if (resizeRafId) return
  resizeRafId = requestAnimationFrame(() => {
    resizeRafId = null
    try {
      isDesktop.value = window.innerWidth >= 768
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
const UBadge = resolveComponent('UBadge')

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
  } else if (isOrgAdmin.value) {
    // Socio (org ≠ 1) solo ve consolidados completados: el filtro de estado no aporta nada.
    baseConfig.push({
      label: 'Estado',
      key: 'estado_china',
      type: 'select',
      options: [
        ...CHINA_STATUS_OPTIONS,
      ],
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
      const canDelete = String(row.original.estado_china || '').toUpperCase() === 'PENDIENTE'
      const actions = [
        h(UButton, {
          size: 'xs',
          icon: 'i-heroicons-eye',
          color: 'info',
          variant: 'ghost',
          onClick: () => handleViewSteps(row.original.id),
        }),
      ]
      if (isCoordinacion.value) {
        actions.push(
          h(UButton, {
            size: 'xs',
            icon: 'i-heroicons-pencil',
            color: 'warning',
            variant: 'ghost',
            onClick: () => {
              currentConsolidado.value = row.original.id
              modal.open({
                id: row.original.id,
                onSubmit: (data: any) => handleCreateConsolidado(data),
              })
            },
          }),
        )
        if (canDelete) {
          actions.push(
            h(UButton, {
              size: 'xs',
              icon: 'i-heroicons-trash',
              color: 'error',
              variant: 'ghost',
              onClick: () => handleDeleteCarga(row.original.id),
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
  { accessorKey: 'mes', header: 'Mes', cell: ({ row }) => row.getValue('mes') },
  { accessorKey: 'empresa', header: 'Empresa', cell: ({ row }) => row.getValue('empresa') },
  { accessorKey: 'carga', header: 'Carga', cell: ({ row }) => `CARGA CONSOLIDADA #${row.getValue('carga')}` },
  { accessorKey: 'tipo_contenedor', header: 'T. Ctn', cell: ({ row }) => row.getValue('tipo_contenedor') },
  {
    accessorKey: 'canal_control',
    header: 'Canal',
    cell: ({ row }) => {
      const canal = row.getValue('canal_control')
      return h(UBadge, {
        color: canal === 'Verde' ? 'success' : canal === 'Naranja' ? 'warning' : 'error',
        variant: 'subtle',
        label: canal,
      })
    },
  },
  { accessorKey: 'naviera', header: 'Naviera', cell: ({ row }) => row.getValue('naviera') },
  {
    accessorKey: 't_transito',
    header: 'T. transito',
    cell: ({ row }) => {
      const fechaZarpe = row.original.fecha_zarpe
      const fechaArribo = row.original.fecha_arribo
      if (!fechaZarpe || !fechaArribo) return 'N/A'
      const dateZarpe = new Date(String(fechaZarpe).split(' ')[0])
      const dateArribo = new Date(String(fechaArribo).split(' ')[0])
      if (isNaN(dateZarpe.getTime()) || isNaN(dateArribo.getTime())) return 'N/A'
      const diffMs = dateArribo.getTime() - dateZarpe.getTime()
      const diffDays = Math.floor(diffMs / 86400000)
      return diffDays < 0 ? 0 : diffDays
    },
  },
  {
    accessorKey: 'dias_levante',
    header: 'Días de levante',
    cell: ({ row }) => {
      const fechaLevante = row.original.fecha_levante
      const fechaArribo = row.original.fecha_arribo
      if (!fechaLevante || !fechaArribo) return 'N/A'
      const dateLevante = new Date(String(fechaLevante).split(' ')[0])
      const dateArribo = new Date(String(fechaArribo).split(' ')[0])
      if (isNaN(dateLevante.getTime()) || isNaN(dateArribo.getTime())) return 'N/A'
      const diffMs = dateLevante.getTime() - dateArribo.getTime()
      const diffDays = Math.floor(diffMs / 86400000)
      return diffDays < 0 ? 0 : diffDays
    },
  },
  { accessorKey: 'ajuste_valor', header: 'Ajuste', cell: ({ row }) => formatCurrency(row.getValue('ajuste_valor')) },
  { accessorKey: 'multa', header: 'Multa', cell: ({ row }) => formatCurrency(row.getValue('multa')) },
  { accessorKey: 'valor_fob', header: 'FOB', cell: ({ row }) => formatCurrency(row.getValue('valor_fob')) },
  { accessorKey: 'valor_flete', header: 'Flete', cell: ({ row }) => formatCurrency(row.getValue('valor_flete')) },
  { accessorKey: 'costo_destino', header: 'C. Destino', cell: ({ row }) => formatCurrency(row.getValue('costo_destino')) },
  { accessorKey: 'cbm_total_peru', header: cbmFlagHeader(destinoCbmFlag), cell: ({ row }) => formatNumber(row.getValue('cbm_total_peru'), 2) },
  { accessorKey: 'cbm_total_china', header: cbmFlagHeader(CUSTOMIZED_ICONS_URL.CHINA), cell: ({ row }) => formatNumber(row.getValue('cbm_total_china'), 2) },
  {
    accessorKey: 'acciones',
    header: 'Acciones',
    cell: ({ row }) => {
      return h('div', { class: 'flex space-x-2' }, [
        h(UButton, {
          size: 'xs',
          icon: 'i-heroicons-eye',
          color: 'primary',
          variant: 'ghost',
          onClick: () => handleViewSteps(row.original.id),
        }),
        row.original.observaciones
          ? h(UButton, {
              size: 'xs',
              icon: 'i-heroicons-envelope',
              color: 'primary',
              variant: 'ghost',
              onClick: () => {
                textModal.open({ content: row.original.observaciones, title: 'Observaciones' })
              },
            })
          : null,
      ])
    },
  },
]

const almacenColumns: TableColumn<any>[] = [
  { accessorKey: 'carga', header: 'Carga', cell: ({ row }) => `CARGA CONSOLIDADA #${row.getValue('carga')}` },
  { accessorKey: 'mes', header: 'Mes', cell: ({ row }) => row.getValue('mes') },
  { accessorKey: 'pais', header: 'País', cell: ({ row }) => row.original.pais?.No_Pais || 'N/A' },
  { accessorKey: 'f_cierre', header: 'F. Cierre', cell: ({ row }) => formatDateTimeToDmy(row.getValue('f_cierre')) },
  { accessorKey: 'empresa', header: 'Empresa', cell: ({ row }) => row.getValue('empresa') },
  {
    accessorKey: 'estado_china',
    header: 'Estado',
    cell: ({ row }) => {
      const estado = row.getValue('estado_china') as string
      const color = getColorByEstado(estado)
      const badgeNode = h(UBadge, {
        color,
        variant: 'subtle',
        label: getEstadoLabel(estado),
      })
      return badgeNode
    },
  },
  {
    id: 'actions',
    header: 'Acciones',
    cell: ({ row }) => {
      return h('div', { class: 'flex space-x-2' }, [
        h(UButton, {
          size: 'xs',
          icon: 'i-heroicons-eye',
          color: 'primary',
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
    // Consolidados anteriores al #20-2026 salen sin estado de etapas (obs. Armando).
    if (container?.stages_visible === false) return '—'
    return container ? h(ChinaStageCell, { container, onOpen: () => openEtapas(row.original.id) }) : '—'
  },
}
onMounted(loadStages)
const numeroColumn = chinaNumeroColumn(currentPage, itemsPerPage)

const getColumns = () => {
  let result: TableColumn<any>[]
  switch (props.role) {
    case ROLES.DOCUMENTACION:
    case ROLES.COORDINADOR_GENERAL:
    case ROLES.JEFE_IMPORTACIONES:
      result = documentacionColumns
      break
    case ROLES.CONTENEDOR_ALMACEN:
      // Cerrados se ve como Abiertos (y como Coordinación), con el estado en Finish.
      result = columns.map((col) => {
        const key = (col as { accessorKey?: string }).accessorKey
        if (key === 'cbm_total_peru') return { ...col, header: 'LATAM CBM' }
        return col
      })
      break
    case ROLES.FINANZAS:
      result = finanzasColumns
      break
    default:
      result = columns
  }
  // No mostrar el límite fijo del contenedor; mostrar la suma real de CBM IMO de los proveedores.
  result = result.map((col) => (
    (col as { accessorKey?: string }).accessorKey === 'limite_cbm_imo' ? cbmImoColumn : col
  ))
  if (isEncargadoChina.value) {
    const index = result.findIndex((col) => (col as { accessorKey?: string }).accessorKey === 'estado_china')
    const at = index === -1 ? result.length : index
    result = [...result.slice(0, at), etapasColumn, ...result.slice(at)]
    result = [numeroColumn, ...result]
  }
  return result
}

const getEstadoLabel = (estado: string) => {
  if (!estado) return 'N/A'
  if (isEncargadoChina.value) return ESTADO_LABEL_MAP_ENCARGADO[estado] || estado
  if (isAlmacen.value) {
    return ESTADO_LABEL_MAP_ALMACEN[estado] || estado
  }
  return ESTADO_LABEL_MAP_DEFAULT[estado] || estado
}

const getColorByEstado = (estado: string) => {
  if (!estado) return 'neutral'
  if (estado === 'PENDIENTE') return 'warning'
  if (estado === 'RECIBIENDO') return 'info'
  if (estado === 'COMPLETADO' || estado === 'CERRADO') return 'success'
  return 'neutral'
}

const handleViewSteps = (id: number) => {
  const base = props.basePath ?? DEFAULT_BASE_PATH
  if (String(displayRole.value || '').trim().toLowerCase() === ROLES.ENCARGADO_CHINA.toLowerCase()) {
    navigateTo(`${base}/pasos/${id}`)
    return
  }
  if (hasRole('ContenedorAlmacen')) {
    const item = consolidadoData.value?.find((row: { id: number }) => row.id === id)
    if (esOrganizacionSocio(item?.organizacion_id)) {
      navigateTo(`${base}/pasos/${id}`)
    } else {
      navigateTo(`${base}/cotizaciones/${id}?tab=embarque`)
    }
  } else if (currentId.value !== GINO_USER_ID && props.role === ROLES.COTIZADOR) {
    navigateTo(`${base}/cotizaciones/${id}?tab=prospectos`)
  } else {
    navigateTo(`${base}/pasos/${id}`)
  }
}

const handleDeleteCarga = async (id: number) => {
  try {
    showConfirmation('¿Estás seguro de querer eliminar esta carga consolidada?', 'Esta acción no se puede deshacer.', async () => {
      await withSpinner(async () => {
        const response = await deleteConsolidado(id)
        if (response?.success) {
          showSuccess('Carga consolidada eliminada correctamente', 'La carga consolidada se ha eliminado correctamente.')
          await getConsolidadoData()
        } else {
          showError(
            'No se pudo eliminar',
            (response as any)?.message || 'Solo se puede eliminar un consolidado en estado PENDIENTE.',
          )
        }
      }, 'Eliminando carga consolidada~.')
    })
  } catch (error: any) {
    showError(
      'Error al eliminar',
      error?.data?.message || error?.message || (error as string),
    )
  }
}

const exportClientes = async () => {
  try {
    await withSpinner(async () => {
      const result = await exportConsolidadoList()
      if (result.success) {
        showSuccess('Exportado', 'El listado se descargó correctamente.')
      } else {
        showError('Error al exportar', result.error ?? 'No se pudo exportar el listado.')
      }
    }, 'Exportando...')
  } catch (error: any) {
    showError('Error al exportar', error?.message ?? 'No se pudo exportar el listado.')
  }
}

onMounted(async () => {
  try {
    filters.value.completado = true
    if (isAlmacen.value) {
      itemsPerPage.value = ALMACEN_ITEMS_PER_PAGE
    }
    await getConsolidadoData()
  } catch (error) {
    console.error('Error al cargar datos:', error)
  }
})
</script>
