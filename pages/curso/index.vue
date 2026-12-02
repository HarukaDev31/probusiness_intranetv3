<template>
    <div class="p-6 flex flex-col gap-5">
        <!-- CFG-26-0063: cabecera codificada (PB-SGC-COM-PRO-03-F02), WhatsApp a la derecha, pestañas y filtros en barra. -->
        <div class="flex justify-end">
            <div class="w-auto shrink-0">
                <WhatsappNumbersStatus
                    :instances="[{ instanceName: 'COURSE', key: 'CURSO' }]"
                    :auto-refresh="true"
                    :refresh-interval="30000"
                    :compact="true"
                    :full-width="true"
                />
            </div>
        </div>

        <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div class="flex flex-col gap-1">
                <h1 class="m-0 flex items-center gap-3 text-3xl font-semibold text-[#17233a] dark:text-white">
                    <UIcon name="i-heroicons-academic-cap" class="h-8 w-8 text-primary" />Curso
                </h1>
                <p class="m-0 text-sm text-muted">Control de inscritos, pagos y accesos</p>
                <div class="inline-flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-gray-600 dark:text-gray-300" data-testid="curso-codigo-documento">
                    <UIcon name="i-heroicons-document-text" class="h-3.5 w-3.5" />
                    <span class="font-semibold text-gray-800 dark:text-gray-100">PB-SGC-COM-PRO-03-F02</span>
                    <span class="text-gray-300 dark:text-gray-600">|</span>
                    <span>Versión: 01</span>
                    <span class="text-gray-300 dark:text-gray-600">|</span>
                    <span>28/10/2026</span>
                </div>
            </div>
            <div class="flex flex-wrap items-center gap-3">
                <UInput
                    v-if="activeTab === 'alumnos'"
                    :model-value="searchInput"
                    icon="i-heroicons-magnifying-glass"
                    placeholder="Buscar por nombre, DNI, celular o correo"
                    class="w-full sm:w-80"
                    :ui="{ base: 'h-11 rounded-xl' }"
                    @update:model-value="onSearchInput"
                />
                <UButton v-if="activeTab === 'alumnos' && !isJefeMarketing" icon="i-heroicons-arrow-up-tray" label="Exportar" color="neutral" variant="outline" class="h-11 rounded-xl px-4" :ui="{ leadingIcon: 'text-primary' }" @click="handleExport" />
                <UButton icon="i-heroicons-globe-alt" label="Planes landing web" color="neutral" variant="outline" class="h-11 rounded-xl px-4" @click="() => { navigateTo('/curso/planes-web') }" />
                <UButton icon="i-heroicons-eye" label="Ver campañas" class="h-11 rounded-xl px-4" @click="() => { navigateTo('/curso/campanas') }" />
            </div>
        </div>

        <UTabs v-model="activeTab" :items="tabs" :content="false" variant="link" :ui="DATA_TABLE_V3_TABS_UI" />

        <!-- CFG-26-0063: barra de filtros como el prototipo (Filtros N · Fecha · casillas · Limpiar · resultados). -->
        <div v-if="activeTab === 'alumnos'" class="flex flex-wrap items-center gap-3 rounded-2xl bg-default p-4 shadow-[0_6px_20px_rgba(30,42,59,.06)]" data-testid="curso-barra-filtros">
            <span class="inline-flex h-11 items-center gap-2 rounded-xl bg-primary/10 px-3.5 text-sm font-semibold text-primary">
                <UIcon name="i-heroicons-funnel" class="h-4 w-4" />Filtros
                <span v-if="filtrosActivos" class="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-xs text-white">{{ filtrosActivos }}</span>
            </span>
            <span class="text-sm text-gray-600 dark:text-gray-300">Fecha</span>
            <UInput type="date" :model-value="valorFiltro('fechaInicio')" aria-label="Fecha desde" class="w-40"
                :ui="{ base: ['h-11 rounded-xl', valorFiltro('fechaInicio') ? 'ring-primary text-primary font-semibold bg-primary/5' : ''] }"
                @update:model-value="(value) => handleFilterChange('fechaInicio', value)" />
            <span class="text-sm text-gray-500">a</span>
            <UInput type="date" :model-value="valorFiltro('fechaFin')" aria-label="Fecha hasta" class="w-40"
                :ui="{ base: ['h-11 rounded-xl', valorFiltro('fechaFin') ? 'ring-primary text-primary font-semibold bg-primary/5' : ''] }"
                @update:model-value="(value) => handleFilterChange('fechaFin', value)" />
            <CursoFiltroMulti
                v-for="filtro in filtrosMulti"
                :key="filtro.key"
                :label="filtro.label"
                :all-label="filtro.allLabel"
                :options="filtro.options"
                :selected="seleccionados(filtro.key)"
                @change="(values) => handleFilterChange(filtro.key, values.join(','))"
            />
            <span class="ml-auto flex items-center gap-4 border-default pl-4 text-sm text-muted lg:border-l">
                <UButton v-if="filtrosActivos" icon="i-heroicons-x-mark" label="Limpiar" color="primary" variant="link" class="px-0" @click="limpiarFiltros" />
                <span><strong class="text-gray-900 dark:text-white">{{ totalRecords }}</strong> {{ totalRecords === 1 ? 'resultado' : 'resultados' }}</span>
            </span>
        </div>
        <DataTable title="" icon="" :data="cursosData" :columns="getAlumnosColumns()" :loading="loading" :current-page="currentPage"
            v-if="activeTab === 'alumnos'" :total-pages="totalPages" :total-records="totalRecords"
            :items-per-page="itemsPerPage" :search-query-value="searchQuery" :show-primary-search="false"
            :show-filters="false" filters-layout="inline" :fill-viewport="false" :show-export="false" :full-width="true"
            :empty-state-message="filtrosActivos ? 'Ningún alumno coincide con estos filtros. Cambia o quita un filtro para ver más resultados.' : 'No se encontraron alumnos.'"
            @page-change="handlePageChange"
            @items-per-page-change="handleItemsPerPageChange" />
        <DataTable title="" icon="" :data="pagosData" :columns="columnsPagos" :loading="loadingPagos"
            :current-page="currentPagePagos" v-else-if="activeTab === 'pagos'" :total-pages="totalPagesPagos"
            :total-records="totalRecordsPagos" :items-per-page="itemsPerPagePagos"
            :search-query-value="searchQueryPagos" :show-primary-search="true"
            :primary-search-placeholder="'Buscar...'" :show-filters="false" filters-layout="inline" :fill-viewport="false"
            :filter-config="filterConfigPagos" :filters-value="filtersPagos" :show-export="false" :full-width="true"
            empty-state-message="No se encontraron clientes que coincidan con los criterios de búsqueda."
            @update:primarySearch="handleSearchPagos" @page-change="handlePageChangePagos"
            @items-per-page-change="handleItemsPerPageChangePagos" @filter-change="handleFilterChangePagos" />
    </div>

