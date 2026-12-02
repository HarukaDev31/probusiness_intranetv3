<template>

  <!-- `pill`: chip compacto «WhatsApp Curso · Desconectado ⟳» (CFG-26-0063). -->
  <div v-if="pill && currentRole !== ROLES.CONTENEDOR_ALMACEN" class="inline-flex flex-wrap items-center justify-end gap-2" data-testid="whatsapp-pill">
    <span
      v-for="item in instances"
      :key="item.key"
      class="inline-flex h-9 items-center gap-2 rounded-full border border-gray-200 bg-white pl-3 pr-1.5 text-sm shadow-sm dark:border-gray-700 dark:bg-gray-800"
    >
      <UIcon name="i-heroicons-device-phone-mobile" class="h-4 w-4 text-gray-700 dark:text-gray-200" />
      <span class="font-medium text-gray-900 dark:text-white">{{ item.label || `WhatsApp ${item.key}` }}</span>
      <span v-if="loadingStates[item.instanceName]" class="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-500 dark:bg-gray-700">
        <UIcon name="i-heroicons-arrow-path" class="h-3.5 w-3.5 animate-spin" />Verificando
      </span>
      <span
        v-else
        class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold"
        :class="getStatusBadge(item.instanceName) === 'Conectado' ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-orange-50 text-primary dark:bg-primary/15'"
      >
        {{ getStatusBadge(item.instanceName) }}
        <button
          v-if="getStatusBadge(item.instanceName) === 'Desconectado'"
          type="button"
          class="inline-flex items-center"
          aria-label="Reconectar WhatsApp"
          @click="redirectToManager"
        >
          <UIcon name="i-heroicons-arrow-path" class="h-4 w-4" />
        </button>
      </span>
    </span>
  </div>
  <div v-else-if="currentRole !== ROLES.CONTENEDOR_ALMACEN" :class=""fullWidth ? 'w-full' : 'space-y-3 w-full grid grid-cols-2 lg:grid-cols-7 gap-2 h-auto min-h-0'">
    <div
      v-for="item in instances"
      :key="item.key"
      class="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 min-h-0 min-w-0 m-0"
    >
        <div class="flex items-center gap-3 min-w-0">
        <UIcon 
          name="i-heroicons-device-phone-mobile" 
          class="w-5 h-5 text-gray-500"
        />
        <div>
          <p class="md:text-sm text-xs font-medium text-gray-900 dark:text-white truncate">
            {{ item.key }}
          </p>
          
        </div>
      </div>
      
      <div class="flex items-center gap-2">
        <div
          v-if="loadingStates[item.instanceName]"
          class="flex items-center gap-2 text-xs text-gray-500"
        >
          <UIcon name="i-heroicons-arrow-path" class="w-4 h-4 animate-spin" />
          <span>Verificando...</span>
        </div>
        <UBadge
          v-else
          :color="getStatusColor(item.instanceName) as any"
          variant="soft"
          size="sm"
        >
          {{ getStatusBadge(item.instanceName) }}
          <!- if state is not open, show a button to resync -->
          <UButton
            v-if="getStatusBadge(item.instanceName) === 'Desconectado'"
            icon="i-heroicons-arrow-path-rounded-square"
            size="xs"
            color="primary"
            variant="ghost"
            @click="redirectToManager"
          />
        </UBadge>
      </div>
    </div>
    
    <div v-if="instances.length === 0" class="text-center py-8 text-gray-500">
      <UIcon name="i-heroicons-inbox" class="w-12 h-12 mx-auto mb-2" />
      <p class="text-sm">No hay instancias para verificar</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useUserRole } from '~/composables/auth/useUserRole'
import { ROLES } from '~/constants/roles'

const { currentRole } = useUserRole()

interface InstanceItem {
  instanceName: string
  key: string
  /** Texto del chip en modo `pill` (por defecto «WhatsApp {key}»). */
  label?: string
}

interface InstanceStatus {
  instanceName: string
  state: string
}

interface InstanceResponse {
  instance: InstanceStatus
}

interface Props {
  instances: InstanceItem[]
  autoRefresh?: boolean
  refreshInterval?: number
  compact?: boolean
  fullWidth?: boolean
  /** Chip redondeado y compacto (cabecera del Curso). */
  pill?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  autoRefresh: false,
  refreshInterval: 30000, // 30 segundos por defecto
  compact: false,
  fullWidth: false,
  pill: false
})

