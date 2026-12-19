# SaaS Micropymes · seguimiento del MVP

Base auditada: `77762e6`, rama de trabajo `dev/mvp-comercial`. Revisión estática del árbol, rutas, contratos, servicios, migraciones y cobertura existente. La existencia de una ruta no acredita su funcionamiento de extremo a extremo.

## Auditoría inicial

- **Infraestructura.** Java 21, Spring Boot 4.1.1, Maven Wrapper (en Linux usar `sh mvnw`), PostgreSQL 17 por Compose. Flyway V1 crea el esquema con claves compuestas por organización para clientes, oportunidades, asignaciones y actividades. V2 añade índices y limita a un presupuesto aceptado por oportunidad. JPA valida el esquema. Perfil local para desarrollo. Las pruebas de integración usan Testcontainers. No hay CI ni despliegue de la aplicación en Compose.
- **Acceso.** SecurityConfig y AuthController implementan sesión, regeneración del identificador, CSRF para SPA, registro, login, me y logout. CORS permite localhost en 5173 con credenciales. En React las rutas son públicas, login y registro son marcadores, la identidad visual es estática y no existe cliente HTTP. No usar credenciales ni datos de clientes reales en la demo.
- **Organización.** OrganizationAccessService exige pertenencia. Los miembros pueden consultar, OWNER administra datos y miembros, se añade por correo de usuario existente y se protege al último OWNER. OrganizationPage es un marcador. Al integrar, derivar organizaciones de la sesión y limpiar datos al cambiar de organización o cerrar sesión.
- **Clientes.** Alta, lista, ficha, edición, archivo y restauración en ambos lados por separado. CustomerService impide archivar con oportunidades activas. CustomersProvider simula contadores que CustomerResponse no devuelve. Usar archivedAt y paginación del servidor. Los contadores simulados pueden diferir de las filas visibles.
- **Oportunidades.** Alta, consulta, edición y cambio de etapa en React con estado volátil. Faltan archivo y restauración en la interfaz. OpportunityResponse incluye moneda, motivo de pérdida y fechas, sin puntuación. Integrar prioridades por separado. OpportunityService impide editar cerradas y pasar entre cierres, permite reabrir salvo ganada con presupuesto aceptado y cancela pendientes al cerrar o archivar. El proveedor inicial permite editar cerradas y cambiar entre cierres.
- **Seguimientos.** FollowUpController admite creación por oportunidad, consulta paginada con filtros, detalle, PATCH, completar y cancelar. Solo pendientes, oportunidad abierta y sin archivar para crear, editar o completar. Cancelar requiere pendiente. Asignación opcional a miembro activo, unassign es excluyente. Completar crea actividad. En React solo existe el título.
- **Presupuestos.** QuoteService edita y envía borradores. El envío puede pasar NEW o CONTACTED a PROPOSAL_SENT. Aceptar un enviado vigente gana la oportunidad y cancela pendientes. Hay rechazo y caducidad programada. Sin interfaz.
- **Actividades.** Historial por oportunidad. ActivityService admite manualmente NOTE, CALL, EMAIL, MEETING y OTHER en abiertas sin archivar. Los eventos automáticos los crea el servidor. Sin interfaz.
- **Dashboard.** DashboardService distingue vencidos de hoy (desde ahora hasta medianoche UTC excluida). PriorityRules pondera inactividad, contactos, estado y presupuestos con umbrales 20, 45 y 70. React usa listas e indicadores fijos sin vínculo con los proveedores.
- **Interfaz y pruebas.** React 19, Vite 8, TS 6, Router 7, contextos por feature, temas y componentes reutilizables. Hay estilos adaptativos parciales. Falta comprobar navegación móvil y teclado. El README del frontend es genérico. Hay pruebas Java de dominio, servicios, prioridades, autenticación y persistencia. Sin pruebas de frontend al inicio ni cobertura HTTP completa del ciclo comercial.

## Hitos y criterios de aceptación

1. **Agenda local.** Crear y reprogramar desde agenda o ficha, filtrar por fechas y estado, completar, cancelar y cancelar pendientes al cerrar. Probar límites UTC, transición inválida y navegación entre pantallas.
2. **Dashboard local.** Sustituir cifras fijas por datos compartidos, comprobar enlaces y cambios de recuentos al completar o cerrar. No simular el algoritmo de prioridad.
3. **Presupuestos y actividades.** Mostrar historial y formularios en ficha. Probar envío, aceptación única, rechazo, expiración, bloqueo de reapertura y tipos manuales. Validar efectos cruzados con seguimiento y estado.
4. **Identidad y organización.** Formularios, rutas protegidas, selector, miembros y permisos. Probar sesión, CSRF, 401/403, último OWNER y aislamiento con dos organizaciones.
5. **Integración progresiva.** Conectar los proveedores y pantallas a /api/v1 con DTO y paginación reales. Retirar mocks por módulo. Verificar persistencia tras recarga, archivo, restauración, asignación, prioridades y errores sin cambios parciales.
6. **Preparación de entrega.** Probar móvil, temas, foco, errores y estados vacíos, ejecutar recorrido completo y build limpio. Documentar HTTPS, cookies seguras, CORS, variables, migraciones, respaldo y recuperación antes de solicitar autorización de despliegue.

En cada hito ejecutar build y lint del frontend, pruebas automatizadas aplicables y comprobar el flujo afectado. Repetir Maven con Docker para cambios de servidor o integración.

## Registro

- Base: PostgreSQL acepta conexiones, instalación con npm ci, build y lint correctos. Vite entrega el router. La máquina traía JRE sin javac. Validación con JDK completo en curso.
- Entorno validado con JDK 21 de Temurin, Maven Wrapper y PostgreSQL 17. Dos ejecuciones de 63 pruebas Java correctas, sin omisiones. Spring local devuelve salud UP, CSRF y 401 sin sesión. Configuración de instalación y arranque guardada en borrador.
- Hito 1 implementado en memoria. Agenda global y por ficha comparten un reductor desde OpportunitiesProvider para cancelar pendientes solo después de un cierre válido. Las horas se introducen localmente y se clasifican con el límite UTC del servidor. Se bloquean edición de oportunidades cerradas y cambios directos entre cierres. Sin asignaciones hasta disponer de miembros reales. La recarga reinicia la demo.
- Verificación H1: desde frontend con Node 24, npm test (4/4), npm run build y npm run lint correctos. Chromium comprobó alta, edición, completar, cancelar, navegar a ficha, cerrar, reabrir sin recuperar pendientes y ancho de 375 px. El evento de actividad al completar corresponde al hito 3.
- Hito 2 implementado. Dashboard deriva indicadores y contactos de la agenda. Muestra hasta cinco oportunidades abiertas con puntuación disponible, aún simulada. Build, lint y 4 pruebas correctas. Chromium verificó el enlace desde el Dashboard a la ficha y el cambio de pendientes y de hoy de 1 a 0 al completar.
