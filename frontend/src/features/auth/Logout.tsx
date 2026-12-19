import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { api, ApiError, errorMessage } from '../../api/client';

export function Logout() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try {
      await api('/auth/logout', 'POST');
    } catch (cause) {
      if (!(cause instanceof ApiError && cause.status === 401)) {
        setError(errorMessage(cause));
        setBusy(false);
        return;
      }
    }
    window.location.replace('/login');
  }
  return <>
    <button className="sidebar__footer-action" type="button" disabled={busy} onClick={logout}>
      <LogOut size={18} aria-hidden="true" /> Cerrar sesión
    </button>
    {error && <p role="alert">{error}</p>}
  </>;
}
