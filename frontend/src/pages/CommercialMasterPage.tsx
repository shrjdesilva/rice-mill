import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { useUrlTab } from '../hooks/useUrlTab';
import { Toast, useToast } from '../components/Toast';
import { CommercialAPI } from '../services/endpoints';
import { useAuthStore } from '../hooks/useAuthStore';

export default function CommercialMasterPage() {
  const { user, hasPermission } = useAuthStore();
  const { toasts, addToast, removeToast } = useToast();

  const canCreate = hasPermission('sales', 'create');
  const canApprove = hasPermission('sales', 'approve');

  const [tab, setTab] = useUrlTab(['products', 'shops', 'visits'] as const, 'shops');
  const [products, setProducts] = useState<any[]>([]);
  const [shops, setShops] = useState<any[]>([]);
  const [visits, setVisits] = useState<any[]>([]);

  const [productForm, setProductForm] = useState({
    sku_code: '',
    barcode: '',
    name: '',
    brand_name: '',
    sales_model: 'BRANDED',
    rice_variety: 'Keeri Samba',
    bag_size_kg: '5',
    wholesale_price_lkr: '',
    retail_price_lkr: '',
  });

  const [shopForm, setShopForm] = useState({
    shop_name: '',
    owner_name: '',
    business_reg_no: '',
    phone: '',
    district: '',
    territory: '',
    shop_category: 'RETAIL',
    credit_limit_lkr: '0',
    credit_days: '0',
  });

  const [visitForm, setVisitForm] = useState({
    shop_id: '',
    visit_date: new Date().toISOString().slice(0, 10),
    physical_stock_bags: '',
    order_requested: false,
    return_requested: false,
    collection_lkr: '0',
    notes: '',
  });

  const loadAll = useCallback(async () => {
    try {
      const [prodRes, shopRes, visitRes] = await Promise.all([
        CommercialAPI.listProducts().catch(() => ({ data: [] })),
        CommercialAPI.listShops().catch(() => ({ data: [] })),
        CommercialAPI.listVisits().catch(() => ({ data: [] })),
      ]);
      setProducts(Array.isArray(prodRes.data) ? prodRes.data : []);
      setShops(Array.isArray(shopRes.data) ? shopRes.data : []);
      setVisits(Array.isArray(visitRes.data) ? visitRes.data : []);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load commercial data', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await CommercialAPI.createProduct({
        ...productForm,
        barcode: productForm.barcode || undefined,
        brand_name: productForm.brand_name || undefined,
        bag_size_kg: Number(productForm.bag_size_kg),
        wholesale_price_lkr: Number(productForm.wholesale_price_lkr),
        retail_price_lkr: Number(productForm.retail_price_lkr),
      });
      addToast('Rice product SKU created', 'success');
      setProductForm((p) => ({ ...p, sku_code: '', barcode: '', name: '' }));
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to create product', 'error');
    }
  };

  const handleCreateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await CommercialAPI.createShop({
        ...shopForm,
        business_reg_no: shopForm.business_reg_no || undefined,
        credit_limit_lkr: Number(shopForm.credit_limit_lkr || 0),
        credit_days: Number(shopForm.credit_days || 0),
      });
      addToast(`Shop registered (${res.data?.shop_code}) — pending approval`, 'success');
      setShopForm((p) => ({
        ...p,
        shop_name: '',
        owner_name: '',
        business_reg_no: '',
        phone: '',
      }));
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to register shop', 'error');
    }
  };

  const handleReviewShop = async (id: string, action: 'approve' | 'reject') => {
    const notes = window.prompt(action === 'approve' ? 'Approval notes:' : 'Rejection reason:');
    if (!notes?.trim()) return;
    try {
      if (action === 'approve') {
        await CommercialAPI.approveShop(id, notes.trim());
        addToast('Shop approved for sales & visits', 'success');
      } else {
        await CommercialAPI.rejectShop(id, notes.trim());
        addToast('Shop registration rejected', 'success');
      }
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Shop review failed', 'error');
    }
  };

  const handleRecordVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await CommercialAPI.recordVisit({
        ...visitForm,
        client_sync_id: `web-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        physical_stock_bags: visitForm.physical_stock_bags
          ? Number(visitForm.physical_stock_bags)
          : undefined,
        collection_lkr: Number(visitForm.collection_lkr || 0),
        notes: visitForm.notes || undefined,
      });
      addToast('Shop visit recorded', 'success');
      setVisitForm((p) => ({ ...p, physical_stock_bags: '', notes: '' }));
      await loadAll();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to record shop visit', 'error');
    }
  };

  const approvedShops = shops.filter((s) => s.approval_status === 'APPROVED');

  return (
    <MainLayout title="Products, Shops & Field Sales">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Products, Shops & Field Sales (M28–M30)
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Branded & bulk rice SKUs, permanent Shop IDs with credit profiles & SoD approval, and offline-safe field visit tracking
            </p>
          </div>
          <div className="flex gap-2">
            {(
              [
                ['shops', `Shops (${shops.length})`],
                ['products', `Products (${products.length})`],
                ['visits', `Field Visits (${visits.length})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${
                  tab === k
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'shops' && (
          <div className="space-y-4">
            {canCreate && (
              <form
                onSubmit={handleCreateShop}
                className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-4 gap-2"
              >
                <input
                  type="text"
                  required
                  value={shopForm.shop_name}
                  onChange={(e) => setShopForm((p) => ({ ...p, shop_name: e.target.value }))}
                  placeholder="Shop Name *"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="text"
                  required
                  value={shopForm.owner_name}
                  onChange={(e) => setShopForm((p) => ({ ...p, owner_name: e.target.value }))}
                  placeholder="Owner Name *"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="text"
                  required
                  value={shopForm.phone}
                  onChange={(e) => setShopForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="Phone *"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="text"
                  value={shopForm.territory}
                  onChange={(e) => setShopForm((p) => ({ ...p, territory: e.target.value }))}
                  placeholder="Territory / Route"
                  className="px-3 py-2 border rounded text-sm"
                />
                <select
                  value={shopForm.shop_category}
                  onChange={(e) => setShopForm((p) => ({ ...p, shop_category: e.target.value }))}
                  className="px-3 py-2 border rounded text-sm"
                >
                  <option value="RETAIL">Retail</option>
                  <option value="WHOLESALE">Wholesale</option>
                  <option value="SUPERMARKET">Supermarket</option>
                  <option value="HOTEL_HORECA">Hotel / HoReCa</option>
                  <option value="DISTRIBUTOR">Distributor</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  value={shopForm.credit_limit_lkr}
                  onChange={(e) => setShopForm((p) => ({ ...p, credit_limit_lkr: e.target.value }))}
                  placeholder="Credit Limit LKR"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="number"
                  value={shopForm.credit_days}
                  onChange={(e) => setShopForm((p) => ({ ...p, credit_days: e.target.value }))}
                  placeholder="Credit Days"
                  className="px-3 py-2 border rounded text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded text-sm font-medium hover:bg-indigo-700"
                >
                  + Register Shop
                </button>
              </form>
            )}

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Shop ID</th>
                    <th className="px-4 py-3 text-left font-semibold">Shop / Owner</th>
                    <th className="px-4 py-3 text-left font-semibold">Territory / Phone</th>
                    <th className="px-4 py-3 text-right font-semibold">Credit Limit</th>
                    <th className="px-4 py-3 text-left font-semibold">Approval</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {shops.map((s) => {
                    const isSelf = s.submitted_by === user?.id;
                    return (
                      <tr key={s.id}>
                        <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                          {s.shop_code}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">{s.shop_name}</div>
                          <div className="text-xs text-gray-500">{s.owner_name}</div>
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {s.territory || '—'} · {s.phone}
                        </td>
                        <td className="px-4 py-3 text-right">
                          LKR {Number(s.credit_limit_lkr).toLocaleString()} ({s.credit_days}d)
                        </td>
                        <td className="px-4 py-3">{s.approval_status}</td>
                        <td className="px-4 py-3 text-right">
                          {s.approval_status === 'PENDING_APPROVAL' && canApprove && !isSelf ? (
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => void handleReviewShop(s.id, 'approve')}
                                className="px-2 py-1 bg-green-600 text-white rounded text-xs"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => void handleReviewShop(s.id, 'reject')}
                                className="px-2 py-1 bg-red-600 text-white rounded text-xs"
                              >
                                Reject
                              </button>
                            </div>
                          ) : s.approval_status === 'PENDING_APPROVAL' && isSelf ? (
                            <span className="text-xs text-amber-700">SoD blocked</span>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {shops.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-gray-500">
                        No shops registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'products' && (
          <div className="space-y-4">
            {canCreate && (
              <form
                onSubmit={handleCreateProduct}
                className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-4 gap-2"
              >
                <input
                  type="text"
                  required
                  value={productForm.sku_code}
                  onChange={(e) => setProductForm((p) => ({ ...p, sku_code: e.target.value }))}
                  placeholder="SKU Code (e.g. RICE-KS-05)"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Product Name *"
                  className="px-3 py-2 border rounded text-sm"
                />
                <select
                  value={productForm.sales_model}
                  onChange={(e) => setProductForm((p) => ({ ...p, sales_model: e.target.value }))}
                  className="px-3 py-2 border rounded text-sm"
                >
                  <option value="BRANDED">Branded Rice</option>
                  <option value="BULK_UNBRANDED">Bulk / Unbranded</option>
                </select>
                <input
                  type="text"
                  value={productForm.brand_name}
                  onChange={(e) => setProductForm((p) => ({ ...p, brand_name: e.target.value }))}
                  placeholder="Brand Name"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="number"
                  step="0.1"
                  required
                  value={productForm.bag_size_kg}
                  onChange={(e) => setProductForm((p) => ({ ...p, bag_size_kg: e.target.value }))}
                  placeholder="Bag Size (kg) *"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  required
                  value={productForm.wholesale_price_lkr}
                  onChange={(e) =>
                    setProductForm((p) => ({ ...p, wholesale_price_lkr: e.target.value }))
                  }
                  placeholder="Wholesale LKR *"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  required
                  value={productForm.retail_price_lkr}
                  onChange={(e) =>
                    setProductForm((p) => ({ ...p, retail_price_lkr: e.target.value }))
                  }
                  placeholder="Retail LKR *"
                  className="px-3 py-2 border rounded text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded text-sm font-medium hover:bg-indigo-700"
                >
                  + Add Product
                </button>
              </form>
            )}

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">SKU</th>
                    <th className="px-4 py-3 text-left font-semibold">Product / Brand</th>
                    <th className="px-4 py-3 text-left font-semibold">Model</th>
                    <th className="px-4 py-3 text-right font-semibold">Bag Size</th>
                    <th className="px-4 py-3 text-right font-semibold">Wholesale / Retail LKR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-xs text-indigo-700">{p.sku_code}</td>
                      <td className="px-4 py-3 font-medium">
                        {p.name} {p.brand_name ? `(${p.brand_name})` : ''}
                      </td>
                      <td className="px-4 py-3">{p.sales_model}</td>
                      <td className="px-4 py-3 text-right">{p.bag_size_kg} kg</td>
                      <td className="px-4 py-3 text-right">
                        LKR {Number(p.wholesale_price_lkr).toLocaleString()} /{' '}
                        {Number(p.retail_price_lkr).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                        No rice products configured yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'visits' && (
          <div className="space-y-4">
            {canCreate && (
              <form
                onSubmit={handleRecordVisit}
                className="bg-white rounded-lg shadow p-5 grid grid-cols-1 md:grid-cols-5 gap-2"
              >
                <select
                  required
                  value={visitForm.shop_id}
                  onChange={(e) => setVisitForm((p) => ({ ...p, shop_id: e.target.value }))}
                  className="px-3 py-2 border rounded text-sm"
                >
                  <option value="">Select Approved Shop *</option>
                  {approvedShops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shop_code} – {s.shop_name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={visitForm.physical_stock_bags}
                  onChange={(e) =>
                    setVisitForm((p) => ({ ...p, physical_stock_bags: e.target.value }))
                  }
                  placeholder="Shelf Stock (bags)"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  value={visitForm.collection_lkr}
                  onChange={(e) => setVisitForm((p) => ({ ...p, collection_lkr: e.target.value }))}
                  placeholder="Collection LKR"
                  className="px-3 py-2 border rounded text-sm"
                />
                <input
                  type="text"
                  value={visitForm.notes}
                  onChange={(e) => setVisitForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Visit notes"
                  className="px-3 py-2 border rounded text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded text-sm font-medium hover:bg-indigo-700"
                >
                  + Record Visit
                </button>
              </form>
            )}

            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Date</th>
                    <th className="px-4 py-3 text-left font-semibold">Shop</th>
                    <th className="px-4 py-3 text-right font-semibold">Shelf Stock</th>
                    <th className="px-4 py-3 text-right font-semibold">Collection LKR</th>
                    <th className="px-4 py-3 text-left font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {visits.map((v) => (
                    <tr key={v.id}>
                      <td className="px-4 py-3">{v.visit_date}</td>
                      <td className="px-4 py-3 font-medium">
                        {v.shop?.shop_code} – {v.shop?.shop_name}
                      </td>
                      <td className="px-4 py-3 text-right">{v.physical_stock_bags ?? '—'} bags</td>
                      <td className="px-4 py-3 text-right">
                        LKR {Number(v.collection_lkr).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{v.notes || '—'}</td>
                    </tr>
                  ))}
                  {visits.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                        No shop visits recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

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
