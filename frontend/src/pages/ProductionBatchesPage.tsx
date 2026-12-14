import { useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { Modal } from '../components/Modal';
import { Toast, useToast } from '../components/Toast';
import {
  useInventoryProductionStore,
  type ProductionBatch,
  type BatchType,
  type OutputType,
} from '../stores/inventoryProductionStore';
import { useMillsStore } from '../stores/millsStore';

export default function ProductionBatchesPage() {
  const {
    paddyLots,
    productionBatches,
    batchesTotal,
    batchesPage,
    loading,
    error,
    fetchPaddyLots,
    fetchProductionBatches,
    createProductionBatch,
    recordProductionOutputs,
    reviewVariance,
    clearError,
  } = useInventoryProductionStore();

  const { mills, fetchAssignedMills } = useMillsStore();
  const { toasts, addToast, removeToast } = useToast();

  const [batchTypeFilter, setBatchTypeFilter] = useState<string>('');
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [isOutputModalOpen, setIsOutputModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<ProductionBatch | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [batchForm, setBatchForm] = useState({
    batch_number: '',
    mill_id: '',
    warehouse_name: 'Main Mill Floor',
    batch_type: 'COMPANY_PRODUCTION' as BatchType,
    paddy_lot_id: '',
    input_quantity_kg: '',
    customer_job_ref: '',
    customer_name: '',
    recovery_benchmark_percent: '60',
    machine_name: 'Mill Line 1',
    operator_name: '',
    milling_fee_lkr: '',
    notes: '',
  });

  const [outputForm, setOutputForm] = useState({
    whole_rice_kg: '',
    broken_rice_kg: '',
    bran_kg: '',
    husk_kg: '',
    other_byproduct_kg: '',
    explained_loss_kg: '0',
    target_warehouse: 'Finished Rice Warehouse',
    moisture_output_percent: '13.5',
    investigation_notes: '',
  });

  const [reviewForm, setReviewForm] = useState({
    decision: 'APPROVED' as 'APPROVED' | 'REJECTED',
    investigation_notes: '',
  });

  useEffect(() => {
    fetchProductionBatches({ page: 1 });
    fetchPaddyLots({ page: 1, limit: 100 });
    fetchAssignedMills();
  }, []);

  useEffect(() => {
    if (mills.length > 0 && !batchForm.mill_id) {
      const selectedMillId = localStorage.getItem('selected_mill_id');
      const matched = mills.find((m) => m.id === selectedMillId);
      setBatchForm((prev) => ({ ...prev, mill_id: matched ? matched.id : mills[0].id }));
    }
  }, [mills, batchForm.mill_id]);

  // Filter eligible lots by ownership to prevent accidental mixing in UI (also enforced on backend)
  const eligibleLots = paddyLots.filter((lot) => {
    if (Number(lot.current_quantity_kg) <= 0) return false;
    if (batchForm.batch_type === 'COMPANY_PRODUCTION') {
      return lot.ownership_type === 'COMPANY_OWNED_PADDY';
    }
    return lot.ownership_type === 'CUSTOMER_OWNED_PADDY';
  });

  const handleFilterChange = (type: string) => {
    setBatchTypeFilter(type);
    fetchProductionBatches({ page: 1, batch_type: type || undefined });
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await createProductionBatch({
      ...batchForm,
      mill_id: batchForm.mill_id || '00000000-0000-0000-0000-000000000001',
      input_quantity_kg: Number(batchForm.input_quantity_kg),
      recovery_benchmark_percent: Number(batchForm.recovery_benchmark_percent || 60),
      milling_fee_lkr: batchForm.milling_fee_lkr
        ? Number(batchForm.milling_fee_lkr)
        : undefined,
      customer_job_ref: batchForm.customer_job_ref || undefined,
      customer_name: batchForm.customer_name || undefined,
      notes: batchForm.notes || undefined,
    });
    setSubmitting(false);
    if (res.success) {
      addToast('Production batch started and paddy deducted from lot', 'success');
      setIsBatchModalOpen(false);
      setBatchForm((prev) => ({
        ...prev,
        batch_number: '',
        paddy_lot_id: '',
        input_quantity_kg: '',
        customer_job_ref: '',
        customer_name: '',
        milling_fee_lkr: '',
        notes: '',
      }));
    } else {
      addToast(res.error || 'Failed to create production batch', 'error');
    }
  };

  const openOutputModal = (batch: ProductionBatch) => {
    setSelectedBatch(batch);
    setOutputForm({
      whole_rice_kg: '',
      broken_rice_kg: '',
      bran_kg: '',
      husk_kg: '',
      other_byproduct_kg: '',
      explained_loss_kg: '0',
      target_warehouse:
        batch.batch_type === 'CUSTOMER_MILLING'
          ? 'Customer Handover Bay'
          : 'Finished Rice Warehouse',
      moisture_output_percent: '13.5',
      investigation_notes: '',
    });
    setIsOutputModalOpen(true);
  };

  const handleRecordOutputs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatch) return;

    const outputs: { output_type: OutputType; quantity_kg: number; target_warehouse: string }[] = [];
    const pairs: [OutputType, string][] = [
      ['WHOLE_RICE', outputForm.whole_rice_kg],
      ['BROKEN_RICE', outputForm.broken_rice_kg],
      ['BRAN', outputForm.bran_kg],
      ['HUSK', outputForm.husk_kg],
      ['OTHER_BYPRODUCT', outputForm.other_byproduct_kg],
    ];
    for (const [type, val] of pairs) {
      const qty = Number(val);
      if (qty > 0) {
        outputs.push({
          output_type: type,
          quantity_kg: qty,
          target_warehouse: outputForm.target_warehouse,
        });
      }
    }

    if (outputs.length === 0) {
      addToast('Enter at least one output quantity greater than 0', 'error');
      return;
    }

    setSubmitting(true);
    const res = await recordProductionOutputs(selectedBatch.id, {
      outputs,
      explained_loss_kg: Number(outputForm.explained_loss_kg || 0),
      moisture_output_percent: outputForm.moisture_output_percent
        ? Number(outputForm.moisture_output_percent)
        : undefined,
      investigation_notes: outputForm.investigation_notes || undefined,
    });
    setSubmitting(false);

    if (res.success) {
      addToast('Outputs recorded and batch variance reconciled', 'success');
      setIsOutputModalOpen(false);
    } else {
      addToast(res.error || 'Failed to record outputs', 'error');
    }
  };

  const openReviewModal = (batch: ProductionBatch) => {
    setSelectedBatch(batch);
    setReviewForm({
      decision: 'APPROVED',
      investigation_notes: batch.variance?.investigation_notes || '',
    });
    setIsReviewModalOpen(true);
  };

  const handleReviewVariance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatch) return;
    setSubmitting(true);
    const res = await reviewVariance(
      selectedBatch.id,
      reviewForm.decision,
      reviewForm.investigation_notes,
    );
    setSubmitting(false);
    if (res.success) {
      addToast(`Variance ${reviewForm.decision.toLowerCase()}`, 'success');
      setIsReviewModalOpen(false);
    } else {
      addToast(res.error || 'Failed to review variance', 'error');
    }
  };

  // Live reconciliation preview
  const liveTotalOutput =
    (Number(outputForm.whole_rice_kg) || 0) +
    (Number(outputForm.broken_rice_kg) || 0) +
    (Number(outputForm.bran_kg) || 0) +
    (Number(outputForm.husk_kg) || 0) +
    (Number(outputForm.other_byproduct_kg) || 0);
  const liveExplainedLoss = Number(outputForm.explained_loss_kg) || 0;
  const liveInput = Number(selectedBatch?.input_quantity_kg || 0);
  const liveUnexplained = Math.round((liveInput - liveTotalOutput - liveExplainedLoss) * 100) / 100;

  return (
    <MainLayout title="Production Batches & Milling Reconciliation">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Production Batches & Customer Milling Jobs</h2>
            <p className="text-sm text-gray-600 mt-1">
              Track actual outputs, by-products, 60% recovery benchmark, and unexplained process variances
            </p>
          </div>
          <button
            onClick={() => setIsBatchModalOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg font-medium transition"
          >
            + Start Production Batch
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'All Batches', value: '' },
            { label: '🏭 Company Production', value: 'COMPANY_PRODUCTION' },
            { label: '🤝 Customer Milling Jobs', value: 'CUSTOMER_MILLING' },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => handleFilterChange(tab.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                batchTypeFilter === tab.value
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg flex items-center justify-between">
            <span className="text-sm">{error}</span>
            <button onClick={clearError} className="text-lg opacity-60 hover:opacity-100">✕</button>
          </div>
        )}

        {/* Batches Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Batch #</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type & Owner</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Paddy Source</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Input (kg)</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Output / Variance</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading && productionBatches.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-gray-500">Loading batches...</td>
                  </tr>
                ) : productionBatches.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                      No production batches found. Click &ldquo;+ Start Production Batch&rdquo; to begin.
                    </td>
                  </tr>
                ) : (
                  productionBatches.map((batch) => (
                    <tr key={batch.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                        <div>{batch.batch_number}</div>
                        <div className="text-xs text-gray-500 font-normal">
                          {batch.machine_name || 'Mill Line'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            batch.batch_type === 'COMPANY_PRODUCTION'
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {batch.batch_type === 'COMPANY_PRODUCTION' ? 'Company Prod' : 'Customer Milling'}
                        </span>
                        {batch.customer_job_ref && (
                          <div className="text-xs text-gray-500 mt-1">
                            Job: {batch.customer_job_ref} {batch.customer_name ? `(${batch.customer_name})` : ''}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-800">
                        <div>{batch.paddy_lot?.lot_number || batch.paddy_variety}</div>
                        <div className="text-xs text-gray-500">
                          {batch.paddy_variety} • Benchmark {batch.recovery_benchmark_percent}%
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-medium text-gray-900">
                        {Number(batch.input_quantity_kg).toLocaleString()} kg
                      </td>
                      <td className="px-4 py-3 text-sm text-right">
                        {batch.variance ? (
                          <div>
                            <div className="font-medium text-gray-900">
                              Out: {Number(batch.variance.total_actual_output_kg).toLocaleString()} kg
                            </div>
                            <div
                              className={`text-xs font-semibold ${
                                Number(batch.variance.unexplained_variance_kg) === 0
                                  ? 'text-emerald-600'
                                  : 'text-amber-600'
                              }`}
                            >
                              Unexplained: {Number(batch.variance.unexplained_variance_kg).toLocaleString()} kg (
                              {batch.variance.status})
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">Pending output</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span className="px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-800">
                          {batch.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-right space-x-2 whitespace-nowrap">
                        {batch.status !== 'CANCELLED' && (
                          <button
                            onClick={() => openOutputModal(batch)}
                            className="text-indigo-600 hover:text-indigo-900 font-medium"
                          >
                            Record Outputs
                          </button>
                        )}
                        {batch.variance && batch.variance.status === 'PENDING_REVIEW' && (
                          <button
                            onClick={() => openReviewModal(batch)}
                            className="text-amber-600 hover:text-amber-900 font-medium"
                          >
                            Review Variance
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {batchesTotal > 10 && (
            <div className="px-4 py-3 border-t flex items-center justify-between text-sm">
              <span>Page {batchesPage} of {Math.ceil(batchesTotal / 10)}</span>
              <div className="space-x-2">
                <button
                  disabled={batchesPage <= 1}
                  onClick={() => fetchProductionBatches({ page: batchesPage - 1, batch_type: batchTypeFilter || undefined })}
                  className="px-3 py-1 border rounded disabled:opacity-50"
                >
                  Prev
                </button>
                <button
                  disabled={batchesPage >= Math.ceil(batchesTotal / 10)}
                  onClick={() => fetchProductionBatches({ page: batchesPage + 1, batch_type: batchTypeFilter || undefined })}
                  className="px-3 py-1 border rounded disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Batch Modal */}
      <Modal
        isOpen={isBatchModalOpen}
        onClose={() => setIsBatchModalOpen(false)}
        title="Start Production Batch"
        onSubmit={handleCreateBatch}
        submitLabel="Start Batch"
        loading={submitting}
        size="lg"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Batch Number *</label>
            <input
              required
              value={batchForm.batch_number}
              onChange={(e) => setBatchForm({ ...batchForm, batch_number: e.target.value })}
              placeholder="e.g. PB-2026-001"
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Batch Type *</label>
            <select
              value={batchForm.batch_type}
              onChange={(e) =>
                setBatchForm({
                  ...batchForm,
                  batch_type: e.target.value as BatchType,
                  paddy_lot_id: '',
                })
              }
              className="w-full px-3 py-2 border rounded-lg text-sm"
            >
              <option value="COMPANY_PRODUCTION">Company Production (Company-Owned Paddy)</option>
              <option value="CUSTOMER_MILLING">Customer Milling Job (Customer-Owned Paddy)</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Source Paddy Lot ({batchForm.batch_type === 'COMPANY_PRODUCTION' ? 'Company-Owned Only' : 'Customer-Owned Only'}) *
            </label>
            <select
              required
              value={batchForm.paddy_lot_id}
              onChange={(e) => setBatchForm({ ...batchForm, paddy_lot_id: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            >
              <option value="">-- Select Eligible Paddy Lot --</option>
              {eligibleLots.map((lot) => (
                <option key={lot.id} value={lot.id}>
                  {lot.lot_number} — {lot.paddy_variety} ({Number(lot.current_quantity_kg).toLocaleString()} kg avail)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Input Quantity (kg) *</label>
            <input
              required
              type="number"
              step="0.01"
              min="0.01"
              value={batchForm.input_quantity_kg}
              onChange={(e) => setBatchForm({ ...batchForm, input_quantity_kg: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Recovery Benchmark (%)</label>
            <input
              type="number"
              step="0.1"
              min="1"
              max="100"
              value={batchForm.recovery_benchmark_percent}
              onChange={(e) =>
                setBatchForm({ ...batchForm, recovery_benchmark_percent: e.target.value })
              }
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          {batchForm.batch_type === 'CUSTOMER_MILLING' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Customer Job Ref *</label>
                <input
                  required
                  value={batchForm.customer_job_ref}
                  onChange={(e) => setBatchForm({ ...batchForm, customer_job_ref: e.target.value })}
                  placeholder="e.g. JOB-2026-10"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Milling Fee (LKR)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={batchForm.milling_fee_lkr}
                  onChange={(e) => setBatchForm({ ...batchForm, milling_fee_lkr: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
            </>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Machine Name</label>
            <input
              value={batchForm.machine_name}
              onChange={(e) => setBatchForm({ ...batchForm, machine_name: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Operator Name</label>
            <input
              value={batchForm.operator_name}
              onChange={(e) => setBatchForm({ ...batchForm, operator_name: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
        </div>
      </Modal>

      {/* Record Outputs & Reconciliation Modal */}
      <Modal
        isOpen={isOutputModalOpen}
        onClose={() => setIsOutputModalOpen(false)}
        title={`Record Outputs — ${selectedBatch?.batch_number || ''}`}
        onSubmit={handleRecordOutputs}
        submitLabel="Save Outputs & Reconcile"
        loading={submitting}
        size="lg"
      >
        <div className="space-y-4">
          <div className="bg-indigo-50 p-3 rounded-lg text-sm text-indigo-900 flex justify-between">
            <span>Input Paddy: <strong>{liveInput.toLocaleString()} kg</strong></span>
            <span>Expected ({selectedBatch?.recovery_benchmark_percent}%): <strong>{((liveInput * Number(selectedBatch?.recovery_benchmark_percent || 60)) / 100).toLocaleString()} kg</strong></span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Whole Rice (kg)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={outputForm.whole_rice_kg}
                onChange={(e) => setOutputForm({ ...outputForm, whole_rice_kg: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Broken Rice (kg)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={outputForm.broken_rice_kg}
                onChange={(e) => setOutputForm({ ...outputForm, broken_rice_kg: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Bran (kg)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={outputForm.bran_kg}
                onChange={(e) => setOutputForm({ ...outputForm, bran_kg: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Husk (kg)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={outputForm.husk_kg}
                onChange={(e) => setOutputForm({ ...outputForm, husk_kg: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Other By-product (kg)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={outputForm.other_byproduct_kg}
                onChange={(e) => setOutputForm({ ...outputForm, other_byproduct_kg: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Explained Process Loss (kg)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={outputForm.explained_loss_kg}
                onChange={(e) => setOutputForm({ ...outputForm, explained_loss_kg: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
          </div>

          <div className={`p-3 rounded-lg text-sm border ${liveUnexplained === 0 ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
            <div className="font-semibold">
              Reconciliation: {liveInput} kg Input = {liveTotalOutput} kg Outputs + {liveExplainedLoss} kg Process Loss +{' '}
              <span className="underline">{liveUnexplained} kg Unexplained Variance</span>
            </div>
            {liveUnexplained !== 0 && (
              <div className="text-xs mt-1">
                Unexplained variance will be flagged as PENDING_REVIEW for manager investigation.
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Target Warehouse *</label>
              <input
                required
                value={outputForm.target_warehouse}
                onChange={(e) => setOutputForm({ ...outputForm, target_warehouse: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Investigation Notes</label>
              <input
                value={outputForm.investigation_notes}
                onChange={(e) => setOutputForm({ ...outputForm, investigation_notes: e.target.value })}
                placeholder="Optional notes"
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* Review Variance Modal */}
      <Modal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        title={`Review Process Variance — ${selectedBatch?.batch_number || ''}`}
        onSubmit={handleReviewVariance}
        submitLabel="Submit Review"
        loading={submitting}
      >
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 p-3 rounded text-sm text-amber-900">
            Unexplained Variance: <strong>{selectedBatch?.variance?.unexplained_variance_kg} kg</strong> (
            {selectedBatch?.variance?.variance_percent}%)
            <div className="text-xs mt-1">
              Note: Segregation of duties prevents you from approving a variance you submitted.
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Decision *</label>
            <select
              value={reviewForm.decision}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, decision: e.target.value as 'APPROVED' | 'REJECTED' })
              }
              className="w-full px-3 py-2 border rounded-lg text-sm"
            >
              <option value="APPROVED">Approve Variance</option>
              <option value="REJECTED">Reject Variance (Require Recount)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Investigation Notes *</label>
            <textarea
              required
              rows={3}
              value={reviewForm.investigation_notes}
              onChange={(e) => setReviewForm({ ...reviewForm, investigation_notes: e.target.value })}
              placeholder="Explain root cause or reason for decision..."
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
        </div>
      </Modal>

      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => removeToast(toast.id)}
        />
      ))}
    </MainLayout>
  );
}
