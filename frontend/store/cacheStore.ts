/* eslint-disable @typescript-eslint/no-explicit-any */
import { create } from 'zustand';

interface CacheEntry {
  data: any;
  timestamp: number;
  totalPages?: number;
}

interface CacheState {
  cache: Record<string, CacheEntry>;
  get: (key: string, ttl?: number) => { data: any; totalPages?: number } | null;
  set: (key: string, data: any, totalPages?: number) => void;
  invalidate: (prefix: string) => void;
  clear: () => void;
}

export const useCacheStore = create<CacheState>((set, get) => ({
  cache: {},
  
  get: (key, ttl = 30000) => { // Default TTL: 30 seconds
    const entry = get().cache[key];
    if (!entry) return null;
    
    const isExpired = Date.now() - entry.timestamp > ttl;
    if (isExpired) {
      return null;
    }
    
    return { data: entry.data, totalPages: entry.totalPages };
  },
  
  set: (key, data, totalPages) => {
    set((state) => ({
      cache: {
        ...state.cache,
        [key]: {
          data,
          totalPages,
          timestamp: Date.now(),
        },
      },
    }));
  },
  
  invalidate: (prefix) => {
    set((state) => {
      const newCache = { ...state.cache };
      Object.keys(newCache).forEach((key) => {
        if (key.startsWith(prefix)) {
          delete newCache[key];
        }
      });
      return { cache: newCache };
    });
  },
  
  clear: () => {
    set({ cache: {} });
  },
}));
