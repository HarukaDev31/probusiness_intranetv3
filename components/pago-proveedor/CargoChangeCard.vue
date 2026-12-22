<template>
  <div>
  <div v-if="cambios.length" class="mt-3 space-y-2">
    <div v-for="cambio in cambios" :key="cambio.id" class="rounded-lg border border-default p-3">
      <div v-if="cambio.aviso_pendiente" class="mb-2 rounded-md bg-warning/10 px-3 py-2 text-sm">
        <p class="font-semibold text-highlighted">Aviso al cliente pendiente: cambio de valor de carga</p>
        <UButton v-if="esVentas && !readonly" class="mt-2" size="xs" color="primary" @click="abrirMensaje(false)">Enviar por WhatsApp</UButton>
      </div>
      <div v-if="cambio.aviso_exacto_pendiente" class="mb-2 rounded-md bg-warning/10 px-3 py-2 text-sm">
        <p class="font-semibold text-highlighted">Aviso al cliente pendiente: devolución exacta por el cambio de valor de carga (${{ money(Math.abs(cambio.reembolso_exacto || 0)) }})</p>
        <UButton v-if="esVentas && !readonly" class="mt-2" size="xs" color="primary" @click="abrirMensaje(true)">Enviar por WhatsApp</UButton>
      </div>
      <button type="button" class="flex w-full items-center justify-between gap-2 text-left text-sm" @click="abierto = abierto === cambio.id ? null : cambio.id">
        <span class="font-semibold text-highlighted">{{ abierto === cambio.id ? '▾' : '▸' }} Cambio: valor de carga · {{ cambio.kind_label }}</span>
        <span class="text-xs text-muted">{{ fecha(cambio.fecha) }} · {{ cambio.usuario }}</span>
        <UBadge v-if="abierto !== cambio.id" color="neutral" variant="soft" :label="cambio.estado" />
      </button>
      <div v-if="abierto === cambio.id" class="mt-2 space-y-1 text-sm">
        <p>Valor de carga <span class="text-muted line-through">{{ simbolo(cambio) }}{{ money(cambio.valor_antes) }}</span> → <strong>{{ simbolo(cambio) }}{{ money(cambio.valor_nuevo) }}</strong>
          <span v-if="cambio.tipo_cambio" class="text-muted"> · T.C. {{ cambio.tipo_cambio }}{{ cambio.tipo_cambio_actualizado ? ' (actualizado)' : '' }}</span>
        </p>
        <p>Motivo: {{ cambio.motivo }}</p>
        <p>Proforma {{ cambio.proforma_anterior || '—' }} → {{ cambio.proforma_nueva || '—' }} <span v-if="cambio.proforma_subida" class="text-muted">({{ cambio.proforma_subida }})</span></p>
        <p>Resultado: {{ cambio.estado }} · ${{ money(cambio.monto) }}<template v-if="cambio.reembolso_exacto != null"> → exacto ${{ money(Math.abs(cambio.reembolso_exacto)) }}</template></p>
        <div class="flex flex-wrap gap-2 pt-1">
          <UButton size="xs" color="neutral" variant="outline" @click="detalle = cambio">Ver detalle</UButton>
          <UButton v-if="esVentas && cambio.aviso_enviado && !readonly" size="xs" color="primary" variant="soft" @click="abrirMensaje(false)">Reenviar al cliente</UButton>
        </div>
      </div>
    </div>
  </div>

    <SupplierPaymentWindow :open="!!mensaje" title="Mensaje al cliente" subtitle="Revisa el texto y la imagen antes de enviarlo." @close="mensaje = null">
      <template v-if="mensaje?.cuentas">
        <p class="text-xs text-muted">Se envía primero la imagen de las cuentas bancarias, después el texto y el detalle.</p>
        <img src="/images/pago-proveedor/cuentas-bancarias.jpg" alt="Cuentas bancarias" class="w-full rounded-lg border border-default">
      </template>
      <MensajeWhatsapp v-if="mensaje" :texto="mensaje.texto" />
      <img v-if="mensaje?.imagen_base64" :src="`data:image/png;base64,${mensaje.imagen_base64}`" alt="Detalle del cambio de valor de carga" class="w-full rounded-lg border border-default">
      <template #footer>
        <UButton v-if="mensaje?.imagen_base64" color="neutral" variant="outline" @click="descargar">Descargar imagen</UButton>
        <UButton color="neutral" variant="soft" @click="mensaje = null">Cerrar</UButton>
        <UButton color="success" :loading="saving" @click="enviar">Enviar por WhatsApp</UButton>
      </template>
    </SupplierPaymentWindow>

    <SupplierPaymentWindow :open="!!detalle" title="Detalle del cambio" subtitle="Solo lectura." @close="detalle = null">
      <p v-if="detalle" class="text-sm">Valor {{ simbolo(detalle) }}{{ money(detalle.valor_antes) }} → {{ simbolo(detalle) }}{{ money(detalle.valor_nuevo) }}. {{ detalle.motivo }}.</p>
      <CargoChangeDetailTable v-if="filasDetalle.length" class="mt-3" :filas="filasDetalle" />
      <template #footer>
        <UButton color="neutral" variant="soft" @click="detalle = null">Cerrar</UButton>
      </template>
    </SupplierPaymentWindow>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import SupplierPaymentWindow from '~/components/pago-proveedor/SupplierPaymentWindow.vue'
