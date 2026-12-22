import type { TableColumn } from '@nuxt/ui'

export interface FilterOption {
  label: string
  value: string
}
export interface PaginationInfo {
  current_page: number
  last_page: number
  per_page: number
  total: number
  from: number
  to: number
}
/**
 * FilterConfig es una interfaz que define la configuración de los filtros para el DataTable
 * key: string,
 * label: string,
 * type?: string,
 * placeholder: string,
 * options: FilterOption[]
 */
export interface FilterConfig {
  key: string
  label: string
  type?: string
  placeholder: string
  options?: FilterOption[]
  /** Si true, permite seleccionar varias opciones (USelect multiple). */
  multiple?: boolean
  /** Selección múltiple cuyo valor viaja como texto separado por comas («NC,R»). */
  multipleAsCsv?: boolean
  /** Texto que se muestra tras el filtro en el modo inline (por ejemplo «a» entre «Desde» y «Hasta»). */
  separatorAfter?: string
}
export interface HeaderCountryRow {
  country: string
  value: string | number
}

export interface HeaderSubline {
  label: string
  value: string
}

export interface Header {
  key?: string
  label: string
  value: string
  icon?: string
  hint?: string
  by_country?: HeaderCountryRow[]
  por_usuario?: Record<string, number | string>
  sublines?: HeaderSubline[]
  clickable?: boolean
}
export interface DataTableKanbanColumn {
  /** Valor del campo en la fila (p. ej. `estadoCodigo`) */
  key: string
  label: string
}

export interface DataTableProps {
  /**
   * 'default': diseño de siempre. 'v3': título, buscador y «Exportar» en la cabecera (fuera de la tabla);
   * debajo, una sola tarjeta blanca con el slot `body-top` (pestañas), la tabla plana y la paginación.
   */
  variant?: 'default' | 'v3'
  /** 'panel' (por defecto): botón «Filtros» con panel. 'inline': buscador y filtros en una barra, como en las maquetas de China. */
  filtersLayout?: 'panel' | 'inline'
  /** Texto del contador de la barra inline (por ejemplo «4 de 12»). Por defecto «N resultados». */
  inlineCountText?: string
  // Basic props
  title?: string|null
  subtitle?: string|null
  icon?: string|null
  showTitle?: boolean
  showTopSection?: boolean  
  showPagination?: boolean
  showBodyTop?: boolean | null
  showBottomSection?: boolean
  /**
   * Si true (default), la tabla ocupa altura de viewport y empuja la paginación abajo.
   * Si false, la altura se ajusta al contenido (máx. viewport) y la paginación queda justo debajo.
   */
  fillViewport?: boolean
  // Data props
  data: any[]
  columns: TableColumn<any>[]
  loading?: boolean

  // Search props
  searchPlaceholder?: string
  showPrimarySearch?: boolean
  showPrimarySearchLabel?: boolean
  /** Buscador, filtros y acciones más grandes, dentro de un marco. */
  prominentToolbar?: boolean
  /** Estira la tabla al ancho del contenedor (misma anchura que la barra de filtros) en vez de centrarla a su ancho natural. */
  fullWidth?: boolean
  primarySearchLabel?: string
  primarySearchPlaceholder?: string

  // Filter props
  showFilters?: boolean
  filterConfig?: FilterConfig[]

  // Export props
  showExport?: boolean

  // Pagination props
  currentPage?: number
  totalPages?: number
  totalRecords?: number
  itemsPerPage?: number
  /** Opciones del select de filas por página. Por defecto: PAGINATION_OPTIONS. */
  paginationOptions?: number[]

  // Messages
  emptyStateMessage?: string
  /** Keeps the last column (actions) visible while the table scrolls sideways. */
  stickyLastColumn?: boolean
  /** La tabla se ve en español aunque el rol use encabezados en inglés. */
  keepSpanishHeaders?: boolean

  // Skeleton loading UI
  showSkeleton?: boolean
  skeletonRows?: number
  skeletonCols?: number

  // Values from parent
  searchQueryValue?: string
  primarySearchValue?: string
  /** Delay in milliseconds to debounce the primary search input. When <= 0, search emits immediately. */
  searchDebounceMs?: number
  filtersValue?: Record<string, any>
  showHeaders?: boolean
  headers?: Header[]

  //New Button
  showNewButton?: boolean
  newButtonLabel?: string
  onNewButtonClick?: () => void  

  //Previous Page URL
  previousPageUrl?: string|null
  hideBackButton?: boolean
  /** El subtítulo de la cabecera arranca donde empieza el texto del título (no debajo del icono). */
  alignSubtitle?: boolean
  // Optional generic prefetch callback: receives the page number to prefetch and itemsPerPage
  // Should return a Promise that resolves when prefetch completes (or rejects on error)
  prefetchNextPage?: (page: number, itemsPerPage: number) => Promise<void>

  // Table Meta
  tableMeta?: Record<string, any>

  /** Vista Kanban opcional (desactivada por defecto en el resto de módulos) */
  showKanban?: boolean
  /** Columnas del tablero; cada `key` debe coincidir con el valor de `kanbanGroupField` en la fila */
  kanbanColumns?: DataTableKanbanColumn[]
  /** Campo de la fila por el que agrupar (p. ej. `estadoCodigo`) */
  kanbanGroupField?: string
  /** Campo a mostrar en la tarjeta si no hay slot `kanban-card` */
  kanbanTitleField?: string
  /** Campo único estable para `:key` en listas */
  kanbanRowKeyField?: string
  /** Permite arrastrar tarjetas entre columnas del kanban */
  kanbanDraggable?: boolean
  /** Si se define, solo las filas que devuelvan true serán arrastrables */
  kanbanIsRowDraggable?: (row: Record<string, unknown>) => boolean
  /** Si se define, valida si la fila puede soltarse en la columna destino */
  kanbanCanDrop?: (row: Record<string, unknown>, columnKey: string) => boolean
}

export interface DataTableEmits {
  'update:searchQuery': [value: string]
  'update:primarySearch': [value: string]
  'update:filters': [value: Record<string, any>]
  'update:currentPage': [value: number]
  'update:itemsPerPage': [value: number]
  'export': []
  'filter-change': [filterType: string, value: string | string[] | number | null]
  'clear-filters': []
  'page-change': [page: number]
  'items-per-page-change': [limit: number]
  'retry': []
  /** Fila seleccionada (tabla vía prop `onRowClick` o tarjeta Kanban) */
  'row-click': [row: Record<string, unknown>]
  /** Tarjeta kanban movida a otra columna (estado / bucket) */
  'kanban-move': [payload: { row: Record<string, unknown>; fromKey: string; toKey: string }]
} 
export interface HeaderResponse {
  data: Header[] | Record<string, Header>
  data_pagos?: Header[] | Record<string, Header>
  success: boolean,
  carga?: string,
  lista_embarque_url?: string
  lista_embarque_real_url?: string | null
  /** Fecha límite de pago (contenedor) - usado en cotización final */
  f_puerto?: string
  /** Fecha máxima de pago definida por Coordinación (YYYY-MM-DD) */
  fecha_maxima_pago?: string | null
  /** Fecha de cierre del contenedor (cut off) */
  f_cierre?: string
  /** Total diferencia entre lo pagado e impuestos + logística (cotización final, tab Pagos) */
  total_diferencia_impuestos_logistica?: string | number
  saldos?: string | number
  saldo_pendiente?: string | number
  saldo_a_favor?: string | number
  /** Base del portal clientes de la org del contenedor */
  url_clientes?: string
}