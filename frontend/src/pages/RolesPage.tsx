import { useEffect, useState } from 'react';
import { useRolesStore } from '../stores/rolesStore';
import type { Column } from '../components/DataTable';
import { DataTable } from '../components/DataTable';
import { RoleForm } from '../components/RoleForm';
import { Modal } from '../components/Modal';
import { Toast, useToast } from '../components/Toast';
import type { Role, RoleFormValues } from '../stores/rolesStore';
import MainLayout from '../components/MainLayout';
import { useAuthStore } from '../hooks/useAuthStore';
import { RbacEnterprisePanel } from '../components/RbacEnterprisePanel';

export default function RolesPage() {
  const { roles, permissions, loading, error, page, total, fetchRoles, fetchPermissions, createRole, updateRole, deleteRole, clearError } = useRolesStore();
  const { toasts, addToast, removeToast } = useToast();
  const user = useAuthStore((state) => state.user);
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isFormLoading, setIsFormLoading] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);

  useEffect(() => {
    fetchRoles();
    fetchPermissions();
  }, []);

  const columns: Column<Role>[] = [
    {
      key: 'name',
      title: 'Role Name',
      width: '25%',
    },
    {
      key: 'type',
      title: 'Type',
      width: '15%',
    },
    {
      key: 'description',
      title: 'Description',
      width: '35%',
      render: (value) => (value?.substring(0, 50) || '-') + (value?.length > 50 ? '...' : ''),
    },
    {
      key: 'permissions',
      title: 'Permissions',
      width: '10%',
      render: (value: any[]) => (
        <span className="inline-block bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-semibold">
          {Array.isArray(value) ? value.length : 0}
        </span>
      ),
    },
  ];

  const handleCreateClick = () => {
    setEditingRole(null);
    setIsFormOpen(true);
  };

  const handleEditClick = (role: Role) => {
    setEditingRole(role);
    setIsFormOpen(true);
  };

  const handleDeleteClick = async (role: Role) => {
    setIsFormLoading(true);
    const result = await deleteRole(role.id);
    setIsFormLoading(false);
    
    if (result.success) {
      addToast('Role deleted successfully', 'success');
    } else {
      addToast(result.error || 'Failed to delete role', 'error');
    }
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setEditingRole(null);
  };

  const handleFormSubmit = async (formData: RoleFormValues) => {
    setIsFormLoading(true);
    
    if (editingRole) {
      const result = await updateRole(editingRole.id, formData);
      if (result.success) {
        addToast('Role updated successfully', 'success');
        handleFormClose();
      } else {
        addToast(result.error || 'Failed to update role', 'error');
      }
    } else {
      if (!user?.company_id) {
        addToast('Your company scope is missing; the role was not created', 'error');
        setIsFormLoading(false);
        return;
      }
      const result = await createRole({ ...formData, company_id: user.company_id });
      if (result.success) {
        addToast('Role created successfully', 'success');
        handleFormClose();
      } else {
        addToast(result.error || 'Failed to create role', 'error');
      }
    }
    
    setIsFormLoading(false);
  };

  return (
    <MainLayout title="Roles & Permissions">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Roles & Permissions</h2>
            <p className="text-gray-600 text-sm mt-1">Manage user roles and access control</p>
          </div>
          <button
            onClick={handleCreateClick}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium transition"
          >
            + New Role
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
        <DataTable<Role>
          columns={columns}
          data={roles}
          loading={loading}
          onEdit={handleEditClick}
          onDelete={handleDeleteClick}
          paginated
          page={page}
          pageSize={10}
          total={total}
          onPageChange={fetchRoles}
        />

        {/* M06 Enterprise RBAC Engine */}
        <RbacEnterprisePanel
          permissions={permissions}
          onNotify={(msg, type) => addToast(msg, type)}
        />
      </div>

      {/* Form Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={handleFormClose}
        title={editingRole ? 'Edit Role' : 'Create New Role'}
      >
        <RoleForm
          key={editingRole?.id || 'new-role'}
          initialData={editingRole || undefined}
          permissions={permissions}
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
