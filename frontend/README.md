# SaaS Micropymes · aplicación web

Usa Node 24 y npm con el lockfile del repositorio. Antes de entrar en la aplicación, levanta PostgreSQL y el backend local como indica el [README principal](../README.md).

Desde este directorio ejecuta en desarrollo

```sh
npm ci
npm run dev -- --host 127.0.0.1 --strictPort
```

Vite usa el puerto 5173. El proxy envía /api al puerto 8080 conservando Host. Abre /register para crear una cuenta local o /login para acceder con una existente. El alta crea también una organización y una sesión.

## Pruebas

```sh
npm run lint
npm test
npm run build
```

Para Playwright instala Chromium con `npx playwright install chromium` o usa el instalado en la nube con `export CHROMIUM_PATH=/usr/bin/chromium`. Ejecuta las suites en serie porque ambas reservan el puerto 5174.

- `npm run test:e2e` usa Vite en modo fixtures, una sesión simulada y proveedores en memoria. Permite controlar la hora de vencimiento.
- `npm run test:integration` compila y sirve dist con Vite Preview. Usa la API y la base de desarrollo reales. Arranca primero Spring local. Crea usuarios con direcciones únicas de example.test y registros comerciales que permanecen en la base. No apuntes estas pruebas a una base de producción.

## Flujo de datos

1. El loader de React Router en features/auth/session.ts comprueba la sesión y contrasta la organización seleccionada con las membresías devueltas por Spring. El identificador de preferencia se guarda por usuario en sessionStorage.
2. features/commercial/loadCommercial.ts adapta las respuestas a los modelos de pantalla. El Dashboard consume su endpoint diario. Para conservar los filtros y recuentos existentes, las tablas recorren las páginas de 100 registros. Al crecer los volúmenes habrá que trasladar los recuentos y filtros al servidor. El endpoint de prioridades limita el resultado a 100 oportunidades.
3. CommercialProvider mantiene los contextos de clientes y oportunidades. Después de una escritura vuelve a leer los datos y sus efectos cruzados. El cambio de organización recrea el árbol de proveedores. Los mocks quedan reservados al modo fixtures.
4. api/client.ts usa cookies de sesión y solicita CSRF antes de escribir. No guardes contraseñas ni tokens en el almacenamiento web. Spring comprueba los permisos, el aislamiento de cada organización y las transiciones de estado.

La agenda presenta horas locales y agrupa el día comercial en UTC. El vencimiento real de presupuestos lo procesa Spring cada hora. Marcar un presupuesto como enviado no envía un correo.
