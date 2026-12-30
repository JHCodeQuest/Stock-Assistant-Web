import { useQuery } from '@tanstack/react-query';
import { getInventory } from '../services/api';
import type { InventoryItem } from '../types';

export const INVENTORY_QUERY_KEY = ['inventory'] as const;

export function useInventory(options?: { refetchInterval?: number }) {
  return useQuery<InventoryItem[]>({
    queryKey: INVENTORY_QUERY_KEY,
    queryFn: async () => {
      const response = await getInventory();
      return response.data;
    },
    ...options,
  });
}
