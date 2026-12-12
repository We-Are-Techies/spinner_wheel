export const ADMIN_ROLES: string[] = ['admin', 'super_admin'];

export function isAdminRole(slug?: string): boolean {
  return slug !== undefined && ADMIN_ROLES.includes(slug);
}
