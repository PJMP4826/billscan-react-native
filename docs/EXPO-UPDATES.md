# Cómo publicar actualizaciones OTA con Expo Updates

Guía operativa para publicar cambios de JavaScript, estilos e imágenes en las apps nativas de BillScan (Android/iOS) sin pasar por Google Play ni App Store usando **Expo Updates / EAS Update**.

> La versión web **no** usa Expo Updates: sigue desplegándose con Vercel + Workbox (`pnpm build-web`). Expo Updates solo aplica a builds nativos.

## 1. Cómo está implementado en este proyecto

| Pieza | Archivo | Función |
| --- | --- | --- |
| Configuración de updates | `app.json` | `updates.url`, `checkAutomatically: "NEVER"` y `runtimeVersion.policy: "fingerprint"` |
| Canales por perfil | `eas.json` | `development → development`, `preview → preview`, `production → production` |
| Comprobación de updates | `src/shared/hooks/useAppUpdate.ts` | Comprueba al abrir la app, al volver a foreground y cada 30 min mientras está activa |
| Hook no-op para web | `src/shared/hooks/useAppUpdate.web.ts` | Evita importar `expo-updates` en el bundle web |
| Banner nativo | `components/ExpoUpdatePrompt.tsx` | Muestra el aviso y ejecuta `Updates.reloadAsync()` al pulsar **Actualizar** |
| Banner no-op para web | `components/ExpoUpdatePrompt.web.tsx` | No renderiza nada en web |

Flujo:

1. La app comprueba si hay una update con `Updates.checkForUpdateAsync()`.
2. Si existe, la descarga con `Updates.fetchUpdateAsync()`.
3. Cuando termina la descarga aparece el banner: «Hay una nueva versión de BillScan disponible.».
4. El usuario pulsa **Actualizar** y la app recarga con `Updates.reloadAsync()`.
5. Si el usuario ignora el banner, la update descargada se aplica en el siguiente arranque en frío.

Detalles del hook:

- En development (`expo start`, Expo Go, development builds con `__DEV__`) y en web el hook no hace nada.
- En build de preview/producción (release) comprueba:
  - Al montar la app / abrir en frío.
  - Al volver a foreground desde background, con un throttle de 5 minutos.
  - Cada 30 minutos mientras la app está activa (`AppState === "active"`).
- No lanza comprobaciones simultáneas ni vuelve a comprobar si ya hay una update pendiente de aplicar.
- Los errores de red se ignoran en silencio; no se muestran toasts de error.
- `checkAutomatically` está en `"NEVER"` para que la comprobación la controle el hook, no el módulo nativo al arrancar.

## 2. Requisitos previos (una sola vez)

### Cuenta y EAS CLI

```sh
pnpm dlx eas-cli login
pnpm dlx eas-cli whoami
```

No hace falta instalar EAS CLI de forma global: el proyecto usa `pnpm dlx eas-cli` en sus scripts.

### Variables de entorno en EAS

Los perfiles `preview` y `production` necesitan las variables públicas de la app. `EXPO_PUBLIC_*` se incrustan en el bundle y son públicas por diseño; no pongas secretos reales en ellas.

Ejemplo para `preview` (repite con `--environment production` y los valores de producción):

```sh
pnpm dlx eas-cli env:set --environment preview --name EXPO_PUBLIC_API_URL --value "https://api-preview.example.com" --visibility plaintext

pnpm dlx eas-cli env:set --environment preview --name EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY --value "pk_test_..." --visibility plaintext

pnpm dlx eas-cli env:set --environment preview --name EXPO_PUBLIC_USE_MOCKS --value "false" --visibility plaintext
```

También puedes gestionarlas desde el panel de Expo del proyecto: **Project settings → Environment variables**.

Para que los builds usen el mismo entorno que las updates, cada perfil de `eas.json` debe declarar `environment` (añádelo si aún no está):

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "channel": "development",
      "environment": "development"
    },
    "preview": {
      "distribution": "internal",
      "channel": "preview",
      "environment": "preview",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "autoIncrement": true,
      "channel": "production",
      "environment": "production",
      "android": {
        "buildType": "app-bundle"
      }
    }
  }
}
```

### Crear el primer build nativo con `expo-updates`

`expo-updates` es un módulo nativo: **un build creado antes de instalarlo no puede recibir updates OTA**. Hay que crear un build nuevo y distribuirlo.

```sh
# Build de preview (APK de distribución interna)
pnpm build-android-preview

