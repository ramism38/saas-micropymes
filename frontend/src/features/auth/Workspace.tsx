import { CommercialProvider } from '../commercial/CommercialProvider';
import { useLoaderData, useLocation, useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell/AppShell';
import { CustomersProvider } from '../customers/state/CustomersProvider';
import { OpportunitiesProvider } from '../opportunities/state/OpportunitiesProvider';
import { SessionContext, type loadSession } from './session';
import { Logout } from './Logout';

export function Workspace() {
  const { user, active, data } = useLoaderData<typeof loadSession>();
  const navigate = useNavigate();
  const location = useLocation();

  if (!active) return <main className="auth-page">
    <p>No tienes organizaciones activas. Contacta con un propietario.</p>
    <Logout />
  </main>;

  function select(id: string) {
    if (!user.organizations.some(m => m.organizationId === id)) return;
    sessionStorage.setItem('organization:' + user.id, id);
    // Nunca reutilizar la URL de una ficha de la organización anterior.
    navigate(location.pathname === '/organization' ? '/organization' : '/dashboard', { replace: true });
  }

  return (
    <SessionContext.Provider key={user.id + ':' + active.organizationId}
      value={{ user, active, select }}>
      {import.meta.env.MODE === 'fixtures' ? (
        <CustomersProvider>
          <OpportunitiesProvider>
            <AppShell />
          </OpportunitiesProvider>
        </CustomersProvider>
      ) : data && <CommercialProvider data={data}><AppShell /></CommercialProvider>}
    </SessionContext.Provider>
  );
}