import MensajeWhatsapp from '~/components/pago-proveedor/MensajeWhatsapp.vue'
import CargoChangeDetailTable from '~/components/pago-proveedor/CargoChangeDetailTable.vue'
import { useSupplierPaymentProgress } from '~/composables/pago-proveedor/useSupplierPaymentProgress'
import { useModal } from '~/composables/commons/useModal'
import type { SupplierPaymentCargoChange, SupplierPaymentCargoFila } from '~/types/pago-proveedor'

const props = defineProps<{
  solicitudId: number
  proveedorId: number
  cambios: SupplierPaymentCargoChange[]
  esVentas: boolean
  readonly?: boolean
}>()
const emit = defineEmits<{ saved: [] }>()
const api = useSupplierPaymentProgress()
const { showError, showSuccess } = useModal()
const abierto = ref<number | null>(null)
const detalle = ref<SupplierPaymentCargoChange | null>(null)
const mensaje = ref<{ texto: string; imagen_base64: string | null; imagen_nombre: string | null; cuentas: boolean } | null>(null)
const exacto = ref(false)
const saving = ref(false)
const cambios = computed(() => props.cambios || [])
const filasDetalle = computed<SupplierPaymentCargoFila[]>(() => {
  const filas = detalle.value?.detalle?.filas
  if (!Array.isArray(filas)) return []
  return filas.filter(esFila)
})
function esFila(value: unknown): value is SupplierPaymentCargoFila {
  return !!value && typeof value === 'object' && 'label' in value && 'antes' in value && 'ahora' in value
}

async function abrirMensaje(esExacto: boolean) {
  exacto.value = esExacto
  try {
    const res = await api.cargoMessage(props.solicitudId, props.proveedorId, esExacto)
    mensaje.value = res.data
  } catch (error: any) {
    showError('Mensaje', error?.data?.message || error?.message || 'No se pudo armar el mensaje.')
  }
}

async function enviar() {
  saving.value = true
  try {
    await api.sendCargoMessage(props.solicitudId, props.proveedorId, exacto.value)
    mensaje.value = null
    showSuccess('WhatsApp', 'Aviso enviado al cliente desde el número de ventas.')
    emit('saved')
  } catch (error: any) {
    showError('WhatsApp', error?.data?.message || error?.message || 'No se pudo enviar el mensaje.')
  } finally {
    saving.value = false
  }
}

defineExpose({ abrirMensaje })

function descargar() {
  if (!mensaje.value?.imagen_base64) return
  const link = document.createElement('a')
  link.href = `data:image/png;base64,${mensaje.value.imagen_base64}`
  link.download = mensaje.value.imagen_nombre || 'Detalle_cambio_valor_carga.png'
  link.click()
}

function money(value: number) {
  return Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function simbolo(cambio: SupplierPaymentCargoChange) {
  return cambio.moneda === 'RMB' ? '¥' : '$'
}
function fecha(value?: string | null) {
  return value ? new Date(value).toLocaleDateString('es-PE') : ''
}
</script>
