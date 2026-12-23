<template>
  <div v-if="isOperativa">
    <HomeOperativa :cards="statsOperativa" :loading="loadingOperativa" :variant="varianteOperativa" :spanish="isEncargadoChina" :message="isEncargadoChina ? chinaPending.summary.value : ''" />
    <CubicajePendientePanel class="mx-4 mt-4" />
    <ChinaHomePending v-if="isEncargadoChina" :pending="chinaPending" />
  </div>
  <section v-else-if="isAdministracion" class="content-header px-4 xl:px-4 sm:px-2 pb-6">
    <div class="mb-5">
      <h1 class="text-2xl font-semibold text-gray-900 dark:text-white">Pendientes de hoy</h1>
      <p class="mt-1 text-sm text-muted">Lo que Administración debe revisar o mover ahora.</p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-6">
      <button
        v-for="card in adminActionCards"
        :key="card.id"
        type="button"
        class="text-left rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 hover:border-primary-400 transition"
        @click="navigateTo(card.to)"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-sm text-muted">{{ card.label }}</p>
            <p class="mt-1 text-3xl font-semibold tabular-nums text-gray-900 dark:text-white">{{ card.count }}</p>
            <p class="mt-2 text-xs text-muted">{{ card.hint }}</p>
          </div>
          <UIcon :name="card.icon" class="w-8 h-8 text-primary-500 shrink-0" />
        </div>
      </button>
    </div>

    <CubicajePendientePanel class="mb-6" />

    <div class="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
      <h2 class="text-sm font-semibold text-gray-900 dark:text-white mb-3">Desglose de verificación</h2>
      <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2">
        <button
          v-for="row in adminVerificationRows"
          :key="row.id"
          type="button"
          class="rounded-lg px-3 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700/60 transition"
          @click="navigateTo(row.to)"
        >
          <p class="text-xs text-muted">{{ row.label }}</p>
          <p class="text-lg font-semibold tabular-nums" :class="row.count > 0 ? 'text-orange-600 dark:text-orange-400' : 'text-gray-900 dark:text-white'">
            {{ row.count }}
          </p>
        </button>
      </div>
    </div>
  </section>
  <section v-else class="content-header px-4 xl:px-4 sm:px-2" style="min-height: 93vh;">
    <!-- Hero Section -->
    <div ref="heroRef" class="hero-section relative h-100 bg-cover bg-center bg-no-repeat mb-4 rounded-xl overflow-hidden opacity-0 translate-y-4 transition-all duration-700"
         :class="{ 'opacity-100 translate-y-0': heroVisible }"
         style="background-image: url('https://cdn.probusiness.pe/assets/img/backgrounds/inicioview.png');">
      <div class="absolute inset-0 bg-gradient-to-r from-black/40 to-black/10"></div>
      <div class="container relative flex items-center mx-4 h-full">
        <div class="text-white lg:text-5xl sm:text-4xl text-4xl xl:py-5 main-text font-normal z-10">
          <span class="inline-block animate-fade-in-up" style="animation-delay:100ms">¡Hola,</span><br>
          <span class="inline-block animate-fade-in-up" style="animation-delay:250ms">bienvenido!</span>
        </div>
      </div>
      <div class="absolute bottom-4 right-4 flex gap-2 opacity-70">
        <button class="h-2 w-2 rounded-full bg-white/60 hover:bg-white transition"></button>
        <button class="h-2 w-2 rounded-full bg-white/30 hover:bg-white transition"></button>
        <button class="h-2 w-2 rounded-full bg-white/30 hover:bg-white transition"></button>
      </div>
    </div>

    <!-- Stats Section -->
      <div class="container w-full max-w-full flex align-middle justify-center mb-4 pt-4">
      <div class="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 h-full min-h-50 max-w-7xl auto-rows-fr">
          <div v-for="stat in stats" :key="stat.id" :data-stat-id="stat.id"
             class="group col-span-1 h-full px-1 transition-all duration-700"
             :class="stat.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'">
           <div class="card stat-card bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 relative overflow-hidden flex flex-col justify-center h-full min-h-[8rem] sm:min-h-[10rem]">
            <div class="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-orange-500/5 via-transparent to-orange-500/10 pointer-events-none" />
            <div class="card-body flex justify-between items-center px-4 h-full">
              <div class="icon-container px-2 relative">
                <UIcon :name="stat.icon" class="w-12 h-12 sm:w-16 sm:h-16 text-orange-500 transition-transform duration-500 group-hover:scale-110" aria-hidden="true" />
                <span class="sr-only">{{ stat.label }}</span>
              </div>
              <div class="text-container text-center">
                <div class="counter text-4xl md:text-6xl xl:text-7xl font-bold text-gray-800 dark:text-white tabular-nums">
                  {{ formatNumber(stat.current || 0) }}<span v-if="stat.suffix">{{ stat.suffix }}</span>
                </div>
                <p class="text-muted dark:text-gray-400 text-center text-sm tracking-wide font-medium">{{ stat.label }}</p>
              </div>
            </div>
            <div class="absolute bottom-0 left-0 h-1 bg-orange-500/60 group-hover:w-full w-0 transition-all duration-700" />
          </div>
        </div>
      </div>
    </div>
    <CubicajePendientePanel class="mt-4" />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { esOrganizacionSocio, esRolSocio, ROLES } from '~/constants/roles'
