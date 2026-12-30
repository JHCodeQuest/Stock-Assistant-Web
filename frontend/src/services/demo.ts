import type {
  AddInventoryPayload,
  AdjustStockPayload,
  AdjustStockResponse,
  DashboardMetrics,
  InventoryHistoryEntry,
  InventoryItem,
  SearchInventoryResponse,
  User,
} from '../types';
import { saveSession } from './session';

export const DEMO_MODE_KEY = 'demo_mode';
export const DEMO_TOKEN = 'demo-session-token';

export const DEMO_USER: User = {
  id: 999,
  email: 'demo@stockassistant.app',
  name: 'Demo Manager',
  role: 'admin',
};

const INITIAL_DEMO_INVENTORY: InventoryItem[] = [
  {
    id: 101,
    name: 'Hex Bolt M8 Stainless',
    sku: 'BLT-101',
    description: 'Marine-grade A4 stainless steel hex bolts (box of 50)',
    category: 'Fasteners',
    quantity: 145,
    min_stock_level: 30,
    location: 'A-1-2',
    unit_price: 12.5,
  },
  {
    id: 102,
    name: 'Wood Screw #8 x 1.5"',
    sku: 'SCW-204',
    description: 'Zinc-plated flat head wood screws',
    category: 'Fasteners',
    quantity: 18,
    min_stock_level: 25,
    location: 'A-1-3',
    unit_price: 8.75,
  },
  {
    id: 103,
    name: 'Adjustable Wrench 10"',
    sku: 'WRN-301',
    description: 'Chrome vanadium wide-jaw adjustable wrench',
    category: 'Tools',
    quantity: 24,
    min_stock_level: 10,
    location: 'B-2-1',
    unit_price: 22.0,
  },
  {
    id: 104,
    name: 'Claw Hammer 16oz',
    sku: 'HMR-112',
    description: 'Fiberglass shock-absorbing handle claw hammer',
    category: 'Tools',
    quantity: 14,
    min_stock_level: 8,
    location: 'B-2-2',
    unit_price: 19.5,
  },
  {
    id: 105,
    name: '12AWG Copper Electrical Wire (50m)',
    sku: 'WIR-410',
    description: 'Insulated solid copper electrical wire spool',
    category: 'Electrical',
    quantity: 6,
    min_stock_level: 10,
    location: 'C-1-1',
    unit_price: 48.0,
  },
  {
    id: 106,
    name: 'Industrial Extension Cable 25m',
    sku: 'CBL-415',
    description: 'Heavy-duty outdoor extension cable reel',
    category: 'Electrical',
    quantity: 0,
    min_stock_level: 5,
    location: 'C-1-4',
    unit_price: 39.99,
  },
  {
    id: 107,
    name: 'Brass Ball Valve 1/2"',
    sku: 'VLV-508',
    description: 'Full-port threaded brass shutoff valve',
    category: 'Plumbing',
    quantity: 32,
    min_stock_level: 12,
    location: 'D-3-1',
    unit_price: 14.25,
  },
  {
    id: 108,
    name: 'Safety Helmet Hard Hat',
    sku: 'HLM-601',
    description: 'EN397 vented industrial safety helmet',
    category: 'Safety',
    quantity: 40,
    min_stock_level: 15,
    location: 'E-1-1',
    unit_price: 16.0,
  },
  {
    id: 109,
    name: 'Cut-Resistant Work Gloves (L)',
    sku: 'GLV-604',
    description: 'ANSI A4 nitrile-coated grip work gloves',
    category: 'Safety',
    quantity: 12,
    min_stock_level: 20,
    location: 'E-1-2',
    unit_price: 9.5,
  },
];

let demoInventory: InventoryItem[] = INITIAL_DEMO_INVENTORY.map((item) => ({ ...item }));
let nextItemId = 200;
let nextHistoryId = 500;

