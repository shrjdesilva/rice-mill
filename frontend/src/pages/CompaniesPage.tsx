import { useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import type { Column } from '../components/DataTable';
import { DataTable } from '../components/DataTable';
import { CompanyForm } from '../components/CompanyForm';
import { Toast, useToast } from '../components/Toast';
import { useCompanyStore } from '../stores/companyStore';

interface Company {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
}

export default function CompaniesPage() {
  const { companies, loading, error, page, total, fetchCompanies, createCompany, updateCompany, deleteCompany, clearError } =
    useCompanyStore();
  const { toasts, addToast, removeToast } = useToast();
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isFormLoading, setIsFormLoading] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);

  useEffect(() => {
    fetchCompanies();
  }, []);

  const columns: Column<Company>[] = [
    {
      key: 'name',
      title: 'Company Name',
      width: '25%',
    },
    {
      key: 'email',
      title: 'Email',
      width: '25%',
      render: (value) => value || '-',
    },
    {
      key: 'phone',
      title: 'Phone',
      width: '20%',
      render: (value) => value || '-',
    },
    {
      key: 'city',
      title: 'City',
      width: '15%',
      render: (value) => value || '-',
    },
  ];

  const handleCreateClick = () => {
    setEditingCompany(null);
    setIsFormOpen(true);
  };

  const handleEditClick = (company: Company) => {
    setEditingCompany(company);
    setIsFormOpen(true);
  };

  const handleDeleteClick = async (company: Company) => {
    setIsFormLoading(true);
    const result = await deleteCompany(company.id);
    setIsFormLoading(false);
    
    if (result.success) {
      addToast('Company deleted successfully', 'success');
    } else {
      addToast(result.error || 'Failed to delete company', 'error');
    }
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setEditingCompany(null);
  };

  const handleFormSubmit = async (formData: any) => {
    setIsFormLoading(true);
    
    if (editingCompany) {
      const result = await updateCompany(editingCompany.id, formData);
      if (result.success) {
        addToast('Company updated successfully', 'success');
        handleFormClose();
      } else {
        addToast(result.error || 'Failed to update company', 'error');
      }
    } else {
      const result = await createCompany(formData);
      if (result.success) {
        addToast('Company created successfully', 'success');
        handleFormClose();
      } else {
        addToast(result.error || 'Failed to create company', 'error');
      }
    }
    
    setIsFormLoading(false);
  };

  return (
    <MainLayout title="Companies">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Company Management</h2>
            <p className="text-gray-600 text-sm mt-1">Create and manage organizations</p>
          </div>
          <button
            onClick={handleCreateClick}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium transition"
          >
            + New Company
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
        <DataTable<Company>
          columns={columns}
          data={companies}
          loading={loading}
          onEdit={handleEditClick}
          onDelete={handleDeleteClick}
          paginated
          page={page}
          pageSize={10}
          total={total}
          onPageChange={fetchCompanies}
        />
      </div>

      {/* Form Modal */}
      <CompanyForm
        isOpen={isFormOpen}
        isLoading={isFormLoading}
        initialData={editingCompany || undefined}
        onClose={handleFormClose}
        onSubmit={handleFormSubmit}
      />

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
