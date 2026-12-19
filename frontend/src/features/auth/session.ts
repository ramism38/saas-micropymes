import type { LoaderFunctionArgs } from 'react-router-dom';
import { loadCommercial } from '../commercial/loadCommercial';
import { createContext, useContext } from 'react';
import { redirect } from 'react-router-dom';
import { api, ApiError } from '../../api/client';

export type Role = 'OWNER' | 'MEMBER';

export interface Membership {
  organizationId: string;
  organizationName: string;
  role: Role;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  organizations: Membership[];
}

export async function loadSession({ request }: LoaderFunctionArgs) {
  try {
    const user = await api<User>('/auth/me');
    // La preferencia local solo es válida si sigue figurando en /auth/me.
    const selected = sessionStorage.getItem('organization:' + user.id);
    const active = user.organizations.find(m => m.organizationId === selected) ?? user.organizations[0];
    const data = active && import.meta.env.MODE !== 'fixtures'
      ? await loadCommercial(active.organizationId, new URL(request.url).pathname)
      : null;
    return { user, active, data };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) throw redirect('/login');
    throw error;
  }
}

export const SessionContext = createContext<{
  user: User;
  active: Membership;
  select: (id: string) => void;
} | null>(null);

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('Falta una sesión activa');
  return session;
}