</template>
<script setup lang="ts">
import { ref, h, resolveComponent, onMounted, watch, computed } from 'vue'
import { useCursos } from '~/composables/useCursos'
import { useRouter } from 'vue-router'
const router = useRouter()
import type { CursoItem } from '~/types/cursos/cursos'
import type { TableColumn } from '@nuxt/ui'
import { useRoute } from 'vue-router'
import { usePagos } from '~/composables/curso/usePagos'
import type { FilterConfig } from '~/types/data-table'
import { createLazyView } from '~/utils/lazyView'

const PagoGrid = createLazyView(() => import('~/components/PagoGrid.vue'))
import { useModal } from '~/composables/commons/useModal'
import { useSpinner } from '~/composables/commons/useSpinner'
import { ROLES, ID_JEFEVENTAS } from '~/constants/roles'
import { DATA_TABLE_V3_TABS_UI } from '~/constants/data-table-v3'
import CursoFiltroMulti from '~/components/curso/CursoFiltroMulti.vue'
import { useUserRole } from '~/composables/auth/useUserRole'
const { withSpinner } = useSpinner()
const { showConfirmation, showSuccess, showError } = useModal()
const {
    cursosData,
    loading,
    currentPage,
    totalPages, getFiltros,
    loadCursos,
    totalRecords,
    itemsPerPage,
    searchQuery,
    filterConfig,
    filters,
    handleSearch,
    handlePageChange,
    handleItemsPerPageChange,
    handleFilterChange,
    exportData,
    clearFilters,
    changeTipoCurso,
    changeEstadoPedido,
    changeImportePedido,
    deleteCurso,
    totalAmountCursos,
    changeEstadoUsuarioExterno,
    sendRecordatorioPago
} = useCursos()
const {
    pagosData,
    loadingPagos,
    currentPagePagos,
    totalPagesPagos,
    loadPagos,
    totalRecordsPagos,
    itemsPerPagePagos,
    searchQueryPagos,
    filterConfigPagos,
    filtersPagos,
    handleSearchPagos,
    handlePageChangePagos,
    handleItemsPerPageChangePagos,
    handleFilterChangePagos,
    totalAmountPagos,
    deletePago,
    registrarPago,
} = usePagos()
const activeTab = ref('')
const { currentRole } = useUserRole()
const isJefeMarketing = computed(() => currentRole.value === ROLES.JEFE_MARKETING)

