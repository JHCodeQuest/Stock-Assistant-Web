export interface User {
  id: number;
  email: string;
  name: string;
  role: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  inviteCode: string;
}

export interface InventoryItem {
  id: number;
  name: string;
  sku: string;
  quantity: number;
  min_stock_level?: number;
  unit_price?: number | string;
  category?: string;
  location?: string;
  image_url?: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
}

export interface AddInventoryPayload {
  name: string;
  sku: string;
  quantity: number;
  min_stock_level?: number;
  unit_price?: number;
  category?: string;
  location?: string;
  image_url?: string;
  description?: string;
}

export type AdjustmentType = 'add' | 'remove' | 'set';

export interface AdjustStockPayload {
  productId: number;
  adjustmentType: AdjustmentType;
  quantity: number;
  reason: string;
}

export interface AdjustStockResponse {
  success: boolean;
  newQuantity: number;
  previousQuantity: number;
}

export interface InventoryHistoryEntry {
  id: number;
  product_id?: number;
  user_id?: number | null;
  adjustment_type: AdjustmentType | string;
  quantity: number;
  previous_quantity: number | null;
  user_name: string | null;
  reason: string | null;
  created_at: string;
}

export interface SearchInventoryResponse {
  results: InventoryItem[];
  suggestion: string;
}

export interface MatchImageResponse {
  matches: InventoryItem[];
  totalMatches: number;
  keywordsFound: string[];
  message: string;
}

export interface DashboardMetrics {
  totalProducts: number;
  lowStockItems: number;
  outOfStockItems: number;
  totalValue: number;
  recentTransactions: number;
}

export interface ApiErrorResponse {
  error?: string;
  fields?: string[];
}
