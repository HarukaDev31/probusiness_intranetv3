// Constantes globales de roles
export const ROLES = {
    CONTENEDOR_ALMACEN: 'ContenedorAlmacen',
    ENCARGADO_CHINA: 'Encargado China',
    CONTENEDOR_CONSOLIDADO: 'ContenedorConsolidado',
    COORDINACION: 'Coordinación',
    ADMIN: 'Admin',
    USER: 'User',
    COTIZADOR: 'Cotizador',
    DOCUMENTACION: 'Documentacion',
    ADMINISTRACION: 'Administración',
    JEFE_MARKETING: 'Jefe Marketing',
    MARKETING: 'Marketing',
    SUB_ADMINISTRACION: 'SUB_ADMINISTRACION',
    JEFE_IMPORTACIONES: 'Jefe Importacion',
    COORDINADOR_GENERAL: 'Coordinador General',
    CONTABILIDAD: 'Contabilidad',
    SOPORTE: 'Soporte',
    PM: 'PM',
    FINANZAS: 'Finanzas',
    RRHH: 'RRHH',
    SOCIO: 'Socio',
    GERENCIA: 'GERENCIA',
    GERENTE_GENERAL: 'GERENTE GENERAL',
} as const
export const ID_JEFEVENTAS = 28791
// 28911 Milagros Paico, 29409 Kimberly Lizarbe (cotizaciones6), 29151 Jazmín Ocampo (jocampo) — INC-26-0062
// 29170 cuenta curso, mismo perfil que cotizaciones6 — CFG-26-0058
export const COTIZADORES_WITH_PRIVILEGES = [28911, 29409, 29151, 29170]
export const ID_ORGANIZACION_ADMIN = 1

export function esRolSocio(role: string | null | undefined): boolean {
    return (role ?? '').trim() === ROLES.SOCIO
}

export function esOrganizacionSocio(orgId: number | string | null | undefined): boolean {
    return !!orgId && Number(orgId) !== ID_ORGANIZACION_ADMIN
}

// Tipos de roles
export type UserRole = typeof ROLES[keyof typeof ROLES]

// Configuraciones de estados según el rol
export const ESTADOS_CONFIG = {
    [ROLES.CONTENEDOR_CONSOLIDADO]: {
        estados: [
            { label: 'Todos', value: 'todos' },
            { label: 'WAITING', value: 'WAITING' },
            { label: 'RECEIVING', value: 'RECEIVING' },
            { label: 'FILLED', value: 'FINISH' }
        ],
        mapeo: {
            'PENDIENTE': 'WAITING',
            'RECIBIENDO': 'RECEIVING',
            'COMPLETADO': 'FILLED',
            'WAITING': 'WAITING',
            'RECEIVING': 'RECEIVING',
            'FINISH': 'FILLED',
            'FILLED': 'FILLED'
        },
        colores: {
            'WAITING': 'warning',
            'RECEIVING': 'info',
            'FINISH': 'success',
            'FILLED': 'success'
        }
    },
    default: {
        estados: [
            { label: 'Todos', value: 'todos' },
            { label: 'PENDIENTE', value: 'PENDIENTE' },
            { label: 'RECIBIENDO', value: 'RECIBIENDO' },
            { label: 'LLENADO', value: 'COMPLETADO' }
        ],
        mapeo: {
            'WAITING': 'PENDIENTE',
            'RECEIVING': 'RECIBIENDO',
            'FINISH': 'LLENADO',
            'FILLED': 'LLENADO',
            'PENDIENTE': 'PENDIENTE',
            'RECIBIENDO': 'RECIBIENDO',
            'COMPLETADO': 'LLENADO',
            'LLENADO': 'LLENADO'
        },
        colores: {
            'PENDIENTE': 'warning',
            'RECIBIENDO': 'info',
            'COMPLETADO': 'success',
            'LLENADO': 'success'
        }
    }
} as const

// Configuraciones de permisos por rol
export const PERMISSIONS = {
    [ROLES.CONTENEDOR_ALMACEN]: {
        canViewSteps: true,
        canEdit: false,
        canDelete: false,
        canExport: true,
        canFilter: true
    },
    [ROLES.CONTENEDOR_CONSOLIDADO]: {
        canViewSteps: true,
        canEdit: true,
        canDelete: true,
        canExport: true,
        canFilter: true
    },
    [ROLES.ADMIN]: {
        canViewSteps: true,
        canEdit: true,
        canDelete: true,
        canExport: true,
        canFilter: true
    },
    [ROLES.JEFE_IMPORTACIONES]: {
        canViewSteps: true,
        canEdit: true,
        canDelete: true,
        canExport: true,
        canFilter: true
    },
    [ROLES.COORDINADOR_GENERAL]: {
        canViewSteps: true,
        canEdit: true,
        canDelete: true,
        canExport: true,
        canFilter: true
    },
    default: {
        canViewSteps: false,
        canEdit: false,
        canDelete: false,
        canExport: false,
        canFilter: false
    }
} as const