/** CFG-26-0063: filtros con casillas (varios valores, separados por coma al backend), en el orden del prototipo. */
const FILTROS_MULTI: Array<{ keys: string[]; label: string; allLabel: string; sinFiltro: string[] }> = [
    { keys: ['tipos_curso', 'tipo_curso'], label: 'T. curso', allLabel: 'Todos', sinFiltro: ['', 'todos'] },
    { keys: ['campanas'], label: 'Campaña', allLabel: 'Todas', sinFiltro: ['', 'todos', '0'] },
    { keys: ['estado_usuario'], label: 'Usuario', allLabel: 'Todos', sinFiltro: ['', 'todos'] },
    { keys: ['estados_pago'], label: 'Pago', allLabel: 'Todos', sinFiltro: ['', 'todos', '0'] }
]
const filtrosMulti = computed(() => FILTROS_MULTI.map((definicion) => {
    const config = filterConfig.value.find((filtro) => definicion.keys.includes(filtro.key))
    if (!config) return null
    return {
        key: config.key,
        label: definicion.label,
        allLabel: definicion.allLabel,
        options: (config.options || [])
            .map((option) => ({ label: String(option.label), value: String(option.value) }))
            .filter((option) => !definicion.sinFiltro.includes(option.value) && option.label !== 'Todos')
    }
}).filter((filtro): filtro is NonNullable<typeof filtro> => filtro !== null))

function valorFiltro(key: string): string {
    const valor = (filters.value as Record<string, unknown>)?.[key]
    return valor === undefined || valor === null ? '' : String(valor)
}

function seleccionados(key: string): string[] {
    return valorFiltro(key).split(',').map((valor) => valor.trim()).filter((valor) => valor !== '' && valor !== 'todos')
}

const filtrosActivos = computed(() => (valorFiltro('fechaInicio') || valorFiltro('fechaFin') ? 1 : 0)
    + filtrosMulti.value.filter((filtro) => seleccionados(filtro.key).length > 0).length)

async function limpiarFiltros() {
    filters.value = {}
    currentPage.value = 1
    await loadCursos({ page: 1 })
}

/** Buscador de la cabecera (con una pequeña espera para no consultar en cada tecla). */
const searchInput = ref('')
let searchTimer: ReturnType<typeof setTimeout> | null = null
function onSearchInput(value: string) {
    searchInput.value = value
    if (searchTimer) clearTimeout(searchTimer)
    searchTimer = setTimeout(() => { handleSearch(value) }, 400)
}

const tabs = [
    { label: 'Alumnos', value: 'alumnos' },
    ...(currentRole.value === ROLES.JEFE_MARKETING ? [] : [{ label: 'Pagos', value: 'pagos' }])
]
const READ_ONLY_COLUMN_KEYS = new Set(['acciones', 'action', 'actions'])
import { UButton, USelect, UInput } from '#components'
const toReadOnlyColumns = (tableColumns: TableColumn<CursoItem>[]) => {
    return tableColumns.filter((column: any) => {
        const key = String(column?.accessorKey ?? column?.id ?? '').toLowerCase()
        return !READ_ONLY_COLUMN_KEYS.has(key)
    })
}
const estadoClasses: Record<string, string> = {
    pendiente: 'bg-gray-100 text-gray-800',
    adelanto: 'bg-yellow-100 text-yellow-800',
    pagado: 'bg-green-100 text-green-800',
    sobrepago: 'bg-red-100 text-red-800'
}

