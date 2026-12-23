# Guía de Versionamiento y Publicación — BillScan (Android)

Este documento resume cómo funciona el versionamiento sincronizado entre **GitHub**, **Expo / EAS** y **Google Play Console** para `com.billscan`.

---

## 1. Arquitectura de versiones (fuente única de verdad)

| Dónde | Qué controla | Cómo se actualiza |
| :--- | :--- | :--- |
| **`package.json`** | `version` (`1.0.0`, `1.0.1`, …) | Mediante `pnpm release` (usa `pnpm version` internamente). |
| **`app.config.js`** | `expo.version` | Automático: lee `version` desde `package.json` sobre tu `app.json`. |
| **`eas.json`** | `versionCode` remoto y pistas de Play Store | `appVersionSource: "remote"` + `autoIncrement: true` en `build.production`, y `releaseStatus: "completed"` para enviar a revisión automáticamente. |
| **GitHub Actions** (`release.yml`) | Build y envío a Play Console | Se dispara automáticamente al subir un tag `v*`. |

> **Importante:** No confundas estos dos campos en `eas.json`:
>
> * `build.production.channel` → es para **EAS Update** (actualizaciones OTA).
> * `submit.<perfil>.android.track` → es el canal de **Google Play Console** (`alpha` para prueba cerrada, `production` para producción).

---

## 2. Cómo publicar en el día a día

Agrega este script en `package.json` (apuntando a `scripts/release.mjs`):

```json
"scripts": {
  "release": "node scripts/release.mjs"
}
```

Luego, para cualquier nueva versión solo ejecutas:

```bash
pnpm release
```

El script te guía paso a paso:

1. Verifica que **no tengas cambios sin commitear** en Git.
2. Te pregunta qué tipo de versión quieres lanzar:
   * **`prerelease` (`-beta.x`)** → genera un tag con guion (ej. `v1.0.0-beta.1`) → GitHub Actions lo manda al perfil **`closed`** (`alpha`, Prueba cerrada).
   * **`patch` / `minor` / `major`** → genera un tag limpio (ej. `v1.0.1`) → GitHub Actions lo manda al perfil **`production`** (Producción).
3. Pide confirmación antes de tocar nada.
4. Actualiza `package.json`, crea el commit, genera el tag `v*` y ejecuta `git push --follow-tags`.

Como en `eas.json` tienes `"releaseStatus": "completed"`, **no tienes que entrar a Play Console a dar clic en "Enviar a revisión"**: EAS crea y envía el release automáticamente.

*(Solo si en algún momento Google Play marca una advertencia de política o declaración pendiente en la consola, tendrás que entrar una vez a resolverla).*

### Opción alternativa sin script interactivo

Si prefieres atajos directos en `package.json`:

```json
"scripts": {
  "release:beta": "pnpm version prerelease --preid=beta && git push --follow-tags",
  "release:patch": "pnpm version patch && git push --follow-tags",
  "release:minor": "pnpm version minor && git push --follow-tags",
  "release:major": "pnpm version major && git push --follow-tags"
}
```

---

## 3. Configuración inicial (solo se hace una vez)

* \[x\] **`app.json`:** sin campo `"version"` fijo.
* \[x\] **`app.config.js`:** leyendo `pkg.version` desde `package.json`.
* \[x\] **`eas.json`:** con `submit.closed` (`alpha`, `completed`) y `submit.production` (`production`, `completed`).
* \[x\] **Google Cloud:** *Google Play Android Developer API* habilitada, *Service Account* creada y clave `.json` descargada (no subirla a Git).
* \[x\] **Google Play Console:** correo `...iam.gserviceaccount.com` invitado en *Usuarios y permisos* con permisos de lectura, borradores y publicación en canales de prueba/producción.
* \[x\] **Script de release:** guardado en `scripts/release.mjs` y registrado como `"release": "node scripts/release.mjs"` en `package.json`.
* \[ \] **`expo.dev`:** subir el `.json` en *Credentials → Android → `com.billscan` → Service credentials → Google service account key for Expo Submit*.
* \[ \] **GitHub Secrets:** agregar **`EXPO_TOKEN`** (generado en *expo.dev → Account Settings → Access Tokens*).
* \[ \] **Sincronizar `versionCode` en EAS:**

  ```bash
  pnpm dlx eas-cli build:version:set
  ```

  Elegir **Android → production → `13`** (para que el próximo build salga como **`14`**).

---

## 4. Recordatorios clave de Play Console

* **`versionCode` es global y nunca se reinicia:** Crear otro canal de prueba cerrada (ej. `beta`) no reinicia el contador. El siguiente `.aab` siempre debe tener un `versionCode` mayor al más alto ya subido (`13` → `14` → `15`…).
* **Regla de cuentas personales (12 testers / 14 días):**
  * Los 12+ testers deben entrar por el enlace oficial de la prueba cerrada (*opt-in*), instalar la app desde Play Store en teléfonos reales y mantenerla **14 días consecutivos**.
  * Conviene sumar 14–16 personas como colchón (si baja de 12, se interrumpe la racha).
  * Usar un **Grupo de Google** te evita agregar correos manualmente en Play Console.
* **Pistas oficiales en `eas.json` (`track`):**
  * `internal` → *Prueba interna* (rápida, sin revisión, no cuenta para los 12 testers).
  * `alpha` → *Prueba cerrada (Alpha)* (la que desbloquea Producción).
  * `beta` → *Prueba abierta* (se desbloquea después de pasar a Producción).
  * `production` → *Producción* (público general).