// Permisos específicos del calendario por rol
export const CALENDAR_PERMISSIONS = {
    [ROLES.JEFE_IMPORTACIONES]: {
        canViewAllActivities: true,
        canEditPriority: true,
        canEditAnyStatus: true,
        canAssignResponsables: true,
        canViewTeamProgress: true,
        canViewResponsableProgress: true,
        canAccessConfig: true,
        canFilterByResponsable: true,
        canFilterByContenedor: true,
        canCreateActivity: true,
        canDeleteActivity: true,
        canEditActivity: true
    },
    [ROLES.COORDINADOR_GENERAL]: {
        canViewAllActivities: true,
        canEditPriority: true,
        canEditAnyStatus: true,
        canAssignResponsables: true,
        canViewTeamProgress: true,
        canViewResponsableProgress: true,
        canAccessConfig: true,
        canFilterByResponsable: true,
        canFilterByContenedor: true,
        canCreateActivity: true,
        canDeleteActivity: true,
        canEditActivity: true
    },
    [ROLES.COORDINACION]: {
        canViewAllActivities: false,
        canEditPriority: false,
        canEditAnyStatus: false,
        canAssignResponsables: false,
        canViewTeamProgress: false,
        canViewResponsableProgress: false,
        canAccessConfig: false,
        canFilterByResponsable: true,
        canFilterByContenedor: true,
        canCreateActivity: false,
        canDeleteActivity: false,
        canEditActivity: false 
    },
    [ROLES.DOCUMENTACION]: {
        canViewAllActivities: false,
        canEditPriority: false,
        canEditAnyStatus: false,
        canAssignResponsables: false,
        canViewTeamProgress: false,
        canViewResponsableProgress: false,
        canAccessConfig: false,
        canFilterByResponsable: true,
        canFilterByContenedor: true,
        canCreateActivity: false,
        canDeleteActivity: false,
        canEditActivity:    false 
    },
    default: {
        canViewAllActivities: false,
        canEditPriority: false,
        canEditAnyStatus: false,
        canAssignResponsables: false,
        canViewTeamProgress: false,
        canViewResponsableProgress: false,
        canAccessConfig: false,
        canFilterByResponsable: false,
        canFilterByContenedor: false,
        canCreateActivity: false,
        canDeleteActivity: false,
        canEditActivity: false
    }
} as const

// Función helper para obtener permisos del calendario
export const getCalendarPermissions = (role: UserRole) => {
    return CALENDAR_PERMISSIONS[role as keyof typeof CALENDAR_PERMISSIONS] || CALENDAR_PERMISSIONS.default
}

// Función helper para obtener permisos de un rol
export const getRolePermissions = (role: UserRole) => {
    return PERMISSIONS[role] || PERMISSIONS.default
}

// Función helper para verificar si un rol tiene un permiso específico
export const hasPermission = (role: UserRole, permission: keyof typeof PERMISSIONS.default) => {
    const permissions = getRolePermissions(role)
    return permissions[permission] || false
}

export function roleEsComoJefeImportacion(role: string): boolean {
    const normalized = role.trim().toLowerCase()
    return normalized === ROLES.JEFE_IMPORTACIONES.toLowerCase()
        || normalized === ROLES.COORDINADOR_GENERAL.toLowerCase()
}

export function rolesJefeImportacionEquiv(): readonly string[] {
    return [ROLES.JEFE_IMPORTACIONES, ROLES.COORDINADOR_GENERAL]
}

export function rolesPmSoporteTiEquiv(): readonly string[] {
    return [ROLES.PM, ROLES.SOPORTE, ROLES.COORDINADOR_GENERAL]
}

export function roleEsPmSoporteTi(role: string): boolean {
    const normalized = role.trim().toLowerCase()
    return rolesPmSoporteTiEquiv().some((r) => normalized === r.toLowerCase())
}

// Un usuario tiene los mismos accesos que el Jefe de Ventas (Gino) dentro de
// carga consolidada si es el propio Gino (por ID) o pertenece al rol RRHH.
export function esJefeVentasOEquivalente(id: number | string | null | undefined, role: string | null | undefined): boolean {
    if (Number(id) === ID_JEFEVENTAS) {
        return true
    }
    return (role ?? '').trim() === ROLES.RRHH
}
