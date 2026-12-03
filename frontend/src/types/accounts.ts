export type Role = 'ADMIN' | 'RECEPTION' | 'PROFESSIONAL' | 'FINANCE'

export interface ClinicRef {
  id: number
  name: string
  slug: string
}

export interface Me {
  id: number
  name: string
  email: string
  role: Role
  permissions: string[]
  clinic: ClinicRef | null
  professional_id: number | null
  has_pin: boolean
}

export interface AuthResponse {
  access: string
  refresh: string
  user: Me
}

export type AiMode = 'auto' | 'approval' | 'off'

export interface Clinic {
  id: number
  name: string
  slug: string
  document: string
  phone: string
  email: string
  address: string
  opening_hour: number
  closing_hour: number
  /** 0 = segunda … 6 = domingo */
  working_days: number[]
  ai_settings: Record<string, AiMode>
  created_at: string
}

export interface PermissionOverrides {
  grant?: string[]
  deny?: string[]
}

export interface Member {
  id: number
  name: string
  email: string
  role: Role
  is_active: boolean
  permission_overrides: PermissionOverrides
  permissions: string[]
  date_joined: string
}

export interface PermissionCatalog {
  permissions: string[]
  roles: Record<Role, string[]>
}

export interface AuditLog {
  id: number
  actor: 'USER' | 'AI' | 'SYSTEM'
  user_name: string | null
  action: string
  entity: string
  entity_id: string
  data: unknown
  created_at: string
}
