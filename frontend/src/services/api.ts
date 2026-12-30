import axios from 'axios';
import {
  demoAddInventory,
  demoAdjustStock,
  demoGetInventory,
  demoGetInventoryHistory,
  demoGetInventoryMetrics,
  demoGetLowStockItems,
  demoSearchInventory,
  demoUploadImage,
  isDemoMode,
} from './demo';
import { clearSession } from './session';
import { API_URL, resolveImageUrl } from './urls';
import type {
  AddInventoryPayload,
  AdjustStockPayload,
  AdjustStockResponse,
  AuthResponse,
  DashboardMetrics,
  InventoryHistoryEntry,
  InventoryItem,
  LoginPayload,
  MatchImageResponse,
  RegisterPayload,
  SearchInventoryResponse,
} from '../types';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) clearSession();
    return Promise.reject(error);
  }
);

// Auth endpoints
export const login = (credentials: LoginPayload) =>
  api.post<AuthResponse>('/auth/login', credentials);

export const register = (userData: RegisterPayload) =>
  api.post<AuthResponse>('/auth/register', userData);

export const uploadImage = async (file: File): Promise<string> => {
  if (isDemoMode()) return demoUploadImage(file);
  const formData = new FormData();
  formData.append('image', file);
  const response = await api.post<{ url: string }>('/upload', formData, {
    headers: { 'Content-Type': undefined },
  });
  return resolveImageUrl(response.data.url);
};

// Inventory endpoints
export const getInventory = () =>
  isDemoMode() ? demoGetInventory() : api.get<InventoryItem[]>('/inventory');

export const searchInventory = (query: string) =>
  isDemoMode()
    ? demoSearchInventory(query)
    : api.get<SearchInventoryResponse>(`/inventory/search?query=${encodeURIComponent(query)}`);

export const matchImage = (filename: string) =>
  api.post<MatchImageResponse>('/inventory/match-image', { filename });

export const addInventory = (item: AddInventoryPayload) =>
  isDemoMode() ? demoAddInventory(item) : api.post<InventoryItem>('/inventory/add', item);

export const adjustStock = (adjustmentData: AdjustStockPayload) =>
  isDemoMode()
    ? demoAdjustStock(adjustmentData)
    : api.post<AdjustStockResponse>('/inventory/adjust', adjustmentData);

export const getInventoryHistory = (productId: string | number) =>
  isDemoMode()
    ? demoGetInventoryHistory(productId)
    : api.get<InventoryHistoryEntry[]>(`/inventory/history/${productId}`);

export const getLowStockItems = () =>
  isDemoMode() ? demoGetLowStockItems() : api.get<InventoryItem[]>('/inventory/low-stock');

// Dashboard metrics
export const getInventoryMetrics = () =>
  isDemoMode() ? demoGetInventoryMetrics() : api.get<DashboardMetrics>('/dashboard/metrics');

export default api;
