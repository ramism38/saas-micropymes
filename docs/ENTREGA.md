# Preparación de una entrega

Esta guía sirve para preparar y revisar una versión. No se ha desplegado ningún entorno público.

## Generar los artefactos

Usar JDK 21, Docker para Testcontainers y Node 24. Desde la raíz de la revisión elegida ejecutar cada paso y detenerse ante cualquier fallo.

```sh
(cd backend && sh mvnw -B -ntp package)
(cd frontend && npm ci && npm run lint && npm test && npm run build)
```

Conservar el JAR ejecutable de backend/target (excluir el archivo .original) y frontend/dist de la misma revisión. Probar primero el JAR con el perfil local y PostgreSQL 17 de desarrollo. Ejecutar las dos [suites de navegador](../frontend/README.md) con Chromium. Comprobar que /actuator/health indica UP y /api/v1/auth/me responde 401 sin sesión.

## Antes de autorizar una publicación

- Servir la web bajo HTTPS. Usar un único origen. Servir dist con fallback a index.html para rutas del navegador. Reenviar /api/ a Spring sin aplicar el fallback a errores HTTP. Conservar Host y el protocolo original mediante un proxy de confianza que reemplace encabezados reenviados por el cliente. Validar CORS y CSRF desde el dominio definitivo. Vite Preview es solo para comprobaciones locales.
- Configurar SPRING_DATASOURCE_URL, SPRING_DATASOURCE_USERNAME y SPRING_DATASOURCE_PASSWORD mediante el gestor del entorno de destino. Reservar application-local.yml y las credenciales de Compose al desarrollo. Limitar el acceso de red a PostgreSQL y verificar TLS y privilegios de migración.
- Activar SERVER_SERVLET_SESSION_COOKIE_SECURE=true, comprobar HttpOnly para JSESSIONID y SameSite. La SPA necesita leer XSRF-TOKEN. Comprobar encabezados reenviados y cookies detrás del proxy real. Restringir Actuator y deshabilitar documentación pública con SPRINGDOC_API_DOCS_ENABLED=false y SPRINGDOC_SWAGGER_UI_ENABLED=false si no se necesita.
- Empezar con una instancia de Spring. Las sesiones están en memoria y el proceso de caducidad se ejecuta en cada instancia. Antes de escalar, diseñar una estrategia de sesiones compartidas y coordinación del scheduler.
- Respaldar la base, ensayar la restauración en una base aislada y probar Flyway con una copia representativa. Revisar la compatibilidad de las migraciones con la versión anterior. Registrar la revisión, el respaldo y la duración de la restauración.
- Validar en preproducción los dos roles, aislamiento, rechazo de peticiones sin CSRF, flujo de venta y cierre de sesión. Revisar métricas, errores, tratamiento de datos personales, límites de acceso, disponibilidad y rendimiento con carteras grandes.

## Recuperación

Conservar la versión previa de web y API. Si el esquema es compatible, volver a ambos artefactos como unidad y repetir las comprobaciones de salud y acceso. Si es incompatible, detener escrituras y evaluar la restauración en una base separada con el responsable de datos antes de cambiar el tráfico. No borrar volúmenes ni modificar el historial de Flyway para forzar el arranque.
