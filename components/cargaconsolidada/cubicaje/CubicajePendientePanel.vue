<template>
  <section v-if="puedeDefinir && (loading || error || rows.length)" class="mb-4 rounded-xl border border-orange-200 bg-orange-50/70 dark:border-orange-900 dark:bg-orange-950/30">
    <div class="flex items-center justify-between gap-3 border-b border-orange-200 px-4 py-3 dark:border-orange-900">
      <div class="flex items-center gap-2">
        <span class="text-base font-semibold text-gray-900 dark:text-white">Pendientes</span>
        <span class="text-sm text-gray-500">{{ rows.length }}</span>
      </div>
      <span class="text-xs text-gray-500">Contenedores a una semana del cierre</span>
    </div>
    <div v-if="loading" class="space-y-2 p-4">
      <USkeleton v-for="n in 2" :key="n" class="h-12" />
    </div>
    <p v-else-if="error" class="px-4 py-3 text-sm text-red-600">{{ error }}</p>
    <div v-else>
      <div
        v-for="row in rows"
        :key="row.id"
        class="flex flex-wrap items-center justify-between gap-3 border-b border-orange-100 px-4 py-3 last:border-b-0 dark:border-orange-900/60"
      >
        <div class="min-w-0">
          <p class="font-medium text-gray-900 dark:text-white">Consolidado #{{ row.carga }} · Definir cubicaje</p>
          <p class="text-sm text-gray-600 dark:text-gray-300">{{ detalle(row) }}</p>
        </div>
        <UButton label="Definir cubicaje" color="primary" size="sm" @click="abrir(row)" />
      </div>
    </div>
    <DefinirCubicajeModal
      :open="!!seleccionado"
      :pendiente="seleccionado"
      :opciones="opciones"
      @close="seleccionado = null"
      @save="guardar"
    />
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useCubicajePendiente } from '~/composables/cargaconsolidada/useCubicajePendiente'
import { useSpinner } from '~/composables/commons/useSpinner'
import { useModal } from '~/composables/commons/useModal'
import DefinirCubicajeModal from '~/components/cargaconsolidada/cubicaje/DefinirCubicajeModal.vue'
import type { CubicajePendiente } from '~/types/cargaconsolidada/cubicaje'

const { rows, opciones, loading, error, puedeDefinir, load, definir } = useCubicajePendiente()
const { withSpinner } = useSpinner()
const { showSuccess, showError } = useModal()
const seleccionado = ref<CubicajePendiente | null>(null)

function detalle(row: CubicajePendiente) {
  const cierre = row.dias_para_cierre < 0
    ? 'el cierre ya pasó'
    : row.dias_para_cierre === 0
      ? 'cierra hoy'
      : `faltan ${row.dias_para_cierre} días para el cierre`
  return `${cierre} · ${row.cbm_confirmado.toFixed(2)} CBM confirmados · máximo actual ${row.cubicaje_maximo} CBM`
}

function abrir(row: CubicajePendiente) {
  seleccionado.value = row
}

async function guardar(tipo: string) {
  const pendiente = seleccionado.value
  if (!pendiente) return
  try {
    await withSpinner(async () => {
      await definir(pendiente.id, tipo)
    }, 'Guardando cubicaje…')
    seleccionado.value = null
    showSuccess('Cubicaje definido', `El consolidado #${pendiente.carga} quedó con el tamaño ${tipo}.`)
  } catch (e: unknown) {
    showError('No se pudo guardar', e instanceof Error ? e.message : 'Inténtalo de nuevo.')
  }
}

onMounted(() => {
  load()
})
</script>
