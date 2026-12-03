<template>
  <!-- CFG-26-0065: toda la página hace scroll (como el prototipo) para que la tarjeta del calendario crezca con sus semanas. -->
  <div class="h-full min-h-0 overflow-auto" data-testid="calendar-pagina">
  <div class="mx-auto flex w-full max-w-[1500px] flex-col px-4 pb-10 pt-6 md:px-8">
    <!-- CFG-26-0065: cabecera codificada (Calendario Operativo) y barra de filtros como el prototipo, para todos los que acceden. -->
    <div class="flex flex-col gap-[18px]">
      <div class="flex flex-wrap items-start justify-between gap-4" data-testid="calendar-cabecera">
        <div class="flex min-w-0 flex-col gap-1">
          <h1 class="m-0 flex items-center gap-3 text-2xl font-semibold leading-tight text-[#17233a] md:text-3xl dark:text-white">
            <UIcon name="i-heroicons-calendar" class="h-7 w-7 shrink-0 text-primary" />Mi progreso
          </h1>
          <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-gray-500 dark:text-gray-400" data-testid="calendar-codificacion">
            <span class="text-base">Calendario Operativo</span>
            <span class="h-4 w-px bg-gray-300 dark:bg-gray-600" aria-hidden="true" />
            <span class="inline-flex flex-wrap items-center gap-x-2 text-xs">
              <UIcon name="i-heroicons-document" class="h-3.5 w-3.5" />
              <span class="font-mono font-semibold text-gray-700 dark:text-gray-200">PB-SGC-IMP-PRO-01-F12</span>
              <span class="text-gray-300 dark:text-gray-600">|</span>
              <span>Versión: 01</span>
              <span class="text-gray-300 dark:text-gray-600">|</span>
              <span>03/11/2026</span>
            </span>
          </div>
        </div>
        <CalendarHeaderActions
          :role-groups="myRoleGroups"
          :selected-role-group-id="currentRoleGroupId"
          :can-access-config="isCoordinacionOrDocumentacion && calendarPermissions.canAccessConfig"
          :can-create="isJefeImportaciones"
          :disabled="!hasLoadedInitially"
          @change-role-group="onRoleGroupChange"
          @open-progress="navigateTo(getCalendarRoute('/calendar/progreso'))"
          @open-config="navigateTo(getCalendarRoute('/calendar/config'))"
          @create="activityModal.open({ initialDate: toIsoDate(currentDate) })"
        />
      </div>

      <div class="flex flex-wrap items-center gap-2.5 rounded-[14px] border border-[#dde2ea] bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800" data-testid="calendar-barra-filtros">
        <span class="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#fff1e8] px-3.5 text-sm font-bold text-[#c2410c] dark:bg-primary/15">
          <UIcon name="i-heroicons-funnel" class="size-4" />Filtros
          <span v-if="filtrosActivos" class="inline-flex size-5 items-center justify-center rounded-full bg-[#c2410c] text-xs font-bold text-white">{{ filtrosActivos }}</span>
        </span>
        <CalendarFilters
          :responsables="responsablesForFilter"
          :contenedores="contenedores"
          :usa-consolidado="usaConsolidado"
          :can-filter-by-responsable="calendarPermissions.canFilterByResponsable"
          :current-user-id="currentUserId"
          :filters="filters"
          :get-responsable-color="getResponsableColor"
          :default-range="isJefeImportaciones ? null : monthRange(currentDate.year, currentDate.month)"
          :disabled="!hasLoadedInitially"
          @filter-change="onFilterChange"
        />
        <div class="ml-auto flex items-center gap-2.5">
          <template v-if="filtrosActivos">
            <span class="h-6 w-px bg-[#dde2ea] dark:bg-gray-600" aria-hidden="true" />
            <button
              type="button"
              class="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-semibold text-[#c2410c] hover:bg-[#fff1e8] disabled:opacity-50 dark:text-primary dark:hover:bg-primary/15"
              :disabled="!hasLoadedInitially || loading"
              data-testid="calendar-limpiar-filtros"
              @click="limpiarFiltros"
            >
              <UIcon name="i-heroicons-x-mark" class="size-4" />Limpiar
            </button>
          </template>
          <span class="whitespace-nowrap text-[13px] text-muted" aria-live="polite" data-testid="calendar-contador">
            <b class="text-highlighted">{{ visibleEvents.length }}</b> {{ visibleEvents.length === 1 ? 'actividad' : 'actividades' }}
          </span>
        </div>
      </div>
    </div>

    <div class="relative mt-3">
      <div v-if="error && !loading" class="text-center py-12">
        <p class="text-red-500">{{ error }}</p>
        <UButton label="Reintentar" class="mt-4" @click="loadEvents(true)" />
      </div>

      <div class="relative rounded-[14px] border border-[#dde2ea] bg-white px-3 pb-2.5 pt-4 md:px-4 dark:border-gray-700 dark:bg-gray-800" data-testid="calendar-tarjeta">
        <div v-if="loading" class="absolute inset-0 z-20 rounded-[14px] bg-white dark:bg-gray-900">
          <CalendarSkeleton />
        </div>
        <Transition name="slide-fade" mode="out-in">
          <div v-show="!loading" :key="months.map(m => m.key).join('|')">
            <CalendarMonthGrid
              v-for="(month, index) in months"
              :key="month.key"
              :class="index > 0 ? 'mt-8' : ''"
              :month="month"
              :show-nav="months.length === 1"
              :show-consolidado="usaConsolidado"
              :can-reorder="isJefeImportaciones"
              :dragging-event="draggingEvent"
              :drag-over-event-id="dragOverEventId"
              :reordering-date="reorderingDate"
              :get-event-colors="getEventColors"
              :get-responsable-color="getResponsableColor"
              @day-click="onDayClick"
              @event-click="onEventClick"
              @drag-start="onDragStart"
              @drag-enter="onDragEnter"
              @drop="onDrop"
              @drag-end="resetDrag"
              @prev="goMonth(-1)"
              @next="goMonth(1)"
            />
            <!-- Leyenda de responsables (el color de la actividad es el de su responsable) -->
            <div v-if="responsablesLeyenda.length" class="flex flex-wrap items-center gap-4 px-1 pb-0.5 pt-2.5 text-xs text-muted" data-testid="calendar-leyenda">
              <span>Responsables:</span>
              <span v-for="r in responsablesLeyenda" :key="r.id" class="inline-flex items-center gap-1.5">
                <span class="size-2.5 rounded-full" :style="{ background: getResponsableColor(r.id, r.nombre) }" />{{ r.id === currentUserId ? 'Yo' : r.nombre }}
              </span>
            </div>
          </div>
        </Transition>
      </div>
    </div>
  </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { CalendarDate, getLocalTimeZone, today } from '@internationalized/date'
