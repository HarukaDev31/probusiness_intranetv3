<template>
  <div ref="componentRootRef" class="w-full min-w-0 max-w-full" :class="filtersLayout === 'inline' ? 'overflow-hidden rounded-2xl bg-default shadow-[0_6px_20px_rgba(30,42,59,.06)]' : ''" data-manual-capture="data-table">

    <!-- Sticky Top Section -->
    <div v-if="!showTopSection" class="sticky top-0 z-40" :class="filtersLayout === 'inline' ? 'bg-default' : 'bg-[#f0f4f9] dark:bg-gray-900'">
  <slot name="filters" />
  <!-- Modo "inline": buscador, filtros y contador en una sola barra (en vez del panel «Filtros») -->
  <template v-if="!$slots.filters && filtersLayout === 'inline'">
    <div
      v-if="showPrimarySearch || showFilters || $slots.actions || inlineCountText"
      class="flex flex-wrap items-center gap-3 border-b border-default p-4"
      data-manual-capture="data-table-inline-filters"
    >
      <UInput
        v-if="showPrimarySearch"
        :model-value="primarySearchInternal"
        :placeholder="primarySearchPlaceholder || translations.primarySearchPlaceholder"
        class="min-w-60 flex-1"
        icon="i-heroicons-magnifying-glass"
        @update:model-value="onPrimarySearchChange"
      />
      <template v-if="showFilters">
        <template v-for="filter in displayedFilterConfig" :key="filter.key">
          <UInput
            v-if="filter.type === 'date'"
            type="date"
            :model-value="filtersValue?.[filter.key] ?? ''"
            :aria-label="filter.label"
            :title="filter.label"
            class="w-36"
            @update:model-value="(value) => handleFilterChange(filter.key, value)"
          />
          <UInput
            v-else-if="filter.type === 'number' || filter.type === 'text'"
            :type="filter.type === 'number' ? 'number' : 'text'"
            :model-value="filtersValue?.[filter.key] ?? ''"
            :placeholder="filter.placeholder"
            :aria-label="filter.label"
            class="w-40"
            @update:model-value="(value) => handleFilterChange(filter.key, value)"
          />
          <USelect
            v-else-if="filter.multipleAsCsv"
            :model-value="csvToList(filtersValue?.[filter.key])"
            :items="(filter.options || []).filter((o) => o.value !== 'todos')"
            value-key="value"
            label-key="label"
            multiple
            :aria-label="filter.label"
            :placeholder="filter.options?.find((o) => o.value === 'todos')?.label ?? filter.placeholder"
            class="w-52"
            :ui="filterSelectUi"
            @update:model-value="(value) => handleFilterChange(filter.key, listToCsv(value))"
          />
          <USelect
            v-else
            :model-value="(filtersValue && filtersValue[filter.key]) ?? (filter.options?.[0]?.value) ?? ''"
            :items="filter.options"
            value-key="value"
            label-key="label"
            :aria-label="filter.label"
            :placeholder="filter.placeholder"
            class="w-52"
            :ui="filterSelectUi"
            @update:model-value="(value) => handleFilterChange(filter.key, value)"
          />
          <span v-if="filter.type === 'date' && filter.separatorAfter" class="-mx-1 text-sm text-muted">{{ filter.separatorAfter }}</span>
        </template>
        <UButton
          v-if="hasActiveInlineFilters"
          color="primary"
          variant="link"
          label="Limpiar"
          @click="handleClearFilters"
        />
      </template>
      <slot name="actions" />
      <span v-if="showPrimarySearch || showFilters || inlineCountText" class="ml-auto whitespace-nowrap text-sm text-muted">{{ inlineCountText || `${totalRecords} ${totalRecords === 1 && translations.resultados === 'resultados' ? 'resultado' : translations.resultados}` }}</span>
    </div>
    <slot name="inline-extra" />
  </template>
  <template v-else-if="!$slots.filters">
    <div class="flex flex-col md:flex-row flex-wrap gap-4" :class="isV3 ? 'px-0 py-4' : 'p-0 md:p-4'" data-manual-capture="data-table-toolbar">
      <div class="w-full lg:w-full flex flex-col md:flex-row items-start md:items-center md:justify-between gap-1 md:gap-3 items-center">
        <PageHeader :title="displayedTitle" :subtitle="subtitle" :icon="icon" :align-subtitle="alignSubtitle" :hide-back-button="hideBackButton" @back="goBack">
          <template v-if="$slots['back-extra']" #back-extra>
            <slot name="back-extra" />
          </template>
          <template v-if="$slots['title-below']" #subtitle>
            <slot name="title-below" />
          </template>
        </PageHeader>

        <!-- Headers (showHeaders): desactivados temporalmente -->
        <!--
        <div v-if="showHeaders" class="bg-transparent border-b border-gray-200 dark:border-gray-700 w-full lg:mt-0 block lg:hidden">
          <div class="overflow-visible">
            <div class="flex flex-wrap items-center md:gap-3 justify-center">
              <div v-for="header in headers" :key="header.value" class="inline-flex items-center gap-1 mr-3">
                <span class="text-xs lg:text-sm text-gray-600 dark:text-gray-400">
                  {{ header.label }}:
                </span>
                <UBadge :label="header.value || 'N/A'" color="neutral" variant="outline" size="sm"
                  class="font-medium text-xs" />
              </div>
            </div>
          </div>
        </div>
        -->

        <!-- Search and Actions -->
        <div
          class="flex flex-wrap items-center w-full lg:w-auto"
          :class="prominentToolbar
            ? 'gap-2 rounded-xl border-2 border-primary bg-white p-2 shadow-md dark:bg-gray-800'
            : 'lg:flex-row gap-1 md:gap-3'"
        >
          <div v-if="showPrimarySearch" class="flex items-center gap-2 w-full lg:w-auto" :class="prominentToolbar ? 'h-12' : isV3 ? 'h-11' : 'h-10'">
            <label v-if="showPrimarySearchLabel"
              class="text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">{{ translations.primarySearchLabel }}:</label>
            <UInput :model-value="primarySearchInternal" :placeholder="primarySearchPlaceholder || translations.primarySearchPlaceholder"
              :class="prominentToolbar ? 'w-full min-w-[18rem] md:w-96' : isV3 ? 'w-full min-w-[16rem] md:w-80' : 'flex-1 h-5 min-w-0 md:h-10 lg:h-10'"
              :ui="prominentToolbar ? { base: 'h-12 text-base bg-orange-50 dark:bg-gray-900' } : isV3 ? { base: 'h-11 rounded-xl bg-default text-sm' } : { base: 'h-7 md:h-10 lg:h-10' }"
              @update:model-value="onPrimarySearchChange">
              <template #leading>
                <UIcon name="i-heroicons-magnifying-glass" class="text-gray-400" />
              </template>
            </UInput>
          </div>

          <UButton v-if="showExport" :label="translations.export" icon="i-heroicons-arrow-up-tray"
            :color="isV3 ? 'neutral' : undefined"
            :variant="isV3 ? 'outline' : undefined"
            :ui="isV3 ? { leadingIcon: 'text-primary' } : undefined"
            :class="isV3
              ? 'h-11 rounded-xl bg-default px-4 font-medium w-full lg:w-auto hidden md:flex'
              : 'h-8 md:h-11 font-normal bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-100 w-full lg:w-auto hidden md:flex'"
            @click="handleExport" />
            <div class="flex items-center md:gap-2 relative md:w-full lg:w-auto">
              <div ref="filtersButtonRef" class="w-auto lg:w-auto">
                <UButton v-if="showFilters"
                  :label="isMobile ? '' : translations.filters"
                  :aria-label="translations.filters"
                  :title="translations.filters"
                  icon="i-heroicons-funnel"
                  :class="prominentToolbar
                    ? 'h-12 px-4 text-base font-semibold border border-primary bg-white text-gray-900 hover:bg-orange-50 dark:bg-gray-900 dark:text-gray-100'
                    : ['h-8 md:h-11 font-normal bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-100', isMobile ? 'w-10 p-0 ml-0 justify-center gap-0' : 'w-full lg:w-auto']"
                  @click="showFiltersPanel = !showFiltersPanel" />
              </div>

              <!-- Desktop: keep inline absolute panel to preserve original behavior on large screens -->
              <div v-if="showFiltersPanel && showFilters && typeof isMobile !== 'undefined' && !isMobile"
                ref="filtersPanelRef"
                class="filters-panel absolute top-full right-0 mt-2 w-full lg:w-[38rem] max-w-[90vw] lg:max-w-none bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 p-4 max-h-[90vh] overflow-visible"
                @click.stop>
                <div class="grid grid-cols-1 lg:grid-cols-1 gap-4 p-2">
                  <div v-for="filter in displayedFilterConfig" :key="filter.key" class="field grid grid-cols-1 lg:grid-cols-[8rem_minmax(14rem,1fr)] gap-x-4 gap-y-1 items-center">
                    <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {{ filter.label }}
                    </label>
                    <!-- Filtro de tipo date: UCalendar en popover -->
                    <UPopover v-if="filter.type === 'date'" :open="undefined">
                      <UButton
                        color="neutral"
                        variant="outline"
                        icon="i-lucide-calendar"
                        class="w-full justify-start"
                        :class="{ 'text-gray-400 dark:text-gray-500': !(filtersValue && filtersValue[filter.key]) }"
                      >
                        {{ (filtersValue && filtersValue[filter.key]) ? filterValueToDisplayLabel(filtersValue[filter.key]) : (filter.placeholder || 'Seleccionar fecha') }}
                      </UButton>
                      <template #content>
                        <UCalendar
                          :model-value="filterValueToCalendarDate(filtersValue && filtersValue[filter.key])"
                          @update:model-value="(d) => handleFilterChange(filter.key, calendarDateToFilterValue(d))"
                          class="p-2"
                        />
                      </template>
                    </UPopover>
                    <!-- Multi-select -->
                    <USelect
                      v-else-if="filter.multipleAsCsv"
                      :model-value="csvToList(filtersValue?.[filter.key])"
                      :items="(filter.options || []).filter((o) => o.value !== 'todos')"
                      value-key="value"
                      label-key="label"
                      multiple
                      :aria-label="filter.label"
                      :placeholder="filter.options?.find((o) => o.value === 'todos')?.label ?? filter.placeholder"
                      class="w-full"
                      :ui="filterSelectUi"
                      @click.stop
                      @focus="handleSelectOpen"
                      @blur="handleSelectClose"
                      @update:model-value="(value) => handleFilterChange(filter.key, listToCsv(value))"
                    />
                    <USelect
                      v-else-if="filter.multiple"
                      :model-value="Array.isArray(filtersValue?.[filter.key]) ? filtersValue[filter.key] : []"
                      :items="filter.options"
                      value-key="value"
                      label-key="label"
                      multiple
                      :placeholder="filter.placeholder"
                      class="w-full"
                      :ui="filterSelectUi"
                      @update:model-value="(value) => handleFilterChange(filter.key, value)"
                      @click.stop
                      @focus="handleSelectOpen"
                      @blur="handleSelectClose"
                    />
                    <UInput
                      v-else-if="filter.type === 'number' || filter.type === 'text'"
                      :model-value="filtersValue?.[filter.key] ?? ''"
                      :type="filter.type === 'number' ? 'number' : 'text'"
                      :placeholder="filter.placeholder"
                      class="w-full"
                      @update:model-value="(value) => handleFilterChange(filter.key, value)"
                      @click.stop
                    />
                    <!-- Filtro de tipo select: model-value no vacío (fallback primera opción) para cumplir SelectItem -->
                    <USelect
                      v-else
                      :model-value="(filtersValue && filtersValue[filter.key]) ?? (filter.options?.[0]?.value) ?? ''"
                      :items="filter.options"
                      value-key="value"
                      label-key="label"
                      :placeholder="filter.placeholder"
                      class="w-full min-w-0"
                      :ui="filterSelectUi"
                      @update:model-value="(value) => handleFilterChange(filter.key, value)"
                      @click.stop
                      @focus="handleSelectOpen"
                      @blur="handleSelectClose"
                    />
                  </div>
                </div>

                <!-- Footer actions for filters (design similar to screenshot) -->
                <div class="mt-2 pt-3 border-t border-gray-200 dark:border-gray-700 px-2">
                  <div class="flex items-center justify-between">
                    <!-- Left: prominent clear filters button -->
                    <UButton
                      icon="i-heroicons-x-mark"
                      class="h-8 bg-amber-50 dark:bg-amber-900 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-800 border-0"
                      :label="translations.clearFilters"
                      @click="handleClearFilters"
                    />

                    <!-- Right: close link-style button -->
                    <button type="button" class="text-sm text-gray-600 dark:text-gray-300 hover:underline" @click="showFiltersPanel = false">
                      {{ translations.close }}
                    </button>
                  </div>
                </div>
              </div>

              <!-- Mobile: teleport the filters panel to body to avoid clipping; only active when isMobile === true -->
              <teleport to="body" v-if="showFiltersPanel && showFilters && typeof isMobile !== 'undefined' && isMobile">
                <!-- Overlay: usando utilidades Tailwind para color y backdrop; mantenemos la clase antigua para compatibilidad -->
                <div class="filters-overlay fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[990]" @click="showFiltersPanel = false"></div>

                <!-- Panel móvil: utilidades Tailwind para fondo, dark-mode, tamaño y scroll; mantenemos la clase antigua para reglas legacy -->
                <div ref="filtersPanelRef" class="filters-panel-mobile fixed left-4 right-4 top-[12vh] max-h-[calc(100vh-16vh)] mx-auto z-[1000] bg-gray-100 text-gray-800 dark:bg-slate-900 dark:text-slate-100 rounded-xl shadow-lg overflow-y-auto p-3" @click.stop>
                  <!-- Nota: este panel usa utilidades Tailwind (bg / dark:bg / z-index / spacing) para asegurar comportamiento claro/oscuro -->
                  <div class="sticky top-0 bg-transparent pb-2 mb-2 z-10 flex items-center justify-between">
                    <div class="text-sm font-medium text-gray-800 dark:text-gray-200">{{ translations.filters }}</div>
                    <button type="button" class="filters-close bg-transparent border-0 text-lg p-1" @click="showFiltersPanel = false">✕</button>
                  </div>

                  <div class="grid grid-cols-1 lg:grid-cols-1 gap-4 p-2">
                    <div v-for="filter in displayedFilterConfig" :key="filter.key" class="field grid grid-cols-1 lg:grid-cols-[8rem_minmax(14rem,1fr)] gap-x-4 gap-y-1 items-center">
                      <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {{ filter.label }}
                      </label>
                      <UPopover v-if="filter.type === 'date'" :open="undefined">
                        <UButton
                          color="neutral"
                          variant="outline"
                          icon="i-lucide-calendar"
                          class="w-full justify-start"
                          :class="{ 'text-gray-400 dark:text-gray-500': !(filtersValue && filtersValue[filter.key]) }"
                        >
                          {{ (filtersValue && filtersValue[filter.key]) ? filterValueToDisplayLabel(filtersValue[filter.key]) : (filter.placeholder || 'Seleccionar fecha') }}
                        </UButton>
                        <template #content>
                          <UCalendar
                            :model-value="filterValueToCalendarDate(filtersValue && filtersValue[filter.key])"
                            @update:model-value="(d) => handleFilterChange(filter.key, calendarDateToFilterValue(d))"
                            class="p-2"
                          />
                        </template>
                      </UPopover>
                      <USelect
                        v-else-if="filter.multipleAsCsv"
                        :model-value="csvToList(filtersValue?.[filter.key])"
                        :items="(filter.options || []).filter((o) => o.value !== 'todos')"
                        value-key="value"
                        label-key="label"
                        multiple
                        :aria-label="filter.label"
                        :placeholder="filter.options?.find((o) => o.value === 'todos')?.label ?? filter.placeholder"
                        class="w-full"
                        :ui="filterSelectUi"
                        @click.stop
                        @focus="handleSelectOpen"
                        @blur="handleSelectClose"
                        @update:model-value="(value) => handleFilterChange(filter.key, listToCsv(value))"
                      />
                      <USelect
                        v-else-if="filter.multiple"
                        :model-value="Array.isArray(filtersValue?.[filter.key]) ? filtersValue[filter.key] : []"
                        :items="filter.options"
                        value-key="value"
                        label-key="label"
                        multiple
                        :placeholder="filter.placeholder"
                        class="w-full"
                        :ui="filterSelectUi"
                        @update:model-value="(value) => handleFilterChange(filter.key, value)"
                        @click.stop
                        @focus="handleSelectOpen"
                        @blur="handleSelectClose"
                      />
                      <UInput
                        v-else-if="filter.type === 'number' || filter.type === 'text'"
                        :model-value="filtersValue?.[filter.key] ?? ''"
                        :type="filter.type === 'number' ? 'number' : 'text'"
                        :placeholder="filter.placeholder"
                        class="w-full"
                        @update:model-value="(value) => handleFilterChange(filter.key, value)"
                        @click.stop
                      />
                      <USelect
                        v-else
                        :model-value="(filtersValue && filtersValue[filter.key]) ?? (filter.options?.[0]?.value) ?? ''"
                        :items="filter.options"
                        value-key="value"
                        label-key="label"
                        :placeholder="filter.placeholder"
                        class="w-full min-w-0"
                        :ui="filterSelectUi"
                        @update:model-value="(value) => handleFilterChange(filter.key, value)"
                        @click.stop
                        @focus="handleSelectOpen"
                        @blur="handleSelectClose"
                      />
                    </div>
                  </div>

                  <div class="mt-2 pt-3 border-t border-gray-200 dark:border-gray-700 px-2">
                    <div class="flex items-center justify-between">
                      <UButton
                        icon="i-heroicons-x-mark"
                        class="h-8 bg-amber-50 dark:bg-amber-900 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-800 border-0"
                        :label="translations.clearFilters"
                        @click="handleClearFilters"
                      />
                      <button type="button" class="text-sm text-gray-600 dark:text-gray-300 hover:underline" @click="showFiltersPanel = false">
                        {{ translations.close }}
                      </button>
                    </div>
                  </div>
                </div>
              </teleport>
              <!-- Export Button -->

              <slot name="actions" />
              <!--Show New Button-->
              <div class="flex w-full lg:w-auto">
                <div v-if="showNewButton && isDesktop" class="hidden md:block w-full">
                  <UButton :label="newButtonLabel || 'Nuevo'" icon="i-heroicons-plus" color="primary"
                    class="h-11 flex-1 font-normal w-full lg:w-auto" @click="onNewButtonClick" />
                </div>
              </div>
          </div>
        </div>
        <div v-if="showNewButton && isMobile" class="md:hidden w-full">
          <UButton :label="newButtonLabel || 'Nuevo'" icon="i-heroicons-plus" color="primary"
            class="h-8 flex-1 font-normal w-full lg:w-auto" @click="onNewButtonClick" />

        </div>
      </div>
    </div>
    </template>

      <!-- Desktop headers: desactivados temporalmente
      <div v-if="showHeaders" class="hidden lg:block bg-transparent border-b border-gray-200 dark:border-gray-700">
        <div class="px-4 lg:px-6 py-3">
          <div class="flex flex-wrap items-center gap-3">
            <div v-for="header in headers" :key="header.value" class="inline-flex items-center gap-2 mr-4">
              <span class="text-xs lg:text-sm text-gray-600 dark:text-gray-400">
                {{ header.label }}:
              </span>
              <UBadge :label="header.value || 'N/A'" color="neutral" variant="outline" size="sm"
                class="font-medium text-xs" />
            </div>
          </div>
        </div>
      </div>
      -->

      <!-- Body Top Slot (compact on mobile) -->
      <div class="flex flex-col w-full min-w-0 overflow-visible px-0 py-0 md:px-4 sm:py-4 text-xs sm:text-sm gap-2" v-if="showBodyTop && !isV3">
        <slot name="body-top" />
      </div>
    </div>

    <!-- Variante v3: una sola tarjeta (pestañas + tabla + paginación). En el resto de variantes el wrapper no genera caja. -->
    <div :class="isV3 ? 'overflow-hidden rounded-2xl bg-default shadow-[0_6px_20px_rgba(30,42,59,.06)]' : 'contents'">
    <div v-if="showBodyTop && isV3" class="w-full min-w-0 border-b border-default px-4 pt-1" data-manual-capture="data-table-tabs">
      <slot name="body-top" />
    </div>

    <!-- Toolbar: Tabla / Kanban (solo módulos que activen `showKanban`) -->
    <div
      v-if="showKanban"
      class="flex justify-end border-b border-gray-200 bg-[#f0f4f9] px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
    >
      <div class="inline-flex rounded-lg bg-slate-200/90 p-0.5 dark:bg-slate-800">
        <button
          type="button"
          class="rounded-md px-3 py-1.5 text-xs font-medium transition"
          :class="
            listViewMode === 'table'
              ? 'bg-gray-100 text-gray-800 shadow-sm dark:bg-gray-600 dark:text-gray-100'
              : 'text-gray-500 dark:text-gray-400'
          "
          @click="listViewMode = 'table'"
        >
          Tabla
        </button>
        <button
          type="button"
          class="rounded-md px-3 py-1.5 text-xs font-medium transition"
          :class="
            listViewMode === 'kanban'
              ? 'bg-gray-100 text-gray-800 shadow-sm dark:bg-gray-600 dark:text-gray-100'
              : 'text-gray-500 dark:text-gray-400'
          "
          @click="listViewMode = 'kanban'"
        >
          Kanban
        </button>
      </div>
    </div>

    <!-- Kanban: buckets precalculados en un solo recorrido O(n) -->
    <div
      v-if="showKanban && listViewMode === 'kanban'"
      ref="tableWrapperRef"
      class="table-scroll-container relative border-t border-gray-100 dark:border-gray-800"
      :style="tableScrollStyle"
    >
      <div
        v-if="isTableLoading"
        class="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-white/75 dark:bg-gray-900/75"
        aria-live="polite"
        aria-busy="true"
      >
        <UIcon name="i-heroicons-arrow-path" class="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400" />
        <span class="ml-2 text-sm text-gray-700 dark:text-gray-200">{{ translations.loading }}</span>
      </div>
      <div class="flex h-full min-h-[260px] gap-3 overflow-x-auto p-4">
        <div
          v-for="col in kanbanBuckets.cols"
          :key="col.key"
          class="flex w-52 shrink-0 flex-col rounded-xl border border-gray-200 bg-gray-50/90 dark:border-gray-700 dark:bg-gray-900/50"
          :class="
            kanbanDraggable && kanbanDragOverKey === col.key
              ? 'ring-2 ring-primary-400 ring-offset-1 dark:ring-primary-500'
              : ''
          "
          @dragover.prevent="onKanbanColumnDragOver($event, col.key)"
          @dragleave="onKanbanColumnDragLeave(col.key)"
          @drop.prevent="onKanbanColumnDrop($event, col.key)"
        >
          <div
            class="flex items-center justify-between border-b border-gray-200 px-2 py-2 dark:border-gray-700"
          >
            <span
              class="text-[11px] font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300"
            >
              {{ col.label }}
            </span>
            <span class="text-[10px] font-medium text-gray-400">
              {{ kanbanBuckets.buckets[col.key]?.length ?? 0 }}
            </span>
          </div>
          <div class="flex max-h-[calc(100vh-320px)] flex-1 flex-col gap-2 overflow-y-auto p-2">
            <component
              :is="kanbanDraggable ? 'div' : 'button'"
              v-for="(row, ridx) in kanbanBuckets.buckets[col.key]"
              :key="kanbanRowKey(row as Record<string, unknown>, ridx)"
              :type="kanbanDraggable ? undefined : 'button'"
              :draggable="kanbanRowIsDraggable(row as Record<string, unknown>)"
              class="w-full rounded-lg border border-gray-200 bg-gray-100 p-2.5 text-left transition dark:border-gray-600 dark:bg-gray-800"
              :class="
                kanbanRowIsDraggable(row as Record<string, unknown>)
                  ? 'cursor-grab active:cursor-grabbing hover:border-blue-400 hover:shadow-sm'
                  : 'cursor-pointer hover:border-blue-400 hover:shadow-sm'
              "
              @click="onKanbanCardClick(row as Record<string, unknown>)"
              @dragstart="onKanbanCardDragStart($event, row as Record<string, unknown>, col.key)"
              @dragend="onKanbanCardDragEnd"
            >
              <slot name="kanban-card" :row="row" :column="col">
                <p class="text-[11px] font-medium leading-snug text-gray-800 dark:text-gray-100">
                  {{ (row as Record<string, unknown>)?.[kanbanTitleField] ?? '—' }}
                </p>
              </slot>
            </component>
          </div>
        </div>
        <div
          v-if="kanbanBuckets.otros.length"
          class="flex w-52 shrink-0 flex-col rounded-xl border border-amber-200 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/40"
        >
          <div class="flex items-center justify-between border-b border-amber-200 px-2 py-2 dark:border-amber-900">
            <span class="text-[11px] font-semibold text-amber-900 dark:text-amber-200">Otros</span>
            <span class="text-[10px] font-medium text-amber-700 dark:text-amber-300">
              {{ kanbanBuckets.otros.length }}
            </span>
          </div>
          <div class="flex max-h-[calc(100vh-320px)] flex-1 flex-col gap-2 overflow-y-auto p-2">
            <button
              v-for="(row, ridx) in kanbanBuckets.otros"
              :key="kanbanRowKey(row as Record<string, unknown>, ridx)"
              type="button"
              class="w-full cursor-pointer rounded-lg border border-amber-200 bg-gray-100 p-2.5 text-left transition hover:border-amber-400 dark:border-amber-900 dark:bg-gray-800"
              @click="onKanbanCardClick(row as Record<string, unknown>)"
            >
              <slot
                name="kanban-card"
                :row="row"
                :column="{ key: '__otros__', label: 'Otros' }"
              >
                <p class="text-[11px] font-medium text-gray-800 dark:text-gray-100">
                  {{ (row as Record<string, unknown>)?.[kanbanTitleField] ?? '—' }}
                </p>
              </slot>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Table Section (sin overflow-hidden en el wrapper para que position:sticky del thead funcione) -->
    <div
      v-else
      class="relative w-full min-w-0 max-w-full"
      ref="tableWrapperRef"
      style="width: 100%;"
    >
      <!-- Sombra izquierda -->
      <div 
        v-if="showLeftIndicator"
        class="scroll-shadow scroll-shadow-left"
      ></div>
      <!-- Sombra derecha -->
      <div 
        v-if="showRightIndicator"
        class="scroll-shadow scroll-shadow-right"
      ></div>
      
      <div 
        data-manual-capture="data-table-grid"
        ref="tableContainerRef"
        class="table-scroll-container"
        :class="{ 'is-h-scroll': !isTableNarrow, 'sticky-last-column': stickyLastColumn, 'flat-table': filtersLayout === 'inline' || isV3 }"
        :style="tableScrollStyle"
        @mousemove="onTableMouseMove"
        @mouseleave="onTableMouseLeave"
        @scroll="onTableScroll"
      >
        <UTable ref="utableRef" :data="filteredData" sticky :columns="displayedColumns" :loading="isTableLoading"
          :class="['', isTableNarrow ? ['utable-narrow', { 'utable-full': fullWidth }] : 'min-w-full']"   :meta="tableMeta"
          :ui="isV3 ? flatTableV3Ui : filtersLayout === 'inline' ? flatTableUi : Object.keys(tableMeta).length>0?{
            // Importante: quitar overflow del root interno de UTable.
            // Si el root tiene overflow-* pero el scroll real ocurre en .table-scroll-container, sticky no se activa.
            root: 'relative overflow-visible',
            th: 'sticky top-0 z-30 font-normal text-xs lg:text-sm px-2 py-1 md:px-4 md:py-3.5 bg-[#f0f4f9] dark:bg-gray-900',
            thead: 'z-20 bg-[#f0f4f9] dark:bg-gray-900 h-10 md:h-15 border-b border-slate-300/50 dark:border-slate-600/50',
            td: 'bg-white dark:bg-gray-800 dark:text-gray-100 p-2 lg:p-4 text-xs lg:text-sm',
            tr: 'border-[#f0f4f9] dark:border-gray-900',
          }:{
            root: 'relative overflow-visible',
            base: 'min-w-full',
            tbody: 'border-separate border-spacing-y-6',
            td: 'bg-white dark:bg-gray-800 dark:text-gray-100 p-2 lg:p-4 text-xs lg:text-sm',
            th: 'sticky top-0 z-30 font-medium text-xs lg:text-sm font-normal px-2 py-1 md:px-4 md:py-3.5 bg-[#f0f4f9] dark:bg-gray-900',
            thead: 'z-20 bg-[#f0f4f9] dark:bg-gray-900 h-10 md:h-15 border-b border-slate-300/50 dark:border-slate-600/50',
            tr: 'border-[#f0f4f9] dark:border-gray-900',
          }"
          >
         
        <template #loading>
          <div v-if="props.showSkeleton">
            <slot name="skeleton">
              <div class="mb-4">
                <div class="flex items-center gap-3 mb-2">
                  <USkeleton v-for="c in (props.skeletonCols || Math.max(1, displayedColumns.length))" :key="`h-${c}`" class="h-4 w-full rounded bg-gray-200 dark:bg-gray-700" />
                </div>
              </div>
              <div class="space-y-3">
                <div v-for="r in (props.skeletonRows || 6)" :key="`row-${r}`" class="grid gap-3" :style="{ gridTemplateColumns: `repeat(${props.skeletonCols || Math.max(1, displayedColumns.length)}, minmax(0, 1fr))` }">
                  <USkeleton v-for="c in (props.skeletonCols || Math.max(1, displayedColumns.length))" :key="`c-${r}-${c}`" class="h-8 w-full rounded bg-gray-200 dark:bg-gray-700" />
                </div>
              </div>
            </slot>
          </div>
          <div v-else class="flex items-center justify-center py-8">
            <UIcon name="i-heroicons-arrow-path" class="animate-spin w-6 h-6 mr-2" />
            <span>{{ translations.loading }}</span>
          </div>
        </template>

        <template #empty>
          <div class="text-center py-8">
            <UIcon name="i-heroicons-inbox" class="mx-auto h-12 w-12 text-gray-400" />
            <h3 class="mt-2 text-sm font-semibold text-gray-800 dark:text-gray-100">{{ translations.emptyTitle }}</h3>
            <p class="mt-1 text-sm text-gray-500">
              {{ emptyStateMessage || translations.emptyMessage }}
            </p>
          </div>
        </template>

        <template #expanded="{ row }">
          <pre>{{ row.original }}</pre>
        </template>
      </UTable>
      </div>
    </div>

    <!-- Sticky Bottom Section - Pagination -->
    <div
      v-if="showBottomSection && (!showKanban || listViewMode === 'table')"
      class="md:sticky bottom-0 z-39"
      :class="filtersLayout === 'inline' || isV3 ? 'border-t border-default bg-default' : 'bg-[#f0f4f9] dark:bg-gray-900'"
    >
      <div class="flex flex-col lg:flex-row items-start lg:items-center justify-between p-4 gap-4">
        <div class="text-xs lg:text-sm text-gray-700 dark:text-gray-300 text-center lg:text-left w-full lg:w-auto">
          {{ translations.showing }} {{ ((currentPage || 1) - 1) * (itemsPerPage || 100) + 1 }} {{translations.a}} {{ Math.min((currentPage || 1) *
            (itemsPerPage || 100), totalRecords) }}
          {{ translations.de }} {{ totalRecords }} {{ translations.resultados }}
        </div>
        <div class="flex flex-col lg:flex-row items-center gap-4 w-full lg:w-auto" v-if="showPagination">
          <div class="flex items-center gap-2 justify-center lg:justify-start hidden md:flex">
            <label class="text-xs lg:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">{{ translations.perPage }}</label>
            <USelect :model-value="itemsPerPage" :items="resolvedPaginationOptions" placeholder="10" class="w-20"
              @update:model-value="(value: any) => onItemsPerPageChange(Number(value))" />
            <span class="text-xs lg:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">{{ translations.resultados }}</span>
          </div>
          <UPagination v-if="totalRecords > 0" v-model:page="currentPageModel" :total="totalRecords"
            :items-per-page="itemsPerPage" class="flex justify-center lg:justify-end"
            
            />
        </div>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { h, resolveComponent, computed, ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import type { DataTableProps, DataTableEmits } from '../types/data-table'
import { useDataTable } from '../composables/useDataTable'
import { DATA_TABLE_DEFAULTS, PAGINATION_OPTIONS } from '../constants/data-table'
import { useUserRole } from '~/composables/auth/useUserRole'
import {
  applyEnglishTableHeaders,
  TABLE_HEADERS_EN,
  translateTableText,
  usesEnglishTableHeaders,
} from '~/constants/table-headers-i18n'
const { currentRole } = useUserRole()
import { formatDateForInput, formatDateForDisplay } from '../utils/data-table'
import { parseDate } from '@internationalized/date'
import type { CalendarDate } from '@internationalized/date'
import { setContentNarrow } from '../composables/usePageLayout'
import { navigateTo, useRouter } from '#imports'
const UButton = resolveComponent('UButton')
import { useIsDesktop } from '~/composables/useResponsive'
const { isDesktop } = useIsDesktop()

// Props
const props = withDefaults(defineProps<DataTableProps>(), {
  ...DATA_TABLE_DEFAULTS,
  showKanban: false,
  kanbanGroupField: 'estadoCodigo',
  kanbanColumns: () => [],
  kanbanTitleField: 'titulo',
  kanbanRowKeyField: 'codigo',
  kanbanDraggable: false
})

const useEnglishHeaders = computed(() => !props.keepSpanishHeaders && usesEnglishTableHeaders(currentRole.value))
const displayedTitle = computed(() => (props.keepSpanishHeaders ? props.title : translateTableText(props.title || '', currentRole.value) || props.title))
const displayedColumns = computed(() => (props.keepSpanishHeaders ? props.columns || [] : applyEnglishTableHeaders(props.columns || [], currentRole.value)))

/** Modo "inline": tabla plana dentro de una sola tarjeta (filas separadas por líneas finas, sin tarjetas por fila). */
const flatTableUi = {
  root: 'relative overflow-visible',
  base: 'min-w-full',
  thead: 'z-20 bg-default',
  th: 'bg-default px-3 py-3.5 text-xs font-medium uppercase tracking-wider text-muted',
  tbody: '[&>tr]:border-t [&>tr]:border-default [&>tr]:transition-colors [&>tr:hover]:bg-elevated/40',
  tr: 'border-default',
  td: 'bg-transparent px-3 py-3.5 text-sm text-default'
}

const isV3 = computed(() => props.variant === 'v3')

/** Variante v3: igual que la plana, pero con encabezados en minúscula normal (sin mayúsculas ni espaciado). */
const flatTableV3Ui = {
  ...flatTableUi,
  th: 'bg-default px-4 py-3 text-xs font-normal text-muted',
  td: 'bg-transparent px-4 py-3.5 text-sm text-default'
}

/** Evita ambigüedad con otros `loading` en plantilla; fuerza booleano para UTable */
const isTableLoading = computed(() => Boolean(props.loading))

const resolvedPaginationOptions = computed(() =>
  props.paginationOptions?.length ? props.paginationOptions : PAGINATION_OPTIONS
)

const tableScrollStyle = computed(() => {
  if (props.fillViewport === false) {
    return 'max-height: calc(100vh - 250px); min-height: 0;'
  }
  return 'height: calc(100vh - 250px); max-height: calc(100vh - 250px); min-height: 280px;'
})

// Emits
const emit = defineEmits(['update:primarySearch', 'filter-change', 'update:filters', 'clear-filters', 'items-per-page-change', 'page-change', 'row-click', 'kanban-move'] )

/** Hay algún filtro del modo inline con un valor distinto del «todos» por defecto. */
const hasActiveInlineFilters = computed(() =>
  Object.values(props.filtersValue || {}).some((value) => {
    if (Array.isArray(value)) return value.length > 0
    return value !== undefined && value !== null && value !== '' && value !== 'todos' && value !== 'all'
  })
)

const filterSelectUi = {
  base: 'w-full text-left',
  value: 'text-left',
  placeholder: 'text-left',
  content: 'min-w-[var(--reka-select-trigger-width)] w-max max-w-[min(92vw,40rem)]',
  viewport: 'max-h-80',
  item: 'whitespace-nowrap',
  itemLabel: 'whitespace-nowrap'
}

// Computed writable para v-model:page
const currentPageModel = computed({
  get: () => props.currentPage,
  set: (value) => onPageChange(value)
})

watch(() => props.currentPage, (newPage: number | undefined) => {
  // Scroll hacia arriba cuando cambia la página
  scrollToTop()

  // If parent provided a prefetchNextPage callback, trigger prefetch for the next page
  try {
    const current = newPage || 1
    const next = current + 1
    const total = props.totalPages || props.totalRecords || undefined
    if (typeof props.prefetchNextPage === 'function') {
      // Only prefetch if we don't know total or next is within totalPages
      if (!total || (typeof total === 'number' && next <= (props.totalPages || total))) {
        // Fire-and-forget; swallow errors
        ;(props.prefetchNextPage as any)(next, props.itemsPerPage || 10).catch(() => {})
      }
    }
  } catch (e) {
    // ignore
  }
})

watch(() => props.itemsPerPage, (newLimit: number | undefined) => {
  // Scroll hacia arriba cuando cambia items per page
  scrollToTop()
  
  // When items per page changes, also attempt to prefetch the next page using current page
  try {
    const current = props.currentPage || 1
    const next = current + 1
    if (typeof props.prefetchNextPage === 'function') {
      ;(props.prefetchNextPage as any)(next, newLimit || 10).catch(() => {})
    }
  } catch (e) {
    // ignore
  }
})

// Composable
const {
  showFiltersPanel,
  filtersPanelRef,
  filtersButtonRef,
  isSelectOpen,
  filteredData,
  handleFilterChange,
    handleClearFilters,
  handleSelectOpen,
  handleSelectClose,
  handleExport,
  onPageChange,
  onItemsPerPageChange,
  filtersValue
} = useDataTable(props, emit)

/** Tabla vs Kanban (solo si `showKanban`) */
const listViewMode = ref<'table' | 'kanban'>('table')

/** El bloque DOM de la tabla (y `tableContainerRef`) solo existe cuando esto es true */
const tableViewActive = computed(() => !props.showKanban || listViewMode.value === 'table')

/**
 * Kanban: una pasada O(n) sobre `filteredData`.
 * Lista fija `kanbanColumns` evita recomputar únicos por render y mantiene orden estable.
 */
const kanbanBuckets = computed(() => {
  const cols = props.kanbanColumns ?? []
  const field = props.kanbanGroupField ?? 'estadoCodigo'
  const rows = filteredData.value ?? []
  const buckets: Record<string, unknown[]> = {}
  const otros: unknown[] = []
  for (const c of cols) {
    buckets[c.key] = []
  }
  for (const row of rows) {
    const raw = row?.[field]
    const k = raw != null ? String(raw) : ''
    if (Object.prototype.hasOwnProperty.call(buckets, k)) {
      buckets[k].push(row)
    } else {
      otros.push(row)
    }
  }
  return { buckets, otros, cols }
})

function kanbanRowKey(row: Record<string, unknown>, idx: number) {
  const f = props.kanbanRowKeyField ?? 'codigo'
  const v = row?.[f]
  if (v != null && String(v) !== '') {
    return String(v)
  }
  return `kanban-${idx}`
}

const KANBAN_ROW_MIME = 'application/x-datatable-kanban-row'

const kanbanDragOverKey = ref<string | null>(null)
const kanbanDraggingRow = ref<Record<string, unknown> | null>(null)
const kanbanDraggingFromKey = ref<string | null>(null)
let kanbanDidDrag = false

function kanbanRowIsDraggable(row: Record<string, unknown>): boolean {
  if (!props.kanbanDraggable) return false
  if (typeof props.kanbanIsRowDraggable === 'function') {
    return props.kanbanIsRowDraggable(row)
  }
  return true
}

function kanbanCanDropOnColumn(row: Record<string, unknown>, columnKey: string): boolean {
  if (typeof props.kanbanCanDrop === 'function') {
    return props.kanbanCanDrop(row, columnKey)
  }
  const field = props.kanbanGroupField ?? 'estadoCodigo'
  const current = row?.[field]
  return current == null || String(current) !== columnKey
}

function onKanbanCardDragStart(
  event: DragEvent,
  row: Record<string, unknown>,
  fromKey: string
) {
  if (!kanbanRowIsDraggable(row)) {
    event.preventDefault()
    return
  }
  kanbanDidDrag = false
  kanbanDraggingRow.value = row
  kanbanDraggingFromKey.value = fromKey
  event.dataTransfer?.setData(KANBAN_ROW_MIME, kanbanRowKey(row, 0))
  event.dataTransfer!.effectAllowed = 'move'
}

function onKanbanCardDragEnd() {
  kanbanDidDrag = true
  kanbanDraggingRow.value = null
  kanbanDraggingFromKey.value = null
  kanbanDragOverKey.value = null
  window.setTimeout(() => {
    kanbanDidDrag = false
  }, 0)
}

function onKanbanColumnDragOver(event: DragEvent, columnKey: string) {
  if (!props.kanbanDraggable || !kanbanDraggingRow.value) return
  if (!kanbanCanDropOnColumn(kanbanDraggingRow.value, columnKey)) {
    event.dataTransfer!.dropEffect = 'none'
    kanbanDragOverKey.value = null
    return
  }
  event.dataTransfer!.dropEffect = 'move'
  kanbanDragOverKey.value = columnKey
}

function onKanbanColumnDragLeave(columnKey: string) {
  if (kanbanDragOverKey.value === columnKey) {
    kanbanDragOverKey.value = null
  }
}

function onKanbanColumnDrop(event: DragEvent, columnKey: string) {
  const row = kanbanDraggingRow.value
  const fromKey = kanbanDraggingFromKey.value
  kanbanDragOverKey.value = null
  kanbanDraggingRow.value = null
  kanbanDraggingFromKey.value = null
  if (!row || !fromKey || fromKey === columnKey) return
  if (!kanbanCanDropOnColumn(row, columnKey)) return
  emit('kanban-move', { row, fromKey, toKey: columnKey })
}

function onKanbanCardClick(row: Record<string, unknown>) {
  if (kanbanDidDrag) return
  emit('row-click', row)
}

// Helpers para filtros de fecha con UCalendar (string <-> CalendarDate)
function filterValueToCalendarDate (value: string | undefined): CalendarDate | null {
  if (!value || typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  const iso = trimmed.includes('/') ? formatDateForInput(trimmed) : trimmed
  try {
    return parseDate(iso) as CalendarDate
  } catch {
    return null
  }
}
function calendarDateToFilterValue (d: CalendarDate | import('@internationalized/date').CalendarDateTime | import('@internationalized/date').ZonedDateTime | { start: unknown } | unknown[] | null | undefined): string {
  if (!d || Array.isArray(d) || typeof (d as { start?: unknown }).start !== 'undefined') return ''
  const date = d as { year: number; month: number; day: number }
  return `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`
}
function filterValueToDisplayLabel (value: string | undefined): string {
  if (!value || typeof value !== 'string') return ''
  return value.includes('/') ? value : formatDateForDisplay(value)
}

const router = useRouter()

// Aplicar clases dinámicas de tableMeta a TD y TH
const applyTableMetaClasses = () => {
  if (!props.tableMeta?.class) return
  
  nextTick(() => {
    const table = tableContainerRef.value?.querySelector('table')
    if (!table) return
    
    const { td: tdClassFn, th: thClassFn, tr: trClassFn } = props.tableMeta.class
    
    // Aplicar a TH (headers)
    if (typeof thClassFn === 'function') {
      table.querySelectorAll('thead th').forEach((th) => {
        const classes = thClassFn?.()
        if (classes && typeof classes === 'string') {
          th.className = classes + ' ' + th.className
        }
      })
    }
    
    // Aplicar a TD (celdas)
    if (typeof tdClassFn === 'function') {
      table.querySelectorAll('tbody tr').forEach((row, rowIdx) => {
        const rowData = filteredData.value?.[rowIdx]
        if (!rowData) return
        row.querySelectorAll('td').forEach((td) => {
          const classes = tdClassFn?.({ original: rowData, index: rowIdx })
          // Quita lo que se aplicó antes: Vue reutiliza las celdas y la clase de otra fila se quedaba pegada.
          const previous = td.dataset.metaClass
          if (previous) previous.split(' ').filter(Boolean).forEach((cls) => td.classList.remove(cls))
          if (classes && typeof classes === 'string') {
            classes.split(' ').filter(Boolean).forEach((cls) => td.classList.add(cls))
            td.dataset.metaClass = classes
          } else {
            delete td.dataset.metaClass
          }
        })
      })
    }
    
    // Aplicar a TR (filas) si aún no está aplicado
    if (typeof trClassFn === 'function') {
      table.querySelectorAll('tbody tr').forEach((row, rowIdx) => {
        const rowData = filteredData.value?.[rowIdx]
        if (!rowData) return
        const classes = trClassFn?.({ original: rowData, index: rowIdx })
        if (classes && typeof classes === 'string' && !row.className.includes(classes.split(' ')[0])) {
          row.className = classes + ' ' + row.className
        }
      })
    }
  })
}

// Observar cambios en filteredData y applicar meta clases
watch(() => [filteredData.value, props.tableMeta], () => {
  applyTableMetaClasses()
}, { deep: true })

// Root ref for visibility detection
const componentRootRef = ref<HTMLElement | null>(null)

// Internal primary search state (to avoid desync when parent uses v-show tabs)
const primarySearchInternal = ref<string>(props.primarySearchValue ?? props.searchQueryValue ?? '')

// Debounced primary search emission
const primarySearchTimer = ref<number | null>(null)
const debounceMs = computed(() => (props.searchDebounceMs ?? 300))

const emitSearchNow = (value: string) => {
  emit('update:primarySearch', value)
}

const onPrimarySearchChange = (value: string) => {
  primarySearchInternal.value = value
  const ms = debounceMs.value
  // If user wants no debounce, emit immediately
  if (!ms || ms <= 0) {
    emitSearchNow(value)
    return
  }

  // reset timer
  if (primarySearchTimer.value) {
    clearTimeout(primarySearchTimer.value)
    primarySearchTimer.value = null
  }

  // schedule emit
  primarySearchTimer.value = window.setTimeout(() => {
    emitSearchNow(value)
    primarySearchTimer.value = null
  }, ms)
}

// Keep internal state in sync if parent controls the prop
// Keep internal state in sync if parent controls either primarySearchValue or searchQueryValue
watch(() => props.primarySearchValue, (v) => {
  primarySearchInternal.value = v ?? props.searchQueryValue ?? ''
})
watch(() => props.searchQueryValue, (v) => {
  primarySearchInternal.value = v ?? props.primarySearchValue ?? ''
})

// Visibility polling: if component becomes hidden (e.g. v-show on parent tabs)
// We only clear the search when the route hasn't changed (i.e. likely a tab switch).
// If the route changed (navigated to detail), we keep the search so it can be restored when returning.
const _visibilityInterval = ref<number | null>(null)
const visibilityObserver = ref<MutationObserver | null>(null)
const visibilityChangeHandler = ref<(() => void) | null>(null)
const isRootHidden = () => {
  const el = componentRootRef.value
  if (!el) return false
  const style = window.getComputedStyle(el)
  if (style.display === 'none' || style.visibility === 'hidden') return true
  // offsetParent null is a reliable signal for display:none or removed from layout
  return el.offsetParent === null
}

onMounted(() => {
  // Prefer MutationObserver for immediate detection of display/style changes (v-show/v-if),
  // fall back to a small polling loop for environments where MutationObserver isn't available.
  const checkAndClear = () => {
    try {
      const hidden = isRootHidden()
      if (hidden && primarySearchInternal.value !== '') {
        primarySearchInternal.value = ''
        // Emit both typed variants and kebab-case variants so parents listening to any of them receive the update
        emit('update:primarySearch', '')
        ;(emit as any)('update:searchQuery', '')
        ;(emit as any)('update:primary-search', '')
        ;(emit as any)('update:search-query', '')
      }
    } catch (e) {
      // ignore
    }
  }

  try {
    if (typeof MutationObserver !== 'undefined' && componentRootRef.value) {
      // Observe only a few ancestors to avoid over-observing the full DOM tree.
      visibilityObserver.value = new MutationObserver(() => {
        checkAndClear()
      })

      let node: HTMLElement | null = componentRootRef.value
      let depth = 0
      // Observe root + a few ancestors where v-show/class toggles usually happen.
      while (node && depth < 4) {
        try {
          visibilityObserver.value.observe(node, { attributes: true, attributeFilter: ['style', 'class'] })
        } catch (e) {
          // ignore nodes that can't be observed
        }
        node = node.parentElement
        depth += 1
      }

      // Also listen to visibilitychange in case the document/tab is hidden
      visibilityChangeHandler.value = checkAndClear
      document.addEventListener('visibilitychange', visibilityChangeHandler.value)
    } else {
      // fallback to polling when MutationObserver is not available
      _visibilityInterval.value = window.setInterval(checkAndClear, 250)
    }
  } catch (err) {
    // If anything fails, ensure we have a polling fallback
    if (!_visibilityInterval.value) {
      _visibilityInterval.value = window.setInterval(checkAndClear, 250)
    }
  }

  // run an initial check right away
  checkAndClear()
})

onUnmounted(() => {
  // cleanup visibility observer / polling
  try {
    if (visibilityObserver.value) {
      visibilityObserver.value.disconnect()
      visibilityObserver.value = null
    }
    if (visibilityChangeHandler.value) {
      document.removeEventListener('visibilitychange', visibilityChangeHandler.value)
      visibilityChangeHandler.value = null
    }
  } catch (e) {
    // ignore
  }
  if (_visibilityInterval.value) {
    clearInterval(_visibilityInterval.value)
    _visibilityInterval.value = null
  }
  // clear pending search debounce timer if any
  try {
    if (primarySearchTimer.value) {
      clearTimeout(primarySearchTimer.value)
      primarySearchTimer.value = null
    }
  } catch (e) {
    // ignore
  }
})

// Referencias de la tabla
const tableContainerRef = ref<HTMLElement | null>(null)
const tableWrapperRef = ref<HTMLElement | null>(null)
const utableRef = ref<HTMLElement | null>(null)
const isTableNarrow = ref(false)

// Mobile detection - DEBE estar antes de las funciones de auto-scroll
const isMobileForScroll = ref(false)

// ============================================================================
// AUTO-SCROLL HORIZONTAL - Solo desktop
// ============================================================================
const autoScrollTimer = ref<ReturnType<typeof setInterval> | null>(null)
const SCROLL_SPEED = 12
const EDGE_ZONE = 100 // Zona de activación en píxeles desde el borde

const startAutoScroll = (direction: 'left' | 'right') => {
  // Detener cualquier scroll anterior
  stopAutoScroll()
  
  autoScrollTimer.value = setInterval(() => {
    const scrollableEl = findScrollableElement()
    if (!scrollableEl) return
    
    const maxScroll = scrollableEl.scrollWidth - scrollableEl.clientWidth
    const currentScroll = scrollableEl.scrollLeft
    
    if (direction === 'right' && currentScroll < maxScroll) {
      scrollableEl.scrollLeft = Math.min(currentScroll + SCROLL_SPEED, maxScroll)
    } else if (direction === 'left' && currentScroll > 0) {
      scrollableEl.scrollLeft = Math.max(currentScroll - SCROLL_SPEED, 0)
    } else {
      stopAutoScroll()
    }
  }, 16) // ~60fps
}

const stopAutoScroll = () => {
  if (autoScrollTimer.value) {
    clearInterval(autoScrollTimer.value)
    autoScrollTimer.value = null
  }
}

// Función para encontrar el elemento con scroll horizontal real
const findScrollableElement = (): HTMLElement | null => {
  const container = tableContainerRef.value
  if (!container) return null
  
  // Primero verificar el contenedor directo
  if (container.scrollWidth > container.clientWidth) {
    return container
  }
  
  // Buscar en hijos: el div interno de UTable
  const innerDiv = container.querySelector('[data-slot="table-root"]') as HTMLElement
  if (innerDiv && innerDiv.scrollWidth > innerDiv.clientWidth) {
    return innerDiv
  }
  
  // Buscar cualquier elemento con overflow-x: auto/scroll
  const scrollable = container.querySelector('.overflow-x-auto, .overflow-auto') as HTMLElement
  if (scrollable && scrollable.scrollWidth > scrollable.clientWidth) {
    return scrollable
  }
  
  // Buscar la tabla directamente
  const table = container.querySelector('table') as HTMLElement
  if (table && table.parentElement) {
    const parent = table.parentElement
    if (parent.scrollWidth > parent.clientWidth) {
      return parent
    }
  }
  
  return container
}

const onTableMouseMove = (e: MouseEvent) => {
  // Solo en desktop (pantallas > 768px)
  if (isMobileForScroll.value) return
  
  const scrollableEl = findScrollableElement()
  if (!scrollableEl) {
    return
  }
  
  // Verificar si hay scroll horizontal disponible
  const hasScroll = scrollableEl.scrollWidth > scrollableEl.clientWidth
  if (!hasScroll) {
    // Debug: mostrar todos los elementos y sus dimensiones
    const container = tableContainerRef.value
    // console.log('[AutoScroll] Debug dimensiones:', {
    //   container: container ? { scrollWidth: container.scrollWidth, clientWidth: container.clientWidth } : null,
    //   scrollableEl: { scrollWidth: scrollableEl.scrollWidth, clientWidth: scrollableEl.clientWidth, tagName: scrollableEl.tagName }
    // })
    stopAutoScroll()
    showLeftIndicator.value = false
    showRightIndicator.value = false
    return
  }
  
  const rect = scrollableEl.getBoundingClientRect()
  const mouseX = e.clientX - rect.left
  const containerWidth = rect.width
  const maxScroll = scrollableEl.scrollWidth - scrollableEl.clientWidth
  
  // Zona izquierda
  if (mouseX < EDGE_ZONE && scrollableEl.scrollLeft > 0) {
    showLeftIndicator.value = true
    showRightIndicator.value = false
    if (!autoScrollTimer.value) startAutoScroll('left')
  }
  // Zona derecha
  else if (mouseX > containerWidth - EDGE_ZONE && scrollableEl.scrollLeft < maxScroll) {
    showLeftIndicator.value = false
    showRightIndicator.value = true
    if (!autoScrollTimer.value) startAutoScroll('right')
  }
  // Zona central - detener
  else {
    showLeftIndicator.value = false
    showRightIndicator.value = false
    stopAutoScroll()
  }
}

const onTableMouseLeave = () => {
  stopAutoScroll()
}

// Indicadores de scroll - Sombras laterales
const showLeftIndicator = ref(false)
const showRightIndicator = ref(false)
const scrollLeft = ref(0)
const containerWidth = ref(0)

const updateScrollIndicators = () => {
  if (isMobileForScroll.value) {
    showLeftIndicator.value = false
    showRightIndicator.value = false
    return
  }

  const container = tableContainerRef.value
  if (!container) {
    showLeftIndicator.value = false
    showRightIndicator.value = false
    return
  }
  
  const scrollLeft = container.scrollLeft
  const scrollWidth = container.scrollWidth
  const clientWidth = container.clientWidth
  const hasScroll = scrollWidth > clientWidth
  const maxScroll = scrollWidth - clientWidth
  
  // Mostrar sombra izquierda: solo si hay scroll disponible Y ya hemos hecho scroll
  showLeftIndicator.value = hasScroll && scrollLeft > 0
  
  // Mostrar sombra derecha: solo si hay scroll disponible Y no estamos al final
  showRightIndicator.value = hasScroll && scrollLeft < maxScroll
}

const onTableScroll = () => {
  updateScrollIndicators()
}

// Función para hacer scroll hacia arriba
const scrollToTop = () => {
  try {
    if (tableContainerRef.value) {
      tableContainerRef.value.scrollTop = 0
      tableContainerRef.value.scrollLeft = 0
    }
    if (componentRootRef.value) {
      componentRootRef.value.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  } catch (e) {
    // ignore errors
  }
}

// Usar RAF para batching de lecturas de layout
let updateNarrownessScheduled = false
const updateNarrowness = () => {
  if (updateNarrownessScheduled) return
  updateNarrownessScheduled = true
  
  requestAnimationFrame(() => {
    updateNarrownessScheduled = false
    
    try {
      const container = tableContainerRef.value
      if (!container) {
        isTableNarrow.value = false
        try {
          setContentNarrow(false)
        } catch {
          /* noop */
        }
        return
      }
      
      // Batching: leer todas las propiedades de layout juntas
      const innerTable = container.querySelector && container.querySelector('table')
      const contentWidth = innerTable ? (innerTable.scrollWidth || (innerTable as HTMLElement).offsetWidth) : (container.scrollWidth || 0)
      const containerWidth = container.clientWidth
      
      // Ahora hacer las escrituras
      const hasHorizontal = contentWidth > (containerWidth + 1)
      isTableNarrow.value = !hasHorizontal
      
      // propagate to page-level layout
      try {
        setContentNarrow(isTableNarrow.value)
      } catch (e) {
        // ignore if composable not available
      }
    } catch (e) {
      isTableNarrow.value = false
    }
  })
}


const uiForTable = computed(() => ({
  root: 'relative overflow-visible',
  base: isTableNarrow.value ? 'min-w-[80%]' : 'min-w-full',
  tbody: 'border-separate border-spacing-y-6',
  td: 'bg-white dark:bg-gray-800 dark:text-gray-100 p-2 lg:p-4 text-xs lg:text-sm',
  th: 'font-medium text-xs lg:text-sm font-normal px-2 py-1 md:px-4 md:py-3.5',
  // Nuxt UI aplica automáticamente: thead: 'sticky top-0 inset-x-0 bg-default/75 z-[1] backdrop-blur'
  // Make the thead have a thicker bottom border colored like the header background
  thead: 'top-0 bg-[#f0f4f9] dark:bg-gray-900 h-10 md:h-15',
  tr: 'border-[#f0f4f9] dark:border-gray-900',
}))

// Al pasar a Kanban el nodo `.table-scroll-container` se destruye; el ResizeObserver debe enlazarse de nuevo
// o `isTableNarrow` / `utable-narrow` no se recalculan y la tabla pierde el centrado.
let tableResizeObserver: ResizeObserver | null = null

function bindTableResizeObserver() {
  if (typeof ResizeObserver === 'undefined') {
    return
  }
  tableResizeObserver?.disconnect()
  tableResizeObserver = null
  const el = tableContainerRef.value
  if (!el) {
    return
  }
  tableResizeObserver = new ResizeObserver(() => {
    updateNarrowness()
    nextTick(() => updateScrollIndicators())
    isMobileForScroll.value = window.innerWidth <= 768
  })
  tableResizeObserver.observe(el)
}

function syncTableViewLayout() {
  nextTick(() => {
    if (tableViewActive.value) {
      bindTableResizeObserver()
      updateNarrowness()
      if (tableContainerRef.value) {
        tableContainerRef.value.scrollLeft = 0
        tableContainerRef.value.scrollTop = 0
      }
      nextTick(() => updateScrollIndicators())
    } else {
      tableResizeObserver?.disconnect()
      tableResizeObserver = null
      isTableNarrow.value = false
      try {
        setContentNarrow(false)
      } catch {
        /* noop */
      }
    }
  })
}

watch(tableViewActive, syncTableViewLayout, { flush: 'post' })


onMounted(() => {
  isMobileForScroll.value = window.innerWidth <= 768
  window.addEventListener('resize', updateNarrowness, { passive: true })
  syncTableViewLayout()
  setTimeout(() => {
    syncTableViewLayout()
  }, 350)
})

onUnmounted(() => {
  tableResizeObserver?.disconnect()
  tableResizeObserver = null
  window.removeEventListener('resize', updateNarrowness)
  try {
    setContentNarrow(false)
  } catch (e) {
    /* noop */
  }
  stopAutoScroll()
})

const goBack = () => {
  if (props.previousPageUrl) {
    navigateTo(props.previousPageUrl)
  } else {
    router.back()
  }
}

// Simple translations for roles listed in TABLE_ENGLISH_ROLES
const translations = computed(() => {
  if (useEnglishHeaders.value) {
    return {
      export: 'Export',
      filters: 'Filters',
      clearFilters: 'Clear filters',
      close: 'Close',
      loading: 'Loading...',
      emptyTitle: 'No records',
      emptyMessage: 'There are no records to show',
  showing: 'Showing',
      results: 'results',
      perPage: 'Showing per page',
      viewExcel: 'View products Excel',
      a: 'to',
      resultados: 'results',
      de: 'of',
      primarySearchLabel: 'Search for',
      primarySearchPlaceholder: 'Search for'
    }
  }
  return {
    export: 'Exportar',
    filters: 'Filtros',
    clearFilters: 'Borrar filtros',
    close: 'Cerrar',
    loading: 'Cargando...',
    emptyTitle: 'No hay registros',
    emptyMessage: 'No hay registros',
  showing: 'Mostrando',
    results: 'resultados',
    perPage: 'Mostrar:',
    viewExcel: 'Ver Excel de productos',
    a: 'a',
    resultados: 'resultados',
    de: 'de',
    primarySearchLabel: 'Buscar por',
    primarySearchPlaceholder: 'Buscar por'
  }
})

// Selección múltiple guardada como texto separado por comas («NC,R»); «todos» = sin filtrar.
const csvToList = (value: unknown): string[] =>
  String(value ?? '').split(',').map((item) => item.trim()).filter((item) => item && item !== 'todos')
const listToCsv = (value: unknown): string =>
  (Array.isArray(value) ? value.map(String) : []).filter((item) => item && item !== 'todos').join(',') || 'todos'

const displayedFilterConfig = computed(() => {
  const raw = props.filterConfig || []
  if (!useEnglishHeaders.value) return raw

  return raw.map((f) => ({
    ...f,
    label: TABLE_HEADERS_EN[f.label] || f.label,
    placeholder: TABLE_HEADERS_EN[f.placeholder] || f.placeholder,
    options: (f.options || []).map((o) => ({ ...o, label: TABLE_HEADERS_EN[o.label] || o.label })),
  }))
})

// Mobile detection reactive used to switch to teleported panel only on small screens
const isMobile = ref(false)
let resizeRafId: number | null = null
const updateIsMobile = () => {
  if (resizeRafId) return
  resizeRafId = requestAnimationFrame(() => {
    resizeRafId = null
    try {
      isMobile.value = window.innerWidth <= 1024
    } catch (e) {
      isMobile.value = false
    }
  })
}
onMounted(() => {
  updateIsMobile()
  window.addEventListener('resize', updateIsMobile, { passive: true })
})
onUnmounted(() => {
  try { 
    window.removeEventListener('resize', updateIsMobile)
    if (resizeRafId) {
      cancelAnimationFrame(resizeRafId)
      resizeRafId = null
    }
  } catch (e) {}
})
</script>

<style scoped>
/* Headers scroll helper: enable smooth touch scrolling and provide a subtle track/thumb for WebKit */
.headers-scroll {
  -webkit-overflow-scrolling: touch;
}
.headers-scroll::-webkit-scrollbar {
  height: 6px;
}
.headers-scroll::-webkit-scrollbar-thumb {
  background: rgb(148 163 184 / 0.45);
  border-radius: 9999px;
}
/* hide native scrollbar for non-webkit while keeping scroll functionality */
.hide-native-scrollbar {
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE 10+ */
}
.hide-native-scrollbar::-webkit-scrollbar { display: none; }

/* Ensure overflow is visible on larger screens */
@media (min-width: 640px) {
  .headers-scroll { overflow-x: visible !important; }
}
</style>
<style scoped>
tr.absolute.z-\[1\].left-0.w-full.h-px.bg-\(--ui-border-accented\) {
  display: none;
}


/* Estilos para mejorar la responsividad */
@media (max-width: 1024px) {
  .field {
    min-width: 100%;
  }
}

/* Asegurar que la tabla sea responsive */
.overflow-x-auto {
  -webkit-overflow-scrolling: touch;
}


/* Mejorar la legibilidad en mobile */
@media (max-width: 768px) {
  .text-xs {
    font-size: 0.75rem;
    line-height: 1rem;
  }

  .p-2 {
    padding: 0.5rem;
  }

  .gap-2 {
    gap: 0.5rem;
  }

  .gap-3 {
    gap: 0.75rem;
  }

  .gap-4 {
    gap: 1rem;
  }
}

/* Asegurar que los botones no se corten en mobile */
@media (max-width: 640px) {
  .h-11 {
    height: 2.75rem;
  }

  .w-full {
    width: 100%;
  }

  .flex-col {
    flex-direction: column;
  }

  .items-start {
    align-items: flex-start;
  }

  .justify-center {
    justify-content: center;
  }

  .text-center {
    text-align: center;
  }
}

/* Mejorar el panel de filtros en mobile */
@media (max-width: 1024px) {
  .filters-panel {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 90vw;
    max-width: 38rem;
    max-height: 90vh;
    overflow-y: auto;
  }
}

/* Mejorar la tabla en mobile */
@media (max-width: 768px) {
  .min-w-full {
    min-width: 100%;
  }

  /* Asegurar que las celdas de la tabla no se corten */
  .overflow-x-auto {
    scrollbar-width: thin;
  }

  .overflow-x-auto::-webkit-scrollbar {
    height: 6px;
  }

  .overflow-x-auto::-webkit-scrollbar-track {
    background: #f7fafc;
    border-radius: 3px;
  }

  .overflow-x-auto::-webkit-scrollbar-thumb {
    background: #cbd5e0;
    border-radius: 3px;
  }

  .overflow-x-auto::-webkit-scrollbar-thumb:hover {
    background: #a0aec0;
  }
}

/* Mejorar la experiencia táctil en mobile */
@media (hover: none) and (pointer: coarse) {
  .h-11 {
    min-height: 44px;
    /* Tamaño mínimo recomendado para touch */
  }

  .gap-2 {
    gap: 0.75rem;
    /* Espaciado más generoso para touch */
  }

  .gap-3 {
    gap: 1rem;
  }

  .gap-4 {
    gap: 1.25rem;
  }
}

/* Compact styles for filters panel on small screens */
@media (max-width: 640px) {
  .filters-panel {
    padding: 0.5rem !important;
    max-height: 90vh !important;
    border-radius: 0.5rem !important;
    width: calc(100% - 1rem) !important;
    right: 0.5rem !important;
    left: 0.5rem !important;
  }

  .filters-panel .grid {
    gap: 0.5rem !important;
    padding: 0 !important;
  }

  .filters-panel label {
    font-size: 0.775rem !important;
    margin-bottom: 0.125rem !important;
  }

  .filters-panel input,
  .filters-panel textarea,
  .filters-panel select {
    height: 2rem !important;
    padding: 0.35rem 0.5rem !important;
    box-shadow: 0 12px 40px rgba(2,6,23,0.12);
  }

  .filters-panel .h-8 { height: 2.25rem !important; }
  .filters-panel .h-11 { height: 2.5rem !important; }

  /* Dark mode tweaks for mobile filters panel to improve contrast and harmony */
  .dark .filters-panel-mobile {
    background: #0f1724; /* deep dark to match app dark background */
    color: #e6eef8;
    border: 1px solid rgb(148 163 184 / 0.12);
    box-shadow: 0 10px 30px rgba(2,6,23,0.6);
  }

  /* Make header/close text lighter in dark mode */
  .dark .filters-panel-mobile .filters-header,
  .dark .filters-panel-mobile .filters-header * {
    color: #cbd5e1;
  }

  /* Ensure inputs / selects inside the panel inherit dark styling if they don't already */
  .dark .filters-panel-mobile input,
  .dark .filters-panel-mobile select,
  .dark .filters-panel-mobile .u-input,
  .dark .filters-panel-mobile .u-select,
  .dark .filters-panel-mobile .combobox-content {
    background: #0b1220 !important;
    color: #e6eef8 !important;
    border-color: rgb(148 163 184 / 0.18) !important;
  }

  .filters-panel .mt-2 { margin-top: 0.35rem !important; }
  .filters-panel .pt-3 { padding-top: 0.35rem !important; }
}

/* Asegurar que el overlay funcione correctamente */
.fixed.inset-0 {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
}


/* When table is narrow (no horizontal scroll), center it by applying flex on the UTable root */
.utable-narrow {
  display: flex;
  flex-direction: column;
  /* safe: si la tabla es más ancha que el contenedor, no se corta por la izquierda. */
  align-items: safe center;
}
.utable-narrow table {
  width: auto !important;
  min-width: 80% !important;
}

/* `full-width`: la tabla ocupa todo el ancho del contenedor (igual que la barra de filtros). */
.utable-narrow.utable-full {
  align-items: stretch;
}
.utable-narrow.utable-full :deep(table) {
  width: 100% !important;
  min-width: 100% !important;
}

/* Scoped styles can't reach inside child components; use deep selector to target inner table rendered by UTable */
.utable-narrow :deep(table) {
  width: auto !important;
  /* Allow very small tables to keep their natural width; page container enforces minimum instead */
  min-width: 80% !important;
}

/* Keep sticky header clean; emulate row gaps without border-spacing */
.utable-narrow :deep(table),
.min-w-full :deep(table) {
  border-collapse: collapse !important;
  border-spacing: 0 !important;
}

/* Create vertical space between body rows (without affecting thead sticky) */
.utable-narrow :deep(tbody tr + tr td),
.min-w-full :deep(tbody tr + tr td) {
  border-top: 0.5rem solid #f0f4f9 !important;
  background-clip: padding-box;
}

html.dark .utable-narrow :deep(tbody tr + tr td),
html.dark .min-w-full :deep(tbody tr + tr td) {
  border-top-color: #111827 !important;
}


/* Mejorar la legibilidad del texto en mobile */
@media (max-width: 640px) {
  .text-xl {
    font-size: 1.125rem;
    line-height: 1.75rem;
  }

  .text-2xl {
    font-size: 1.5rem;
    line-height: 2rem;
  }
}
</style>

<!-- Global styles for teleported mobile filters (must be global to affect elements teleported to body) -->
<style>
/* Backdrop overlay for teleported mobile panel */
.filters-overlay {
  position: fixed;
  inset: 0;
  background: rgb(15 23 42 / 0.45);
  z-index: auto; /* lowered so selects/portals with higher z-index can appear above */
  -webkit-backdrop-filter: blur(3px);
  backdrop-filter: blur(3px);
}

/* Mobile-specific panel styling when teleported */
.filters-panel-mobile {
  position: fixed;
  left: 1rem;
  right: 1rem;
  top: 12vh;
  max-height: calc(100vh - 16vh);
  margin: 0 auto;
  z-index: auto; /* lowered from 1050 to avoid overlapping select portals */
  background: #f3f4f6;
  border-radius: 0.75rem;
  box-shadow: 0 12px 40px rgba(2,6,23,0.12);
  overflow-y: auto;
  padding: 0.75rem;
  -webkit-overflow-scrolling: touch;
}

.filters-panel-mobile .filters-header {
  position: sticky;
  top: 0;
  background: transparent;
  padding-bottom: 0.5rem;
  margin-bottom: 0.5rem;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.filters-panel-mobile .filters-close {
  background: transparent;
  border: none;
  font-size: 1rem;
  cursor: pointer;
  padding: 0.25rem 0.5rem;
}

@media (min-width: 1025px) {
  /* ensure teleported classes do not affect desktop if somehow present */
  .filters-overlay, .filters-panel-mobile { display: none !important; }
}

/* ==========================================================================
   TABLE SCROLL CONTAINER - Estilos globales para scroll horizontal
   ========================================================================== */

/* Contenedor principal de scroll */
.table-scroll-container {
  position: relative;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  overflow-x: auto !important;
  overflow-y: auto !important;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: auto;
  scrollbar-color: #9ca3af #e5e7eb;
  -ms-overflow-style: scrollbar;
}

.table-scroll-container.is-h-scroll {
  overflow-x: scroll !important;
}

.dark .table-scroll-container {
  scrollbar-color: #6b7280 #1f2937;
}

.table-scroll-container::-webkit-scrollbar {
  width: 12px;
  height: 12px;
  display: block;
}

.table-scroll-container::-webkit-scrollbar-track {
  background: #e5e7eb;
  border-radius: 6px;
}

.table-scroll-container::-webkit-scrollbar-thumb {
  background: #9ca3af;
  border-radius: 6px;
  border: 2px solid #e5e7eb;
}

.table-scroll-container::-webkit-scrollbar-thumb:hover {
  background: #6b7280;
}

.table-scroll-container::-webkit-scrollbar-corner {
  background: #e5e7eb;
}

.dark .table-scroll-container::-webkit-scrollbar-track {
  background: #1f2937;
}

.dark .table-scroll-container::-webkit-scrollbar-thumb {
  background: #6b7280;
  border-color: #1f2937;
}

.dark .table-scroll-container::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}

.dark .table-scroll-container::-webkit-scrollbar-corner {
  background: #1f2937;
}

@media (max-width: 767px) {
  .scroll-shadow {
    display: none !important;
  }
}

/* Evitar que wrappers internos (Nuxt UI) creen un scroll-container extra.
   Si hay un overflow-* interno, sticky header no se activa porque el scroll real ocurre en .table-scroll-container. */
.table-scroll-container .overflow-x-auto,
.table-scroll-container .overflow-auto {
  overflow: visible !important;
}

/* Forzar que la tabla tenga ancho mínimo para scroll */
.table-scroll-container table {
  min-width: 800px;
}

/* Forzar que la tabla tenga ancho mínimo para scroll */
.table-scroll-container table thead {
  position: sticky !important;
  top: 0 !important;
  z-index: 30;
  background: #f0f4f9;
  box-shadow: 0 1px 0 0 rgb(148 163 184 / 0.25);
}

.table-scroll-container table thead th {
  position: sticky !important;
  top: 0 !important;
  z-index: 31;
  background: #f0f4f9 !important;
}

.dark .table-scroll-container table thead {
  background: #111827;
  box-shadow: 0 1px 0 0 rgb(148 163 184 / 0.2);
}

.dark .table-scroll-container table thead th {
  position: sticky !important;
  top: 0 !important;
  z-index: 31;
  background: #111827 !important;
}

.table-scroll-container thead th.china-group-head {
  background: #fef2f2 !important;
  border: 2px solid #f87171 !important;
  border-bottom: 0 !important;
}
.table-scroll-container thead th.china-group-th {
  background: #fef2f2 !important;
  border-bottom: 2px solid #f87171 !important;
}
.table-scroll-container thead th.china-group-start,
.table-scroll-container tbody td.china-group-start {
  border-left: 2px solid #f87171 !important;
}
.table-scroll-container thead th.china-group-end,
.table-scroll-container tbody td.china-group-end {
  border-right: 2px solid #f87171 !important;
}
.table-scroll-container tbody td.china-group-td {
  background-color: #fff7f7;
}
.table-scroll-container tbody tr:last-child td.china-group-td {
  border-bottom: 2px solid #f87171 !important;
}
.dark .table-scroll-container thead th.china-group-head,
.dark .table-scroll-container thead th.china-group-th {
  background: rgb(127 29 29 / 0.35) !important;
}
.dark .table-scroll-container tbody td.china-group-td {
  background-color: rgb(127 29 29 / 0.18);
}

/* Modo "inline": tabla plana dentro de una tarjeta (filas separadas por líneas finas, encabezado blanco). */
.table-scroll-container.flat-table table thead,
.table-scroll-container.flat-table table thead th {
  background: var(--ui-bg) !important;
  box-shadow: none;
}
.table-scroll-container.flat-table table tbody tr + tr td,
.table-scroll-container.flat-table table tbody tr td {
  border-top: 1px solid #eef1f6 !important;
  background: transparent;
}
.table-scroll-container.flat-table table tbody tr:first-child td {
  border-top: 1px solid #eef1f6 !important;
}
.table-scroll-container.flat-table table tbody tr:hover td {
  background: #fafbfd;
}
.table-scroll-container.flat-table .sticky-last-column td:last-child,
.table-scroll-container.flat-table.sticky-last-column td:last-child {
  background: var(--ui-bg);
}

/* Última columna fija para no perder las acciones al hacer scroll horizontal */
.sticky-last-column th:last-child,
.sticky-last-column td:last-child {
  position: sticky;
  right: 0;
  z-index: 30;
  background: var(--ui-bg);
  box-shadow: -6px 0 6px -6px rgb(0 0 0 / 0.15);
}

/* Sombras laterales para indicar scroll horizontal */
.scroll-shadow {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 80px;
  pointer-events: none;
  z-index: 40;
  animation: fadeIn 0.15s ease-in-out;
}

.scroll-shadow-left {
  left: 0;
  background: linear-gradient(to right, rgba(59, 130, 246, 0.5) 0%, rgba(59, 130, 246, 0.3) 40%, transparent 100%);
}

.scroll-shadow-right {
  right: 0;
  background: linear-gradient(to left, rgba(59, 130, 246, 0.5) 0%, rgba(59, 130, 246, 0.3) 40%, transparent 100%);
}

/* Sombras para modo oscuro */
.dark .scroll-shadow-left {
  background: linear-gradient(to right, rgba(96, 165, 250, 0.6) 0%, rgba(96, 165, 250, 0.4) 40%, transparent 100%);
}

.dark .scroll-shadow-right {
  background: linear-gradient(to left, rgba(96, 165, 250, 0.6) 0%, rgba(96, 165, 250, 0.4) 40%, transparent 100%);
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>