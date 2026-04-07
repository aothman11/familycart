export type Role = 'admin' | 'member'

export interface User {
  id: string
  name: string
  email: string
  avatar_url?: string
  created_at: string
}

export interface ShoppingList {
  id: string
  owner_id: string
  title: string
  budget?: number
  invite_code: string
  is_archived: boolean
  created_at: string
  members?: ListMember[]
  items?: Item[]
}

export interface ListMember {
  list_id: string
  user_id: string
  role: Role
  user?: User
}

export interface Item {
  id: string
  list_id: string
  added_by: string
  name: string
  category: string
  quantity?: string
  is_checked: boolean
  checked_by?: string
  checked_at?: string
  source?: 'manual' | 'ai_recommendation' | 'barcode'
  created_at: string
  user?: User
}

export interface PurchaseHistory {
  id: string
  list_id: string
  family_id: string
  total_spent: number
  store_name?: string
  items_snapshot: Item[]
  completed_at: string
}

export interface Recommendation {
  name: string
  reason: string
  category: string
  icon: string
}
