import { DataSource } from 'typeorm';
import { Role } from '../entities';

export async function seedRoles(dataSource: DataSource) {
  const repository = dataSource.getRepository(Role);
  const now = new Date();
  await repository.upsert(
    [
      { roleName: 'Admin', slug: 'admin', createdAt: now, updatedAt: now },
      { roleName: 'User', slug: 'user', createdAt: now, updatedAt: now },
      {
        roleName: 'Super Admin',
        slug: 'super_admin',
        createdAt: now,
        updatedAt: now,
      },
    ],
    ['slug'],
  );
  console.log('Roles seeded.');
}