import { useHomeStats } from '~/composables/cargaconsolidada/home-stats'
import { useUserRole } from '~/composables/auth/useUserRole'
import ChinaHomePending from '~/components/china-caja/ChinaHomePending.vue'
import CubicajePendientePanel from '~/components/cargaconsolidada/cubicaje/CubicajePendientePanel.vue'
import { useChinaPending } from '~/composables/china-caja/useChinaPending'
import { useEncargadoChina } from '~/composables/china-caja/useEncargadoChina'
import { useVerificationCounts } from '~/composables/verificacion/useVerificationCounts'

definePageMeta({ middleware: 'auth' })

const { fetchCurrentUser, currentRole, userData, isContenedorAlmacen, hasRole } = useUserRole()
const { isEncargadoChina } = useEncargadoChina()
const chinaPending = useChinaPending()
const { stats: homeStats, loading: loadingOperativa, loadStats } = useHomeStats()
const { counts: verificationCounts, refresh: refreshVerificationCounts } = useVerificationCounts()
if (import.meta.client) {
  fetchCurrentUser()
}

const orgId = computed(() => Number(userData.value?.organizacion?.id || userData.value?.raw?.organizacion?.id || 0))
const isSocioHome = computed(() => esRolSocio(currentRole.value) || esOrganizacionSocio(orgId.value))
const isOperativa = computed(() => isContenedorAlmacen.value || isSocioHome.value)
const isAdministracion = computed(() => hasRole(ROLES.ADMINISTRACION))
const varianteOperativa = computed(() => isContenedorAlmacen.value ? 'almacen' : 'socio')
const statsOperativa = computed(() => homeStats.value?.cards || [])

const adminActionCards = computed(() => [
  {
    id: 'verificacion',
    label: 'Verificación pendiente',
    count: verificationCounts.value.verificacion_total,
    hint: 'Pagos por validar en consolidado, cursos y más',
    icon: 'i-heroicons-clipboard-document-check',
    to: '/verificacion'
  },
  {
    id: 'approvals',
    label: 'Por aprobar / reembolsos',
    count: verificationCounts.value.supplier_approvals,
    hint: 'Pago a proveedor listo para decisión',
    icon: 'i-heroicons-hand-thumb-up',
    to: '/pago-proveedor/aprobacion-pagos'
  },
  {
    id: 'executions',
    label: 'Pagos en dólares',
    count: verificationCounts.value.supplier_executions,
    hint: 'Ejecuciones pendientes de registrar',
    icon: 'i-heroicons-banknotes',
    to: '/pago-proveedor/pagos-dolares'
  },
  {
    id: 'viaticos',
    label: 'Viáticos y reintegros',
    count: verificationCounts.value.viaticos,
    hint: 'Solicitudes pendientes de revisión',
    icon: 'i-heroicons-receipt-percent',
    to: '/viaticos/pendientes'
  }
])

const adminVerificationRows = computed(() => [
  { id: 'consolidado', label: 'Consolidado', count: verificationCounts.value.consolidado, to: '/verificacion?tab=consolidado' },
  { id: 'cursos', label: 'Cursos', count: verificationCounts.value.cursos, to: '/verificacion?tab=cursos' },
  { id: 'delivery', label: 'Delivery', count: verificationCounts.value.delivery, to: '/verificacion?tab=delivery' },
  { id: 'permisos', label: 'Permisos', count: verificationCounts.value.permisos, to: '/verificacion?tab=permisos' },
  { id: 'boletin', label: 'Boletín químico', count: verificationCounts.value.boletin_quimico, to: '/verificacion?tab=boletin-quimico' },
  { id: 'supplier', label: 'Pago a proveedor', count: verificationCounts.value.supplier_payment, to: '/verificacion?tab=supplier-payment' }
])

