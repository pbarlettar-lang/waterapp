# Water App en las tiendas

## Android (Google Play) · `tiendas/android/`
Trusted Web Activity generada con Bubblewrap 1.28 (targetSdk 36) desde `twa-manifest.json`.
Abre `https://www.waterpro.com.co/app/` a pantalla completa. Paquete `co.com.waterpro.app`.

- Armar: GitHub → Actions → **Android · paquete para Google Play** → Run workflow. Deja el `.aab` y el `.apk` en *Artifacts*.
- Firma: secretos del repo `ANDROID_KEYSTORE_BASE64` y `ANDROID_KEYSTORE_PASSWORD` (alias `waterapp`). La llave **no** está en el repo; la guarda Paolo.
- Verificación del dominio: `/.well-known/assetlinks.json`. Lleva la huella de la llave de carga; al activar Play App Signing hay que **agregar** la huella SHA-256 de la llave de firma de Google (Play Console → Configuración → Integridad de la app).
- Nueva versión: subir `appVersionCode` (y `appVersionName`) en `twa-manifest.json` y en `app/build.gradle`.
- Para regenerar el proyecto: `npx @bubblewrap/cli update` dentro de `tiendas/android/`.

## iPhone (App Store) · `tiendas/ios/`
Capacitor 8 (Swift Package Manager) que carga `https://www.waterpro.com.co/app/`; `www/` es solo la pantalla sin conexión.
En una Mac con Xcode:
```
cd tiendas/ios && npm install && npx cap sync ios && npx cap open ios
```
En Xcode: Signing & Capabilities → Team de ILTS S.A.S.; Product → Archive → Distribute App.
Solo iPhone (TARGETED_DEVICE_FAMILY = 1), idioma base español, versión 1.0.0 (1).
Cuenta de prueba del revisor: lista (PR 95).
Pendiente antes de enviar a Apple: notificaciones nativas, porque Web Push no funciona dentro de la app de iPhone. Apps Script no habla HTTP/2 con APNs, así que el camino es Firebase Cloud Messaging (@capacitor/push-notifications + llave APNs .p8 subida a Firebase).

## Páginas que exigen las tiendas
- Privacidad: `/privacidad/`
- Eliminar cuenta: `/eliminar-cuenta/` (y botón en Mi perfil, que deja la solicitud en el Buzón).
