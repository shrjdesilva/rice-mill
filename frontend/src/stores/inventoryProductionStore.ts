import { create } from 'zustand';
import { InventoryProductionAPI } from '../services/endpoints';

export type OwnershipType =
  | 'COMPANY_OWNED_PADDY'
  | 'CUSTOMER_OWNED_PADDY'
  | 'COMPANY_OWNED_RICE'
  | 'CUSTOMER_OWNED_RICE'
  | 'COMPANY_OWNED_BYPRODUCT'
  | 'CUSTOMER_OWNED_BYPRODUCT'
  | 'PACKAGING_MATERIALS'
  | 'QUARANTINE'
  | 'REJECTED';

export type PaddyLotStatus =
  | 'ACTIVE'
  | 'RESERVED'
  | 'PROCESSING'
  | 'DEPLETED'
  | 'QUARANTINE'
  | 'REJECTED';

export type MovementType =
  | 'RECEIPT'
  | 'ISSUE'
  | 'TRANSFER'
  | 'PRODUCTION_INPUT'
  | 'PRODUCTION_OUTPUT'
  | 'PROCESS_LOSS'
  | 'ADJUSTMENT'
  | 'REVERSAL';

export type BatchType = 'COMPANY_PRODUCTION' | 'CUSTOMER_MILLING';
export type BatchStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'HELD' | 'CANCELLED';
export type OutputType = 'WHOLE_RICE' | 'BROKEN_RICE' | 'BRAN' | 'HUSK' | 'OTHER_BYPRODUCT';
export type VarianceStatus = 'RECONCILED' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';

export interface PaddyLot {
  id: string;
  lot_number: string;
  company_id: string;
  mill_id: string;
  warehouse_name: string;
  ownership_type: OwnershipType;
  owner_reference: string | null;
  owner_name: string | null;
  paddy_variety: string;
  grade_code: string;
  quantity_received_kg: string;
  current_quantity_kg: string;
  moisture_percent: string;
  unit_cost_lkr: string | null;
  received_date: string;
  status: PaddyLotStatus;
  notes: string | null;
  created_at: string;
}

export interface StockMovement {
  id: string;
  paddy_lot_id: string;
  paddy_lot?: PaddyLot;
  ownership_type: OwnershipType;
  owner_reference: string | null;
  movement_type: MovementType;
  direction: 'IN' | 'OUT';
  quantity_kg: string;
  balance_after_kg: string;
  from_location: string;
  to_location: string;
  source_transaction: string | null;
  reversal_of_id: string | null;
  is_reversed: boolean;
  notes: string | null;
  created_at: string;
}

export interface ProductionOutput {
  id: string;
  production_batch_id: string;
  output_type: OutputType;
  ownership_type: OwnershipType;
  quantity_kg: string;
  quality_grade: string;
  moisture_percent: string | null;
  target_warehouse: string;
  recorded_at: string;
  notes: string | null;
}

export interface ProductionVariance {
  id: string;
  production_batch_id: string;
  input_quantity_kg: string;
  expected_output_kg: string;
  total_actual_output_kg: string;
  whole_rice_kg: string;
  broken_rice_kg: string;
  bran_kg: string;
  husk_kg: string;
  other_byproduct_kg: string;
  explained_loss_kg: string;
  unexplained_variance_kg: string;
  variance_percent: string;
  status: VarianceStatus;
  investigation_notes: string | null;
  submitted_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
}

export interface ProductionBatch {
  id: string;
  batch_number: string;
  mill_id: string;
  warehouse_name: string;
  batch_type: BatchType;
  ownership_type: OwnershipType;
  customer_job_ref: string | null;
  customer_name: string | null;
  paddy_lot_id: string;
  paddy_lot?: PaddyLot;
  paddy_variety: string;
  grade_code: string;
  input_quantity_kg: string;
  moisture_input_percent: string;
  moisture_output_percent: string | null;
  recovery_benchmark_percent: string;
  machine_name: string | null;
  operator_name: string | null;
  status: BatchStatus;
  process_start_date: string;
  process_end_date: string | null;
  qc_status: string;
  milling_fee_lkr: string | null;
  notes: string | null;
  outputs?: ProductionOutput[];
  variance?: ProductionVariance;
}

