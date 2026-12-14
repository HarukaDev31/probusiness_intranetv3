<template>
  <div>
    <DataTable
      class="customers-tabla"
      title="Clientes"
      icon=""
      :data="customers"
      :columns="columns"
      :loading="loading"
      :show-pagination="true"
      :current-page="currentPage"
      :total-pages="totalPages"
      :total-records="totalRecords"
      :items-per-page="itemsPerPage"
      :pagination-options="[...CUSTOMERS_PAGINATION_OPTIONS]"
      :search-query-value="search"
      :show-secondary-search="false"
      :show-filters="true"
      :filter-config="filterConfig"
      :filters-value="filters"
      :show-export="false"
      :hide-back-button="true"
      :show-body-top="true"
      :fill-viewport="false"
      empty-state-message="No confirmed customers found."
      @update:primary-search="handleSearch"
      @page-change="handlePageChange"
      @items-per-page-change="handleItemsPerPageChange"
      @filter-change="handleFilterChange"
      @clear-filters="clearFilters"
    >
      <template #body-top>
        <CustomersKpiCards
          class="w-full min-w-0 shrink-0"
          :headers="headers"
          :loading="loading"
          @filter-nc="filterByNc"
        />
      </template>
    </DataTable>
  </div>
</template>

<script setup lang="ts">
import { computed, h, onMounted, watch } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import { UBadge, UButton, UIcon, UInput, USelect } from '#components'
import { useCustomers, CUSTOMERS_PAGINATION_OPTIONS } from '~/composables/cargaconsolidada/customers'
import CustomersKpiCards from '~/components/cargaconsolidada/customers/CustomersKpiCards.vue'
import { wrapChinaColumnGroup } from '~/utils/cargaconsolidada/chinaColumnGroup'
import { useCotizacionProveedor } from '~/composables/cargaconsolidada/useCotizacionProveedor'
import { useSpinner } from '~/composables/commons/useSpinner'
import { useModal } from '~/composables/commons/useModal'
import { STATUS_BG_CLASSES } from '~/constants/ui'
import { cbmTotalConImo } from '~/utils/cargaconsolidada/cbm'
import type { CustomerProveedor, CustomerRow } from '~/types/cargaconsolidada/customers'
import type { CustomersViewProps } from './types'

defineProps<CustomersViewProps>()

const {
  customers,
  loading,
  search,
  itemsPerPage,
  filters,
  headers,
  filterConfig,
  totalPages,
  totalRecords,
  currentPage,
  getCustomers,
  handleSearch,
  handlePageChange,
  handleItemsPerPageChange,
  handleFilterChange,
  clearFilters,
  filterByNc,
  showOnlyNc,
} = useCustomers()

const { updateProveedor, updateProveedorEstado } = useCotizacionProveedor()
const { withSpinner } = useSpinner()
const { showSuccess, showError } = useModal()

const statusOptions = computed(() => {
  const options = filterConfig.value.find((item) => item.key === 'estado_china')?.options ?? []
  return options.map((option) => ({
    ...option,
    class: option.value !== 'todos' ? STATUS_BG_CLASSES[option.value as keyof typeof STATUS_BG_CLASSES] : '',
  }))
})

const dateInputValue = (raw?: string) => {
  if (!raw) return ''
  const value = String(raw)
  if (value.includes('T')) return value.split('T')[0]
  if (value.includes(' ')) return value.split(' ')[0]
  return value
}

const docsPathForRow = (row: CustomerRow) => {
  return row.contenedor_cerrado
    ? '/cargaconsolidada/completados'
    : '/cargaconsolidada/abiertos'
}

const handleUpdateEstado = async (proveedor: CustomerProveedor, estado: string) => {
  try {
    await withSpinner(async () => {
      await updateProveedorEstado({ id: proveedor.id, estado })
      proveedor.estados_proveedor = estado
      showSuccess('Estado actualizado', 'El estado del proveedor se actualizó correctamente.')
      await getCustomers()
    }, 'Actualizando estado...')
  } catch (error) {
    showError('Error', 'No se pudo actualizar el estado del proveedor.')
  }
}

const handleSaveProveedor = async (proveedor: CustomerProveedor) => {
  const formData = new FormData()
  formData.append('id', String(proveedor.id_proveedor || proveedor.id))
  formData.append('qty_box_china', String(proveedor.qty_box_china ?? ''))
  formData.append('qty_pallet_china', String(proveedor.qty_pallet_china ?? 0))
  formData.append('cbm_total_china', String(proveedor.cbm_total_china ?? ''))
  formData.append('peso_china', String(proveedor.peso_china ?? 0))
  formData.append('arrive_date_china', String(proveedor.arrive_date_china ?? ''))
  try {
    await withSpinner(async () => {
      const response = await updateProveedor(formData)
      if (response?.success === false) {
        throw new Error(response?.message || 'No se pudo guardar')
      }
      showSuccess('Proveedor actualizado', 'Los datos del proveedor se guardaron correctamente.')
      await getCustomers()
    }, 'Guardando...')
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo guardar el proveedor.'
    showError('Error', message)
  }
}

