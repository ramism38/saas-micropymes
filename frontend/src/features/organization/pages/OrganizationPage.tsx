import { useEffect, useState } from 'react';
import { useRevalidator } from 'react-router-dom';
import { api, errorMessage } from '../../../api/client';
import { Button } from '../../../components/ui/Button/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog/ConfirmDialog';
import { PageHeader } from '../../../components/ui/PageHeader/PageHeader';
import { useSession, type Role } from '../../auth/session';
import '../Organization.css';

interface Organization {
  id: string;
  name: string;
  defaultCurrency: string;
  role: Role;
}

interface Member {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
}

const roles = { OWNER: 'Propietario', MEMBER: 'Miembro' };

interface Change {
  member: Member;
  role?: Role;
}

export function OrganizationPage() {
  const { active, user } = useSession();
  const { revalidate } = useRevalidator();
  const path = '/organizations/' + active.organizationId;
  const [data, setData] = useState<{ org: Organization; members: Member[] }>();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [change, setChange] = useState<Change>();
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let current = true;
    Promise.all([api<Organization>(path), api<Member[]>(path + '/members')])
      .then(([org, members]) => {
        if (current) setData({ org, members });
      })
      .catch(cause => {
        if (current) setError(errorMessage(cause));
      });
    return () => { current = false; };
  }, [path, revision]);

  // Tras cambiar permisos volver a consultar la sesión, incluso si el usuario
  // ha rebajado su propio rol o ha dejado de pertenecer a la organización.
  async function save(suffix: string, method: 'POST' | 'PATCH', body?: object) {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      await api(path + suffix, method, body);
      setData(undefined);
      await revalidate();
      setRevision(value => value + 1);
      setNotice('Cambios guardados.');
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  if (!data) return error ? (
    <div>
      <p role="alert">{error}</p>
      <Button onClick={() => { setError(''); setRevision(value => value + 1); }}>Reintentar</Button>
    </div>
  ) : <p role="status">Cargando organización…</p>;

  const { org, members } = data;
  const owner = org.role === 'OWNER';
  const owners = members.filter(m => m.role === 'OWNER').length;
  return (
    <section className="organization">
      <PageHeader title="Organización" description={org.name + ' · ' + roles[org.role]} />
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {owner ? (
        <form onSubmit={event => {
          event.preventDefault();
          void save('', 'PATCH', Object.fromEntries(new FormData(event.currentTarget)));
        }}>
          <label>Nombre de la organización
            <input name="name" required maxLength={150} defaultValue={org.name} />
          </label>
          <label>Moneda predeterminada
            <input name="defaultCurrency" required pattern="[A-Za-z]{3}" maxLength={3}
              defaultValue={org.defaultCurrency} />
          </label>
          <Button type="submit" disabled={busy}>Guardar organización</Button>
        </form>
      ) : <p>Moneda predeterminada · {org.defaultCurrency}</p>}

      <h2>Miembros activos</h2>
      {owner && <form onSubmit={event => {
        event.preventDefault();
        void save('/members', 'POST', Object.fromEntries(new FormData(event.currentTarget)));
      }}>
        <label>Correo de una cuenta existente
          <input type="email" name="email" required />
        </label>
        <label>Rol
          <select name="role" defaultValue="MEMBER">
            <option value="MEMBER">Miembro</option>
            <option value="OWNER">Propietario</option>
          </select>
        </label>
        <Button type="submit" disabled={busy}>Añadir miembro</Button>
      </form>}
      {members.map(member => {
        const lastOwner = member.role === 'OWNER' && owners === 1;
        const role = member.role === 'OWNER' ? 'MEMBER' : 'OWNER';
        return (
          <article key={member.id}>
            <div>
              <strong>{member.firstName} {member.lastName}{member.userId === user.id && ' (tú)'}</strong>
              <p>{member.email} · {roles[member.role]}</p>
            </div>
            {owner && (lastOwner ? <small>Debe quedar al menos un propietario.</small> : <>
              <Button variant="secondary" disabled={busy} onClick={() => setChange({ member, role })}>
                {role === 'OWNER' ? 'Hacer propietario' : 'Cambiar a miembro'}
              </Button>
              <Button variant="danger" disabled={busy} onClick={() => setChange({ member })}>
                Desactivar
              </Button>
            </>)}
          </article>
        );
      })}
      {change && <ConfirmDialog title={change.role ? 'Cambiar rol' : 'Desactivar miembro'}
        description={change.member.email + (change.role
          ? ' pasará a tener el rol de ' + roles[change.role] + '.'
          : ' perderá el acceso y sus seguimientos pendientes quedarán sin asignar.')}
        confirmLabel="Confirmar" onCancel={() => setChange(undefined)}
        onConfirm={() => {
          const memberPath = '/members/' + change.member.id;
          if (change.role) void save(memberPath, 'PATCH', { role: change.role });
          else void save(memberPath + '/deactivate', 'POST');
          setChange(undefined);
        }} />}
    </section>
  );
}