const onItemsPerPageChange = (newLimit: number) => {
    loadCursos({ page: 1, limit: newLimit })
}

const columns = ref<TableColumn<CursoItem>[]>([
    {
        accessorKey: 'index',
        header: 'N.',
        cell: ({ row }) => {
            const index = cursosData.value.indexOf(row.original)
            return index + 1
        }
    },

    {
        accessorKey: 'Fe_Registro',
        header: 'Fecha',
        cell: ({ row }: { row: any }) => row.getValue('Fe_Registro')
    },
    {
        accessorKey: 'cliente',
        header: 'Cliente',
        cell: ({ row }: { row: any }) => {
            return h('div', [
                h('p', row.original.No_Entidad),
                h('p', row.original.Nu_Documento_Identidad),
                h('p', row.original.Nu_Celular_Entidad),
                h('p', row.original.Txt_Email_Entidad),
                h('p', row.original.No_Provincia || '')
            ])
        }
    },
    {
        accessorKey: 'tipo_curso',
        header: 'Curso',
        cell: ({ row }: { row: any }) => {
            const value = row.original.tipo_curso
            const items = [
                { label: 'Virtual', value: "0", icon: 'i-heroicons-video-camera' },
                { label: 'En vivo', value: "1", icon: 'i-heroicons-computer-desktop' }
            ]
            const icon = items.find(item => item.value === value)?.icon
            return h(USelect as any, {
                modelValue: value,
                disabled: isJefeMarketing.value,
                'onUpdate:modelValue': (value: any) => {
                    if (isJefeMarketing.value) return
                    row.original.tipo_curso = value
                    handleChangeTipoCurso(value, row.original.ID_Pedido_Curso)
                },
                placeholder: 'Seleccionar tipo',
                variant: 'outline',
                size: 'sm',
                items,
                option: (option: any) => h('div', { class: 'flex items-center gap-2' }, [
                    h('span', { class: option.icon }),
                    h('span', option.label)
                ]),
                icon,
                class: 'w-full'
            })
        }
    },
    {
        accessorKey: 'campana',
        header: 'Campaña',
        cell: ({ row }: { row: any }) => {
            //create a select with the campanas in filterConfig with key campana and select with row.original.ID_Campana
            return h(USelect as any, {
                class: 'w-full',
                modelValue: row.original.ID_Campana,
                disabled: isJefeMarketing.value,
                'onUpdate:modelValue': (value: any) => {
                    if (isJefeMarketing.value) return
                    row.original.ID_Campana = value
                    handleChangeEstadoPedido(value, row.original.ID_Pedido_Curso)
                },
                placeholder: 'Seleccionar campaña',
                items: filterConfig.value.find((filter: any) => filter.key === 'campanas')?.options || []
            })
        }
    },
    {
        accessorKey: 'usuario',
        header: 'Usuario',
        cell: ({ row }: { row: any }) => {
            const items = [
                { label: 'Pendiente', value: 3, icon: 'ic:outline-access-time' },
                { label: 'Creado', value: 2, icon: 'ic:outline-person' },
                { label: 'Constancia', value: 4, icon: 'solar:diploma-outline', disabled: true }
            ]
            // Solo mostrar la opción de constancia si puede_constancia es verdadero
            
            const icon = items.find(item => item.value === row.original.Nu_Estado_Usuario_Externo)?.icon
            // Valor por defecto: pendiente (1) si no está definido
            let  modelValue = row.original.Nu_Estado_Usuario_Externo ?? 1
            if(row.original.puede_constancia){
                modelValue = 4
            }
            return h(USelect as any, {
                modelValue,
                disabled: isJefeMarketing.value,
                'onUpdate:modelValue': (value: any) => {
                    if (isJefeMarketing.value) return
                    row.original.Nu_Estado_Usuario_Externo = value
                    handleChangeEstadoUsuarioExterno(row.original.ID_Usuario, row.original.ID_Pedido_Curso)
                },
                placeholder: 'Seleccionar usuario',
                items,
                option: (option: any) => h('div', { class: 'flex items-center gap-2' }, [
                    h('span', { class: option.icon }),
                    h('span', option.label)
                ]),
                icon,
            })
        }
    },
    {
        accessorKey: 'importe',
        header: 'Importe',
        cell: ({ row }: { row: any }) => {
            return h(UInput as any, {
                modelValue: row.original.Ss_Total,
                type: 'number',
                variant: 'outline',
                size: 'sm',
                class: 'w-full',
                disabled: isJefeMarketing.value,
                'onUpdate:modelValue': (value: any) => {
                    if (isJefeMarketing.value) return
                    row.original.Ss_Total = value
                }
            })
        }
    },
    {
        accessorKey: 'estado',
        header: 'Estado',
        cell: ({ row }: { row: any }) => {
            //parse all to 2 decimal places
            const nSs_Importe = Number(row.original.Ss_Total??0)
            const nTotal_pagos = Number(row.original.total_pagos??0)
            let value = 'pendiente'
            
            if(nTotal_pagos > nSs_Importe){
                value = 'sobrepago'
            }else if(nTotal_pagos < nSs_Importe && nTotal_pagos !== 0){
                value = 'adelanto'
            }else if(nTotal_pagos === nSs_Importe && nSs_Importe !== 0){
                value = 'pagado'
            }
            const items = [
                { label: 'Pendiente', value: 'pendiente', icon: 'ic:outline-access-time' },
                { label: 'Adelanto', value: 'adelanto', icon: 'ic:round-double-arrow' },
                { label: 'Pagado', value: 'pagado', icon: 'ic:baseline-check-circle-outline' },
                { label: 'Sobrepago', value: 'sobrepago', icon: 'ri:error-warning-line' }
            ]
            const icon = items.find(item => item.value === value)?.icon
            return h(USelect as any, {
                modelValue: value,
                disabled: true,
                'onUpdate:modelValue': (val: any) => {
                    row.original.estado_pago = val
                },
                placeholder: 'Seleccionar estado',
                items,
                option: (option: any) => h('div', {
                    class: estadoClasses[option.value] + ' rounded px-2 py-1 flex items-center gap-2'
                }, [
                    h('span', { class: option.icon }),
                    h('span', option.label)
                ]),
                icon,
                class: estadoClasses[value] + ' rounded px-2 py-1',

            })
        },
    },
    {
        accessorKey: 'acciones',
        header: 'Acciones',
        cell: ({ row }) => {
            const curso = row.original
            return h('div', { class: 'flex items-center gap-2' }, [
                h(UButton, {
                    icon: 'i-heroicons-eye',
                    variant: 'solid',
                    onClick: () => viewCurso(curso)
                }),
                h(UButton, {
                    icon: 'i-heroicons-trash',
                    variant: 'outline',
                    onClick: () => {
                        handleDeleteCurso(row.original.ID_Pedido_Curso)
                    }
                }),
                h(UButton, {
                    icon: 'ic:outline-save',
                    variant: 'outline',
                    onClick: () => {
                        handleChangeImporte(row.original.ID_Pedido_Curso, row.original.Ss_Total)
                    }
                }),
                h(UButton, {
                    icon: 'i-heroicons-chat-bubble-left-right',
                    variant: 'outline',
                    color: 'primary',
                    onClick: () => {
                        handleSendRecordatorioPago(row.original)
                    }
                })
            ])
        }
    }
])
const getAlumnosColumns = (): TableColumn<CursoItem>[] => {
    if (isJefeMarketing.value) {
        return columns.value.map((column: any) => {
            if (String(column?.accessorKey ?? '').toLowerCase() !== 'acciones') return column
            return {
                ...column,
                cell: ({ row }: { row: any }) => h(UButton, {
                    icon: 'i-heroicons-eye',
                    variant: 'solid',
                    onClick: () => viewCurso(row.original)
                })
            }
        })
    }
    return columns.value
}
const columnsPagos = ref<TableColumn<CursoItem>[]>([
    //N.	Fecha	Nombre	DNI/RUC	WhatsApp	Precio	Pagado	Adelanto
    {
        accessorKey: 'index',
        header: 'N.',
        cell: ({ row }) => {
            return row.index + 1
        }
    },
    {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ row }) => {
            return row.original.Fe_Registro
        }
    },
    {
        accessorKey: 'contacto',
        header: 'Contacto',
        cell: ({ row }) => {
            const nombre = row.original.No_Entidad || ''
            const dni = row.original.Nu_Documento_Identidad || ''
            const telefono = row.original.Nu_Celular_Entidad || ''
            return h('div', { class: 'py-2' }, [
                h('div', { class: 'font-medium' }, nombre),
                h('div', { class: 'text-sm text-gray-500' }, dni),
                h('div', { class: 'text-sm text-gray-500' }, telefono)
            ])
        }
    },
    {
        accessorKey: 'precio',
        header: 'Precio',
        cell: ({ row }) => {
            return formatCurrency(Number(row.original.Ss_Total), 'PEN')
        }
    },
    {
        accessorKey: 'pagado',
        header: 'Pagado',
        cell: ({ row }) => {
            return formatCurrency(Number(row.original.total_pagos), 'PEN')
        }
    },
    {
        accessorKey: 'adelanto',
        header: 'Adelanto',
        cell: ({ row }) => {
            const pagos = row.original.pagos_details || []
            return h(PagoGrid, {
                pagoDetails: pagos,
                numberOfPagos: 4,
                clienteNombre: row.original.No_Entidad,
                currency: 'PEN',
                onSave: (data) => {
                    const formData = new FormData();
                    for (const key in data) {
                        if (data[key] !== undefined && data[key] !== null) {
                            formData.append(key, data[key]);
                        }
                    }
                    formData.append('idPedido', row.original.ID_Pedido_Curso)

                    withSpinner(async () => {
                        const response = await registrarPago(formData)
                        if (response.success) {
                            showSuccess('Pago registrado', 'Pago registrado correctamente', { duration: 3000 })
                            loadPagos()
                        } else {
                            showError('Error al registrar pago', response.error, { persistent: true })
                        }
                    }, 'registrarPago')

                },
                onDelete: (pagoId: number) => {
                    showConfirmation(
                        'Confirmar eliminación',
                        '¿Está seguro de que desea eliminar el pago? Esta acción no se puede deshacer.',
                        async () => {
                            try {
                                await withSpinner(async () => {
                                    const response = await deletePago(pagoId)
                                    if (response.success) {
                                        showSuccess('Eliminación Exitosa', 'El pago se ha eliminado correctamente.')
                                        await loadPagos()
                                    }
                                }, 'Eliminando pago...')
                            } catch (error) {
                                console.error('Error al eliminar el pago:', error)
                                showError('Error de Eliminación', 'Error al eliminar el pago')
                            }
                        }
                    )
                },
            })
        }
    }
])
const handleChangeEstadoPedido = async (value: number, idPedido: number) => {
    if (isJefeMarketing.value) return
    const data = {
        id_pedido: idPedido,
        estado_pedido: value
    }
    try {
        await withSpinner(async () => {
            const response = await changeEstadoPedido(data)
            if (response.success) {
                showSuccess('Estado de pedido cambiado', 'Estado de pedido cambiado correctamente')
            } else {
                showError('Error al cambiar el estado de pedido', response.error)
            }
        })
    } catch (error) {
        showError('Error al cambiar el estado de pedido', error as string)
    }
}
const handleChangeEstadoUsuarioExterno = async (idUsuario: number, idPedido: number) => {
    if (isJefeMarketing.value) return
    const data = {
        id_usuario: idUsuario,
        id_pedido: idPedido
    }
    try {
        await withSpinner(async () => {
            const response = await changeEstadoUsuarioExterno(data)
            if (response.success) {
                if(response?.data){
                    
                    //show success with data.No_Usuario Y data.No_Password
                    let usuario = response.data.No_Usuario??response.data.moodle_username
                    let password = response.data.No_Password??response.data.moodle_password
                    showSuccess('El Usuario ha sido creado en Moodle', `Usuario: ${usuario}, Password: ${password}`)
                }else{
                    showSuccess('Estado de usuario externo cambiado', 'Estado de usuario externo cambiado correctamente')
                }
                await loadCursos()  
            } else {
                showError('Error al cambiar el estado de usuario externo', response.error)
            }
        })
    } catch (error) {
        showError('Error al cambiar el estado de usuario externo', error as string)
    }
}
const handleDeleteCurso = async (idPedido: number) => {
    if (isJefeMarketing.value) return
    const data = {
        id_pedido: idPedido
    }
    try {
        showConfirmation(
            'Confirmar eliminación',
            '¿Está seguro de que desea eliminar el curso? Esta acción no se puede deshacer.',
            async () => {
                await withSpinner(async () => {
                    const response = await deleteCurso(data)
                    if (response.success) {
                        showSuccess('Curso eliminado', 'Curso eliminado correctamente')
                        loadCursos()
                    } else {
                        showError('Error al eliminar el curso', response.error)
                    }
                })
            }
        )
    } catch (error) {
        showError('Error al eliminar el curso', error as string)
    }
}
const handleChangeImporte = async (idPedido: number, importe: string) => {
    if (isJefeMarketing.value) return
    const data = {
        id_pedido: idPedido,
        importe: Number(importe)
    }
    try {
        await withSpinner(async () => {
            const response = await changeImportePedido(data)
            if (response.success) {
                showSuccess('Importe cambiado', 'Importe cambiado correctamente')
                loadCursos()
            } else {
                showError('Error al cambiar el importe', response.error)
            }
        })
    } catch (error) {
        showError('Error al cambiar el importe', error as string)
    }
}
const handleChangeTipoCurso = async (value: number, idPedido: number) => {
    if (isJefeMarketing.value) return
    const data = {
        id_pedido: idPedido,
        id_tipo_curso: value
    }
    try {
        await withSpinner(async () => {
            const response = await changeTipoCurso(data)
            if (response.success) {
                showSuccess('Tipo de curso cambiado', 'Tipo de curso cambiado correctamente')
            } else {
                showError('Error al cambiar el tipo de curso', response.error)
            }
        })
    } catch (error) {
        showError('Error al cambiar el tipo de curso', error as string)
    }
}
const handleExport = async () => {
    if (isJefeMarketing.value) return
    await withSpinner(async () => { 
        const response = await exportData()
        if (response.success) {
            showSuccess('Exportación exitosa', 'La exportación se ha realizado correctamente')
        } else {
            showError('Error al exportar cursos', response.error)
        }
    }, 'Exportando cursos...')
}
const fillFilters = async () => {
    const response = await getFiltros()
    
    filterConfig.value = response.data as FilterConfig[]

}
watch(activeTab, async (newTab, oldTab) => {
    if (isJefeMarketing.value && newTab !== 'alumnos') {
        activeTab.value = 'alumnos'
        return
    }
    if (newTab === 'alumnos') {
        navigateTo(`/curso?tab=alumnos`)

        // reset search to avoid sending stale query param to backend
        try { searchQuery.value = '' } catch (e) { /* ignore */ }
        await loadCursos()
    } else if (newTab === 'pagos') {
        navigateTo(`/curso?tab=pagos`)
        try { searchQueryPagos.value = '' } catch (e) { /* ignore */ }
        await loadPagos()
    }
})
onMounted(async () => {
    const query = useRoute().query
    if (isJefeMarketing.value) {
        activeTab.value = 'alumnos'
    } else if (query.tab) {
        activeTab.value = query.tab as string
    } else {
        activeTab.value = tabs[0].value || 'alumnos'
    }
    await loadCursos()
    await fillFilters()
})

const handleSendRecordatorioPago = async (curso: CursoItem) => {
    if (isJefeMarketing.value) return
    const nombreCliente = curso.No_Entidad || 'Cliente'
    showConfirmation(
        'Enviar recordatorio de pago',
        `¿Está seguro de que desea enviar un recordatorio de pago por WhatsApp a ${nombreCliente}?`,
        async () => {
            try {
                await withSpinner(async () => {
                    const response = await sendRecordatorioPago(curso.ID_Pedido_Curso)
                    if (response.success) {
                        showSuccess('Recordatorio enviado', 'El recordatorio de pago se ha enviado correctamente por WhatsApp')
                    } else {
                        showError('Error al enviar recordatorio', response.error || 'No se pudo enviar el recordatorio')
                    }
                }, 'Enviando recordatorio...')
            } catch (error) {
                showError('Error al enviar recordatorio', error as string)
            }
        }
    )
}

const viewCurso = (curso: CursoItem) => {
    navigateTo(`/curso/${curso.ID_Pedido_Curso}`)
}
</script>
