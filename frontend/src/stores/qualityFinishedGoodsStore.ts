import { create } from 'zustand';
import {
  QualityFinishedGoodsAPI,
  type CreateFinishedGoodsLotDto,
  type CreatePackagingRunDto,
  type FinishedGoodsInspectionDto,
  type FinishedGoodsLot,
  type PackagingRun,
} from '../services/endpoints';

function extractError(error: unknown, fallback: string): string {
  const responseError = error as {
    response?: { data?: { message?: string | string[] } };
  };
  const message = responseError.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string') return message;
  if (error instanceof Error) return error.message;
  return fallback;
}

interface QualityFinishedGoodsState {
  finishedGoods: FinishedGoodsLot[];
  finishedGoodsTotal: number;
  packagingRuns: PackagingRun[];
  packagingRunsTotal: number;
  currentLot: FinishedGoodsLot | null;
  loading: boolean;
  error: string | null;
  fetchFinishedGoods: () => Promise<{ success: boolean; error?: string }>;
  fetchFinishedGoodsById: (id: string) => Promise<{
    success: boolean;
    error?: string;
    lot?: FinishedGoodsLot;
  }>;
  createFromOutput: (
    data: CreateFinishedGoodsLotDto,
  ) => Promise<{ success: boolean; error?: string; lot?: FinishedGoodsLot }>;
  createInspection: (
    id: string,
    data: FinishedGoodsInspectionDto,
  ) => Promise<{ success: boolean; error?: string }>;
  createPackagingRun: (
    data: CreatePackagingRunDto,
  ) => Promise<{
    success: boolean;
    error?: string;
    run?: PackagingRun;
    outputLot?: FinishedGoodsLot;
  }>;
  fetchPackagingRuns: () => Promise<{ success: boolean; error?: string }>;
  clearError: () => void;
}

export const useQualityFinishedGoodsStore = create<QualityFinishedGoodsState>(
  (set, get) => ({
    finishedGoods: [],
    finishedGoodsTotal: 0,
    packagingRuns: [],
    packagingRunsTotal: 0,
    currentLot: null,
    loading: false,
    error: null,

    fetchFinishedGoods: async () => {
      set({ loading: true, error: null });
      try {
        const response = await QualityFinishedGoodsAPI.listFinishedGoods({ page: 1, limit: 100 });
        set({
          finishedGoods: response.data.data,
          finishedGoodsTotal: response.data.total ?? response.data.data.length,
          loading: false,
        });
        return { success: true };
      } catch (error) {
        const message = extractError(error, 'Failed to fetch finished-goods lots');
        set({ error: message, loading: false });
        return { success: false, error: message };
      }
    },

    fetchFinishedGoodsById: async (id) => {
      set({ loading: true, error: null });
      try {
        const response = await QualityFinishedGoodsAPI.getFinishedGoods(id);
        set({ currentLot: response.data, loading: false });
        return { success: true, lot: response.data };
      } catch (error) {
        const message = extractError(error, 'Failed to fetch finished-goods lot');
        set({ error: message, loading: false });
        return { success: false, error: message };
      }
    },

    createFromOutput: async (data) => {
      set({ loading: true, error: null });
      try {
        const response = await QualityFinishedGoodsAPI.createFromOutput(data);
        set({ currentLot: response.data, loading: false });
        await get().fetchFinishedGoods();
        return { success: true, lot: response.data };
      } catch (error) {
        const message = extractError(error, 'Failed to create finished-goods lot');
        set({ error: message, loading: false });
        return { success: false, error: message };
      }
    },

    createInspection: async (id, data) => {
      set({ loading: true, error: null });
      try {
        await QualityFinishedGoodsAPI.createInspection(id, data);
        await get().fetchFinishedGoods();
        set({ loading: false });
        return { success: true };
      } catch (error) {
        const message = extractError(error, 'Failed to record quality inspection');
        set({ error: message, loading: false });
        return { success: false, error: message };
      }
    },

    createPackagingRun: async (data) => {
      set({ loading: true, error: null });
      try {
        const response = await QualityFinishedGoodsAPI.createPackagingRun(data);
        set({ loading: false });
        await Promise.all([get().fetchFinishedGoods(), get().fetchPackagingRuns()]);
        return {
          success: true,
          run: response.data.packaging_run,
          outputLot: response.data.finished_goods_lot,
        };
      } catch (error) {
        const message = extractError(error, 'Failed to create packaging run');
        set({ error: message, loading: false });
        return { success: false, error: message };
      }
    },

    fetchPackagingRuns: async () => {
      set({ loading: true, error: null });
      try {
        const response = await QualityFinishedGoodsAPI.listPackagingRuns({ page: 1, limit: 100 });
        set({
          packagingRuns: response.data.data,
          packagingRunsTotal: response.data.total ?? response.data.data.length,
          loading: false,
        });
        return { success: true };
      } catch (error) {
        const message = extractError(error, 'Failed to fetch packaging runs');
        set({ error: message, loading: false });
        return { success: false, error: message };
      }
    },

    clearError: () => set({ error: null }),
  }),
);
