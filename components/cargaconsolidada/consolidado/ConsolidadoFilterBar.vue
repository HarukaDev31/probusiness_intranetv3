<template>
  <!-- Misma cabecera y barra destacada que DataTable (prominent-toolbar), con los filtros a la vista. -->
  <div class="flex flex-col flex-wrap gap-4" :class="$slots.header ? 'p-0 pb-4' : 'p-0 md:flex-row md:p-4'" data-manual-capture="consolidado-filter-bar">
    <div class="flex w-full flex-col items-start gap-1 md:gap-3" :class="$slots.header ? 'md:gap-5' : ''">
      <slot name="header">
        <PageHeader :title="title" :hide-back-button="hideBackButton" @back="emit('back')" />
      </slot>

      <div class="flex w-full flex-wrap items-center gap-2 rounded-2xl border border-gray-200/80 bg-white p-2.5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <UInput
          :model-value="searchText"
          :placeholder="t.search"
          class="min-w-[18rem] flex-1"
          :ui="{ base: 'h-10 text-sm bg-white dark:bg-gray-900' }"
          @update:model-value="onSearch"
        >
          <template #leading>
            <UIcon name="i-heroicons-magnifying-glass" class="text-gray-400" />
          </template>
        </UInput>

        <span class="inline-flex h-10 items-center gap-2 rounded-lg bg-orange-50 px-3.5 text-sm font-semibold text-primary dark:bg-primary/15">
          <UIcon name="i-heroicons-funnel" class="size-4" />{{ t.filters }}
          <span
            v-if="activeCount"
            class="inline-flex size-5 items-center justify-center rounded-full bg-primary text-xs font-bold text-white"
          >
            {{ activeCount }}
          </span>
        </span>

        <USelectMenu
          v-for="filter in visibleFilters"
          :key="filter.key"
          :model-value="menuValue(filter.key)"
          :items="menuItems(filter.key)"
          value-key="value"
          label-key="label"
          multiple
          :search-input="false"
          :aria-label="filter.label"
          class="min-w-36"
          :ui="{
            base: [
              'h-10 text-sm rounded-lg',
              selected(filter.key).length
                ? 'ring-1 ring-primary bg-orange-50/70 dark:bg-primary/10'
                : 'ring-1 ring-gray-200 bg-white dark:ring-gray-700 dark:bg-gray-900'
            ].join(' '),
            content: 'min-w-60'
          }"
          @update:model-value="(value: string[]) => onSelect(filter.key, value)"
        >
          <template #default>
            <span class="truncate">
              <span class="text-muted">{{ filter.label }}</span>
              <span class="ml-1 font-semibold" :class="selected(filter.key).length ? 'text-primary' : 'text-highlighted'">{{ triggerValue(filter.key) }}</span>
            </span>
          </template>
          <template #item-trailing="{ item }">
            <span v-if="item.value !== ALL && item.count != null" class="text-xs text-muted">{{ item.count }}</span>
          </template>
        </USelectMenu>

        <span class="ml-auto inline-flex items-center gap-2">
          <UButton v-if="activeCount" color="primary" variant="link" icon="i-heroicons-x-mark" :label="t.clear" @click="emit('clear')" />
          <span v-if="resultsCount" class="whitespace-nowrap text-sm text-muted" aria-live="polite"><b class="text-highlighted">{{ total }}</b> {{ total === 1 ? t.result : t.results }}</span>
          <span v-else class="whitespace-nowrap text-sm text-muted" aria-live="polite"><b class="text-highlighted">{{ total }}</b> {{ t.of }} {{ overall }}</span>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { ContenedorFacetKey, ContenedorFacets, ContenedorFilters } from '~/types/cargaconsolidada/contenedor'

const props = defineProps<{
  title: string
  search: string
  filters: ContenedorFilters
  facets: ContenedorFacets | null
  total: number
  overall: number
  english: boolean
  /** Etiqueta de cada estado (PENDIENTE → WAITING en Almacén). */
  statusLabels?: Record<string, string>
  /** Estados que no aplican a esta vista (p. ej. COMPLETADO en abiertos). */
  hiddenStatuses?: string[]
  hideBackButton?: boolean
  /** Filtros a mostrar y en qué orden (por defecto: año, país, empresa y estado). */
  keys?: ContenedorFacetKey[]
  /** Filtros con opciones fijas, sin conteo (p. ej. `estado_finanzas`, organización), después de `keys`. */
  extraFilters?: { key: string; label: string; options: { value: string; label: string }[] }[]
  /** «N resultados» en vez de «N de M». */
  resultsCount?: boolean
}>()
const emit = defineEmits<{ search: [value: string]; change: [key: string, values: string[]]; clear: []; back: [] }>()

