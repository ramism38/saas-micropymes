import { useState } from 'react';
import { useLoaderData, useLocation, useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell/AppShell';
import { CustomersProvider } from '../customers/state/CustomersProvider';
import { OpportunitiesProvider } from '../opportunities/state/OpportunitiesProvider';
import { SessionContext, type User } from './session';
import { Logout } from './Logout';

export function Workspace() {
  const user = useLoaderData<User>();
  // Solo se recuerda el identificador, siempre contrastado con /auth/me.
  const key = 'organization:' + user.id;
  const [selected, setSelected] = useState(() => sessionStorage.getItem(key));
  const navigate = useNavigate();
  const location = useLocation();
  const active = user.organizations.find(m => m.organizationId === selected)
    ?? user.organizations[0];

  if (!active) return <main className="auth-page">
    <p>No tienes organizaciones activas. Contacta con un propietario.</p>
    <Logout />
  </main>;

  function select(id: string) {
    if (!user.organizations.some(m => m.organizationId === id)) return;
    sessionStorage.setItem(key, id);
    setSelected(id);
    // Nunca reutilizar la URL de una ficha de la organización anterior.
    if (location.pathname !== '/organization') navigate('/dashboard', { replace: true });
  }

  return (
    <SessionContext.Provider key={user.id + ':' + active.organizationId}
      value={{ user, active, select }}>
      <CustomersProvider>
        <OpportunitiesProvider>
          <AppShell />
        </OpportunitiesProvider>
      </CustomersProvider>
    </SessionContext.Provider>
  );
}
