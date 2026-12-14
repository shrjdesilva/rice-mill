import { useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import type { Column } from '../components/DataTable';
import { DataTable } from '../components/DataTable';
import { HrExtendedPanel } from '../components/HrExtendedPanel';
import { Modal } from '../components/Modal';
import { Toast, useToast } from '../components/Toast';
import { useAuthStore } from '../hooks/useAuthStore';
import {
  type Employee,
  type EmployeeInput,
} from '../services/endpoints';
import { useEmployeeStore } from '../stores/employeeStore';

interface EmployeeFormData {
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address: string;
  hire_date: string;
  department_id: string;
  designation_id: string;
}

const emptyForm: EmployeeFormData = {
  employee_id: '',
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  address: '',
  hire_date: '',
  department_id: '',
  designation_id: '',
};

export default function EmployeesPage() {
  const {
    employees,
    departments,
    designations,
    loading,
    error,
    page,
    total,
    fetchEmployees,
    fetchDepartments,
    fetchDesignations,
    createEmployee,
    updateEmployee,
    terminateEmployee,
    createDepartment,
    createDesignation,
    clearError,
  } = useEmployeeStore();
  const canCreate = useAuthStore((state) => state.hasPermission('employees', 'create'));
  const canEdit = useAuthStore((state) => state.hasPermission('employees', 'edit'));
  const canConfigure = useAuthStore((state) => state.hasPermission('employees', 'configure'));
  const { toasts, addToast, removeToast } = useToast();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isOrgModalOpen, setIsOrgModalOpen] = useState(false);
  const [isFormLoading, setIsFormLoading] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [formData, setFormData] = useState<EmployeeFormData>(emptyForm);
  const [newDepartmentName, setNewDepartmentName] = useState('');
  const [designationDepartmentId, setDesignationDepartmentId] = useState('');
  const [newDesignationName, setNewDesignationName] = useState('');

  useEffect(() => {
    void fetchEmployees();
    void fetchDepartments();
  }, [fetchEmployees, fetchDepartments]);

  const columns: Column<Employee>[] = [
    { key: 'employee_id', title: 'Employee ID', width: '13%' },
    { key: 'first_name', title: 'First Name', width: '13%' },
    { key: 'last_name', title: 'Last Name', width: '13%' },
    {
      key: 'department',
      title: 'Department',
      width: '15%',
      render: (_value, employee) => employee.department?.name || '-',
    },
    {
      key: 'designation',
      title: 'Designation',
      width: '15%',
      render: (_value, employee) => employee.designation?.name || '-',
    },
    {
      key: 'email',
      title: 'Email',
      width: '17%',
      render: (value) => value || '-',
    },
    {
      key: 'status',
      title: 'Status',
      width: '14%',
      render: (value, employee) => (
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2 py-1 text-xs font-medium ${
              value === 'active'
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-700'
            }`}
          >
            {value}
          </span>
          {canEdit && employee.status === 'active' && (
            <button
              type="button"
              onClick={() => void handleTerminateClick(employee)}
              className="text-xs text-red-700 hover:text-red-900"
            >
              Terminate
            </button>
          )}
        </div>
      ),
    },
  ];

  const handleCreateClick = () => {
    setEditingEmployee(null);
    setFormData(emptyForm);
    setIsFormOpen(true);
  };

  const handleEditClick = async (employee: Employee) => {
    await fetchDesignations(employee.department_id);
    setEditingEmployee(employee);
    setFormData({
      employee_id: employee.employee_id,
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email || '',
      phone: employee.phone || '',
      address: employee.address || '',
      hire_date: employee.hire_date?.slice(0, 10) || '',
      department_id: employee.department_id,
      designation_id: employee.designation_id,
    });
    setIsFormOpen(true);
  };

  async function handleTerminateClick(employee: Employee) {
    if (!window.confirm(`Terminate ${employee.first_name} ${employee.last_name}?`)) {
      return;
    }

    const result = await terminateEmployee(employee.id);
    if (result.success) {
      addToast('Employee terminated; employment history was retained', 'success');
    } else {
      addToast(result.error || 'Failed to terminate employee', 'error');
    }
  }

  const handleFormClose = () => {
    setIsFormOpen(false);
    setEditingEmployee(null);
  };

  const handleFormSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsFormLoading(true);
    const payload: EmployeeInput = {
      employee_id: formData.employee_id.trim(),
      first_name: formData.first_name.trim(),
      last_name: formData.last_name.trim(),
      department_id: formData.department_id,
      designation_id: formData.designation_id,
      email: formData.email.trim() || undefined,
      phone: formData.phone.trim() || undefined,
      address: formData.address.trim() || undefined,
      hire_date: formData.hire_date || undefined,
    };

    const result = editingEmployee
      ? await updateEmployee(editingEmployee.id, payload)
      : await createEmployee(payload);
    setIsFormLoading(false);

    if (result.success) {
      addToast(editingEmployee ? 'Employee updated successfully' : 'Employee created successfully', 'success');
      handleFormClose();
    } else {
      addToast(result.error || 'Failed to save employee', 'error');
    }
  };

  const handleCreateDepartment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = await createDepartment(newDepartmentName.trim());
    if (result.success) {
      setNewDepartmentName('');
      addToast('Department created', 'success');
    } else {
      addToast(result.error || 'Failed to create department', 'error');
    }
  };

  const handleCreateDesignation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const departmentId = designationDepartmentId || departments[0]?.id;
    if (!departmentId) return;
    const result = await createDesignation(
      departmentId,
      newDesignationName.trim(),
    );
    if (result.success) {
      setNewDesignationName('');
      addToast('Designation created', 'success');
    } else {
      addToast(result.error || 'Failed to create designation', 'error');
    }
  };

  return (
    <MainLayout title="Employees">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Employee Management</h2>
            <p className="mt-1 text-sm text-gray-600">
              Manage employees, departments, and designations for your company
            </p>
          </div>
          <div className="flex gap-3">
            {canConfigure && (
              <button
                onClick={() => setIsOrgModalOpen(true)}
                className="rounded-lg border border-indigo-600 px-4 py-2 font-medium text-indigo-700 transition hover:bg-indigo-50"
              >
                Organization Setup
              </button>
            )}
            {canCreate && (
              <button
                onClick={handleCreateClick}
                className="rounded-lg bg-indigo-600 px-6 py-2 font-medium text-white transition hover:bg-indigo-700"
              >
                + New Employee
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-800">
            <span className="text-sm">{error}</span>
            <button onClick={clearError} className="text-lg opacity-50 hover:opacity-100">
              ✕
            </button>
          </div>
        )}

        <DataTable<Employee>
          columns={columns}
          data={employees}
          loading={loading}
          onEdit={canEdit ? handleEditClick : undefined}
          paginated
          page={page}
          pageSize={10}
          total={total}
          onPageChange={fetchEmployees}
        />

        <HrExtendedPanel
          employees={employees}
          onNotify={(msg, type) => addToast(msg, type)}
        />
      </div>

      <Modal
        isOpen={isFormOpen}
        title={editingEmployee ? 'Edit Employee' : 'Create New Employee'}
        onClose={handleFormClose}
        onSubmit={handleFormSubmit}
        submitLabel={editingEmployee ? 'Update' : 'Create'}
        loading={isFormLoading}
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Employee ID *</label>
            <input
              required
              value={formData.employee_id}
              onChange={(event) => setFormData({ ...formData, employee_id: event.target.value })}
              className="w-full rounded-lg border border-gray-300 px-4 py-2"
              disabled={isFormLoading}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">First Name *</label>
              <input
                required
                value={formData.first_name}
                onChange={(event) => setFormData({ ...formData, first_name: event.target.value })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2"
                disabled={isFormLoading}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Last Name *</label>
              <input
                required
                value={formData.last_name}
                onChange={(event) => setFormData({ ...formData, last_name: event.target.value })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2"
                disabled={isFormLoading}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Department *</label>
              <select
                required
                value={formData.department_id}
                onChange={(event) => {
                  const departmentId = event.target.value;
                  setFormData({ ...formData, department_id: departmentId, designation_id: '' });
                  if (departmentId) void fetchDesignations(departmentId);
                }}
                className="w-full rounded-lg border border-gray-300 px-4 py-2"
                disabled={isFormLoading}
              >
                <option value="">Select department</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>{department.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Designation *</label>
              <select
                required
                value={formData.designation_id}
                onChange={(event) => setFormData({ ...formData, designation_id: event.target.value })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2"
                disabled={isFormLoading || !formData.department_id}
              >
                <option value="">Select designation</option>
                {designations.map((designation) => (
                  <option key={designation.id} value={designation.id}>{designation.name}</option>
                ))}
              </select>
            </div>
          </div>
          {canConfigure && departments.length === 0 && (
            <p className="text-sm text-amber-700">
              Create a department and designation in Organization Setup before adding an employee.
            </p>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(event) => setFormData({ ...formData, email: event.target.value })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2"
                disabled={isFormLoading}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(event) => setFormData({ ...formData, phone: event.target.value })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2"
                disabled={isFormLoading}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Hire Date</label>
              <input
                type="date"
                value={formData.hire_date}
                onChange={(event) => setFormData({ ...formData, hire_date: event.target.value })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2"
                disabled={isFormLoading}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Address</label>
              <input
                value={formData.address}
                onChange={(event) => setFormData({ ...formData, address: event.target.value })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2"
                disabled={isFormLoading}
              />
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isOrgModalOpen}
        title="Organization Setup"
        onClose={() => setIsOrgModalOpen(false)}
        size="md"
      >
        <div className="space-y-6">
          <form onSubmit={handleCreateDepartment} className="space-y-3">
            <h3 className="font-semibold text-gray-900">Add Department</h3>
            <div className="flex gap-2">
              <input
                required
                value={newDepartmentName}
                onChange={(event) => setNewDepartmentName(event.target.value)}
                placeholder="Department name"
                className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2"
              />
              <button className="rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700">
                Add
              </button>
            </div>
          </form>

          <form onSubmit={handleCreateDesignation} className="space-y-3 border-t pt-5">
            <h3 className="font-semibold text-gray-900">Add Designation</h3>
            <select
              required
              value={designationDepartmentId || departments[0]?.id || ''}
              onChange={(event) => setDesignationDepartmentId(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
            >
              <option value="">Select department</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>{department.name}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                required
                value={newDesignationName}
                onChange={(event) => setNewDesignationName(event.target.value)}
                placeholder="Designation name"
                className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2"
                disabled={departments.length === 0}
              />
              <button
                disabled={departments.length === 0}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                Add
              </button>
            </div>
          </form>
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
