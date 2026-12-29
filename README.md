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

## App de Android (`app/`)
- Lleva el mismo `index.html`, sin cuentas ni carreras, y funciona sin internet.
- Cada cambio la compila en GitHub Actions, la prueba en un celular virtual y deja el instalador en Releases, versión `prueba`.
- `app/tienda/`: textos e imágenes para Google Play.
- `co.domiamil.juego` es el identificador de la app: no se puede cambiar después de publicarla en la tienda.
- `prueba.keystore` es una llave de prueba y puede ser pública. La llave de la tienda **nunca** se sube aquí.
- `app/anuncios.json`: códigos de AdMob. Solo se usan con `TIENDA=1`; la app de prueba lleva los de Google.
- **Versión para las tiendas**: una etiqueta `tienda-N` compila el APK (Samsung) y el AAB (Google Play) sin firma, en un borrador de Releases. Se firman aparte: la llave no va en GitHub.
