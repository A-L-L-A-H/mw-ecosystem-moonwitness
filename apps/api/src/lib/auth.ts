export interface AuthUser {
  id: string;
  tenantId: string;
  roles: string[];
}

export interface AuthContext {
  user: AuthUser;
  tenantId: string;
}

export function requireAuth(context: AuthContext | undefined): AuthContext {
  if (!context) {
    throw new Error("ERR_UNAUTHENTICATED");
  }
  return context;
}

export function hasRole(context: AuthContext, role: string): boolean {
  return context.user.roles.includes(role);
}
