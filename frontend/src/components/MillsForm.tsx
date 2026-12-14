import { useState } from 'react';
import type { Mill } from '../stores/millsStore';

interface MillsFormProps {
  initialData?: Partial<Mill>;
  onSubmit: (data: Omit<Mill, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  loading?: boolean;
  error?: string | null;
}

export const MillsForm: React.FC<MillsFormProps> = ({ initialData, onSubmit, loading, error }) => {
  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    location: initialData?.location || '',
    capacity: initialData?.capacity || 0,
    manager: initialData?.manager || '',
    status: (initialData?.status || 'active') as 'active' | 'inactive',
  });

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = 'Mill name is required';
    }
    if (!formData.location.trim()) {
      errors.location = 'Location is required';
    }
    if (formData.capacity <= 0) {
      errors.capacity = 'Capacity must be greater than 0';
    }
    if (!formData.manager.trim()) {
      errors.manager = 'Manager name is required';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'capacity' ? parseInt(value) || 0 : value,
    }));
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

    try {
      await onSubmit(formData);
    } catch (err) {
      console.error('Form submission error:', err);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Mill Name *
        </label>
        <input
          type="text"
          name="name"
          value={formData.name}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            validationErrors.name ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="Enter mill name"
          disabled={loading}
        />
        {validationErrors.name && (
          <p className="text-red-500 text-xs mt-1">{validationErrors.name}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Location *
        </label>
        <input
          type="text"
          name="location"
          value={formData.location}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            validationErrors.location ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="Enter mill location"
          disabled={loading}
        />
        {validationErrors.location && (
          <p className="text-red-500 text-xs mt-1">{validationErrors.location}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Capacity (units) *
        </label>
        <input
          type="number"
          name="capacity"
          value={formData.capacity}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            validationErrors.capacity ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="Enter capacity"
          disabled={loading}
        />
        {validationErrors.capacity && (
          <p className="text-red-500 text-xs mt-1">{validationErrors.capacity}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Manager *
        </label>
        <input
          type="text"
          name="manager"
          value={formData.manager}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            validationErrors.manager ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="Enter manager name"
          disabled={loading}
        />
        {validationErrors.manager && (
          <p className="text-red-500 text-xs mt-1">{validationErrors.manager}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Status
        </label>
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

      <button
        type="submit"
        disabled={loading}
        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Saving...' : 'Save Mill'}
      </button>
    </form>
  );
};
