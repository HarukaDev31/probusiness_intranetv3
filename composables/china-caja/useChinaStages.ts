import { computed, ref, type Ref } from 'vue'
import { useRoute } from '#imports'
import type { TableColumn } from '@nuxt/ui'
import { useChinaAction } from '~/composables/china-caja/useChinaAction'
import { useEncargadoChina } from '~/composables/china-caja/useEncargadoChina'
import { useModal } from '~/composables/commons/useModal'
import { ChinaCajaService } from '~/services/chinaCajaService'
import type { ChinaContainer, ChinaContainerOptions, ChinaContainerValues } from '~/types/china-caja'

/** Columna N del Encargado China: número global de la fila (considera la página). */
export function chinaNumeroColumn(page: Ref<number>, perPage: Ref<number>): TableColumn<any> {
  return {
    id: 'nro',
    header: 'N',
    cell: ({ row }) => (page.value - 1) * perPage.value + row.index + 1,
  }
}

/** Columna y panel «Etapas» de Carga consolidada (solo Encargado China). */
export function useChinaStages() {
  const { isEncargadoChina } = useEncargadoChina()
  const { run } = useChinaAction('Etapas')
  const { showError } = useModal()
  const route = useRoute()
  const rows = ref<ChinaContainer[]>([])
  const options = ref<ChinaContainerOptions>({ lines: [], shippers: [], container_types: [] })
  const selectedId = ref<number | null>(null)
  const openStage = ref<number | null>(null)
  const selected = computed(() => rows.value.find((row) => row.id === selectedId.value) || null)

  async function fetchRows() {
    const response = await ChinaCajaService.containers('stages')
    rows.value = response.data
    options.value = response.options
  }

  async function loadStages() {
    if (!isEncargadoChina.value) return
    if (!(await run(fetchRows, '', 'Cargando etapas…'))) return
    const id = Number(route.query.etapas || 0)
    if (id) open(id, Number(route.query.etapa || 0) || null)
  }

  function open(id: number, stage: number | null = null) {
    const row = rows.value.find((item) => item.id === id)
    // Consolidados anteriores al #20-2026 no muestran ni abren etapas.
    if (!row || row.stages_visible === false) return
    selectedId.value = id
    openStage.value = stage ?? row.progress.current ?? 1
  }

  /** Guarda sin pantalla de carga: el dato se actualiza en segundo plano y solo avisa si falla. */
  async function save(id: number, values: ChinaContainerValues): Promise<boolean> {
    try {
      // Se reemplaza solo la fila guardada (más rápido que volver a pedir toda la lista).
      const updated = await ChinaCajaService.updateContainer(id, values)
      rows.value = rows.value.map((row) => (row.id === updated.id ? updated : row))
      return true
    } catch (error: unknown) {
      showError('Etapas', error instanceof Error ? error.message : 'No se pudo guardar.')
      await fetchRows().catch(() => undefined)
      return false
    }
  }

  function containerOf(id: number) {
    return rows.value.find((row) => row.id === id) ?? null
  }

  return { isEncargadoChina, selected, selectedId, openStage, options, loadStages, open, save, containerOf }
}