# Build de producción (AAB para Play Store)
pnpm build-android
```

Referencia directa con EAS CLI:

```sh
pnpm dlx eas-cli build --platform android --profile preview
pnpm dlx eas-cli build --platform android --profile production

# iOS, si aplica y tienes credenciales configuradas
pnpm dlx eas-cli build --platform ios --profile preview
pnpm dlx eas-cli build --platform ios --profile production
```

Cada build queda ligado a su canal (`preview` o `production`) y a su `runtimeVersion` calculado por fingerprint.

## 3. Publicar una actualización (flujo diario)

### Paso 1: revisar y preparar el cambio

- Confirma que el cambio es solo JavaScript, estilos, textos o imágenes/assets.
- Revisa el estado de git; `eas update` empaqueta el contenido actual del proyecto.
- Verifica tipos si tocaste código:

```sh
pnpm typecheck
```

### Paso 2: publicar en preview y probar

```sh
pnpm update-preview --message "Corregir validación del formulario fiscal"
```

Equivale a ejecutar:

```sh
pnpm dlx eas-cli update --channel preview --environment preview --message "Corregir validación del formulario fiscal"
```

Prueba el cambio en el APK de preview instalado en un dispositivo real.

### Paso 3: publicar en producción

Cuando el cambio estuvo validado en preview:

```sh
pnpm update-production --message "Corregir validación del formulario fiscal"
```

Equivale a:

```sh
pnpm dlx eas-cli update --channel production --environment production --message "Corregir validación del formulario fiscal"
```

Notas importantes:

- `--environment` es obligatorio en SDK 55+ y define qué variables de entorno de EAS se usan al generar el bundle. Debe coincidir con el entorno del build (por ejemplo, no publiques una update de producción con el API URL de preview).
- `--message` describe el cambio y aparece en el panel de Expo.
- `eas update` publica para las plataformas que coincidan con el runtime version del proyecto; si necesitas una sola plataforma, puedes añadir `--platform android` o `--platform ios`.
- La update se sirve al instante a los clientes que coincidan en **canal + runtime version + plataforma**.

## 4. Probar la update en el dispositivo

1. Instala un build de preview (`pnpm build-android-preview`).
2. Abre la app y deja que complete el arranque.
3. Publica una update con `pnpm update-preview --message "Prueba OTA"`.
4. Para forzar la comprobación:
   - Cierra y vuelve a abrir la app, o
   - Manda la app a background durante más de 5 minutos y vuelve a abrirla, o
   - Espera al intervalo de 30 minutos con la app activa.
5. Cuando la descarga termine, debe aparecer el banner superior con el botón **Actualizar**.
6. Pulsa **Actualizar**: se muestra la pantalla de recarga con el color de marca y la app carga la nueva versión.
7. Si ignoras el banner y cierras la app, la update se aplica en el siguiente arranque en frío.

Qué **no** sirve para probar el banner:

- `pnpm dev` / `expo start` en development: el hook está desactivado por `__DEV__`.
- Expo Go: no tiene el módulo nativo configurado para updates.
- Development builds (`expo-dev-client`): el hook también se desactiva por `__DEV__`; puedes cargar una update desde la pestaña **Extensions** del dev client, pero el banner automático no aparecerá.

Para verificar cómo quedó la publicación:

```sh
pnpm dlx eas-cli update:list
```

O revisa **Updates** en el panel de Expo del proyecto.

## 5. Referencia de configuración

`app.json`:

```json
{
  "expo": {
    "runtimeVersion": {
      "policy": "fingerprint"
    },
    "updates": {
      "url": "https://u.expo.dev/d1681a7a-3444-45ed-92e2-3cbcef5259ea",
      "checkAutomatically": "NEVER"
    }
  }
}
```

- `runtimeVersion.policy: "fingerprint"` calcula automáticamente la versión de runtime a partir del proyecto y del código nativo. Si cambia el fingerprint (por ejemplo, añades una dependencia nativa o cambias configuración nativa), el build anterior deja de recibir esas updates y necesitas generar un build nuevo. No edites `runtimeVersion` a mano.
- La documentación oficial de Expo recomienda `"appVersion"` para la mayoría de proyectos; este proyecto usa `"fingerprint"` para no depender de bumpear manualmente `version`. Si alguna vez ejecutas `eas update:configure`, revisa que no sobrescriba esta política.
- `updates.url` contiene el `projectId` público de EAS. No es un secreto: puede estar en un repositorio público. Publicar updates requiere autenticación en tu cuenta de Expo.
- `checkAutomatically: "NEVER"` desactiva la comprobación automática nativa al arrancar; la lógica está en `useAppUpdate`.

Perfiles de `eas.json`:

| Perfil | Canal | Uso |
| --- | --- | --- |
| `development` | `development` | Development builds con `expo-dev-client` |
| `preview` | `preview` | APK interno para QA |
| `production` | `production` | Build de tienda |

## 6. Qué se puede actualizar por OTA y qué no

| Cambio | ¿OTA? |
| --- | --- |
| JavaScript, TypeScript, componentes | Sí |
| Estilos, Tailwind/NativeWind, textos | Sí |
| Imágenes y assets empaquetados | Sí |
| Correcciones de lógica de negocio | Sí |
| Código nativo, módulos nativos nuevos | No: requiere build nuevo |
| Cambios de permisos (cámara, notificaciones, etc.) | No: requiere build nuevo |
| Versión de Expo SDK o React Native | No: requiere build nuevo |
| Cambios de `app.json` que afectan al binario nativo | No: requiere build nuevo |

Las updates también deben cumplir las políticas de contenido y funcionamiento de App Store y Play Store.

## 7. Revertir una update

Puedes revertir de dos formas:

- Volver a una update publicada anteriormente.
- Volver a la versión embebida en el binario.

Desde EAS CLI:

```sh
pnpm dlx eas-cli update:rollback
```

El comando es interactivo: te guía para elegir el tipo de rollback y el destino. También puedes hacerlo desde el panel de Expo del proyecto.

Después de un rollback, la siguiente update que publiques se aplicará nuevamente a todos los clientes compatibles.

## 8. Solución de problemas

| Síntoma | Causa probable | Qué revisar |
| --- | --- | --- |
| La app no muestra el banner | Build antiguo sin `expo-updates`, build de development o Expo Go | Usa un build release de `preview`/`production` posterior a la instalación de `expo-updates` |
| No llega la update a un dispositivo | Canal distinto | El canal del build debe coincidir con `--channel` (`preview`/`production`) |
| La update no aplica | `runtimeVersion` incompatible | Comprueba que la update y el build tienen el mismo fingerprint; si cambiaste código nativo, genera un build nuevo |
| Error de configuración de updates | `updates.url` o `runtimeVersion` inválidos | Ejecuta `pnpm expo config --json` y confirma `updates.url`, `runtimeVersion` y `checkAutomatically` |
| Errores de red al comprobar | Sin conexión o timeout | El hook falla en silencio; reintenta al volver a foreground o en el siguiente intervalo |
| No aparece el banner en development | `__DEV__` desactiva el hook | Prueba en un build de preview/producción |
| Falló la publicación | Sin sesión de Expo o variables de entorno faltantes | Ejecuta `pnpm dlx eas-cli whoami` y revisa las variables del environment usado |
| La update web no aparece | Web no usa Expo Updates | Despliega con `pnpm build-web` (Vercel + Workbox) |
| Tras publicar, la app no recarga sola | Es el comportamiento esperado | Pulsa **Actualizar** en el banner o cierra y vuelve a abrir la app |

Logs útiles en el dispositivo (solo build release): puedes inspeccionar `Updates.isEnabled`, `Updates.channel`, `Updates.runtimeVersion` y `Updates.updateId` desde `expo-updates` en una pantalla de diagnóstico temporal.

## 9. Seguridad si el repositorio será público

- `updates.url` y `extra.eas.projectId` son identificadores públicos; no dan permiso para publicar updates. Publicar requiere iniciar sesión en la cuenta de Expo o usar un token de acceso de EAS.
- Nunca subas `.env.local`, tokens de Expo (`EXPO_TOKEN`), secretos de API ni credenciales de tiendas al repositorio.
- Activa 2FA en la cuenta de Expo y limita quién tiene acceso al proyecto.
- Opcionalmente, activa code signing de Expo Updates si necesitas verificar la integridad de las updates publicadas.

## 10. Referencias oficiales

- [Expo Updates SDK](https://docs.expo.dev/versions/latest/sdk/updates/)
- [Introducción a EAS Update](https://docs.expo.dev/eas-update/introduction/)
- [Get started con EAS Update](https://docs.expo.dev/eas-update/getting-started/)
- [Deploy updates](https://docs.expo.dev/eas-update/deployment/)
- [Rollbacks](https://docs.expo.dev/eas-update/rollbacks/)
- [Environment variables en Expo Services](https://docs.expo.dev/eas/environment-variables/)