import { useCalendarStore } from '~/composables/useCalendarStore'
import { useActivityModal } from '~/composables/calendar/useActivityModal'
import { useModal } from '~/composables/commons/useModal'
import type { CalendarEvent, IsoDate } from '~/types/calendar'
import { buildCalendarMonth } from '~/utils/calendar/monthLayout'
import type { CalendarDayCell, CalendarMonth } from '~/utils/calendar/monthLayout'
import { monthRange, monthsBetween, parseIsoDate, toIsoDate } from '~/utils/calendar/dates'
import CalendarFilters from '~/components/calendar/CalendarFilters.vue'
import type { CalendarFilterChange } from '~/components/calendar/CalendarFilters.vue'
import CalendarHeaderActions from '~/components/calendar/CalendarHeaderActions.vue'
import CalendarSkeleton from '~/components/calendar/CalendarSkeleton.vue'
import CalendarMonthGrid from '~/components/calendar/month/CalendarMonthGrid.vue'
import { RESPONSABLES_OCULTOS_FILTRO } from '~/constants/calendar'
import { getEventResponsables } from '~/utils/calendar/events'

const {
  visibleEvents,
  responsables,
  contenedores,
  loading,
  error,
  filters,
  calendarPermissions,
  isJefeImportaciones,
  isCoordinacionOrDocumentacion,
  usaConsolidado,
  currentUserId,
  currentRoleGroupId,
  myRoleGroups,
  getEvents,
  getEventColors,
  getResponsableColor,
  reorderEvents,
  setFilters,
  clearFilters,
  initialize,
  refresh,
  getCalendarRoute
} = useCalendarStore()

const { showError } = useModal()
const route = useRoute()
const router = useRouter()

const activityModal = useActivityModal(() => loadEvents(true))

const hasLoadedInitially = ref(false)

// ============================================
// MES VISIBLE
// ============================================

const queryNumber = (key: string): number | null => {
  const raw = route.query[key]
  const n = typeof raw === 'string' ? Number.parseInt(raw, 10) : Number.NaN
  return Number.isNaN(n) ? null : n
}

/** Mes de ?year=&month= o el día de hoy. */
const dateFromRoute = (): CalendarDate => {
  const year = queryNumber('year')
  const month = queryNumber('month')
  if (year && month && month >= 1 && month <= 12) return new CalendarDate(year, month, 1)
  return today(getLocalTimeZone())
}