const config = useRuntimeConfig()
const whatsappApiUrl = config.public.whatsappApiUrl
const whatsappApiKey = config.public.whatsappApiKey

const instanceStates = ref<Record<string, InstanceStatus | null>>({})
const loadingStates = ref<Record<string, boolean>>({})
const errorStates = ref<Record<string, string | null>>({})

// Computed para modo compacto
const firstInstance = computed(() => props.instances[0])
const isConnected = computed(() => {
  if (!firstInstance.value) return false
  const status = instanceStates.value[firstInstance.value.instanceName]
  return status?.state === 'open'
})
const isLoading = computed(() => {
  if (!firstInstance.value) return false
  return loadingStates.value[firstInstance.value.instanceName] === true
})
const redirectToManager = () => {
  if (whatsappApiUrl) {
    window.open(`${whatsappApiUrl}/manager`, '_blank')
  }
}
const fetchInstanceStatus = async (instanceName: string) => {
  if (!whatsappApiUrl) {
    if (process.dev) {
      console.error('whatsappApiUrl no está configurado')
    }
    errorStates.value[instanceName] = 'URL no configurada'
    return
  }

  loadingStates.value[instanceName] = true
  errorStates.value[instanceName] = null

  try {
    const url = `${whatsappApiUrl}/instance/connectionState/${instanceName}`
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    }
    
    // Agregar API key al header si está configurado
    if (whatsappApiKey) {
      headers['apikey'] = String(whatsappApiKey)
    }
    
    const response = await $fetch<InstanceResponse>(url, {
      method: 'GET',
      headers
    })

    if (response && response.instance) {
      instanceStates.value[instanceName] = response.instance
      errorStates.value[instanceName] = null
    } else {
      errorStates.value[instanceName] = 'Respuesta inválida'
      instanceStates.value[instanceName] = null
    }
  } catch (error: any) {
    console.error(`Error al verificar instancia ${instanceName}:`, error)
    errorStates.value[instanceName] = (error?.message as string) || 'Error al conectar'
    instanceStates.value[instanceName] = null
  } finally {
    loadingStates.value[instanceName] = false
  }
}

const fetchAllInstances = async () => {
  if (!props.instances || props.instances.length === 0) return

  // Inicializar estados
  props.instances.forEach(item => {
    if (!instanceStates.value[item.instanceName]) {
      instanceStates.value[item.instanceName] = null
      loadingStates.value[item.instanceName] = false
      errorStates.value[item.instanceName] = null
    }
  })

  // Hacer fetch de todas las instancias en paralelo
  await Promise.all(
    props.instances.map(item => fetchInstanceStatus(item.instanceName))
  )
}

const getStatusText = (instanceName: string): string => {
  if (loadingStates.value[instanceName]) {
    return 'Verificando estado...'
  }
  
  if (errorStates.value[instanceName]) {
    return errorStates.value[instanceName] || 'Error desconocido'
  }
  
  const status = instanceStates.value[instanceName]
  if (!status) {
    return 'Estado desconocido'
  }
  
  return `Estado: ${status.state}`
}

const getStatusBadge = (instanceName: string): string => {
  if (errorStates.value[instanceName]) {
    return 'Error'
  }
  
  const status = instanceStates.value[instanceName]
  if (!status) {
    return 'Desconocido'
  }
  
  return status.state === 'open' ? 'Conectado' : 'Desconectado'
}

const getStatusColor = (instanceName: string): string => {
  if (errorStates.value[instanceName]) {
    return 'error'
  }
  
  const status = instanceStates.value[instanceName]
  if (!status) {
    return 'neutral'
  }
  
  return status.state === 'open' ? 'success' : 'warning'
}

let refreshIntervalId: number | null = null

onMounted(() => {
  fetchAllInstances()
  
  if (props.autoRefresh) {
    refreshIntervalId = window.setInterval(() => {
      fetchAllInstances()
    }, props.refreshInterval)
  }
})

watch(() => props.instances, () => {
  fetchAllInstances()
}, { deep: true })

onUnmounted(() => {
  if (refreshIntervalId) {
    clearInterval(refreshIntervalId)
  }
})
</script>