type BarKey = ContenedorFacetKey | string

/** Opción «Todos» dentro de cada desplegable: marcada cuando no hay selección. */
const ALL = '__all'
const searchText = ref(props.search)
let timer: ReturnType<typeof setTimeout> | null = null

watch(() => props.search, (value) => {
  if (value !== searchText.value) searchText.value = value
})

const t = computed(() => (props.english
  ? { search: 'Search cargo or company', filters: 'Filters', all: 'All', selected: 'selected', clear: 'Clear', of: 'of', result: 'result', results: 'results', year: 'Year', country: 'Country', company: 'Company', status: 'Status', month: 'Month' }
  : { search: 'Buscar por carga o empresa', filters: 'Filtros', all: 'Todos', selected: 'seleccionados', clear: 'Limpiar', of: 'de', result: 'resultado', results: 'resultados', year: 'Año', country: 'País', company: 'Empresa', status: 'Estado', month: 'Mes' }))

const visibleFilters = computed(() => {
  const labels: Record<ContenedorFacetKey, string> = {
    mes: t.value.month,
    anio: t.value.year,
    id_pais: t.value.country,
    empresa: t.value.company,
    estado_china: t.value.status
  }
  const keys = props.keys ?? ['anio', 'id_pais', 'empresa', 'estado_china']
  return [
    ...keys.map((key): { key: BarKey; label: string } => ({ key, label: labels[key] })),
    ...(props.extraFilters || []).map((filter) => ({ key: filter.key, label: filter.label }))
  ]
})

function selected(key: BarKey): string[] {
  const value = (props.filters as Record<string, unknown>)[key]
  if (Array.isArray(value)) return value.map(String)
  return typeof value === 'string' && value && value !== 'todos' ? [value] : []
}

const activeCount = computed(() => visibleFilters.value.reduce((sum, filter) => sum + selected(filter.key).length, 0))

/** Año y empresa tal cual; país y estado en formato título (ENERO → Enero), como la maqueta. */
function optionLabel(key: BarKey, label: string): string {
  if (key === 'estado_china' || key === 'estado_finanzas') {
    const text = props.statusLabels?.[label] || label
    return text.charAt(0) + text.slice(1).toLowerCase()
  }
  if (key === 'id_pais' || key === 'mes') return label.charAt(0).toUpperCase() + label.slice(1).toLowerCase()
  return label
}

function facetOptions(key: BarKey): { value: string; label: string; count?: number }[] {
  const extra = props.extraFilters?.find((filter) => filter.key === key)
  if (extra) return extra.options
  return props.facets?.[key as ContenedorFacetKey] || []
}

function menuItems(key: BarKey) {
  const hidden = key === 'estado_china' ? props.hiddenStatuses || [] : []
  const options = facetOptions(key)
    .filter((option) => !hidden.includes(option.value))
    .map((option) => ({ value: option.value, label: optionLabel(key, option.label), count: option.count }))
  return [{ value: ALL, label: t.value.all, count: 0 }, ...options]
}

function menuValue(key: BarKey): string[] {
  const values = selected(key)
  return values.length ? values : [ALL]
}

/** Marcar «Todos» limpia el filtro; marcar otra opción quita «Todos». */
function onSelect(key: BarKey, value: string[]) {
  const hadAll = !selected(key).length
  if (!hadAll && value.includes(ALL)) return emit('change', key, [])
  emit('change', key, value.filter((item) => item !== ALL))
}

function triggerValue(key: BarKey): string {
  const values = selected(key)
  if (!values.length) return t.value.all
  if (values.length > 1) return `${values.length} ${t.value.selected}`
  const option = facetOptions(key).find((item) => item.value === values[0])
  return optionLabel(key, option?.label || values[0])
}

function onSearch(value: string | number) {
  searchText.value = String(value)
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => emit('search', searchText.value.trim()), 300)
}

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>
