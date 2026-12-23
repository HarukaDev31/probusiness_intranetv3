<template>
  <UModal :open="open" class="max-w-md" @update:open="(value: boolean) => !value && emit('close')">
    <template #header>
      <div>
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Definir cubicaje</h3>
        <p class="text-sm text-gray-500 dark:text-gray-400">
          Consolidado #{{ pendiente?.carga }} · elige el tamaño final del contenedor
        </p>
      </div>
    </template>
    <template #body>
      <div class="flex flex-col gap-3">
        <p class="text-sm text-gray-600 dark:text-gray-300">
          Hoy el portal mide el llenado contra {{ pendiente?.cubicaje_maximo ?? 67 }} CBM.
          Al guardar, ese máximo pasa a ser el del contenedor elegido.
        </p>
        <UFormField label="Tamaño del contenedor">
          <USelect
            v-model="tipo"
            :items="opciones"
            placeholder="Seleccionar…"
            class="w-full"
          />
        </UFormField>
        <p v-if="pendiente" class="text-xs text-gray-500">
          CBM confirmado: {{ pendiente.cbm_confirmado.toFixed(2) }}
        </p>
      </div>
    </template>
    <template #footer>
      <div class="flex justify-end gap-2 w-full">
        <UButton label="Cancelar" color="neutral" variant="outline" @click="emit('close')" />
        <UButton label="Guardar" color="primary" :disabled="!tipo" @click="guardar" />
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import type { CubicajeOpcion, CubicajePendiente } from '~/types/cargaconsolidada/cubicaje'

const props = defineProps<{
  open: boolean
  pendiente: CubicajePendiente | null
  opciones: CubicajeOpcion[]
}>()

const emit = defineEmits<{
  close: []
  save: [tipo: string]
}>()

const tipo = ref<string | undefined>(undefined)

watch(() => props.open, (open) => {
  if (open) tipo.value = props.pendiente?.tipo_contenedor || undefined
})

function guardar() {
  if (!tipo.value) return
  emit('save', tipo.value)
}
</script>