const providerStack = (row: CustomerRow, render: (proveedor: CustomerProveedor) => any) => {
  return h('div', { class: 'flex flex-col gap-2' }, (row.proveedores || []).map(render))
}

const columns: TableColumn<CustomerRow>[] = [
  {
    accessorKey: 'status',
    header: 'Estado',
    cell: ({ row }) => providerStack(row.original, (proveedor) => h(USelect as any, {
      items: statusOptions.value,
      placeholder: 'Seleccionar estado',
      modelValue: proveedor.estados_proveedor,
      class: STATUS_BG_CLASSES[proveedor.estados_proveedor as keyof typeof STATUS_BG_CLASSES],
      'onUpdate:modelValue': (value: string) => handleUpdateEstado(proveedor, value),
    })),
  },
  {
    accessorKey: 'n',
    header: 'N.',
    cell: ({ row }) => row.index + 1,
  },
  {
    accessorKey: 'carga',
    header: 'Carga',
    cell: ({ row }) => h('div', { class: 'flex flex-col gap-1 min-w-20' }, [
      h('span', { class: 'font-medium' }, row.original.carga_label || `#${row.original.carga || ''}`),
      row.original.contenedor_cerrado
        ? h(UBadge, { color: 'neutral', variant: 'soft', size: 'xs', label: 'Closed' })
        : null,
    ]),
  },
  {
    accessorKey: 'pais',
    header: 'País',
    cell: ({ row }) => row.original.pais || 'N/A',
  },
  {
    accessorKey: 'nombre',
    header: 'Cliente',
    cell: ({ row }) => h('div', { class: 'w-40 whitespace-normal' }, [
      h('div', { class: 'font-medium' }, String(row.original.nombre || '').toUpperCase()),
      row.original.telefono
        ? h('div', { class: 'text-sm text-gray-500' }, row.original.telefono)
        : null,
    ]),
  },
  {
    accessorKey: 'productos',
    header: 'Productos',
    cell: ({ row }) => providerStack(row.original, (proveedor) => h('div', {
      class: 'products-scroll w-44 max-w-44',
      style: { overflowX: 'auto', overflowY: 'hidden' },
    }, [
      h('span', { class: 'inline-block min-w-max whitespace-nowrap px-2 py-1 text-sm' }, String(proveedor.products || '')),
    ])),
  },
  {
    accessorKey: 'qty_box',
    header: 'Qty Box',
    cell: ({ row }) => providerStack(row.original, (proveedor) => h(UInput as any, {
      modelValue: proveedor.qty_box,
      class: 'w-16',
      disabled: true,
    })),
  },
  {
    accessorKey: 'cbm_total',
    header: 'CBM',
    cell: ({ row }) => providerStack(row.original, (proveedor) => h(UInput as any, {
      modelValue: cbmTotalConImo(proveedor),
      class: 'w-20',
      disabled: true,
    })),
  },
  {
    accessorKey: 'peso',
    header: 'Peso',
    cell: ({ row }) => providerStack(row.original, (proveedor) => h(UInput as any, {
      modelValue: proveedor.peso,
      class: 'w-20',
      disabled: true,
    })),
  },
  {
    accessorKey: 'supplier',
    header: 'Proveedor',
    cell: ({ row }) => providerStack(row.original, (proveedor) => h(UInput as any, {
      modelValue: proveedor.supplier,
      class: 'w-28',
      disabled: true,
    })),
  },
  {
    accessorKey: 'code_supplier',
    header: 'Code Supplier',
    cell: ({ row }) => providerStack(row.original, (proveedor) => h(UInput as any, {
      modelValue: proveedor.code_supplier,
      class: 'w-28',
      disabled: true,
    })),
  },
  {
    accessorKey: 'supplier_phone',
    header: 'Tel. proveedor',
    cell: ({ row }) => providerStack(row.original, (proveedor) => h(UInput as any, {
      modelValue: proveedor.supplier_phone,
      class: 'w-32',
      disabled: true,
    })),
  },
  wrapChinaColumnGroup({
    id: 'china_qty_group',
    header: () => h('div', { class: 'flex items-center justify-center gap-2 px-2 py-1 rounded-md bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/40 text-red-700 dark:text-red-200' }, [
      h(UIcon, { name: 'flagpack:cn', class: 'w-5 h-4' }),
      h('span', 'Supplier'),
    ]),
    columns: [
      {
        accessorKey: 'qty_box_supplier',
        header: 'QTY Box',
        cell: ({ row }) => providerStack(row.original, (proveedor) => h(UInput as any, {
          modelValue: proveedor.qty_box_china,
          class: 'w-16',
          'onUpdate:modelValue': (value: string) => {
            proveedor.qty_box_china = value
          },
        })),
      },
      {
        accessorKey: 'qty_pallet_supplier',
        header: 'QTY Pallet',
        cell: ({ row }) => providerStack(row.original, (proveedor) => h(UInput as any, {
          modelValue: proveedor.qty_pallet_china ?? 0,
          class: 'w-16',
          'onUpdate:modelValue': (value: string) => {
            proveedor.qty_pallet_china = value
          },
        })),
      },
      {
        accessorKey: 'qty_total_supplier',
        header: 'QTY Total',
        cell: ({ row }) => providerStack(row.original, (proveedor) => {
          const qtyTotal = Number(proveedor.qty_box_china ?? 0) + Number(proveedor.qty_pallet_china ?? 0)
          return h(UInput as any, {
            modelValue: qtyTotal,
            class: 'w-16',
            disabled: true,
          })
        }),
      },
      {
        accessorKey: 'cbm_total_supplier',
        header: 'CBM Total',
        cell: ({ row }) => providerStack(row.original, (proveedor) => h(UInput as any, {
          modelValue: proveedor.cbm_total_china,
          class: 'w-24',
          'onUpdate:modelValue': (value: string) => {
            proveedor.cbm_total_china = value
          },
        })),
      },
      {
        accessorKey: 'peso_china_supplier',
        header: 'Total Weight',
        cell: ({ row }) => providerStack(row.original, (proveedor) => h(UInput as any, {
          modelValue: proveedor.peso_china ?? 0,
          class: 'w-24',
          'onUpdate:modelValue': (value: string) => {
            proveedor.peso_china = value
          },
        })),
      },
      {
        accessorKey: 'arrive_date',
        header: 'Arrive Date',
        cell: ({ row }) => providerStack(row.original, (proveedor) => h(UInput as any, {
          modelValue: dateInputValue(proveedor.arrive_date_china),
          class: 'w-36',
          type: 'date',
          'onUpdate:modelValue': (value: string) => {
            proveedor.arrive_date_china = value
          },
        })),
      },
    ],
  }),
  {
    accessorKey: 'actions',
    header: 'Acciones',
    cell: ({ row }) => providerStack(row.original, (proveedor) => h('div', { class: 'flex flex-row gap-1' }, [
      h(UButton, {
        icon: 'i-heroicons-eye',
        variant: 'ghost',
        color: 'info',
        size: 'md',
        onClick: () => {
          navigateTo(`${docsPathForRow(row.original)}/cotizaciones/proveedor/documentacion/${proveedor.id}`)
        },
      }),
      h(UButton, {
        icon: 'material-symbols:save-sharp',
        variant: 'ghost',
        color: 'primary',
        size: 'md',
        onClick: () => handleSaveProveedor(proveedor),
      }),
    ])),
  },
]

