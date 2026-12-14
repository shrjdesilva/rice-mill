import { useState } from 'react';
import type { Permission, Role, RoleFormValues } from '../stores/rolesStore';

interface RoleFormProps {
  initialData?: Partial<Role>;
  permissions: Permission[];
  onSubmit: (data: RoleFormValues) => Promise<void>;
  loading?: boolean;
  error?: string | null;
}

export const RoleForm: React.FC<RoleFormProps> = ({
  initialData,
  permissions,
  onSubmit,
  loading,
  error,
}) => {
  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    description: initialData?.description || '',
  });

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<Set<string>>(
    new Set(initialData?.permissions?.map((p) => p.id) || [])
  );

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = 'Role name is required';
    }
    if (!formData.description.trim()) {
      errors.description = 'Role description is required';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (validationErrors[name]) {
      setValidationErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
  };

  const handlePermissionToggle = (permissionId: string) => {
    const newSelected = new Set(selectedPermissionIds);
    if (newSelected.has(permissionId)) {
      newSelected.delete(permissionId);
    } else {
      newSelected.add(permissionId);
    }
    setSelectedPermissionIds(newSelected);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      const selectedPermissions = permissions.filter((p) => selectedPermissionIds.has(p.id));
      await onSubmit({
        name: formData.name,
        description: formData.description,
        permission_ids: selectedPermissions.map((permission) => permission.id),
      });
    } catch (err) {
      console.error('Form submission error:', err);
    }
  };

  // Group permissions by module
  const permissionsByModule = permissions.reduce(
    (acc, perm) => {
      if (!acc[perm.module]) {
        acc[perm.module] = [];
      }
      acc[perm.module].push(perm);
      return acc;
    },
    {} as Record<string, Permission[]>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Basic Info */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-900">Role Information</h3>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Role Name *
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              validationErrors.name ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Enter role name"
            disabled={loading || Boolean(initialData?.is_system_role)}
          />
          {validationErrors.name && (
            <p className="text-red-500 text-xs mt-1">{validationErrors.name}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description *
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={3}
            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              validationErrors.description ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Enter role description"
            disabled={loading}
          />
          {validationErrors.description && (
            <p className="text-red-500 text-xs mt-1">{validationErrors.description}</p>
          )}
        </div>

      </div>

      {/* Permissions */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-900">Permissions</h3>

        {Object.entries(permissionsByModule).length === 0 ? (
          <p className="text-gray-500 text-sm">No permissions available</p>
        ) : (
          <div className="space-y-3">
            {Object.entries(permissionsByModule).map(([module, perms]) => (
              <div key={module} className="bg-gray-50 p-3 rounded">
                <h4 className="text-xs font-semibold text-gray-700 uppercase mb-2">
                  {module}
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  {perms.map((perm) => (
                    <label key={perm.id} className="flex items-center cursor-pointer hover:bg-gray-100 p-2 rounded">
                      <input
                        type="checkbox"
                        checked={selectedPermissionIds.has(perm.id)}
                        onChange={() => handlePermissionToggle(perm.id)}
                        disabled={loading}
                        className="rounded border-gray-300 w-4 h-4 cursor-pointer"
                      />
                      <span className="ml-2 text-sm text-gray-700">
                        {perm.module}:{perm.action}
                      </span>
                      {perm.description && (
                        <span className="ml-auto text-xs text-gray-500">
                          {perm.description}
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-gray-500">
          Selected: {selectedPermissionIds.size} / {permissions.length} permissions
        </p>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Saving...' : 'Save Role'}
      </button>
    </form>
  );
};
