<template>
  <SupplierPaymentWindow :open="open" :title="kind === 'cuota2' ? 'Cuota 2' : 'Pago 2 al proveedor'" subtitle="Indica si cambió el valor de carga." @close="emit('close')">
    <div class="flex gap-2">
      <UButton size="sm" :color="changed ? 'neutral' : 'primary'" :variant="changed ? 'outline' : 'solid'" @click="changed = false">No</UButton>
      <UButton size="sm" :color="changed ? 'primary' : 'neutral'" :variant="changed ? 'solid' : 'outline'" @click="changed = true">Sí, cambió</UButton>
    </div>
    <p class="text-sm text-muted">¿Cambió el valor de carga?</p>

    <div v-if="!changed" class="space-y-2 rounded-lg bg-elevated/60 p-3 text-sm">
      <p class="font-semibold text-highlighted">Valor de carga · solicitud inicial</p>
      <p>{{ moneyLabel(contexto?.valor_actual) }} · {{ contexto?.reparto }}</p>
      <template v-if="kind === 'pago2'">
        <p>Pago 1 · {{ contexto?.pct1 }} % · ya pagado <strong>{{ moneyLabel(contexto?.pago1) }}</strong> <span class="text-muted">≈ ${{ money(contexto?.pago1_usd || 0) }}</span></p>
        <p>Pago 2 · {{ contexto?.pct2 }} % · se realizará <strong>{{ moneyLabel(contexto?.pago2) }}</strong> <span class="text-muted">≈ ${{ money(contexto?.pago2_usd || 0) }}</span></p>
        <p class="text-xs text-muted">El pago 2 vuelve a Ejecución de pago: Operaciones China lo registrará.</p>
      </template>
      <template v-else>
        <p>Cuota 1 · {{ contexto?.pct1 }} % · ya pagada <strong>{{ moneyLabel(contexto?.cuota1) }}</strong> <span class="text-muted">≈ ${{ money(contexto?.cuota1_usd || 0) }}</span></p>
        <p>Cuota 2 · {{ contexto?.pct2 }} % · se realizará <strong>{{ moneyLabel(contexto?.cuota2) }}</strong> <span class="text-muted">≈ ${{ money(contexto?.cuota2_usd || 0) }}</span></p>
      </template>
    </div>

    <div v-else class="space-y-3">
      <UFormField label="Valor de carga actual">
        <UInput :model-value="moneyLabel(contexto?.valor_actual)" disabled />
      </UFormField>
      <UFormField label="Valor de carga (actualizado)" required>
        <UInput v-model.number="valor" type="number" min="0" step="0.01" :ui="{ base: 'ps-8' }">
          <template #leading><span class="text-sm text-muted">{{ moneda === 'RMB' ? '¥' : '$' }}</span></template>
        </UInput>
        <p v-if="preview?.valor_usd" class="mt-1 text-xs text-muted">≈ ${{ money(preview.valor_usd) }}</p>
        <p v-if="preview?.below_paid" class="mt-1 text-xs font-semibold text-error">{{ preview.message }}</p>
      </UFormField>
      <div v-if="preview?.below_paid" class="rounded-lg border border-error/30 bg-error/5 p-3 text-sm">
        <p class="font-semibold text-error">No se puede guardar</p>
        <p class="text-xs text-muted">Es menor a lo ya pagado.</p>
      </div>
      <UFormField v-if="moneda === 'RMB'" label="Tipo de cambio de hoy (1 USD = ? RMB)" required :help="kind === 'cuota2' ? 'Estima la cuota 2; se confirma el día del cobro.' : 'Se aplica a todo el pago 2.'">
        <UInput v-model.number="tc" type="number" min="0" step="0.0001" />
      </UFormField>
      <UFormField label="Nueva proforma" required>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" @change="onFile">
      </UFormField>
      <UFormField label="Motivo" required>
        <USelect v-model="motivo" :items="motivos" value-key="value" label-key="label" placeholder="Selecciona" />
      </UFormField>
      <UFormField v-if="motivo === 'otros'" label="Escribe el motivo" required>
        <UTextarea v-model="motivoTexto" :maxlength="150" />
        <p class="text-xs text-muted">{{ motivoTexto.length }}/150</p>
      </UFormField>
      <p v-if="preview?.needs_rate" class="text-sm text-muted">{{ preview.message }}</p>
      <CargoChangeDetailTable v-else-if="preview?.ok && preview.filas?.length" :filas="preview.filas" />
      <div v-if="preview?.ok" class="rounded-lg border border-default p-3 text-sm">
        <p class="font-semibold text-highlighted">{{ resultadoTitulo }}</p>
        <p class="text-2xl font-bold text-highlighted">${{ money(preview.monto || 0) }}</p>
        <p class="text-xs text-muted">Carga {{ signed(preview.diff_carga) }} · Bancaria {{ signed(preview.diff_bancaria) }} · Administrativa {{ signed(preview.diff_admin) }}</p>
        <p v-if="preview.tipo === 'reembolso'" class="mt-1 text-xs text-muted">El importe exacto se calcula cuando Operaciones China registre el pago 2 con el tipo de cambio real. Luego lo aprueba Administración.</p>
      </div>
      <p v-else-if="preview?.message && !preview.below_paid" class="text-sm text-error">{{ preview.message }}</p>
    </div>

    <template #footer>
      <UButton color="neutral" variant="soft" @click="emit('close')">Cancelar</UButton>
      <UButton color="primary" :loading="saving" :disabled="changed && !puedeGuardar" @click="confirmar">{{ changed ? 'Confirmar cambio' : 'Confirmar' }}</UButton>
    </template>
  </SupplierPaymentWindow>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import SupplierPaymentWindow from '~/components/pago-proveedor/SupplierPaymentWindow.vue'