export interface InventorySummary {
  company_owned_paddy_kg: number;
  customer_owned_paddy_kg: number;
  quarantine_or_rejected_kg: number;
  total_lots: number;
  active_batches: number;
  pending_variance_reviews: number;
}

function extractError(error: any, fallback: string): string {
  const msg = error?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(', ');
  if (typeof msg === 'string') return msg;
  if (error instanceof Error) return error.message;
  return fallback;
}

interface InventoryProductionState {
  summary: InventorySummary | null;
  paddyLots: PaddyLot[];
  lotsTotal: number;
  lotsPage: number;
  stockMovements: StockMovement[];
  movementsTotal: number;
  productionBatches: ProductionBatch[];
  batchesTotal: number;
  batchesPage: number;
  loading: boolean;
  error: string | null;

  fetchSummary: () => Promise<void>;
  fetchPaddyLots: (params?: {
    page?: number;
    limit?: number;
    ownership_type?: string;
    status?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  createPaddyLot: (data: any) => Promise<{ success: boolean; error?: string }>;
  updatePaddyLotStatus: (
    id: string,
    status: PaddyLotStatus,
    notes?: string,
  ) => Promise<{ success: boolean; error?: string }>;

  fetchStockLedger: (params?: {
    paddy_lot_id?: string;
    page?: number;
  }) => Promise<{ success: boolean; error?: string }>;
  recordStockMovement: (data: any) => Promise<{ success: boolean; error?: string }>;
  reverseStockMovement: (
    id: string,
    reason: string,
  ) => Promise<{ success: boolean; error?: string }>;

  fetchProductionBatches: (params?: {
    page?: number;
    limit?: number;
    batch_type?: string;
    status?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  createProductionBatch: (data: any) => Promise<{ success: boolean; error?: string }>;
  recordProductionOutputs: (
    batchId: string,
    data: any,
  ) => Promise<{ success: boolean; error?: string }>;
  reviewVariance: (
    batchId: string,
    decision: 'APPROVED' | 'REJECTED',
    investigation_notes: string,
  ) => Promise<{ success: boolean; error?: string }>;
  clearError: () => void;
}

export const useInventoryProductionStore = create<InventoryProductionState>((set, get) => ({
  summary: null,
  paddyLots: [],
  lotsTotal: 0,
  lotsPage: 1,
  stockMovements: [],
  movementsTotal: 0,
  productionBatches: [],
  batchesTotal: 0,
  batchesPage: 1,
  loading: false,
  error: null,

  fetchSummary: async () => {
    try {
      const res = await InventoryProductionAPI.getSummary();
      set({ summary: res.data });
    } catch {
      // Non-fatal summary failure
    }
  },

  fetchPaddyLots: async (params = {}) => {
    set({ loading: true, error: null });
    try {
      const page = params.page || 1;
      const res = await InventoryProductionAPI.listPaddyLots({
        page,
        limit: params.limit || 10,
        ownership_type: params.ownership_type || undefined,
        status: params.status || undefined,
      });
      set({
        paddyLots: res.data.data || [],
        lotsTotal: res.data.total || 0,
        lotsPage: page,
        loading: false,
      });
      return { success: true };
    } catch (err) {
      const error = extractError(err, 'Failed to fetch paddy lots');
      set({ error, loading: false });
      return { success: false, error };
    }
  },

  createPaddyLot: async (data) => {
    set({ loading: true, error: null });
    try {
      await InventoryProductionAPI.createPaddyLot(data);
      await Promise.all([get().fetchPaddyLots({ page: 1 }), get().fetchSummary()]);
      set({ loading: false });
      return { success: true };
    } catch (err) {
      const error = extractError(err, 'Failed to create paddy lot');
      set({ error, loading: false });
      return { success: false, error };
    }
  },

  updatePaddyLotStatus: async (id, status, notes) => {
    set({ loading: true, error: null });
    try {
      await InventoryProductionAPI.updatePaddyLotStatus(id, { status, notes });
      await Promise.all([
        get().fetchPaddyLots({ page: get().lotsPage }),
        get().fetchSummary(),
      ]);
      set({ loading: false });
      return { success: true };
    } catch (err) {
      const error = extractError(err, 'Failed to update lot status');
      set({ error, loading: false });
      return { success: false, error };
    }
  },

  fetchStockLedger: async (params = {}) => {
    set({ loading: true, error: null });
    try {
      const res = await InventoryProductionAPI.listStockMovements({
        paddy_lot_id: params.paddy_lot_id || undefined,
        page: params.page || 1,
        limit: 20,
      });
      set({
        stockMovements: res.data.data || [],
        movementsTotal: res.data.total || 0,
        loading: false,
      });
      return { success: true };
    } catch (err) {
      const error = extractError(err, 'Failed to fetch stock ledger');
      set({ error, loading: false });
      return { success: false, error };
    }
  },

  recordStockMovement: async (data) => {
    set({ loading: true, error: null });
    try {
      await InventoryProductionAPI.recordStockMovement(data);
      await Promise.all([
        get().fetchPaddyLots({ page: get().lotsPage }),
        get().fetchSummary(),
      ]);
      set({ loading: false });
      return { success: true };
    } catch (err) {
      const error = extractError(err, 'Failed to record stock movement');
      set({ error, loading: false });
      return { success: false, error };
    }
  },

  reverseStockMovement: async (id, reason) => {
    set({ loading: true, error: null });
    try {
      await InventoryProductionAPI.reverseStockMovement(id, reason);
      await Promise.all([
        get().fetchStockLedger(),
        get().fetchPaddyLots({ page: get().lotsPage }),
        get().fetchSummary(),
      ]);
      set({ loading: false });
      return { success: true };
    } catch (err) {
      const error = extractError(err, 'Failed to reverse stock movement');
      set({ error, loading: false });
      return { success: false, error };
    }
  },

  fetchProductionBatches: async (params = {}) => {
    set({ loading: true, error: null });
    try {
      const page = params.page || 1;
      const limit = params.limit || 10;
      const res = await InventoryProductionAPI.listProductionBatches({
        page,
        limit,
        batch_type: params.batch_type || undefined,
        status: params.status || undefined,
      });
      set({
        productionBatches: res.data.data || [],
        batchesTotal: res.data.total || 0,
        batchesPage: page,
        loading: false,
      });
      return { success: true };
    } catch (err) {
      const error = extractError(err, 'Failed to fetch production batches');
      set({ error, loading: false });
      return { success: false, error };
    }
  },

  createProductionBatch: async (data) => {
    set({ loading: true, error: null });
    try {
      await InventoryProductionAPI.createProductionBatch(data);
      await Promise.all([
        get().fetchProductionBatches({ page: 1 }),
        get().fetchPaddyLots({ page: 1 }),
        get().fetchSummary(),
      ]);
      set({ loading: false });
      return { success: true };
    } catch (err) {
      const error = extractError(err, 'Failed to create production batch');
      set({ error, loading: false });
      return { success: false, error };
    }
  },

  recordProductionOutputs: async (batchId, data) => {
    set({ loading: true, error: null });
    try {
      await InventoryProductionAPI.recordProductionOutputs(batchId, data);
      await Promise.all([
        get().fetchProductionBatches({ page: get().batchesPage }),
        get().fetchSummary(),
      ]);
      set({ loading: false });
      return { success: true };
    } catch (err) {
      const error = extractError(err, 'Failed to record production outputs');
      set({ error, loading: false });
      return { success: false, error };
    }
  },

  reviewVariance: async (batchId, decision, investigation_notes) => {
    set({ loading: true, error: null });
    try {
      await InventoryProductionAPI.reviewVariance(batchId, {
        decision,
        investigation_notes,
      });
      await Promise.all([
        get().fetchProductionBatches({ page: get().batchesPage }),
        get().fetchSummary(),
      ]);
      set({ loading: false });
      return { success: true };
    } catch (err) {
      const error = extractError(err, 'Failed to review variance');
      set({ error, loading: false });
      return { success: false, error };
    }
  },

  clearError: () => set({ error: null }),
}));
