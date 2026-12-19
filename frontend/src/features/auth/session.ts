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

export async function loadSession() {
  try {
    return await api<User>('/auth/me');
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