interface StatDef { id: string; value: number; label: string; suffix?: string; icon: string; color: string; delay?: number; current?: number; visible?: boolean }

const prefersReducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Sustituimos clases Font Awesome por nombres de UIcon (heroicons) sin tocar nuxt.config.
// Mapeo elegido usando iconos existentes:
// - dollars -> presentation-chart-line
// - clients -> building-office (si luego añades users/user-group puedes cambiarlos)
// - cbm -> archive-box
// - containers -> inbox
const stats = ref<StatDef[]>([
  { id: 'dollars', value: 15000000, label: 'Dólares en importaciones', suffix: '', icon: 'solar:dollar-linear', color: '#f97316', delay: 0, current: 0, visible: false },
  { id: 'clients', value: 5000, label: 'Clientes satisfechos', suffix: '', icon: 'flowbite:users-group-solid', color: '#f97316', delay: 120, current: 0, visible: false },
  { id: 'cbm', value: 1100, label: 'CBM vendidos', suffix: '', icon: 'fluent:box-32-filled', color: '#f97316', delay: 240, current: 0, visible: false },
  { id: 'containers', value: 10000, label: 'Contenedores importados', suffix: '', icon: 'mingcute:ship-line', color: '#f97316', delay: 360, current: 0, visible: false }
])

const formatNumber = (n: number) => {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(0) + 'M'
  if (n >= 1_000) return (n / 1_000).toFixed(0) + 'K'
  return n.toString()
}

// Hero animation visibility
const heroRef = ref<HTMLElement | null>(null)
const heroVisible = ref(false)
onMounted(async () => {
  if (isOperativa.value) {
    if (isEncargadoChina.value) chinaPending.load()
    await loadStats()
    return
  }
  if (isAdministracion.value) {
    await refreshVerificationCounts()
    return
  }
  if (!heroRef.value) return
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) heroVisible.value = true })
  }, { threshold: 0.2 })
  obs.observe(heroRef.value)
  // Stats observer
  const statEls = document.querySelectorAll('[data-stat-id]')
  const statObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return
      const id = entry.target.getAttribute('data-stat-id')
      const st = stats.value.find(s => s.id === id)
      if (st && !st.visible) {
        st.visible = true
        const animate = () => {
          if (prefersReducedMotion) { st.current = st.value; return }
          const duration = 1400
          const start = performance.now()
          const from = 0
            const to = st.value
          const step = (t: number) => {
            const progress = Math.min(1, (t - start) / duration)
            const eased = 1 - Math.pow(1 - progress, 3)
            st.current = Math.round(from + (to - from) * eased)
            if (progress < 1) requestAnimationFrame(step)
          }
          requestAnimationFrame(step)
        }
        setTimeout(animate, st.delay || 0)
      }
    })
  }, { threshold: 0.4 })
  statEls.forEach(el => statObs.observe(el))
})

</script>

<style scoped>
.hero-section {
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}

.main-text {
  font-weight: 400;
  z-index: 3;
}

  .stat-card {
  transition: transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
}

.animate-fade-in-up { 
  animation: fadeInUp 0.9s cubic-bezier(0.22,0.61,0.36,1) both;
}

@keyframes fadeInUp {
  0% { opacity:0; transform: translate3d(0, 25px, 0) scale(.97); filter: blur(2px); }
  60% { opacity:.6; }
  100% { opacity:1; transform: translate3d(0,0,0) scale(1); filter: blur(0); }
}

.counter { font-variant-numeric: tabular-nums; }

.dark .stat-card:hover { box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3); }

.icon-container {
  display: flex;
  align-items: center;
  justify-content: center;
}

.text-container {
  flex: 1;
  text-align: center;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .main-text {
    font-size: 2rem;
  }
  
  .stat-card .card-body {
    flex-direction: column;
    gap: 0.5rem;
  }
  
  .icon-container {
    order: -1;
  }
}

@media (max-width: 640px) {
  .main-text {
    font-size: 1.75rem;
  }
}

/* Mobile-specific tweaks to make hero and stats more compact */
  @media (max-width: 640px) {
  .content-header {
    height: auto !important;
    padding-bottom: 1.5rem;
  }
  .hero-section {
    height: 40vh !important;
    background-position: center top;
  }
  .stat-card {
    min-height: 120px;
  }
  .stat-card .card-body {
    padding-left: 1rem;
    padding-right: 1rem;
    padding-top: 1rem;
    padding-bottom: 1rem;
  }
  .counter {
    font-size: 1.5rem !important;
  }
  .icon-container :where(svg, .ui-icon) {
    width: 3rem !important;
    height: 3rem !important;
  }
}
</style> 