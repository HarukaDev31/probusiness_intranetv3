<template>
  <div v-if="filas.length" class="overflow-x-auto rounded-lg border border-default">
    <table class="w-full text-sm">
      <thead>
        <tr class="bg-elevated/60 text-left text-xs text-muted">
          <th class="px-3 py-2 font-medium">Detalle</th>
          <th class="px-3 py-2 font-medium">Antes</th>
          <th class="px-3 py-2 font-medium">Ahora</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="fila in filas" :key="fila.label" class="border-t border-default" :class="fila.gris ? 'text-muted' : 'text-highlighted'">
          <td class="px-3 py-2">
            <p class="font-medium">{{ fila.label }}</p>
            <p v-if="fila.sub" class="text-xs text-muted">{{ fila.sub }}</p>
          </td>
          <td class="px-3 py-2">
            <p>{{ monto(fila.antes, fila.antes_pct, fila.rmb) }}</p>
            <p v-if="fila.rmb" class="text-xs" :class="fila.gris ? 'text-muted' : 'font-semibold'">÷ {{ fila.tc || '—' }} = ${{ money(fila.antes_usd) }}</p>
            <p v-else class="text-xs font-semibold">${{ money(fila.antes_usd) }}</p>
          </td>
          <td class="px-3 py-2">
            <p>{{ monto(fila.ahora, fila.ahora_pct, fila.rmb) }}</p>
            <p v-if="fila.rmb" class="text-xs" :class="fila.gris ? 'text-muted' : 'font-semibold'">÷ {{ fila.tc || '—' }} = ${{ money(fila.ahora_usd) }}</p>
            <p v-else class="text-xs font-semibold">${{ money(fila.ahora_usd) }}</p>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import type { SupplierPaymentCargoFila } from '~/types/pago-proveedor'

defineProps<{
  filas: SupplierPaymentCargoFila[]
}>()

function money(value: number) {
  return Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function monto(value: number, pct: number | null | undefined, rmb: boolean) {
  const base = `${rmb ? '¥' : '$'}${money(value)}`
  return pct == null ? base : `${base} · ${pct} %`
}
</script>
