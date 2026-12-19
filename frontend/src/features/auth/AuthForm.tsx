import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button/Button';
import { api, errorMessage } from '../../api/client';
import './Auth.css';

export function AuthForm({ register = false }: { register?: boolean }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const title = register ? 'Crear cuenta' : 'Iniciar sesión';

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={async event => {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        setBusy(true);
        setError('');
        try {
          await api(register ? '/auth/register' : '/auth/login', 'POST', fields);
          await navigate('/dashboard', { replace: true });
        } catch (cause) {
          setError(errorMessage(cause));
        } finally {
          setBusy(false);
        }
      }}>
        <strong>SaaS Micropymes</strong>
        <h1>{title}</h1>
        {register && <>
          <label>Nombre<input name="firstName" required maxLength={100} autoComplete="given-name" /></label>
          <label>Apellidos<input name="lastName" required maxLength={150} autoComplete="family-name" /></label>
          <label>Organización<input name="organizationName" required maxLength={150} autoComplete="organization" /></label>
        </>}
        <label>Correo electrónico
          <input type="email" name="email" required maxLength={255} autoComplete="username" />
        </label>
        <label>Contraseña
          <input type="password" name="password" required minLength={register ? 8 : undefined}
            maxLength={register ? 72 : undefined} autoComplete={register ? 'new-password' : 'current-password'} />
        </label>
        {register && <small>Usa entre 8 y 72 caracteres.</small>}
        {error && <p role="alert">{error}</p>}
        <Button type="submit" disabled={busy}>{busy ? 'Conectando…' : title}</Button>
        <Link to={register ? '/login' : '/register'}>
          {register ? 'Ya tengo cuenta' : 'Crear una cuenta'}
        </Link>
      </form>
    </main>
  );
}
