# CryptoSegura

Aplicación móvil (React Native + Expo) para **cifrar y descifrar información sensible**.
Proyecto final de Seguridad Informática.

## Funciones

| Pantalla | Qué hace |
|---|---|
| **Cifrar** | Cifra un texto con una contraseña. Mide la fortaleza de la contraseña y muestra el SHA-256 del original. Permite copiar, compartir y guardar en el historial. |
| **Descifrar** | Detecta el formato del texto, descifra y comprueba la integridad (etiqueta GCM y, si se da, el SHA-256 esperado). |
| **Historial** | Guarda solo textos cifrados. Permite hacer un respaldo, descifrar y borrar. |
| **Info** | Explica la triada CID, los detalles técnicos, las buenas prácticas y el cuidado del medio ambiente. |

## Seguridad implementada

- **Confidencialidad:** AES-256-GCM con un IV aleatorio de 96 bits en cada cifrado.
- **Integridad:** etiqueta de autenticación GCM de 128 bits. La cabecera del paquete va como AAD, así que alterarla también se detecta. Además se calcula un hash SHA-256 del original.
- **Derivación de claves:** PBKDF2-HMAC-SHA256 con 150 000 iteraciones y sal aleatoria de 128 bits.
- **Gestión de claves:** la clave AES nunca se guarda; se deriva de la contraseña en cada operación. La sal y el IV salen del generador aleatorio seguro del sistema (`expo-crypto`).
- **Protección en el móvil:** nunca se guarda el texto original ni la contraseña. El portapapeles se limpia a los 60 s y la memoria de la clave derivada se sobrescribe después de usarlas.
- **Disponibilidad:** funciona sin internet, permite respaldar el historial.

Formato del texto cifrado:

```
Con contraseña:     CS1.<iteraciones>.<sal>.<iv>.<cifrado+tag>     (Base64)
```

## Cómo ejecutarla

Requisitos: Node.js 20 o superior y la app **Expo Go** en el teléfono (Play Store / App Store).

```powershell
npm install
```

```powershell
npx expo start
```

Escanea el código QR con Expo Go. El teléfono y la PC deben estar en la misma red Wi-Fi.
Para verla en el navegador: `npm run web`.

Para generar un APK instalable:

```powershell
npx eas-cli build -p android --profile preview
```

(Pide una cuenta gratuita de Expo.)

## Pruebas

```powershell
npm test
```

Las 8 pruebas automáticas comprueban:

- cifrar y descifrar;
- el rechazo de una contraseña incorrecta;
- la detección de datos alterados;
- que el mismo texto dé resultados distintos cada vez;
- la compatibilidad con OpenSSL (Node `crypto`);
- SHA-256 y Base64.

## Estructura

```
App.js                  Navegación por pestañas
src/crypto.js           Núcleo criptográfico (AES-GCM, PBKDF2, SHA-256)
src/storage.js          AsyncStorage (historial cifrado)
src/ui.js               Componentes visuales
src/screens/            Pantallas: Cifrar, Descifrar, Historial, Info
tests/crypto.test.mjs   Pruebas
```

Librerías criptográficas: [`@noble/ciphers`](https://github.com/paulmillr/noble-ciphers) y [`@noble/hashes`](https://github.com/paulmillr/noble-hashes). Son auditadas, están escritas en JavaScript puro y no necesitan módulos nativos.
