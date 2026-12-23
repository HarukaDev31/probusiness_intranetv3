import { computed, ref } from 'vue'
import { CubicajeService } from '~/services/cargaconsolidada/cubicajeService'
import { useUserRole } from '~/composables/auth/useUserRole'
import { ID_JEFEVENTAS, ROLES } from '~/constants/roles'
import type { CubicajeOpcion, CubicajePendiente } from '~/types/cargaconsolidada/cubicaje'

const ROLES_CUBICAJE = [ROLES.COTIZADOR, ROLES.COORDINACION, ROLES.ADMINISTRACION, ROLES.ADMIN, ROLES.RRHH]

export function useCubicajePendiente() {
  const { currentRole, currentId } = useUserRole()
  const rows = ref<CubicajePendiente[]>([])
  const opciones = ref<CubicajeOpcion[]>([])
  const loading = ref(false)
  const error = ref('')

  const puedeDefinir = computed(() =>
    Number(currentId.value) === ID_JEFEVENTAS || ROLES_CUBICAJE.includes(currentRole.value as typeof ROLES_CUBICAJE[number])
  )

  async function load() {
    if (!puedeDefinir.value) {
      rows.value = []
      return
    }
    loading.value = true
    error.value = ''
    try {
      const response = await CubicajeService.pendientes()
      rows.value = response.data || []
      opciones.value = response.opciones || []
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'No se pudieron cargar los cubicajes pendientes.'
      rows.value = []
    } finally {
      loading.value = false
    }
  }

  async function definir(id: number, tipoContenedor: string) {
    const response = await CubicajeService.definir(id, tipoContenedor)
    if (!response.success) {
      throw new Error(response.message || 'No se pudo guardar el cubicaje.')
    }
    rows.value = rows.value.filter((row) => row.id !== id)
    return response.data
  }

  return { rows, opciones, loading, error, puedeDefinir, load, definir }
}