const currentDate = shallowRef<CalendarDate>(dateFromRoute())
const todayIso = toIsoDate(today(getLocalTimeZone()))

/** Un mes, o dos si el filtro de fechas abarca exactamente dos meses consecutivos. */
const months = computed<CalendarMonth[]>(() => {
  const { year, month } = currentDate.value
  const list = [buildCalendarMonth(year, month, visibleEvents.value, todayIso)]
  const { start_date: start, end_date: end } = filters.value
  if (start && end && monthsBetween(start, end) === 1) {
    const next = new CalendarDate(year, month, 1).add({ months: 1 })
    list.push(buildCalendarMonth(next.year, next.month, visibleEvents.value, todayIso))
  }
  return list
})

const updateUrl = () => {
  router.replace({
    path: '/calendar',
    query: {
      ...route.query,
      year: String(currentDate.value.year),
      month: String(currentDate.value.month),
      view: 'month',
      ...(currentRoleGroupId.value != null ? { role_group_id: String(currentRoleGroupId.value) } : {})
    }
  })
}

/** Carga el rango del filtro de fechas o, si no hay, el mes visible. */
const loadEvents = async (force = false) => {
  const { start_date, end_date } = filters.value
  if (start_date && end_date) {
    await getEvents({}, force)
    return
  }
  const range = monthRange(currentDate.value.year, currentDate.value.month)
  await getEvents({ start_date: range.start, end_date: range.end }, force)
}

// ============================================
// FILTROS Y GRUPO
// ============================================

/** El jefe filtra por todo el equipo; un miembro solo puede elegirse a sí mismo. */
const esResponsableOculto = (r: { id: number; nombre?: string | null }) =>
  RESPONSABLES_OCULTOS_FILTRO.ids.includes(r.id)
  || RESPONSABLES_OCULTOS_FILTRO.nombres.includes(String(r.nombre ?? '').trim().toLowerCase())

const responsablesForFilter = computed(() =>
  isJefeImportaciones.value
    ? responsables.value.filter(r => !esResponsableOculto(r))
    : responsables.value.filter(r => r.id === currentUserId.value)
)

/** Filtros activos (para el contador de «Filtros»): consolidado, responsable elegido y fecha. */
const filtrosActivos = computed(() => {
  const f = filters.value
  let n = 0
  if (f.contenedor_ids?.length) n++
  if (f.responsable_ids?.length || (isJefeImportaciones.value && f.responsable_id != null)) n++
  if (f.start_date && f.end_date) {
    const mes = monthRange(currentDate.value.year, currentDate.value.month)
    // El rango del mes visible que se pone por defecto a los miembros no cuenta como filtro.
    if (f.start_date !== mes.start || f.end_date !== mes.end) n++
  }
  return n
})

/** Flechas del título: mes anterior / siguiente (si el rango era el mes visible, se mueve con él). */
const goMonth = async (delta: number) => {
  const previo = monthRange(currentDate.value.year, currentDate.value.month)
  currentDate.value = currentDate.value.add({ months: delta })
  const { start_date, end_date } = filters.value
  if (start_date && end_date) {
    if (start_date === previo.start && end_date === previo.end) {
      const mes = monthRange(currentDate.value.year, currentDate.value.month)
      setFilters({ start_date: mes.start, end_date: mes.end })
    } else {
      setFilters({ start_date: undefined, end_date: undefined })
    }
  }
  updateUrl()
  await loadEvents(true)
}

const onFilterChange = async (change: CalendarFilterChange) => {
  setFilters({
    responsable_id: change.responsable_id,
    responsable_ids: change.responsable_ids,
    contenedor_ids: change.contenedor_ids,
    start_date: change.start_date,
    end_date: change.end_date
  })
  const start = parseIsoDate(change.start_date)
  if (start && change.end_date) {
    currentDate.value = new CalendarDate(start.year, start.month, 1)
    updateUrl()
  }
  await loadEvents(true)
}

const onRoleGroupChange = async (roleGroupId: number) => {
  await router.push({ path: route.path, query: { ...route.query, role_group_id: String(roleGroupId) } })
  await refresh({ reloadEvents: false })
  // El jefe ve a todo el equipo del grupo nuevo
  if (isJefeImportaciones.value) clearFilters()
  applyMemberDefaults()
  await loadEvents(true)
}

/** «× Limpiar» de la barra: vuelve a los filtros por defecto (el jefe ve todo; un miembro, lo suyo del mes visible). */
const limpiarFiltros = async () => {
  clearFilters()
  applyMemberDefaults()
  updateUrl()
  await loadEvents(true)
}

