<template>
  <section class="home-op px-4 xl:px-6">
    <section class="home-op__hero">
      <img
        class="home-op__hero-img"
        src="https://cdn.probusiness.pe/assets/img/backgrounds/inicioview.png"
        alt=""
      >
      <div class="home-op__hero-shade" />
      <h1 class="home-op__hello">
        <span>{{ copy.hello }}<br>{{ copy.welcome }}<span v-if="message" class="home-op__message">{{ message }}</span></span>
      </h1>
    </section>

    <div class="home-op__grid">
      <template v-if="loading">
        <div
          v-for="n in cardCount"
          :key="n"
          class="home-op__card"
          :style="{ '--home-op-delay': `${(n - 1) * 70}ms` }"
        >
          <USkeleton class="h-11 w-11 rounded-lg" />
          <div class="flex-1 space-y-2">
            <USkeleton class="h-3 w-28" />
            <USkeleton class="h-8 w-20" />
          </div>
        </div>
      </template>

      <article
        v-for="(card, index) in visibleCards"
        v-else
        :key="card.key"
        class="home-op__card"
        :class="{ 'home-op__card--breakdown': showBreakdown(card) }"
        :style="{ '--home-op-delay': `${index * 70}ms` }"
      >
        <div class="home-op__icon" aria-hidden="true">
          <UIcon :name="iconFor(card.key)" class="w-9 h-9" />
        </div>
        <div class="min-w-0">
          <p class="home-op__label">{{ labelFor(card.key) }}</p>
          <p class="home-op__value">{{ formatValue(card.key, card.value) }}</p>
        </div>

        <div
          v-if="showBreakdown(card)"
          class="home-op__breakdown"
        >
          <p class="home-op__breakdown-title">{{ labelFor(card.key) }}</p>
          <div
            v-for="row in card.by_country"
            :key="row.country"
            class="home-op__breakdown-row"
          >
            <span>{{ row.country }}</span>
            <strong>{{ formatBreakdown(card.key, row.value) }}</strong>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { HomeStatsCard, HomeStatsCardKey } from '~/types/cargaconsolidada/home-stats'

const props = defineProps<{
  /** Aviso bajo el saludo (pendientes del Encargado China). */
  message?: string
  /** El Encargado China usa los indicadores de almacén con textos en español. */
  spanish?: boolean
  cards: HomeStatsCard[]
  loading?: boolean
  variant: 'almacen' | 'socio'
}>()

const copy = computed(() => props.variant === 'almacen' && !props.spanish
  ? { hello: 'Hello,', welcome: 'welcome!' }
  : { hello: '¡Hola,', welcome: 'bienvenido!' }
)

const labels: Record<'almacen' | 'socio', Record<HomeStatsCardKey, string>> = {
  almacen: {
    cbm: 'Total CBM Loaded',
    customers: 'Total happy customers',
    codes: 'Total suppliers code',
    warehouse: 'CBM warehouse',
    containers: 'Total containers',
  },
  socio: {
    cbm: 'CBM despachados',
    customers: 'Clientes atendidos',
    codes: 'Proveedores coordinados',
    warehouse: 'CBM en warehouse',
    containers: 'Número de consolidado',
  },
}

const SPANISH_LABELS: Record<HomeStatsCardKey, string> = {
  ...labels.socio,
  containers: 'Cantidad de contenedores',
}

const icons: Record<HomeStatsCardKey, string> = {
  cbm: 'fluent:box-32-filled',
  customers: 'flowbite:users-group-solid',
  codes: 'heroicons:arrows-up-down',
  warehouse: 'heroicons:home',
  containers: 'mingcute:ship-line',
}

/** Orden de la maqueta del Encargado China. */
const SPANISH_ORDER: HomeStatsCardKey[] = ['containers', 'cbm', 'warehouse', 'customers', 'codes']

const visibleCards = computed(() => {
  if (props.spanish) {
    return [...props.cards].sort((a, b) => SPANISH_ORDER.indexOf(a.key) - SPANISH_ORDER.indexOf(b.key))
  }
  if (props.variant === 'almacen') {
    return props.cards.filter(card => card.key !== 'warehouse')
  }
  return props.cards
})
const cardCount = computed(() => props.variant === 'socio' || props.spanish ? 5 : 4)

function labelFor(key: HomeStatsCardKey) {
  if (props.spanish) return SPANISH_LABELS[key]
  return labels[props.variant][key]
}

function iconFor(key: HomeStatsCardKey) {
  return icons[key]
}

function showBreakdown(card: HomeStatsCard) {
  return props.variant === 'almacen' && card.by_country.length > 0
}

