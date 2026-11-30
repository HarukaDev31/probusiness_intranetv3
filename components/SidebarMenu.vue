<template>
  <!-- Sidebar -->
  <div
    class="fixed inset-y-0 left-0 z-50 bg-white dark:bg-gray-800 shadow-lg transform transition-transform duration-300 ease-in-out flex flex-col"
    :class="[visible ? 'translate-x-0' : '-translate-x-full', collapsed ? 'w-20' : 'w-70']">
    <!-- Top: centered logo -->
    <div class="py-3 px-3 flex items-center gap-3" :class="[collapsed ? 'justify-center' : 'justify-start']">
      <NuxtLink to="/" class="flex items-center gap-3" no-prefetch>
        <img src="https://cdn.probusiness.pe/assets/img/logos/probusiness.png" 
          :alt="collapsed ? 'Logo Probusiness' : ''"
          width="40" height="40" class="w-10 h-auto" />
        <h1 v-if="!collapsed" class="text-2xl font-bold text-gray-900 dark:text-white">probusiness</h1>
      </NuxtLink>
    </div>

    <nav class="px-2 overflow-y-auto flex-1">
      <!-- Floating midpoint control: always show collapse chevron on desktop -->
      <div class="absolute right-[-12px] top-1/2 transform -translate-y-1/2 z-50 hidden lg:block">
        <button type="button"
          class="p-1 rounded-md text-gray-500 bg-white dark:bg-gray-800 shadow hover:bg-gray-100 dark:hover:bg-gray-700"
          @click="toggleCollapsed" 
          :aria-label="collapsed ? uiLabels.expand : uiLabels.collapse"
          :title="collapsed ? uiLabels.expand : uiLabels.collapse">
          <UIcon :name="collapsed ? 'i-heroicons-chevron-right' : 'i-heroicons-chevron-left'" class="w-5 h-5" />
        </button>
      </div>
      <div class="space-y-2 pb-4">
        <template v-if="!menuCategories || menuCategories.length === 0">
          <div class="text-center py-6">
            <UIcon name="i-heroicons-arrow-path"
              class="animate-spin w-6 h-6 mx-auto mb-2 text-gray-500 dark:text-gray-400" />
            <p class="text-sm text-gray-500 dark:text-gray-400">{{ uiLabels.loading }}</p>
          </div>
        </template>

        <template v-else>
          <template v-for="category in menuCategories" :key="category.id">
            <div v-if="!collapsed"
              class="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              {{ displayMenuName(category.name) }}
            </div>

            <div class="space-y-1 px-1">
              <template v-for="item in category.modules" :key="item.id">
                <!-- Item padre con hijos: izquierda = navegación/opcional toggle, derecha = chevron que controla expand -->
                <div v-if="item.children && item.children.length" class="w-full">
                  <div class="flex items-center" :class="collapsed ? 'justify-center' : 'justify-between'">
                    <!-- Left: clickable area (navega si tiene route, sino actúa como toggle) -->
                    <button type="button" class="flex items-center gap-3 rounded-md text-sm focus:outline-none"
                      :class="[isParentActive(item) ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/10 font-medium' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700', collapsed ? 'w-full justify-center px-0 py-2' : 'flex-1 text-left px-3 py-2']"
                      @click="navigateOrToggle(item)"
                      :aria-label="collapsed ? displayMenuName(item.name, undefined, item.nameEn) : undefined">
                      <UIcon :name="item.icon || 'i-heroicons-archive-box'" class="w-5 h-5 text-gray-400" />
                      <span v-if="!collapsed" class="truncate">{{ displayMenuName(item.name, undefined, item.nameEn) }} </span>
                      <span
                        v-if="!collapsed && item.notificationCount"
                        class="ml-auto rounded-full bg-orange-500 px-1.5 text-[11px] font-bold text-white"
                      >{{ item.notificationCount }}</span>
                    </button>

                    <!-- Right: chevron toggle (oculto al colapsar para no descentrar el icono) -->
                    <button v-if="!collapsed" type="button"
                      class="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                      @click.stop="toggleParent(item.id)"
                      :aria-label="expanded[String(item.id)] ? `${uiLabels.collapse} ${displayMenuName(item.name, undefined, item.nameEn)}` : `${uiLabels.expand} ${displayMenuName(item.name, undefined, item.nameEn)}`"
                      :aria-expanded="expanded[String(item.id)]">
                      <UIcon name="i-heroicons-chevron-down" class="w-4 h-4 transform"
                        :class="expanded[String(item.id)] ? 'rotate-180' : ''" />
                    </button>
                  </div>

                  <transition name="fade" enter-active-class="transition-all duration-150"
                    leave-active-class="transition-all duration-150">
                    <div v-if="expanded[String(item.id)]" class="mt-1 space-y-1"
                      :class="[collapsed ? 'px-0' : 'pl-10']">
                      <template v-for="child in item.children" :key="child.id">
                        <!-- Child con sub-hijos -->
                        <div v-if="child.children && child.children.length">
                          <div class="flex items-center" :class="collapsed ? 'justify-center' : 'justify-between'">

                            <button type="button"
                              class="flex items-center gap-2 rounded-md text-sm focus:outline-none"
                              :class="[isParentActive(child) ? 'text-primary-600 dark:text-primary-400 font-medium' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700', collapsed ? 'w-full justify-center px-0' : 'flex-1 text-left px-2']"
                              @click="navigateOrToggle(child)"
                              :aria-label="collapsed ? displayMenuName(child.name, item.name, child.nameEn) : undefined">
                              <template v-if="child.icon">
                                <UIcon :name="child.icon" class="w-4 h-4 text-gray-400" />
                              </template>
                              <template v-else>
                                <span v-if="collapsed"
                                  class="w-6 h-6 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-900 text-xs text-gray-400 font-medium">
                                  {{ initialLetter(item.name, child.name) }}
                                </span>
                              </template>
                              <span v-if="!collapsed" class="truncate">{{ displayMenuName(child.name, item.name, child.nameEn) }}</span>
                            </button>

                            <button v-if="!collapsed" type="button"
                              class="ml-2 p-2 rounded-full text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                              @click.stop="toggleParent(child.id)"
                              :aria-label="expanded[String(child.id)] ? `${uiLabels.collapse} ${displayMenuName(child.name, item.name, child.nameEn)}` : `${uiLabels.expand} ${displayMenuName(child.name, item.name, child.nameEn)}`"
                              :aria-expanded="expanded[String(child.id)]">
                              <UIcon name="i-heroicons-chevron-down" class="w-3 h-3 transform"
                                :class="expanded[String(child.id)] ? 'rotate-180' : ''" />
                            </button>
                          </div>

                          <div v-if="expanded[String(child.id)]" class="pl-6 mt-1 space-y-1">
                            <template v-for="sub in child.children" :key="sub.id">
                              
                              <UButton variant="ghost" class="w-full text-sm gap-2 py-1 rounded-md"
                                :class="[isActiveRoute(sub.route) ? 'text-primary-600 dark:text-primary-400 font-medium' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700', collapsed ? 'justify-center px-0' : 'justify-start px-2']"
                              @mouseenter="onMenuHover(sub.route)"
                                @click="handleNavigation(sub.route)"
                                :aria-label="collapsed ? displayMenuName(sub.name, child.name, sub.nameEn) : undefined">
                                <template #default>
                                  <span v-if="sub.icon">
                                    <UIcon :name="sub.icon" class="w-4 h-4 text-gray-400 mr-2" />
                                  </span>
                                  <span v-else>
                                    <span v-if="collapsed"
                                      :class="['w-6 h-6 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700 text-xs text-gray-600 font-medium', collapsed ? '-ml-2 mr-0' : 'mr-2']">
                                      {{ initialLetter(child.name, sub.name) }}
                                    </span>
                                  </span>
                                  <span v-if="!collapsed">{{ displayMenuName(sub.name, child.name, sub.nameEn) }}</span>
                                </template>
                              </UButton>
                            </template>
                          </div>
                        </div>

                        <!-- Child simple -->
                        <div v-else>
                   
                          <UButton variant="ghost" class="w-full text-sm gap-2 py-2 px-2 rounded-md"
                            :class="[isActiveRoute(child.route) ? 'text-primary-600 dark:text-primary-400 font-medium' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700', collapsed ? 'justify-center px-2' : 'justify-start px-2']"
                            @mouseenter="onMenuHover(child.route)"
                            @click="handleNavigation(child.route)"
                            :aria-label="collapsed ? displayMenuName(child.name, item.name, child.nameEn) : undefined">
                            <template #default>
                              <span v-if="child.icon">
                                <UIcon :name="child.icon" class="w-4 h-4 text-gray-400 mr-2" />
                              </span>
                              <span v-else>
                                <span v-if="collapsed"
                                  :class="['w-6 h-6 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-900 text-xs text-gray-500 dark:text-gray-300 font-medium', collapsed ? '-ml-2 mr-0' : 'mr-2']">
                                  {{ initialLetter(item.name, child.name) }}
                                </span>
                              </span>
                              <span v-if="!collapsed" class="min-w-0 flex-1 text-left">{{ displayMenuName(child.name, item.name, child.nameEn) }}</span>
                              <span v-if="!collapsed && child.notificationCount" class="ml-auto rounded-full px-1.5 text-[11px] font-bold text-white" :class="child.route.includes('pagos-dolares') ? 'bg-blue-500' : 'bg-orange-500'">{{ child.notificationCount }}</span>
                            </template>
                          </UButton>
                        </div>
                      </template>
                    </div>
                  </transition>
                </div>

                <!-- Item simple (sin hijos) -->
                <div v-else>
                  <UButton variant="ghost"
                    class="w-full text-sm gap-3 py-2 rounded-md"
                    :class="[isActiveRoute(item.route) ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/10 font-medium' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700', collapsed ? 'justify-center px-0 gap-0' : 'justify-start px-3']"
                    :aria-label="collapsed ? displayMenuName(item.name, undefined, item.nameEn) : undefined"
                    @mouseenter="onMenuHover(item.route)"
                    @click="handleNavigation(item.route)">
                    <template #default>
                      <UIcon :name="item.icon || 'i-heroicons-home'" class="w-5 h-5 shrink-0" />
                      <span v-if="!collapsed" class="truncate">{{ displayMenuName(item.name, undefined, item.nameEn) }}</span>
                      <span
                        v-if="!collapsed && item.notificationCount"
                        class="ml-auto rounded-full bg-orange-500 px-1.5 text-[11px] font-bold text-white"
                      >{{ item.notificationCount }}</span>
                    </template>
                  </UButton>
                </div>
              </template>
            </div>

          </template>
        </template>

        <!-- Preferencias -->
        <div class="py-5 border-t border-b border-gray-100 dark:border-gray-700"
          v-if="showPreferences">
          <div v-if="!collapsed"
            class="p-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            {{ uiLabels.preferences }}
          </div>
          <WhatsappNumbersStatus :instances="[{ instanceName: 'ADMINISTRACION','key':'Administracion' }]"
              :auto-refresh="true"
              :refresh-interval="30000"
              :full-width="true"
              :compact="false"
              v-if="currentRole == ROLES.ADMINISTRACION || currentRole == ROLES.CONTABILIDAD"
            />
          <div class="mt-2 space-y-1 px-2">
            <div class="py-2">
              <UButton variant="ghost" class="w-full rounded-md text-sm text-gray-700 dark:text-gray-300"
                icon="i-heroicons-bell" @click="openNotifications"
                :class="collapsed ? 'justify-center' : 'justify-start'">
                <template #default>
                  <span v-if="!collapsed">{{ uiLabels.notifications }}</span>
                  <UBadge v-if="showNotificationsBadge"
                    :label="unreadCount > 99 ? '99+' : unreadCount.toString()" color="error" variant="solid" size="xs"
                    :class="collapsed ? '' : 'ml-auto'" />
                </template>
              </UButton>
            </div>

            <div class="py-2">
              <UButton variant="ghost" class="w-full rounded-md text-sm text-gray-700 dark:text-gray-300"
                icon="i-heroicons-adjustments-horizontal" @click="openWsNotificationPreferences"
                :class="collapsed ? 'justify-center' : 'justify-start'">
                <template #default>
                  <span v-if="!collapsed">{{ uiLabels.alertPrefs }}</span>
                </template>
              </UButton>
            </div>

          </div>
          
        </div>

        <!-- Tema oscuro: visible para todos los roles (Preferencias solo lo ven algunos) -->
        <div class="px-2" :class="showPreferences ? '' : 'border-t border-gray-100 dark:border-gray-700'">
          <div class="flex items-center justify-between py-4">
            <div v-if="!collapsed" class="flex items-center gap-3">
              <UIcon name="i-heroicons-moon" class="w-5 h-5 text-gray-500 dark:text-gray-400" />
              <div class="text-sm text-gray-700 dark:text-gray-300">{{ uiLabels.darkMode }}</div>
            </div>
            <label class="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" class="sr-only peer" :checked="isDark" @change="toggleDarkMode" />
              <div class="w-9 h-5 bg-gray-200 rounded-full peer-checked:bg-primary-600 transition-colors"></div>
              <div
                class="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow transform peer-checked:translate-x-4 transition-transform" />
            </label>
          </div>
        </div>
      </div>
    </nav>

    <!-- Bottom: user info + logout -->
    <div class="border-b border-gray-100 dark:border-gray-700 px-4 py-4">
      <NuxtLink to="/perfil" class="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer" no-prefetch>
        <UAvatar :src="userPhotoUrl || undefined" :alt="userName || uiLabels.user" :size="collapsed ? 'md' : 'sm'"
          :class="['w-10 h-10']" />
        <div class="flex-1 min-w-0" v-if="!collapsed">
          <div class="text-sm font-medium text-gray-900 dark:text-white truncate">{{ userName || uiLabels.user }}</div>
          <div class="text-xs text-gray-500 dark:text-gray-400 truncate">{{ displayRole || currentRole || uiLabels.noRole }}</div>
        </div>
      </NuxtLink>
    </div>
    <div class="mt-3 p-4">
      <UButton :label="collapsed ? '' : uiLabels.logout" icon="i-heroicons-arrow-right-on-rectangle" variant="ghost"
        color="error" class="w-full text-sm" :class="collapsed ? 'justify-center' : ''" @click="logout" />
    </div>
  </div>

  <!-- Overlay -->
  <div v-if="visible" class="fixed inset-0 z-40  bg-opacity-50 lg:hidden" @click="toggleSidebar" />
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import type { SidebarCategory } from '../types/module'
import { ID_ORGANIZACION_ADMIN, ROLES } from '~/constants/roles'
import { CUSTOM_MENUS_PER_ROLE } from '~/constants/sidebar'
import { MENU_LABELS_EN, translateMenuLabel, usesEnglishTableHeaders } from '~/constants/table-headers-i18n'
import { useUserRole } from '../composables/auth/useUserRole'
import { useAuth } from '../composables/auth/useAuth'
import { useNotifications } from '../composables/useNotifications'
import { useMenuPrefetch } from '../composables/navigation/useMenuPrefetch'
interface AuthUser {
  id: number | string
  email: string
  name: string
  role?: string
  avatar?: string | null
  lastLogin?: string
  isActive?: boolean
  raw?: any
}

