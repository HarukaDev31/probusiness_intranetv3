<template>
  <UPopover :content="{ align: 'start' }">
    <button
      type="button"
      class="inline-flex h-11 items-center gap-1.5 rounded-xl border px-3.5 text-sm transition-colors"
      :class="selected.length
        ? 'border-primary bg-primary/10 text-primary'
        : 'border-default bg-default text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800'"
      :aria-label="`${label}: ${valueText}`"
    >
      <span>{{ label }}</span>
      <span class="font-semibold" :class="selected.length ? 'text-primary' : 'text-gray-900 dark:text-white'">{{ valueText }}</span>
      <UIcon name="i-heroicons-chevron-down" class="h-4 w-4 opacity-70" />
    </button>
    <template #content>
      <div class="flex max-h-80 min-w-52 flex-col gap-0.5 overflow-y-auto p-2" role="group" :aria-label="label">
        <label class="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800">
          <UCheckbox :model-value="!selected.length" @update:model-value="() => emit('change', [])" />
          {{ allLabel }}
        </label>
        <label
          v-for="option in options"
          :key="option.value"
          class="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          <UCheckbox :model-value="selected.includes(option.value)" @update:model-value="(checked) => toggle(option.value, !!checked)" />
          {{ option.label }}
        </label>
      </div>
    </template>
  </UPopover>
</template>

<script setup lang="ts">
import { computed } from 'vue'

/** CFG-26-0063: filtro de la barra del Curso con casillas (varios valores), como el prototipo. */
const props = defineProps<{
  label: string
  allLabel: string
  options: Array<{ label: string; value: string }>
  selected: string[]
}>()
const emit = defineEmits<{ change: [values: string[]] }>()

const valueText = computed(() => {
  if (!props.selected.length) return props.allLabel
  if (props.selected.length === 1) return props.options.find((option) => option.value === props.selected[0])?.label ?? props.selected[0]
  return `${props.selected.length} seleccionados`
})

function toggle(value: string, checked: boolean) {
  const next = checked ? [...new Set([...props.selected, value])] : props.selected.filter((item) => item !== value)
  emit('change', next)
}
</script>
