import { useSession } from '../../../features/auth/session';
import { useState } from 'react';
import { Sidebar } from '../Sidebar/Sidebar';
import { Drawer } from '../../ui/Drawer/Drawer';
import { Button } from '../../ui/Button/Button';
import {
  Building2,
  Menu,
  UserRound,
} from 'lucide-react';

import { ThemeSelector } from '../../ui/ThemeSelector/ThemeSelector';

import './Topbar.css';

export function Topbar() {
  const { user, active, select } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="topbar">
      <div className="topbar__start">
        <Button variant="ghost" aria-label="Abrir navegación" aria-haspopup="dialog"
          onClick={() => setMenuOpen(true)}>
          <Menu size={20} aria-hidden="true" />
        </Button>
        {menuOpen && <Drawer title="Navegación" onClose={() => setMenuOpen(false)}>
          <Sidebar onNavigate={() => setMenuOpen(false)} />
        </Drawer>}
      </div>

      <div className="topbar__actions">
        <div className="topbar__organization">
          <Building2
            className="topbar__organization-icon"
            size={18}
            strokeWidth={1.9}
            aria-hidden="true"
          />

          <select
            className="topbar__organization-select"
            aria-label="Organización activa"
            value={active.organizationId}
            onChange={event => select(event.target.value)}
          >
            {user.organizations.map(m => (
              <option key={m.organizationId} value={m.organizationId}>{m.organizationName}</option>
            ))}
          </select>
        </div>

        {/*
         * Selector real de apariencia.
         *
         * Este control ya funciona completamente gracias a ThemeProvider.
         */}
        <ThemeSelector />

        {/*
         * ==========================================================
         * PERFIL
         * ==========================================================
         *
         * Todavía no tenemos pantalla ni acciones de perfil conectadas.
         *
         * Lo mantenemos deshabilitado temporalmente para no ofrecer
         * una interacción que realmente no hace nada.
         */}
        <button
          className="topbar__profile"
          type="button"
          disabled
          aria-label="Perfil de usuario"
          title="El perfil se habilitará más adelante"
        >
          <UserRound
            size={20}
            strokeWidth={1.9}
            aria-hidden="true"
          />
        </button>
      </div>
    </header>
  );
}