interface Props {
  modelValue: boolean
  user?: AuthUser | null
  menuCategories: SidebarCategory[]
}

interface Emits {
  (e: 'update:modelValue', value: boolean): void
  (e: 'collapsed-change', value: boolean): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// User role composable
const {
  userData,
  currentRole,
  displayRole,
  currentOrganizacionId,
  userName,
  userEmail,
  userPhotoUrl,
  fetchCurrentUser
} = useUserRole()

const showPreferences = computed(() =>
  Number(currentOrganizacionId.value) === ID_ORGANIZACION_ADMIN
  && currentRole.value !== ROLES.CONTENEDOR_ALMACEN
)

// Notifications composable
const {
  unreadCount,
  fetchUnreadCount
} = useNotifications()

/** Nu_Notificacion del grupo: si está apagado, no mostramos badge ni pedimos conteo. */
const notificationsEnabledForRole = computed(() => {
  const flag = userData.value?.raw?.grupo?.notificacion
  return flag === undefined || flag === null || Number(flag) === 1
})

const showNotificationsBadge = computed(() =>
  notificationsEnabledForRole.value && Number(unreadCount.value) > 0
)

const { prefetchRoute } = useMenuPrefetch()

// Refs para cleanup en onUnmounted (registrado de forma síncrona en setup)
const cleanupListenersRef = ref<(() => void) | null>(null)
onUnmounted(() => {
  cleanupListenersRef.value?.()
})

// Dark mode
const colorMode = useColorMode()
const isDark = computed(() => colorMode.value === 'dark')

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

// Sidebar collapsed state (icons-only)
const collapsed = ref(false)
const toggleCollapsed = () => {
  collapsed.value = !collapsed.value
  emit('collapsed-change', collapsed.value)
}

const expandSidebar = () => {
  if (!collapsed.value) return
  collapsed.value = false
  emit('collapsed-change', false)
}

// When the sidebar is minimized (icons-only), collapse any expanded menu groups
watch(collapsed, (newVal) => {
  if (newVal) {
    for (const key of Object.keys(expanded)) {
      expanded[key] = false
    }
  }
})

// emit initial collapsed state on mount so layout can initialize correctly
onMounted(() => {
  emit('collapsed-change', collapsed.value)
})

const toggleSidebar = () => {
  visible.value = !visible.value
}

const toggleDarkMode = () => {
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
}

const isActiveRoute = (route: string) => {
  return useRoute().path === route
}

// Helper: ocultar sidebar en mobile (dispara emit vía computed `visible`)
const hideSidebarOnMobile = () => {
  if (!process.client) return
  try {
    // Usar requestAnimationFrame para evitar forced reflow
    requestAnimationFrame(() => {
      if (window.innerWidth < 1024) {
        visible.value = false
      }
    })
  } catch (e) {
    // noop
  }
}

const onMenuHover = (route: string) => {
  prefetchRoute(route)
}

const handleNavigation = async (route: string) => {
  if (collapsed.value) {
    expandSidebar()
  }
  if (!route) return
  await navigateTo(route)
  hideSidebarOnMobile()
}

const navigateOrToggle = async (item: any) => {
  if (collapsed.value) {
    expandSidebar()
    if (item?.id && item.children?.length) {
      expanded[String(item.id)] = true
    }
  }
  const route = item?.route
  if (route && route !== '' && route !== '#') {
    await navigateTo(route)
    hideSidebarOnMobile()
  } else {
    toggleParent(item.id)
  }
}

const logout = async () => {
  const { logout } = useAuth()
  await logout()
  hideSidebarOnMobile()
}

const openNotifications = async () => {
  await navigateTo('/notificaciones')
  hideSidebarOnMobile()
}

const openWsNotificationPreferences = async () => {
  await navigateTo('/preferencias-notificaciones')
  hideSidebarOnMobile()
}

/**
 * Estado de expansión por id
 */
const expanded = reactive<Record<string, boolean>>({})

const toggleParent = (key: string | number | undefined) => {
  if (collapsed.value) {
    expandSidebar()
  }
  if (!key) return
  const k = String(key)
  expanded[k] = !expanded[k]
}

const isParentActive = (item: any) => {
  if (!item) return false
  if (isActiveRoute(item.route)) return true
  if (item.children && item.children.length) {
    return item.children.some((c: any) => isActiveRoute(c.route) || (c.children && c.children.some((s: any) => isActiveRoute(s.route))))
  }
  return false
}

// Cache para evitar recalcular expansión en cada navegación
let lastExpandedRoute: string | null = null

const expandActiveRoute = (route: string) => {
  // Solo recalcular si la ruta cambió
  if (lastExpandedRoute === route) return
  lastExpandedRoute = route

  // expandir padres que contienen la ruta activa
  for (const category of props.menuCategories || []) {
    for (const item of category.modules || []) {
      const key = String(item.id)
      if (item.children && item.children.length) {
        // si alguno de sus hijos o subhijos coincide con la ruta actual, abrir
        if (item.children.some((c: any) => c.route === route || (c.children && c.children.some((s: any) => s.route === route)))) {
          expanded[key] = true
        } else if (expanded[key] === undefined) {
          expanded[key] = false
        }
        // inicializar keys de sub-items
        item.children.forEach((c: any) => {
          if (c.children && c.children.length) {
            const subKey = String(c.id)
            expanded[subKey] = c.children.some((s: any) => s.route === route)
          }
        })
      }
    }
  }
}

onMounted(async () => {
  fetchCurrentUser()

  // Ocultar el sidebar por defecto en mobile (viewport < 1024px)
  if (process.client) {
    try {
      // Usar requestAnimationFrame para evitar forced reflow
      requestAnimationFrame(() => {
        if (window.innerWidth < 1024) {
          // Asignar al computed `visible` para disparar el emit `update:modelValue`
          visible.value = false
        }
      })
    } catch (err) {
      // si falla por alguna razón, no bloquear la inicialización
      // eslint-disable-next-line no-console
      console.debug('Sidebar: no se pudo auto-ocultar en mobile', err)
    }
  }

  // Escuchar cambios en auth_user desde localStorage y cambios de tamaño
  if (process.client) {
    // Listener para eventos storage (cambios desde otras pestañas)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'auth_user') {
        fetchCurrentUser()
      }
    }

    // Listener para eventos personalizados (cambios desde la misma pestaña)
    const handleAuthUserUpdate = () => {
      fetchCurrentUser()
    }

    // Si la ventana se redimensiona: en mobile ocultamos el sidebar, en desktop lo mostramos
    // Usar throttling con requestAnimationFrame para evitar forced reflows
    let resizeRafId: number | null = null
    const handleResize = () => {
      if (resizeRafId) return
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = null
        try {
          if (window.innerWidth < 1024) {
            visible.value = false
          } else {
            // Al volver a vista desktop, mostrar la sidebar de nuevo
            visible.value = true
          }
        } catch (e) {
          // noop
        }
      })
    }

    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('auth_user_updated', handleAuthUserUpdate)
    window.addEventListener('resize', handleResize)
    cleanupListenersRef.value = () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('auth_user_updated', handleAuthUserUpdate)
      window.removeEventListener('resize', handleResize)
    }
  }

  // El conteo queda en la sesión del login. Recargar el chat no vuelve a pedirlo.
  // Si esta pestaña todavía no lo tiene, se pide una sola vez.
  if (notificationsEnabledForRole.value) {
    void fetchUnreadCount()
  }

  // Expandir ruta activa inicial
  const current = useRoute().path
  expandActiveRoute(current)
})