function formatValue(key: HomeStatsCardKey, value: number) {
  if (key === 'cbm' || key === 'warehouse') {
    return value.toLocaleString('en-US', { maximumFractionDigits: 1 })
  }
  return value.toLocaleString('en-US', { maximumFractionDigits: 0 })
}

function formatBreakdown(key: HomeStatsCardKey, value: number) {
  if (key === 'cbm' || key === 'warehouse') {
    return value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 3 })
  }
  return value.toLocaleString('en-US', { maximumFractionDigits: 0 })
}
</script>

<style scoped>
.home-op {
  padding-bottom: 2.5rem;
}

.home-op__hero {
  position: relative;
  height: 300px;
  border-radius: 14px;
  overflow: hidden;
  background: #12213d;
}

.home-op__hero-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.home-op__hero-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(18, 33, 61, 0.55) 0%, rgba(18, 33, 61, 0.18) 100%);
}

.home-op__hello {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 2rem;
  margin: 0;
  font-weight: 500;
  font-size: 2.5rem;
  line-height: 1.1;
  letter-spacing: -1px;
  color: #fff;
}

.home-op__message {
  display: block;
  margin-top: 14px;
  font-size: 17px;
  font-weight: 400;
  line-height: 1.4;
  opacity: 0.92;
}

.home-op__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(236px, 1fr));
  gap: 18px;
  margin: -46px 0 0;
  padding: 0 12px;
  position: relative;
  z-index: 5;
}

.home-op__card {
  position: relative;
  background: #fff;
  border: 1px solid rgba(23, 35, 58, 0.06);
  border-radius: 12px;
  box-shadow: 0 6px 20px rgba(23, 35, 58, 0.1);
  padding: 22px 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 108px;
  overflow: hidden;
  animation: home-op-rise 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  animation-delay: var(--home-op-delay, 0ms);
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease, border-color 0.28s ease;
}

.home-op__card:hover {
  transform: translateY(-6px);
  border-color: rgba(242, 101, 34, 0.28);
  box-shadow: 0 16px 34px rgba(23, 35, 58, 0.12);
}

.dark .home-op__card {
  background: #1f2937;
  border-color: rgba(255, 255, 255, 0.06);
}

.dark .home-op__card:hover {
  border-color: rgba(242, 101, 34, 0.4);
  box-shadow: 0 16px 34px rgba(0, 0, 0, 0.38);
}

.home-op__icon {
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  color: #f26522;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.home-op__card:hover .home-op__icon {
  transform: scale(1.08);
}

.home-op__label {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  color: #8494b0;
}

.home-op__value {
  margin: 4px 0 0;
  font-size: 2rem;
  font-weight: 700;
  line-height: 1;
  color: #17233a;
}

.dark .home-op__value {
  color: #fff;
}

.home-op__card--breakdown {
  overflow: visible;
}

.home-op__card--breakdown:hover {
  z-index: 15;
}

/* Desglose por país: crece hacia abajo y con scroll si hay muchos países (antes se cortaba en el alto de la tarjeta). */
.home-op__breakdown {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  min-height: 100%;
  max-height: 300px;
  overflow-y: auto;
  box-shadow: 0 16px 34px rgba(23, 35, 58, 0.18);
  border-radius: 12px;
  background: #fff;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: 20;
  opacity: 0;
  visibility: hidden;
  transform: translateY(10px);
  pointer-events: none;
  transition: opacity 0.22s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.22s ease;
}

.home-op__card:hover .home-op__breakdown {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
  pointer-events: auto;
}

.home-op__breakdown-title {
  margin: 0 0 4px;
  font-size: 11px;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  color: #8494b0;
}

.home-op__breakdown-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12.5px;
  color: #3d4d66;
}

.home-op__breakdown-row strong {
  color: #17233a;
  font-weight: 700;
}

.dark .home-op__breakdown {
  background: #1f2937;
}

.dark .home-op__breakdown-title {
  color: #93a3c0;
}

.dark .home-op__breakdown-row {
  color: #d5deee;
}

.dark .home-op__breakdown-row strong {
  color: #fff;
}

@keyframes home-op-rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-op__card,
  .home-op__icon,
  .home-op__breakdown {
    animation: none;
    transition: none;
  }

  .home-op__card:hover,
  .home-op__card:hover .home-op__icon {
    transform: none;
  }
}

@media (max-width: 640px) {
  .home-op__hero {
    height: 40vh;
  }

  .home-op__hello {
    font-size: 1.75rem;
    padding: 0 1.25rem;
  }

  .home-op__grid {
    margin-top: -28px;
    padding: 0;
  }
}
</style>
