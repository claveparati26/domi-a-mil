# Domi a mil

- `index.html`: el juego completo. Es el mismo archivo para Claude y para la web.
- `web/fuente/`: cuenta de Google, progreso y salas por código (Firebase).
- `web/database.rules.json`: reglas de seguridad de la base de datos.
- `web/config.json`: configuración de Firebase y datos del responsable.

## Conectar Firebase
1. Crea el proyecto en console.firebase.google.com.
2. Authentication: activa Google. En Settings, Authorized domains, agrega el dominio donde quede el juego.
3. Realtime Database: créala en modo bloqueado y pega en Rules el contenido de `web/database.rules.json`.
4. Registra una app web y copia su configuración en `web/config.json`, en `firebase`. Debe traer `databaseURL`.
5. Llena `responsable` y `correo` en `web/config.json`: salen en la política de privacidad.

## Comandos (dentro de `web/`)
- `npm ci`: instala.
- `npm run construir`: arma `web/publico/`.
- `npm run probar`: prueba reglas, progreso y una carrera de dos jugadores. Necesita Java 21 y Playwright con Chromium.
- `npm run subir`: publica en Firebase Hosting (alternativa a GitHub Pages).

## Pendiente
Los puntajes y premios los calcula cada aparato. Para que valgan en una tabla de récords hay que validarlos en un servidor (etapa 2).
