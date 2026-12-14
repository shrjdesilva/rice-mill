import { useState } from 'react';
import type { Mill, MillInput } from '../stores/millsStore';

interface CompanyOption {
  id: string;
  name: string;
}

interface MillsFormProps {
  initialData?: Partial<Mill>;
  companies: CompanyOption[];
  defaultCompanyId?: string;
  onSubmit: (data: MillInput) => Promise<void>;
  loading?: boolean;
  error?: string | null;
}

export const MillsForm: React.FC<MillsFormProps> = ({
  initialData,
  companies,
  defaultCompanyId,
  onSubmit,
  loading,
  error,
}) => {
  const [formData, setFormData] = useState({
    company_id: initialData?.company_id || defaultCompanyId || companies[0]?.id || '',
    name: initialData?.name || '',
    address: initialData?.address || '',
    phone: initialData?.phone || '',
    status: (initialData?.status || 'active') as 'active' | 'inactive',
    gps_latitude: initialData?.gps_latitude != null ? String(initialData.gps_latitude) : '',
    gps_longitude: initialData?.gps_longitude != null ? String(initialData.gps_longitude) : '',
  });

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!initialData?.id && !formData.company_id) {
      errors.company_id = 'Company is required';
    }
    if (!formData.name.trim()) {
      errors.name = 'Mill name is required';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (validationErrors[name]) {
      setValidationErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload: MillInput = {
      company_id: formData.company_id,
      name: formData.name.trim(),
      address: formData.address.trim() || undefined,
      phone: formData.phone.trim() || undefined,
      status: formData.status,
      gps_latitude: formData.gps_latitude.trim() ? Number(formData.gps_latitude) : undefined,
      gps_longitude: formData.gps_longitude.trim() ? Number(formData.gps_longitude) : undefined,
    };

    await onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
          {error}
        </div>
      )}

      {!initialData?.id && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
          <select
            name="company_id"
            value={formData.company_id}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              validationErrors.company_id ? 'border-red-500' : 'border-gray-300'
            }`}
            disabled={loading}
          >
            <option value="">Select company...</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {validationErrors.company_id && (
            <p className="text-red-500 text-xs mt-1">{validationErrors.company_id}</p>
          )}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Mill Name *</label>
        <input
          type="text"
          name="name"
          value={formData.name}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            validationErrors.name ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="e.g. Polonnaruwa Main Mill"
          disabled={loading}
        />
        {validationErrors.name && (
          <p className="text-red-500 text-xs mt-1">{validationErrors.name}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
        <input
          type="text"
          name="address"
          value={formData.address}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Enter mill address"
          disabled={loading}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
        <input
          type="text"
          name="phone"
          value={formData.phone}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="+94 27 222 0000"
          disabled={loading}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">GPS Latitude</label>
          <input
            type="number"
            step="any"
            name="gps_latitude"
            value={formData.gps_latitude}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="7.9403"
            disabled={loading}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">GPS Longitude</label>
          <input
            type="number"
            step="any"
            name="gps_longitude"
            value={formData.gps_longitude}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="81.0188"
            disabled={loading}
          />
        </div>
      </div>

      {initialData?.id && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select
            name="status"
            value={formData.status}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={loading}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Saving...' : 'Save Mill'}
      </button>
    </form>
  );
};
