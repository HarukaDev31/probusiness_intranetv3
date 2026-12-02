<template>
  <!-- CFG-26-0064: cabecera codificada de Carga Consolidada (Abiertos y Completados), como el prototipo. -->
  <div class="flex w-full flex-wrap items-start justify-between gap-4" data-testid="consolidado-cabecera">
    <div class="flex min-w-0 flex-col gap-1">
      <h1 class="m-0 flex items-center gap-3 text-2xl font-semibold leading-tight text-[#17233a] md:text-3xl dark:text-white">
        <svg class="h-7 w-7 shrink-0 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 15l2 5h14l2-5" /><path d="M5 15V9h14v6" /><path d="M9 9V5h6v4" /><path d="M12 5V3" /></svg>
        {{ title }}
      </h1>
      <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-gray-500 dark:text-gray-400" data-testid="consolidado-codificacion">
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
    <div class="flex flex-wrap items-center gap-3">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ title: string }>()
</script>
