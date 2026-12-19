const messages: Record<string, string> = {
  INVALID_CREDENTIALS: 'Correo o contraseña incorrectos.',
  EMAIL_ALREADY_REGISTERED: 'Ya existe una cuenta con ese correo.',
  ACCOUNT_DISABLED: 'La cuenta está desactivada.',
  LAST_OWNER_REQUIRED: 'Debe quedar al menos un propietario.',
  MEMBER_ALREADY_EXISTS: 'La persona ya pertenece a esta organización.',
  USER_NOT_FOUND: 'No existe una cuenta con ese correo.',
  OWNER_PERMISSION_REQUIRED: 'Solo un propietario puede hacer este cambio.',
  CUSTOMER_ARCHIVED: 'Restaura primero al cliente.',
  CUSTOMER_HAS_ACTIVE_OPPORTUNITIES: 'El cliente tiene oportunidades abiertas.',
  OPPORTUNITY_ARCHIVED: 'La oportunidad está archivada.',
  OPPORTUNITY_CLOSED: 'La oportunidad ya se ha cerrado.',
  OPPORTUNITY_HAS_ACCEPTED_QUOTE: 'Hay un presupuesto aceptado y no se puede reabrir.',
  QUOTE_NOT_ACCEPTABLE: 'Comprueba que el presupuesto esté enviado y vigente.',
  CONCURRENT_MODIFICATION: 'Otra persona modificó el registro. Recarga antes de continuar.',
  ASSIGNED_MEMBER_INACTIVE: 'Selecciona un miembro activo.',
  VALIDATION_FAILED: 'Revisa los datos del formulario.',
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, code: string) {
    super(messages[code] ?? (status === 403
      ? 'Acceso denegado. Actualiza la página y comprueba tus permisos.'
      : 'No se pudo completar la solicitud. Inténtalo de nuevo.'));
    this.status = status;
  }
}

// Spring Security spa() espera la cookie sin enmascarar en X-XSRF-TOKEN.
// JSESSIONID sigue siendo HttpOnly y lo gestiona el navegador.
async function csrf() {
  const response = await fetch('/api/v1/auth/csrf', { credentials: 'include' });
  if (!response.ok) throw new ApiError(response.status, '');
  const cookie = document.cookie.split('; ').find(c => c.startsWith('XSRF-TOKEN='));
  if (!cookie) throw new ApiError(403, '');
  return decodeURIComponent(cookie.slice('XSRF-TOKEN='.length));
}

export async function api<T>(
  path: string, method: 'GET' | 'POST' | 'PATCH' = 'GET', body?: object,
): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' });
  if (method !== 'GET') headers.set('X-XSRF-TOKEN', await csrf());
  if (body) headers.set('Content-Type', 'application/json');
  const response = await fetch('/api/v1' + path, {
    method, headers, credentials: 'include', body: JSON.stringify(body),
  });
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/')) {
      window.location.replace('/login');
    }
    const error = await response.json().catch(() => ({}));
    throw new ApiError(response.status, error.code);
  }
  return response.status === 204 ? undefined as T : response.json();
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'No se pudo conectar con el servidor.';
}
