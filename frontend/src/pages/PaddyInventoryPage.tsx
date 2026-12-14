import { useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { Modal } from '../components/Modal';
import { Toast, useToast } from '../components/Toast';
import {
  useInventoryProductionStore,
  type PaddyLot,
  type OwnershipType,
  type MovementType,
} from '../stores/inventoryProductionStore';
import { useMillsStore } from '../stores/millsStore';

export default function PaddyInventoryPage() {
  const {
    summary,
    paddyLots,
    lotsTotal,
    lotsPage,
    stockMovements,
    loading,
    error,
    fetchSummary,
    fetchPaddyLots,
    createPaddyLot,
    fetchStockLedger,
    recordStockMovement,
    reverseStockMovement,
    clearError,
  } = useInventoryProductionStore();

  const { mills, fetchAssignedMills } = useMillsStore();
  const { toasts, addToast, removeToast } = useToast();

  const [ownershipFilter, setOwnershipFilter] = useState<string>('');
  const [isLotModalOpen, setIsLotModalOpen] = useState(false);
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
  const [selectedLot, setSelectedLot] = useState<PaddyLot | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [lotForm, setLotForm] = useState({
    lot_number: '',
    mill_id: '',
    warehouse_name: 'Main Paddy Warehouse',
    ownership_type: 'COMPANY_OWNED_PADDY' as OwnershipType,
    owner_reference: '',
    owner_name: '',
    paddy_variety: 'Samba',
    grade_code: 'GRADE_A',
    quantity_received_kg: '',
    moisture_percent: '14.0',
    unit_cost_lkr: '',
    notes: '',
  });

  const [movementForm, setMovementForm] = useState({
    movement_type: 'TRANSFER' as MovementType,
    quantity_kg: '',
    from_location: '',
    to_location: '',
    source_transaction: '',
    notes: '',
  });

  useEffect(() => {
    fetchSummary();
    fetchPaddyLots({ page: 1 });
    fetchAssignedMills();
  }, []);

  useEffect(() => {
    if (mills.length > 0 && !lotForm.mill_id) {
      const selectedMillId = localStorage.getItem('selected_mill_id');
      const matched = mills.find((m) => m.id === selectedMillId);
      setLotForm((prev) => ({ ...prev, mill_id: matched ? matched.id : mills[0].id }));
    }
  }, [mills, lotForm.mill_id]);

  const handleFilterChange = (ownership: string) => {
    setOwnershipFilter(ownership);
    fetchPaddyLots({ page: 1, ownership_type: ownership || undefined });
  };

  const handleCreateLot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = {
      ...lotForm,
      mill_id: lotForm.mill_id || '00000000-0000-0000-0000-000000000001',
      quantity_received_kg: Number(lotForm.quantity_received_kg),
      moisture_percent: Number(lotForm.moisture_percent || 14),
      unit_cost_lkr: lotForm.unit_cost_lkr ? Number(lotForm.unit_cost_lkr) : undefined,
      owner_reference: lotForm.owner_reference || undefined,
      owner_name: lotForm.owner_name || undefined,
      notes: lotForm.notes || undefined,
    };

    const res = await createPaddyLot(payload);
    setSubmitting(false);
    if (res.success) {
      addToast('Paddy lot received and initial ledger entry recorded', 'success');
      setIsLotModalOpen(false);
      setLotForm((prev) => ({
        ...prev,
        lot_number: '',
        owner_reference: '',
        owner_name: '',
        quantity_received_kg: '',
        unit_cost_lkr: '',
        notes: '',
      }));
    } else {
      addToast(res.error || 'Failed to create paddy lot', 'error');
    }
  };

  const openMovementModal = (lot: PaddyLot) => {
    setSelectedLot(lot);
    setMovementForm({
      movement_type: 'TRANSFER',
      quantity_kg: '',
      from_location: lot.warehouse_name,
      to_location: '',
      source_transaction: '',
      notes: '',
    });
    setIsMovementModalOpen(true);
  };

  const handleRecordMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLot) return;
    setSubmitting(true);
    const res = await recordStockMovement({
      paddy_lot_id: selectedLot.id,
      movement_type: movementForm.movement_type,
      quantity_kg: Number(movementForm.quantity_kg),
      from_location: movementForm.from_location,
      to_location: movementForm.to_location,
      source_transaction: movementForm.source_transaction || undefined,
      notes: movementForm.notes || undefined,
    });
    setSubmitting(false);
    if (res.success) {
      addToast('Stock movement recorded in immutable ledger', 'success');
      setIsMovementModalOpen(false);
    } else {
      addToast(res.error || 'Failed to record movement', 'error');
    }
  };

  const openLedgerModal = async (lot: PaddyLot) => {
    setSelectedLot(lot);
    setIsLedgerModalOpen(true);
    await fetchStockLedger({ paddy_lot_id: lot.id, page: 1 });
  };

  const handleReverseMovement = async (movementId: string) => {
    const reason = window.prompt('Enter reason for reversing this ledger movement:');
    if (!reason) return;
    const res = await reverseStockMovement(movementId, reason);
    if (res.success) {
      addToast('Reversal entry posted to stock ledger', 'success');
      if (selectedLot) {
        await fetchStockLedger({ paddy_lot_id: selectedLot.id, page: 1 });
      }
    } else {
      addToast(res.error || 'Failed to reverse movement', 'error');
    }
  };

  return (
    <MainLayout title="Ownership-Aware Paddy Inventory">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Paddy Lots & Stock Ledger</h2>
            <p className="text-sm text-gray-600 mt-1">
              Strict separation of Company-Owned and Customer-Owned paddy with immutable movement tracking
            </p>
          </div>
          <button
            onClick={() => setIsLotModalOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg font-medium transition"
          >
            + Receive Paddy Lot
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-indigo-600">
            <div className="text-xs font-semibold uppercase text-gray-500">Company-Owned Paddy</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">
              {(summary?.company_owned_paddy_kg ?? 0).toLocaleString()} kg
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-amber-500">
            <div className="text-xs font-semibold uppercase text-gray-500">Customer-Owned Paddy</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">
              {(summary?.customer_owned_paddy_kg ?? 0).toLocaleString()} kg
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-red-500">
            <div className="text-xs font-semibold uppercase text-gray-500">Quarantine / Rejected</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">
              {(summary?.quarantine_or_rejected_kg ?? 0).toLocaleString()} kg
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-emerald-500">
            <div className="text-xs font-semibold uppercase text-gray-500">Total Registered Lots</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">
              {summary?.total_lots ?? lotsTotal}
            </div>
          </div>
        </div>

        {/* Ownership Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'All Lots', value: '' },
            { label: '🏢 Company-Owned', value: 'COMPANY_OWNED_PADDY' },
            { label: '🤝 Customer-Owned', value: 'CUSTOMER_OWNED_PADDY' },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => handleFilterChange(tab.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                ownershipFilter === tab.value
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

        {/* Paddy Lots Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Lot #</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ownership</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Variety / Grade</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Warehouse</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Current / Received</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading && paddyLots.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-gray-500">Loading paddy lots...</td>
                  </tr>
                ) : paddyLots.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                      No paddy lots found. Click &ldquo;+ Receive Paddy Lot&rdquo; to record your first lot.
                    </td>
                  </tr>
                ) : (
                  paddyLots.map((lot) => (
                    <tr key={lot.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                        <div>{lot.lot_number}</div>
                        {lot.owner_reference && (
                          <div className="text-xs text-gray-500 font-normal">Ref: {lot.owner_reference}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            lot.ownership_type === 'COMPANY_OWNED_PADDY'
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {lot.ownership_type === 'COMPANY_OWNED_PADDY' ? 'Company-Owned' : 'Customer-Owned'}
                        </span>
                        {lot.owner_name && (
                          <div className="text-xs text-gray-500 mt-1">{lot.owner_name}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-800">
                        <div>{lot.paddy_variety}</div>
                        <div className="text-xs text-gray-500">
                          {lot.grade_code} • {lot.moisture_percent}% moisture
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{lot.warehouse_name}</td>
                      <td className="px-4 py-3 text-sm text-right font-medium text-gray-900">
                        <div>{Number(lot.current_quantity_kg).toLocaleString()} kg</div>
                        <div className="text-xs text-gray-500">
                          of {Number(lot.quantity_received_kg).toLocaleString()} kg
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span className="px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-800">
                          {lot.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => openMovementModal(lot)}
                          className="text-indigo-600 hover:text-indigo-900 font-medium"
                        >
                          Move
                        </button>
                        <button
                          onClick={() => openLedgerModal(lot)}
                          className="text-emerald-600 hover:text-emerald-900 font-medium"
                        >
                          Ledger
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {lotsTotal > 10 && (
            <div className="px-4 py-3 border-t flex items-center justify-between text-sm">
              <span>Page {lotsPage} of {Math.ceil(lotsTotal / 10)}</span>
              <div className="space-x-2">
                <button
                  disabled={lotsPage <= 1}
                  onClick={() => fetchPaddyLots({ page: lotsPage - 1, ownership_type: ownershipFilter || undefined })}
                  className="px-3 py-1 border rounded disabled:opacity-50"
                >
                  Prev
                </button>
                <button
                  disabled={lotsPage >= Math.ceil(lotsTotal / 10)}
                  onClick={() => fetchPaddyLots({ page: lotsPage + 1, ownership_type: ownershipFilter || undefined })}
                  className="px-3 py-1 border rounded disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Paddy Lot Modal */}
      <Modal
        isOpen={isLotModalOpen}
        onClose={() => setIsLotModalOpen(false)}
        title="Receive Paddy Lot"
        onSubmit={handleCreateLot}
        submitLabel="Receive Lot"
        loading={submitting}
        size="lg"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Lot Number *</label>
            <input
              required
              value={lotForm.lot_number}
              onChange={(e) => setLotForm({ ...lotForm, lot_number: e.target.value })}
              placeholder="e.g. LOT-2026-001"
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ownership Type *</label>
            <select
              value={lotForm.ownership_type}
              onChange={(e) =>
                setLotForm({ ...lotForm, ownership_type: e.target.value as OwnershipType })
              }
              className="w-full px-3 py-2 border rounded-lg text-sm"
            >
              <option value="COMPANY_OWNED_PADDY">Company-Owned Paddy</option>
              <option value="CUSTOMER_OWNED_PADDY">Customer-Owned Paddy (Milling Job)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mill *</label>
            {mills.length > 0 ? (
              <select
                required
                value={lotForm.mill_id}
                onChange={(e) => setLotForm({ ...lotForm, mill_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              >
                {mills.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            ) : (
              <input
                required
                value={lotForm.mill_id}
                onChange={(e) => setLotForm({ ...lotForm, mill_id: e.target.value })}
                placeholder="Mill UUID"
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Warehouse *</label>
            <input
              required
              value={lotForm.warehouse_name}
              onChange={(e) => setLotForm({ ...lotForm, warehouse_name: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Owner / Job Reference {lotForm.ownership_type === 'CUSTOMER_OWNED_PADDY' ? '*' : ''}
            </label>
            <input
              required={lotForm.ownership_type === 'CUSTOMER_OWNED_PADDY'}
              value={lotForm.owner_reference}
              onChange={(e) => setLotForm({ ...lotForm, owner_reference: e.target.value })}
              placeholder={
                lotForm.ownership_type === 'CUSTOMER_OWNED_PADDY' ? 'Customer Job / PO #' : 'Farmer Purchase #'
              }
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Farmer / Customer Name</label>
            <input
              value={lotForm.owner_name}
              onChange={(e) => setLotForm({ ...lotForm, owner_name: e.target.value })}
              placeholder="e.g. K. Perera"
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Paddy Variety *</label>
            <input
              required
              value={lotForm.paddy_variety}
              onChange={(e) => setLotForm({ ...lotForm, paddy_variety: e.target.value })}
              placeholder="e.g. Samba, Nadu, Keeri Samba"
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Quantity Received (kg) *</label>
            <input
              required
              type="number"
              step="0.01"
              min="0.01"
              value={lotForm.quantity_received_kg}
              onChange={(e) => setLotForm({ ...lotForm, quantity_received_kg: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Moisture (%)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="50"
              value={lotForm.moisture_percent}
              onChange={(e) => setLotForm({ ...lotForm, moisture_percent: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Unit Cost (LKR/kg)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={lotForm.unit_cost_lkr}
              onChange={(e) => setLotForm({ ...lotForm, unit_cost_lkr: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
        </div>
      </Modal>

      {/* Stock Movement Modal */}
      <Modal
        isOpen={isMovementModalOpen}
        onClose={() => setIsMovementModalOpen(false)}
        title={`Record Stock Movement — ${selectedLot?.lot_number || ''}`}
        onSubmit={handleRecordMovement}
        submitLabel="Post Movement"
        loading={submitting}
      >
        <div className="space-y-4">
          <div className="bg-gray-50 p-3 rounded text-sm">
            Available Stock: <strong>{selectedLot?.current_quantity_kg} kg</strong> ({selectedLot?.ownership_type})
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Movement Type *</label>
            <select
              value={movementForm.movement_type}
              onChange={(e) =>
                setMovementForm({ ...movementForm, movement_type: e.target.value as MovementType })
              }
              className="w-full px-3 py-2 border rounded-lg text-sm"
            >
              <option value="TRANSFER">Transfer (OUT)</option>
              <option value="ISSUE">Issue (OUT)</option>
              <option value="PROCESS_LOSS">Process Loss (OUT)</option>
              <option value="ADJUSTMENT">Positive Adjustment (IN)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Quantity (kg) *</label>
            <input
              required
              type="number"
              step="0.01"
              min="0.01"
              value={movementForm.quantity_kg}
              onChange={(e) => setMovementForm({ ...movementForm, quantity_kg: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From Location *</label>
              <input
                required
                value={movementForm.from_location}
                onChange={(e) => setMovementForm({ ...movementForm, from_location: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">To Location *</label>
              <input
                required
                value={movementForm.to_location}
                onChange={(e) => setMovementForm({ ...movementForm, to_location: e.target.value })}
                placeholder="e.g. Warehouse B"
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <input
              value={movementForm.notes}
              onChange={(e) => setMovementForm({ ...movementForm, notes: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
        </div>
      </Modal>

      {/* Immutable Stock Ledger Modal */}
      <Modal
        isOpen={isLedgerModalOpen}
        onClose={() => setIsLedgerModalOpen(false)}
        title={`Immutable Stock Ledger — ${selectedLot?.lot_number || ''}`}
        size="xl"
      >
        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase">Qty (kg)</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase">Balance</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">From → To</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {stockMovements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-gray-500">No movements recorded.</td>
                </tr>
              ) : (
                stockMovements.map((mv) => (
                  <tr key={mv.id} className={mv.is_reversed ? 'bg-gray-100 opacity-70' : ''}>
                    <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-600">
                      {new Date(mv.created_at).toLocaleString()}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          mv.direction === 'IN'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {mv.movement_type} ({mv.direction})
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-medium">
                      {mv.direction === 'IN' ? '+' : '-'}{Number(mv.quantity_kg).toLocaleString()}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">
                      {Number(mv.balance_after_kg).toLocaleString()}
                    </td>
                    <td className="px-3 py-2 text-xs text-gray-700">
                      {mv.from_location} → {mv.to_location}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {!mv.is_reversed && mv.movement_type !== 'REVERSAL' ? (
                        <button
                          type="button"
                          onClick={() => handleReverseMovement(mv.id)}
                          className="text-xs text-red-600 hover:underline font-medium"
                        >
                          Reverse
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">
                          {mv.is_reversed ? 'Reversed' : 'Reversal'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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
