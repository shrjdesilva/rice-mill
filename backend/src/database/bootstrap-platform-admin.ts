import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { typeOrmDataSourceConfig } from './typeorm.config.js';
import { UserEntity } from '../modules/auth/entities/user.entity.js';
import {
  PermissionEntity,
  RoleEntity,
  UserRoleEntity,
} from '../modules/roles/entities/role.entity.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  throw new Error(
    'Provide the exact email address of the explicitly approved initial administrator.',
  );
}

const dataSource = new DataSource({
  ...typeOrmDataSourceConfig,
  synchronize: false,
  migrationsRun: false,
});

try {
  await dataSource.initialize();
  await dataSource.transaction(async (manager) => {
    const user = await manager.getRepository(UserEntity).findOne({
      where: { email },
    });
    if (!user || !user.is_active) {
      throw new Error('The specified active user account was not found.');
    }

    const permissionRepository = manager.getRepository(PermissionEntity);
    let permission = await permissionRepository.findOne({
      where: { module: 'system_admin', action: 'view' },
    });
    if (!permission) {
      permission = await permissionRepository.save(
        permissionRepository.create({
          module: 'system_admin',
          action: 'view',
          description: 'Access system administration dashboard and controls',
          status: 'active',
        }),
      );
    }

    const roleRepository = manager.getRepository(RoleEntity);
    let role = await roleRepository.findOne({
      where: { name: 'Platform Administrator', company_id: user.company_id },
      relations: { permissions: true },
    });
    if (role && !role.is_system_role) {
      throw new Error(
        'A non-system role already uses the Platform Administrator name; no access was granted.',
      );
    }

    if (role) {
      const otherAssignments = await manager
        .getRepository(UserRoleEntity)
        .createQueryBuilder('user_role')
        .where('user_role.role_id = :roleId', { roleId: role.id })
        .andWhere('user_role.user_id <> :userId', { userId: user.id })
        .getCount();
      if (otherAssignments > 0) {
        throw new Error(
          'The existing Platform Administrator role is already assigned; no additional access was granted.',
        );
      }

      const hasUnexpectedPermission = role.permissions.some(
        (item) => item.id !== permission.id,
      );
      if (hasUnexpectedPermission) {
        throw new Error(
          'The existing Platform Administrator role has other permissions; no access was granted.',
        );
      }
      if (!role.permissions.some((item) => item.id === permission.id)) {
        role.permissions = [...role.permissions, permission];
      }
    } else {
      role = roleRepository.create({
        name: 'Platform Administrator',
        description: 'Explicitly bootstrapped system administration access',
        company_id: user.company_id,
        is_system_role: true,
        status: 'active',
        permissions: [permission],
      });
    }
    role = await roleRepository.save(role);

    const userRoleRepository = manager.getRepository(UserRoleEntity);
    let assignment = await userRoleRepository.findOne({
      where: { user_id: user.id, role_id: role.id },
    });
    if (assignment) {
      assignment.status = 'active';
      assignment.valid_from = new Date();
      assignment.valid_until = null;
    } else {
      assignment = userRoleRepository.create({
        user_id: user.id,
        role_id: role.id,
        valid_from: new Date(),
        valid_until: null,
        status: 'active',
      });
    }
    await userRoleRepository.save(assignment);
  });
  console.log('Initial platform administrator access was granted to the specified account.');
} catch (error) {
  console.error('Platform administrator bootstrap failed:', error);
  process.exitCode = 1;
} finally {
  if (dataSource.isInitialized) {
    await dataSource.destroy();
  }
}