// Watch para expandir cuando cambie la ruta (optimizado)
watch(() => useRoute().path, (newPath) => {
  expandActiveRoute(newPath)
}, { immediate: false })
const getCustomMenuName = (itemName: string, childName: string) => {
  //if object contains key
  if (Object.keys(CUSTOM_MENUS_PER_ROLE).includes(itemName) && Object.keys(CUSTOM_MENUS_PER_ROLE[itemName]).includes(currentRole.value) && Object.keys(CUSTOM_MENUS_PER_ROLE[itemName][currentRole.value]).includes(childName)) {
    return CUSTOM_MENUS_PER_ROLE[itemName][currentRole.value][childName]
  }
  return childName
}

const isEncargadoChina = computed(() => String(displayRole.value || '').trim().toLowerCase() === ROLES.ENCARGADO_CHINA.toLowerCase())

// #2349: Encargado China (Armando) comparte pantallas con el almacén, pero su menú va en español.
const menuEnIngles = computed(() => usesEnglishTableHeaders(currentRole.value)
  && String(displayRole.value || '').trim().toLowerCase() !== ROLES.ENCARGADO_CHINA.toLowerCase())

const displayMenuName = (name: string, parentName?: string, nameEn?: string) => {
  const custom = parentName ? getCustomMenuName(parentName, name) : name
  // #2383: con el menú en español, la pestaña «Finished» de Carga Consolidada se llama «Cerrados»;
  // para el Encargado China (PRY-26-0005) se llama «Embarcados».
  if (!menuEnIngles.value) return custom === 'Finished' ? (isEncargadoChina.value ? 'Embarcados' : 'Cerrados') : custom
  if (parentName && custom !== name) return custom
  return translateMenuLabel(name, currentRole.value, nameEn)
}

