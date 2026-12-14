import { useEffect, useMemo, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { useUrlTab } from '../hooks/useUrlTab';
import { Modal } from '../components/Modal';
import { Toast, useToast } from '../components/Toast';
import { AdvancedPackagingPanel } from '../components/AdvancedPackagingPanel';
import type {
  CreateFinishedGoodsLotDto,
  CreatePackagingRunDto,
  FinishedGoodsLot,
  PackagingRun,
  QualityDecision,
} from '../services/endpoints';
import {
  useInventoryProductionStore,
  type ProductionBatch,
  type ProductionOutput,
} from '../stores/inventoryProductionStore';
import { useQualityFinishedGoodsStore } from '../stores/qualityFinishedGoodsStore';

type TabId = 'outputs' | 'lots' | 'dispositions' | 'packaging' | 'advanced_packaging';

interface EligibleOutput {
  batch: ProductionBatch;
  output: ProductionOutput;
  availableQuantityKg: number;
}

const decisions: QualityDecision[] = ['RELEASED', 'DOWNGRADED', 'REJECTED'];

function barcodeValue(record: FinishedGoodsLot | PackagingRun): string {
  return 'barcode' in record ? record.barcode : record.output_lot?.barcode || '';
}

function dispositionFor(lot: FinishedGoodsLot): QualityDecision | string {
  return lot.inspections?.[lot.inspections.length - 1]?.decision || lot.status;
}

export default function FinishedGoodsQualityPage() {
  const batchLoading = useInventoryProductionStore((state) => state.loading);
  const fetchProductionBatches = useInventoryProductionStore(
    (state) => state.fetchProductionBatches,
  );
  const {
    finishedGoods,
    finishedGoodsTotal,
    packagingRuns,
    packagingRunsTotal,
    loading,
    error,
    fetchFinishedGoods,
    fetchFinishedGoodsById,
    createFromOutput,
    createInspection,
    createPackagingRun,
    fetchPackagingRuns,
    clearError,
  } = useQualityFinishedGoodsStore();
  const { toasts, addToast, removeToast } = useToast();

  const [activeTab, setActiveTab] = useUrlTab<TabId>(
    ['outputs', 'lots', 'dispositions', 'packaging', 'advanced_packaging'] as const,
    'outputs',
  );
  const [phase4Batches, setPhase4Batches] = useState<ProductionBatch[]>([]);
  const [selectedOutput, setSelectedOutput] = useState<EligibleOutput | null>(null);
  const [selectedLot, setSelectedLot] = useState<FinishedGoodsLot | null>(null);
  const [isLotModalOpen, setIsLotModalOpen] = useState(false);
  const [isInspectionModalOpen, setIsInspectionModalOpen] = useState(false);
  const [isPackagingModalOpen, setIsPackagingModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lotForm, setLotForm] = useState<CreateFinishedGoodsLotDto>({
    source_production_output_id: '',
    quantity_kg: 0,
  });
  const [inspectionForm, setInspectionForm] = useState({
    decision: 'RELEASED' as QualityDecision,
    moisture_percent: '',
    broken_percent: '',
    foreign_matter_percent: '',
    grade_code: '',
    notes: '',
  });
  const [packagingForm, setPackagingForm] = useState<CreatePackagingRunDto>({
    source_finished_goods_lot_id: '',
    package_size_kg: 25,
    package_count: 1,
    notes: '',
  });
  const [detailRecord, setDetailRecord] = useState<FinishedGoodsLot | PackagingRun | null>(null);

  useEffect(() => {
    const loadCompletedBatches = async () => {
      const pageSize = 100;
      const firstPage = await fetchProductionBatches({
        page: 1,
        limit: pageSize,
        status: 'COMPLETED',
      });
      if (!firstPage.success) {
        addToast(firstPage.error || 'Failed to load eligible production outputs', 'error');
        return;
      }

      const store = useInventoryProductionStore.getState();
      const allBatches = [...store.productionBatches];
      const pageCount = Math.ceil(store.batchesTotal / pageSize);
      for (let page = 2; page <= pageCount; page += 1) {
        const result = await fetchProductionBatches({
          page,
          limit: pageSize,
          status: 'COMPLETED',
        });
        if (!result.success) {
          addToast(result.error || 'Failed to load all eligible production outputs', 'error');
          break;
        }
        allBatches.push(...useInventoryProductionStore.getState().productionBatches);
      }
      setPhase4Batches(allBatches);
    };

    void loadCompletedBatches();
    void fetchFinishedGoods();
    void fetchPackagingRuns();
  }, []);

  const eligibleOutputs = useMemo(() => {
    const allocatedByOutput = new Map<string, number>();
    finishedGoods.forEach((lot) => {
      const allocated = Number(lot.original_quantity_kg);
      allocatedByOutput.set(
        lot.source_production_output_id,
        (allocatedByOutput.get(lot.source_production_output_id) || 0) + allocated,
      );
    });
    return phase4Batches.flatMap((batch) =>
      batch.status === 'COMPLETED'
        ? (batch.outputs || [])
            .filter((output) => output.output_type === 'WHOLE_RICE' || output.output_type === 'BROKEN_RICE')
            .map((output) => ({
              batch,
              output,
              availableQuantityKg: Number(output.quantity_kg) - (allocatedByOutput.get(output.id) || 0),
            }))
            .filter(({ availableQuantityKg }) => availableQuantityKg > 0.0001)
        : [],
    );
  }, [phase4Batches, finishedGoods]);

  const dispositions = useMemo(
    () =>
      finishedGoods.flatMap((lot) => {
        const records = lot.inspections || [];
        return records.map((inspection) => ({ lot, inspection }));
      }),
    [finishedGoods],
  );

  const openLotModal = (item: EligibleOutput) => {
    setSelectedOutput(item);
    setLotForm({
      source_production_output_id: item.output.id,
      quantity_kg: item.availableQuantityKg,
      product_sku: item.output.output_type === 'WHOLE_RICE' ? 'RICE-WHOLE' : 'RICE-BROKEN',
    });
    setIsLotModalOpen(true);
  };

  const handleCreateLot = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedOutput) return;
    setSubmitting(true);
    const result = await createFromOutput(lotForm);
    setSubmitting(false);
    if (!result.success) {
      addToast(result.error || 'Failed to create finished-goods lot', 'error');
      return;
    }
    addToast('Finished-goods lot created from production output', 'success');
    setIsLotModalOpen(false);
    setDetailRecord(result.lot || null);
    setSelectedOutput(null);
  };

  const openInspectionModal = (lot: FinishedGoodsLot) => {
    setSelectedLot(lot);
    setInspectionForm({
      decision: 'RELEASED',
      moisture_percent: '',
      broken_percent: '',
      foreign_matter_percent: '',
      grade_code: '',
      notes: '',
    });
    setIsInspectionModalOpen(true);
  };

  const handleInspection = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedLot) return;
    setSubmitting(true);
    const result = await createInspection(selectedLot.id, {
      decision: inspectionForm.decision,
      reason: inspectionForm.notes.trim(),
      measurements: {
        ...(inspectionForm.moisture_percent && {
          moisture_percent: Number(inspectionForm.moisture_percent),
        }),
        ...(inspectionForm.broken_percent && {
          broken_percent: Number(inspectionForm.broken_percent),
        }),
        ...(inspectionForm.foreign_matter_percent && {
          foreign_matter_percent: Number(inspectionForm.foreign_matter_percent),
        }),
        ...(inspectionForm.grade_code && { grade_code: inspectionForm.grade_code }),
      },
    });
    setSubmitting(false);
    if (result.success) {
      addToast(`Quality disposition recorded: ${inspectionForm.decision}`, 'success');
      setIsInspectionModalOpen(false);
    } else {
      addToast(result.error || 'Failed to record quality inspection', 'error');
    }
  };

  const openPackagingModal = (lot: FinishedGoodsLot) => {
    setSelectedLot(lot);
    setPackagingForm({
      source_finished_goods_lot_id: lot.id,
      package_size_kg: 25,
      package_count: 1,
      notes: '',
      product_sku: lot.product_sku || undefined,
      brand_name: lot.brand_name || undefined,
    });
    setIsPackagingModalOpen(true);
  };

  const handlePackaging = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedLot) return;
    setSubmitting(true);
    const result = await createPackagingRun({
      ...packagingForm,
      package_size_kg: Number(packagingForm.package_size_kg),
      package_count: Number(packagingForm.package_count),
      notes: packagingForm.notes || undefined,
    });
    setSubmitting(false);
    if (result.success) {
      addToast('Packaging run created', 'success');
      setIsPackagingModalOpen(false);
      setDetailRecord(result.outputLot || null);
    } else {
      addToast(result.error || 'Failed to create packaging run', 'error');
    }
  };

  const openLotDetails = async (lot: FinishedGoodsLot) => {
    const result = await fetchFinishedGoodsById(lot.id);
    if (result.success) setDetailRecord(result.lot || lot);
    else addToast(result.error || 'Failed to load lot details', 'error');
  };

  const tabButton = (id: TabId, label: string, count?: number) => (
    <button
      key={id}
      onClick={() => setActiveTab(id)}
      className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
        activeTab === id
          ? 'bg-indigo-600 text-white'
          : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
      }`}
    >
      {label}{count !== undefined ? ` (${count})` : ''}
    </button>
  );

  const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200';

  const displayBarcodeLabel = (record: FinishedGoodsLot | PackagingRun) => {
    const lot = 'current_quantity_kg' in record ? record : record.output_lot;
    const barcode = barcodeValue(record);
    return (
      <div className="space-y-3">
        <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Generated barcode</div>
          {barcode ? (
            <p className="font-mono text-lg font-bold tracking-widest text-gray-900">{barcode}</p>
          ) : (
            <p className="text-sm text-gray-500">Barcode value is not available.</p>
          )}
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Label data</div>
          {lot ? (
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div><dt className="text-xs uppercase text-gray-500">Lot</dt><dd className="font-medium">{lot.lot_number}</dd></div>
              <div><dt className="text-xs uppercase text-gray-500">SKU</dt><dd className="font-medium">{lot.product_sku || 'Bulk'}</dd></div>
              <div><dt className="text-xs uppercase text-gray-500">Ownership</dt><dd className="font-medium">{lot.ownership_type}</dd></div>
              <div><dt className="text-xs uppercase text-gray-500">Quantity</dt><dd className="font-medium">{lot.current_quantity_kg} kg</dd></div>
              <div><dt className="text-xs uppercase text-gray-500">Warehouse</dt><dd className="font-medium">{lot.warehouse_name}</dd></div>
              <div><dt className="text-xs uppercase text-gray-500">Quality grade</dt><dd className="font-medium">{lot.quality_grade}</dd></div>
            </dl>
          ) : <p className="text-sm text-gray-500">Packaged lot details are not available.</p>}
        </div>
      </div>
    );
  };

  return (
    <MainLayout title="Finished Goods Quality & Packaging">
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Finished Goods Quality & Packaging</h2>
          <p className="mt-1 text-sm text-gray-600">
            Convert eligible rice production outputs into traceable lots, record QC decisions, and prepare packaged goods.
          </p>
        </div>

        <nav className="flex flex-wrap gap-2" aria-label="Finished goods sections">
          {tabButton('outputs', 'Eligible Phase 4 Outputs', eligibleOutputs.length)}
          {tabButton('lots', 'Finished-Goods Lots', finishedGoodsTotal)}
          {tabButton('dispositions', 'QC Dispositions', dispositions.length)}
          {tabButton('packaging', 'Packaging Runs', packagingRunsTotal)}
          {tabButton('advanced_packaging', 'Advanced Packaging (M24)')}
        </nav>

        {error && (
          <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span>{error}</span>
            <button onClick={clearError} className="text-lg opacity-60 hover:opacity-100" aria-label="Dismiss error">✕</button>
          </div>
        )}

        {activeTab === 'outputs' && (
          <section className="overflow-hidden rounded-lg bg-white shadow">
            <div className="border-b border-gray-200 px-5 py-4">
              <h3 className="font-semibold text-gray-900">Eligible production outputs</h3>
              <p className="mt-1 text-sm text-gray-500">Completed batches with whole-rice or broken-rice outputs.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-3">Batch</th><th className="px-5 py-3">Output type</th>
                    <th className="px-5 py-3">Warehouse</th><th className="px-5 py-3 text-right">Quantity</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {batchLoading && phase4Batches.length === 0 ? (
                    <tr><td colSpan={5} className="px-5 py-10 text-center text-gray-500">Loading production outputs…</td></tr>
                  ) : eligibleOutputs.length === 0 ? (
                    <tr><td colSpan={5} className="px-5 py-10 text-center text-gray-500">No eligible outputs found on the current production-batch page.</td></tr>
                  ) : eligibleOutputs.map(({ batch, output, availableQuantityKg }) => (
                    <tr key={output.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3 font-medium text-gray-900">{batch.batch_number}</td>
                      <td className="px-5 py-3">{output.output_type.replace(/_/g, ' ')}</td>
                      <td className="px-5 py-3">{output.target_warehouse}</td>
                      <td className="px-5 py-3 text-right">{availableQuantityKg.toLocaleString()} kg</td>
                      <td className="px-5 py-3 text-right">
                        <button onClick={() => openLotModal({ batch, output, availableQuantityKg })} className="rounded-md bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-700">
                          Create lot
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'lots' && (
          <section className="overflow-hidden rounded-lg bg-white shadow">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr><th className="px-5 py-3">Lot</th><th className="px-5 py-3">SKU</th><th className="px-5 py-3">Ownership</th><th className="px-5 py-3">Warehouse</th><th className="px-5 py-3 text-right">Quantity</th><th className="px-5 py-3">Disposition</th><th className="px-5 py-3 text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading && finishedGoods.length === 0 ? (
                    <tr><td colSpan={7} className="px-5 py-10 text-center text-gray-500">Loading finished-goods lots…</td></tr>
                  ) : finishedGoods.length === 0 ? (
                    <tr><td colSpan={7} className="px-5 py-10 text-center text-gray-500">No finished-goods lots yet.</td></tr>
                  ) : finishedGoods.map((lot) => (
                    <tr key={lot.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3 font-medium text-gray-900">{lot.lot_number}</td>
                      <td className="px-5 py-3">{lot.product_sku || 'Bulk'}</td>
                      <td className="px-5 py-3">{lot.ownership_type}{lot.owner_reference ? `: ${lot.owner_reference}` : ''}</td>
                      <td className="px-5 py-3">{lot.warehouse_name}</td>
                      <td className="px-5 py-3 text-right">{Number(lot.current_quantity_kg).toLocaleString()} kg</td>
                      <td className="px-5 py-3"><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">{dispositionFor(lot)}</span></td>
                      <td className="space-x-2 whitespace-nowrap px-5 py-3 text-right">
                        <button onClick={() => void openLotDetails(lot)} className="font-medium text-indigo-600 hover:text-indigo-800">Label</button>
                        {lot.status === 'QUARANTINE' && <button onClick={() => openInspectionModal(lot)} className="font-medium text-indigo-600 hover:text-indigo-800">Inspect</button>}
                        {lot.status === 'RELEASED' && <button onClick={() => openPackagingModal(lot)} className="font-medium text-indigo-600 hover:text-indigo-800">Package</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'dispositions' && (
          <section className="overflow-hidden rounded-lg bg-white shadow">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr><th className="px-5 py-3">Lot</th><th className="px-5 py-3">Decision</th><th className="px-5 py-3">Grade</th><th className="px-5 py-3">Moisture</th><th className="px-5 py-3">Broken</th><th className="px-5 py-3">Foreign matter</th><th className="px-5 py-3">Reason</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {dispositions.length === 0 ? (
                    <tr><td colSpan={7} className="px-5 py-10 text-center text-gray-500">No quality inspections have been recorded.</td></tr>
                  ) : dispositions.map(({ lot, inspection }) => (
                    <tr key={inspection.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3 font-medium text-gray-900">{lot.lot_number}</td>
                      <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${inspection.decision === 'RELEASED' ? 'bg-green-100 text-green-800' : inspection.decision === 'DOWNGRADED' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}`}>{inspection.decision}</span></td>
                      <td className="px-5 py-3">{String(inspection.measurements?.grade_code || '—')}</td>
                      <td className="px-5 py-3">{String(inspection.measurements?.moisture_percent ?? '—')}</td>
                      <td className="px-5 py-3">{String(inspection.measurements?.broken_percent ?? '—')}</td>
                      <td className="px-5 py-3">{String(inspection.measurements?.foreign_matter_percent ?? '—')}</td>
                      <td className="max-w-xs truncate px-5 py-3" title={inspection.reason}>{inspection.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'packaging' && (
          <section className="overflow-hidden rounded-lg bg-white shadow">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr><th className="px-5 py-3">Packaged lot</th><th className="px-5 py-3">SKU</th><th className="px-5 py-3">Ownership</th><th className="px-5 py-3 text-right">Package size</th><th className="px-5 py-3 text-right">Packages</th><th className="px-5 py-3 text-right">Action</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {packagingRuns.length === 0 ? (
                    <tr><td colSpan={6} className="px-5 py-10 text-center text-gray-500">No packaging runs recorded yet.</td></tr>
                  ) : packagingRuns.map((run) => (
                    <tr key={run.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3 font-medium text-gray-900">{run.output_lot?.lot_number || run.output_finished_goods_lot_id}</td>
                      <td className="px-5 py-3">{run.product_sku || 'Bulk'}</td>
                      <td className="px-5 py-3">{run.ownership_type}{run.owner_reference ? `: ${run.owner_reference}` : ''}</td>
                      <td className="px-5 py-3 text-right">{run.package_size_kg} kg</td>
                      <td className="px-5 py-3 text-right">{run.package_count}</td>
                      <td className="px-5 py-3 text-right"><button onClick={() => run.output_lot && setDetailRecord(run.output_lot)} disabled={!run.output_lot} className="font-medium text-indigo-600 hover:text-indigo-800 disabled:text-gray-400">Label</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'advanced_packaging' && (
          <AdvancedPackagingPanel
            finishedGoodsLots={finishedGoods}
            onNotify={(msg, type) => addToast(msg, type)}
            onRefreshLots={async () => {
              await fetchFinishedGoods();
            }}
          />
        )}
      </div>

      <Modal isOpen={isLotModalOpen} title="Create Finished-Goods Lot" onClose={() => setIsLotModalOpen(false)} onSubmit={handleCreateLot} submitLabel="Create Lot" loading={submitting} size="lg">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
            {selectedOutput && <>{selectedOutput.batch.batch_number} · {selectedOutput.output.output_type.replace(/_/g, ' ')} · {selectedOutput.output.target_warehouse}</>}
            <p className="mt-1 text-xs text-gray-500">Lot number and warehouse are assigned from the production output.</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Quantity (kg) *</label>
            <input required min="0.01" max={selectedOutput?.availableQuantityKg} step="0.01" type="number" className={inputClass} value={lotForm.quantity_kg} onChange={(event) => setLotForm({ ...lotForm, quantity_kg: Number(event.target.value) })} />
          </div>
          <div><label className="mb-1 block text-sm font-medium text-gray-700">Product SKU</label><input className={inputClass} value={lotForm.product_sku || ''} onChange={(event) => setLotForm({ ...lotForm, product_sku: event.target.value || undefined })} /></div>
          <div><label className="mb-1 block text-sm font-medium text-gray-700">Brand</label><input className={inputClass} value={lotForm.brand_name || ''} onChange={(event) => setLotForm({ ...lotForm, brand_name: event.target.value || undefined })} /></div>
          <div className="col-span-2"><label className="mb-1 block text-sm font-medium text-gray-700">Notes</label><textarea rows={2} className={inputClass} value={lotForm.notes || ''} onChange={(event) => setLotForm({ ...lotForm, notes: event.target.value || undefined })} /></div>
        </div>
      </Modal>

      <Modal isOpen={isInspectionModalOpen} title={`Quality Inspection${selectedLot ? ` — ${selectedLot.lot_number}` : ''}`} onClose={() => setIsInspectionModalOpen(false)} onSubmit={handleInspection} submitLabel="Record Disposition" loading={submitting} size="lg">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">QC disposition *</label>
            <select className={inputClass} value={inspectionForm.decision} onChange={(event) => setInspectionForm({ ...inspectionForm, decision: event.target.value as QualityDecision })}>
              {decisions.map((decision) => <option key={decision} value={decision}>{decision}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {([
              ['moisture_percent', 'Moisture (%)'],
              ['broken_percent', 'Broken (%)'],
              ['foreign_matter_percent', 'Foreign matter (%)'],
            ] as const).map(([key, label]) => (
              <div key={key}>
                <label className="mb-1 block text-sm font-medium text-gray-700">{label}</label>
                <input min="0" max="100" step="0.01" type="number" className={inputClass} value={inspectionForm[key]} onChange={(event) => setInspectionForm({ ...inspectionForm, [key]: event.target.value })} />
              </div>
            ))}
          </div>
          <div><label className="mb-1 block text-sm font-medium text-gray-700">Grade code</label><input className={inputClass} value={inspectionForm.grade_code} onChange={(event) => setInspectionForm({ ...inspectionForm, grade_code: event.target.value })} /></div>
          <div><label className="mb-1 block text-sm font-medium text-gray-700">Reason *</label><textarea required rows={3} className={inputClass} value={inspectionForm.notes} onChange={(event) => setInspectionForm({ ...inspectionForm, notes: event.target.value })} /></div>
        </div>
      </Modal>

      <Modal isOpen={isPackagingModalOpen} title={`Create Packaging Run${selectedLot ? ` — ${selectedLot.lot_number}` : ''}`} onClose={() => setIsPackagingModalOpen(false)} onSubmit={handlePackaging} submitLabel="Create Run" loading={submitting} size="lg">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
            {selectedLot && <>{selectedLot.product_sku || 'Bulk'} · {selectedLot.ownership_type}{selectedLot.owner_reference ? `: ${selectedLot.owner_reference}` : ''} · {selectedLot.current_quantity_kg} kg available</>}
            <p className="mt-1 text-xs text-gray-500">The packaged lot inherits ownership and warehouse from its released source lot.</p>
          </div>
          <div><label className="mb-1 block text-sm font-medium text-gray-700">Package size (kg) *</label><input required min="0.01" step="0.01" type="number" className={inputClass} value={packagingForm.package_size_kg} onChange={(event) => setPackagingForm({ ...packagingForm, package_size_kg: Number(event.target.value) })} /></div>
          <div><label className="mb-1 block text-sm font-medium text-gray-700">Package count *</label><input required min="1" step="1" type="number" className={inputClass} value={packagingForm.package_count} onChange={(event) => setPackagingForm({ ...packagingForm, package_count: Number(event.target.value) })} /></div>
          <div><label className="mb-1 block text-sm font-medium text-gray-700">Product SKU</label><input className={inputClass} value={packagingForm.product_sku || ''} onChange={(event) => setPackagingForm({ ...packagingForm, product_sku: event.target.value || undefined })} /></div>
          <div><label className="mb-1 block text-sm font-medium text-gray-700">Brand</label><input className={inputClass} value={packagingForm.brand_name || ''} onChange={(event) => setPackagingForm({ ...packagingForm, brand_name: event.target.value || undefined })} /></div>
          <div className="col-span-2"><label className="mb-1 block text-sm font-medium text-gray-700">Packaging material</label><input className={inputClass} value={packagingForm.packaging_material || ''} onChange={(event) => setPackagingForm({ ...packagingForm, packaging_material: event.target.value || undefined })} /></div>
          <div className="col-span-2"><label className="mb-1 block text-sm font-medium text-gray-700">Notes</label><textarea rows={2} className={inputClass} value={packagingForm.notes} onChange={(event) => setPackagingForm({ ...packagingForm, notes: event.target.value || '' })} /></div>
        </div>
      </Modal>

      {detailRecord && (
        <Modal isOpen title="Generated Barcode & Label" onClose={() => setDetailRecord(null)} size="lg">
          <div className="mb-4 grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-gray-500">Lot</span><p className="font-semibold text-gray-900">{'lot_number' in detailRecord ? detailRecord.lot_number : detailRecord.output_lot?.lot_number || '—'}</p></div>
            <div><span className="text-gray-500">SKU</span><p className="font-semibold text-gray-900">{'product_sku' in detailRecord ? detailRecord.product_sku || 'Bulk' : '—'}</p></div>
            <div><span className="text-gray-500">Warehouse</span><p className="font-semibold text-gray-900">{'warehouse_name' in detailRecord ? detailRecord.warehouse_name : detailRecord.output_lot?.warehouse_name || '—'}</p></div>
            {'current_quantity_kg' in detailRecord && <div><span className="text-gray-500">Quantity</span><p className="font-semibold text-gray-900">{Number(detailRecord.current_quantity_kg).toLocaleString()} kg</p></div>}
            {'package_count' in detailRecord && <div><span className="text-gray-500">Packages</span><p className="font-semibold text-gray-900">{detailRecord.package_count} × {detailRecord.package_size_kg} kg</p></div>}
          </div>
          {displayBarcodeLabel(detailRecord)}
          <div className="mt-6 flex justify-end">
            <button type="button" onClick={() => setDetailRecord(null)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Close</button>
          </div>
        </Modal>
      )}

      {toasts.map((toast) => <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => removeToast(toast.id)} />)}
    </MainLayout>
  );
}
