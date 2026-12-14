import { useEffect, useState } from 'react';
import { useMillsStore } from '../stores/millsStore';
import type { Column } from '../components/DataTable';
import { DataTable } from '../components/DataTable';
import { MillsForm } from '../components/MillsForm';
import { Modal } from '../components/Modal';
import { Toast, useToast } from '../components/Toast';
import type { Mill } from '../stores/millsStore';
import MainLayout from '../components/MainLayout';

export default function MillsPage() {
  const { mills, loading, error, page, total, fetchMills, createMill, updateMill, deleteMill, clearError } = useMillsStore();
  const { toasts, addToast, removeToast } = useToast();
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isFormLoading, setIsFormLoading] = useState(false);
  const [editingMill, setEditingMill] = useState<Mill | null>(null);

  useEffect(() => {
    fetchMills();
  }, []);

  const columns: Column<Mill>[] = [
    {
      key: 'name',
      title: 'Mill Name',
      width: '25%',
    },
    {
      key: 'location',
      title: 'Location',
      width: '25%',
    },
    {
      key: 'capacity',
      title: 'Capacity',
      width: '15%',
      render: (value) => `${value} units`,
    },
    {
      key: 'manager',
      title: 'Manager',
      width: '15%',
    },
    {
      key: 'status',
      title: 'Status',
      width: '10%',
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
          value === 'active'
            ? 'bg-green-100 text-green-800'
            : 'bg-gray-100 text-gray-800'
        }`}>
          {value === 'active' ? '✓ Active' : '○ Inactive'}
        </span>
      ),
    },
  ];

  const handleCreateClick = () => {
    setEditingMill(null);
    setIsFormOpen(true);
  };

  const handleEditClick = (mill: Mill) => {
    setEditingMill(mill);
    setIsFormOpen(true);
  };

  const handleDeleteClick = async (mill: Mill) => {
    setIsFormLoading(true);
    const result = await deleteMill(mill.id);
    setIsFormLoading(false);
    
    if (result.success) {
      addToast('Mill deleted successfully', 'success');
    } else {
      addToast(result.error || 'Failed to delete mill', 'error');
    }
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setEditingMill(null);
  };

  const handleFormSubmit = async (formData: any) => {
    setIsFormLoading(true);
    
    if (editingMill) {
      const result = await updateMill(editingMill.id, formData);
      if (result.success) {
        addToast('Mill updated successfully', 'success');
        handleFormClose();
      } else {
        addToast(result.error || 'Failed to update mill', 'error');
      }
    } else {
      const result = await createMill(formData);
      if (result.success) {
        addToast('Mill created successfully', 'success');
        handleFormClose();
      } else {
        addToast(result.error || 'Failed to create mill', 'error');
      }
    }
    
    setIsFormLoading(false);
  };

  return (
    <MainLayout title="Mills">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Mill Management</h2>
            <p className="text-gray-600 text-sm mt-1">Manage production mills and facilities</p>
          </div>
          <button
            onClick={handleCreateClick}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium transition"
          >
            + New Mill
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg flex items-center justify-between">
            <span className="text-sm">{error}</span>
            <button onClick={clearError} className="text-lg opacity-50 hover:opacity-100">
              ✕
            </button>
          </div>
        )}

        {/* Data Table */}
        <DataTable<Mill>
          columns={columns}
          data={mills}
          loading={loading}
          onEdit={handleEditClick}
          onDelete={handleDeleteClick}
          paginated
          page={page}
          pageSize={10}
          total={total}
          onPageChange={fetchMills}
        />
      </div>

      {/* Form Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={handleFormClose}
        title={editingMill ? 'Edit Mill' : 'Create New Mill'}
      >
        <MillsForm
          key={editingMill?.id || 'new-mill'}
          initialData={editingMill || undefined}
          onSubmit={handleFormSubmit}
          loading={isFormLoading}
        />
      </Modal>

      {/* Toasts */}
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