import CargoChangeDetailTable from '~/components/pago-proveedor/CargoChangeDetailTable.vue'
import { useSupplierPaymentProgress } from '~/composables/pago-proveedor/useSupplierPaymentProgress'
import { useModal } from '~/composables/commons/useModal'
import { useSpinner } from '~/composables/commons/useSpinner'
import type { SupplierPaymentCargoPreview } from '~/types/pago-proveedor'

const props = defineProps<{
  open: boolean
  solicitudId: number
  proveedorId: number
  kind: 'pago2' | 'cuota2'
  moneda: string
}>()
const emit = defineEmits<{ close: []; saved: []; unchanged: [] }>()

const api = useSupplierPaymentProgress()
const { showError } = useModal()
const { withSpinner } = useSpinner()
const changed = ref(false)
const valor = ref<number | null>(null)
const tc = ref<number | null>(null)
const motivo = ref('')
const motivoTexto = ref('')
const file = ref<File | null>(null)
const preview = ref<SupplierPaymentCargoPreview | null>(null)
const saving = ref(false)
const motivos = [
  { label: 'Agregó pro'+'ductos o unidades', value: 'agrego' },
  { label: 'Eliminó pro'+'ductos o unidades', value: 'elimino' },
  { label: 'El proveedor cambió el precio', value: 'precio' },
  { label: 'Otros', value: 'otros' }
]
const contexto = computed(() => preview.value?.contexto)
const puedeGuardar = computed(() => !!preview.value?.ok && !!file.value && !!motivo.value && (motivo.value !== 'otros' || motivoTexto.value.trim().length > 0))
const resultadoTitulo = computed(() => {
  if (preview.value?.tipo === 'cobrar') return 'El cliente debe depositar'
  if (preview.value?.tipo === 'reembolso') return 'Reembolso aproximado'
  if (preview.value?.tipo === 'no_se_realizara') return props.kind === 'cuota2' ? 'La cuota 2 no se realizará' : 'Pago 2 no se realizará · reembolso'
  return 'Nuevo total de la cuota 2'
})

watch(() => props.open, async (open) => {
  if (!open) return
  changed.value = false
  valor.value = null
  tc.value = null
  motivo.value = ''
  motivoTexto.value = ''
  file.value = null
  preview.value = null
  await cargar()
})
watch([valor, tc, changed], () => { if (props.open && changed.value) cargar() })

async function cargar() {
  try {
    const res = await api.previewCargoChange(props.solicitudId, props.proveedorId, {
      kind: props.kind,
      valor_nuevo: changed.value && valor.value ? valor.value : undefined,
      tipo_cambio: tc.value || undefined
    })
    preview.value = res.data
  } catch (error: any) {
    preview.value = { ok: false, message: error?.data?.message || error?.message || 'No se pudo calcular.' }
  }
}

function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  file.value = input.files?.[0] || null
}

async function confirmar() {
  if (!changed.value) {
    emit('unchanged')
    return
  }
  if (!file.value || !valor.value) return
  const form = new FormData()
  form.append('kind', props.kind)
  form.append('valor_nuevo', String(valor.value))
  if (tc.value) form.append('tipo_cambio', String(tc.value))
  form.append('motivo', motivo.value)
  if (motivoTexto.value) form.append('motivo_texto', motivoTexto.value)
  form.append('proforma', file.value)
  saving.value = true
  try {
    await withSpinner(() => api.saveCargoChange(props.solicitudId, props.proveedorId, form), 'Guardando…')
    emit('saved')
  } catch (error: any) {
    showError('Cambio de valor de carga', error?.data?.message || error?.message || 'No se pudo guardar.')
  } finally {
    saving.value = false
  }
}

function money(value: number) {
  return Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function moneyLabel(value?: number | null) {
  if (value == null) return '—'
  return `${props.moneda === 'RMB' ? '¥' : '$'}${money(value)}`
}
function signed(value?: number) {
  const n = Number(value || 0)
  return `${n > 0 ? '+' : ''}$${money(n)}`
}
</script>