/** Responsables que aparecen en la leyenda: los que tienen actividades visibles (si no hay, los del filtro). */
const responsablesLeyenda = computed(() => {
  const vistos = new Map<number, { id: number; nombre: string }>()
  for (const e of visibleEvents.value) {
    for (const r of getEventResponsables(e)) {
      if (!vistos.has(r.id) && !esResponsableOculto(r)) vistos.set(r.id, { id: r.id, nombre: r.nombre })
    }
  }
  return vistos.size ? [...vistos.values()] : responsablesForFilter.value
})

/** Un miembro ve por defecto solo sus actividades del mes visible. */
const applyMemberDefaults = () => {
  if (isJefeImportaciones.value) return
  const { responsable_id, responsable_ids, start_date, end_date } = filters.value
  if (responsable_id == null && !responsable_ids?.length && currentUserId.value) {
    setFilters({ responsable_id: currentUserId.value })
  }
  if (!start_date || !end_date) {
    const range = monthRange(currentDate.value.year, currentDate.value.month)
    setFilters({ start_date: range.start, end_date: range.end })
  }
}

// ============================================
// CLICS EN LA GRILLA
// ============================================

const progressRoute = (eventId?: number) => {
  const base = getCalendarRoute('/calendar/progreso')
  return eventId == null ? base : `${base}${base.includes('?') ? '&' : '?'}event_id=${eventId}`
}

/** Quien no puede editar va a la tabla de progreso. */
const onDayClick = (cell: CalendarDayCell) => {
  if (cell.isWeekend) return
  if (!calendarPermissions.value.canEditActivity) {
    navigateTo(progressRoute())
    return
  }
  activityModal.open({ initialDate: cell.dateStr })
}

const onEventClick = (event: CalendarEvent) => {
  if (!calendarPermissions.value.canEditActivity) {
    navigateTo(progressRoute(event.id))
    return
  }
  activityModal.open({ event })
}

// ============================================
// ORDEN MANUAL (DRAG & DROP, SOLO JEFE)
// ============================================

const draggingEvent = shallowRef<CalendarEvent | null>(null)
const dragOverEventId = ref<number | null>(null)
const reorderingDate = ref<IsoDate | null>(null)

const resetDrag = () => {
  draggingEvent.value = null
  dragOverEventId.value = null
}

const onDragStart = (event: CalendarEvent) => {
  if (isJefeImportaciones.value) draggingEvent.value = event
}

const onDragEnter = (event: CalendarEvent) => {
  if (!draggingEvent.value) return
  dragOverEventId.value = draggingEvent.value.id === event.id ? null : event.id
}

/** Mueve el evento arrastrado a la posición del evento destino y guarda el orden. */
const onDrop = async (target: CalendarEvent) => {
  const source = draggingEvent.value
  resetDrag()
  if (!isJefeImportaciones.value || !source || source.id === target.id) return
  const ids = visibleEvents.value.map(e => e.id)
  const from = ids.indexOf(source.id)
  const to = ids.indexOf(target.id)
  if (from === -1 || to === -1) return
  ids.splice(from, 1)
  ids.splice(to, 0, source.id)
  reorderingDate.value = target.start_date
  const ok = await reorderEvents(ids)
  reorderingDate.value = null
  if (!ok) showError('Error', 'No se pudo guardar el nuevo orden.')
}

// ============================================
// CICLO DE VIDA
// ============================================

onMounted(async () => {
  await initialize()
  // Si la URL pide otro grupo que el cargado, recargar con ese grupo
  const requestedGroup = queryNumber('role_group_id')
  if (requestedGroup != null && requestedGroup !== currentRoleGroupId.value) await refresh({ reloadEvents: false })
  applyMemberDefaults()
  await loadEvents()
  hasLoadedInitially.value = true
  updateUrl()
})

// Navegación atrás/adelante entre meses por URL
watch(() => [route.query.year, route.query.month], () => {
  if (!hasLoadedInitially.value) return
  const next = dateFromRoute()
  if (next.year === currentDate.value.year && next.month === currentDate.value.month) return
  currentDate.value = next
  loadEvents()
})

definePageMeta({
  middleware: ['auth']
})
</script>

<style scoped>
.slide-fade-enter-active {
  transition: all 0.3s ease-out;
}

.slide-fade-leave-active {
  transition: all 0.2s ease-in;
}

.slide-fade-enter-from {
  transform: translateX(30px);
  opacity: 0;
}

.slide-fade-leave-to {
  transform: translateX(-30px);
  opacity: 0;
}
</style>
