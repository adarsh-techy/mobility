/**
 * Returns true only for roles that can perform write actions (create/edit/delete).
 * Manager and Staff are read-only across all admin pages.
 */
export function getUser() {
  try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} }
}

export function canAct(user) {
  return ['Super Admin', 'Admin'].includes(user?.role)
}