const route = useRoute()
// La página queda en caché (keepalive): se escucha la URL y no solo el montaje.
watch(() => route.query.estado, (estado) => { if (estado === 'NC') showOnlyNc() })
onMounted(async () => {
  if (route.query.estado === 'NC') await showOnlyNc()
  else await getCustomers()
})
</script>

<style scoped>
/* Con más de un proveedor por cliente, una línea separa cada proveedor (pseudo-elemento en el hueco
   entre proveedores: no cambia el tamaño de los controles y todas las columnas la dibujan a la misma altura). */
.customers-tabla :deep(td > div.flex.flex-col.gap-2 > *:not(:first-child)) {
  position: relative;
}

.customers-tabla :deep(td > div.flex.flex-col.gap-2 > *:not(:first-child))::before {
  content: '';
  position: absolute;
  left: -0.75rem;
  right: -0.75rem;
  top: -4px;
  height: 1px;
  background-color: #d1d5db;
  pointer-events: none;
}

.dark .customers-tabla :deep(td > div.flex.flex-col.gap-2 > *:not(:first-child))::before {
  background-color: #4b5563;
}

/* Inputs deshabilitados (solo lectura) se distinguen de los editables. */
.customers-tabla :deep(input:disabled) {
  background-color: #f3f4f6;
  color: #6b7280;
  cursor: not-allowed;
}

.dark .customers-tabla :deep(input:disabled) {
  background-color: #1f2937;
  color: #9ca3af;
}
</style>