let demoHistory: Record<number, InventoryHistoryEntry[]> = {
  101: [
    {
      id: 401,
      product_id: 101,
      previous_quantity: 120,
      new_quantity: 145,
      change_amount: 25,
      adjustment_type: 'add',
      reason: 'Weekly supplier restock',
      changed_by: DEMO_USER.id,
      changed_by_name: DEMO_USER.name,
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ],
  102: [
    {
      id: 402,
      product_id: 102,
      previous_quantity: 30,
      new_quantity: 18,
      change_amount: -12,
      adjustment_type: 'remove',
      reason: 'Dispatched to Bay 4 assembly',
      changed_by: DEMO_USER.id,
      changed_by_name: DEMO_USER.name,
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
};

export function isDemoMode(): boolean {
  return sessionStorage.getItem(DEMO_MODE_KEY) === 'true';
}

export function startDemoSession(): void {
  demoInventory = INITIAL_DEMO_INVENTORY.map((item) => ({ ...item }));
  saveSession(DEMO_TOKEN, DEMO_USER, { demo: true });
}

export async function demoGetInventory(): Promise<{ data: InventoryItem[] }> {
  return { data: demoInventory.map((item) => ({ ...item })) };
}

export async function demoAddInventory(
  payload: AddInventoryPayload
): Promise<{ data: InventoryItem }> {
  const newItem: InventoryItem = {
    id: nextItemId++,
    name: payload.name,
    sku: payload.sku,
    description: payload.description,
    category: payload.category || 'General',
    quantity: Number(payload.quantity) || 0,
    min_stock_level: Number(payload.min_stock_level) || 10,
    location: payload.location || 'A-1-1',
    unit_price: payload.unit_price ?? 0,
    image_url: payload.image_url,
    created_at: new Date().toISOString(),
  };
  demoInventory = [newItem, ...demoInventory];
  return { data: { ...newItem } };
}

export async function demoAdjustStock(
  payload: AdjustStockPayload
): Promise<{ data: AdjustStockResponse }> {
  const index = demoInventory.findIndex((item) => item.id === payload.productId);
  if (index === -1) {
    throw new Error('Item not found in demo inventory');
  }
  const current = demoInventory[index];
  const previousQuantity = current.quantity;
  let newQuantity = previousQuantity;

  if (payload.adjustmentType === 'add') {
    newQuantity = previousQuantity + payload.quantity;
  } else if (payload.adjustmentType === 'remove') {
    newQuantity = Math.max(0, previousQuantity - payload.quantity);
  } else {
    newQuantity = Math.max(0, payload.quantity);
  }

  const updated: InventoryItem = {
    ...current,
    quantity: newQuantity,
    updated_at: new Date().toISOString(),
  };
  demoInventory[index] = updated;

  const entry: InventoryHistoryEntry = {
    id: nextHistoryId++,
    product_id: current.id,
    previous_quantity: previousQuantity,
    new_quantity: newQuantity,
    change_amount: newQuantity - previousQuantity,
    adjustment_type: payload.adjustmentType,
    reason: payload.reason || 'Demo stock adjustment',
    changed_by: DEMO_USER.id,
    changed_by_name: DEMO_USER.name,
    created_at: new Date().toISOString(),
  };
  demoHistory[current.id] = [entry, ...(demoHistory[current.id] || [])];

  return {
    data: {
      message: 'Stock updated successfully',
      item: updated,
      adjustment: {
        previousQuantity,
        newQuantity,
        changeAmount: newQuantity - previousQuantity,
        adjustmentType: payload.adjustmentType,
      },
    },
  };
}

export async function demoGetInventoryHistory(
  productId: string | number
): Promise<{ data: InventoryHistoryEntry[] }> {
  const id = Number(productId);
  return { data: [...(demoHistory[id] || [])] };
}

export async function demoSearchInventory(
  query: string
): Promise<{ data: SearchInventoryResponse }> {
  const term = query.trim().toLowerCase();
  const items = demoInventory.filter(
    (item) =>
      item.name.toLowerCase().includes(term) ||
      item.sku.toLowerCase().includes(term) ||
      (item.category || '').toLowerCase().includes(term) ||
      (item.location || '').toLowerCase().includes(term)
  );
  return { data: { items, total: items.length } };
}

export async function demoGetLowStockItems(): Promise<{ data: InventoryItem[] }> {
  return {
    data: demoInventory.filter((item) => item.quantity <= (item.min_stock_level ?? 10)),
  };
}

export async function demoGetInventoryMetrics(): Promise<{ data: DashboardMetrics }> {
  const totalProducts = demoInventory.length;
  const lowStockItems = demoInventory.filter(
    (item) => item.quantity <= (item.min_stock_level ?? 10)
  ).length;
  const outOfStockItems = demoInventory.filter((item) => item.quantity === 0).length;
  const totalValue = demoInventory.reduce(
    (sum, item) => sum + item.quantity * (item.unit_price ?? 0),
    0
  );
  const recentTransactions = Object.values(demoHistory).reduce(
    (sum, entries) => sum + entries.length,
    0
  );
  return {
    data: {
      totalProducts,
      lowStockItems,
      outOfStockItems,
      totalValue,
      recentTransactions,
    },
  };
}

export async function demoUploadImage(file: File): Promise<string> {
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    return URL.createObjectURL(file);
  }
  return '';
}