const uiLabels = computed(() => {
  const en = menuEnIngles.value
  const pick = (es: string) => (en ? (MENU_LABELS_EN[es] || es) : es)
  return {
    loading: pick('Cargando menú...'),
    expand: pick('Expandir menú'),
    collapse: pick('Minimizar menú'),
    logout: pick('Cerrar sesión'),
    notifications: pick('Notificaciones'),
    preferences: pick('Preferencias'),
    alertPrefs: pick('Preferencias de avisos'),
    darkMode: pick('Modo oscuro'),
    user: pick('Usuario'),
    noRole: pick('Sin rol'),
  }
})

// helper to compute the initial letter for a menu entry using custom name mapping
const initialLetter = (parentName: string, name: string) => {
  try {
    const label = displayMenuName(name, parentName) || name || ''
    if (typeof label === 'string' && label.length) return label.charAt(0)
    return String(label)[0] || '?'
  } catch (e) {
    return '?'
  }
}
</script>

<style scoped>
/* Smooth fade/slide for submenu open/close. Uses a small max-height
   so the height and opacity transitions run concurrently with sidebar
   minimize animation. Tweak times or max-height as needed. */
.fade-enter-active, .fade-leave-active {
  transition: all 160ms cubic-bezier(.4,0,.2,1);
  overflow: hidden;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
  max-height: 0;
}
.fade-enter-to, .fade-leave-from {
  opacity: 1;
  transform: translateY(0);
  /* large enough to accomodate submenu content */
  max-height: 800px;
}
</style>