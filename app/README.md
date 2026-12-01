# Fichitas — app para iPhone, iPad y Android

Juego de armar con fichas tipo bloques para niños pequeños.
**Phaser** dibuja los mundos de juego, **React + Tailwind** hacen la interfaz, y **Capacitor** lo empaqueta como app nativa.

## Qué hay

| Parte | Hecho con | Archivos |
|---|---|---|
| Armado guiado (niveles 1–7, Rescate, modelos de papá, sobres, puntos, monedas) | Phaser + React | `game/scenes/BuildScene.ts`, `game/guided.ts`, `screens/Game.tsx` |
| Modo libre y modo papá (imán, flechas, deshacer, mezclador) | Phaser + React | `game/scenes/FreeScene.ts`, `game/editor.ts`, `screens/Editor.tsx` |
| Mundo (ladrillos vistos de lado, el títere camina) | Phaser | `game/scenes/WorldScene.ts`, `game/world.ts` |
| Personajes (títere articulado) | React + SVG | `screens/Characters.tsx`, `game/characterArt.ts` |
| Trazos (lápiz con presión del Apple Pencil) | Canvas | `screens/Trace.tsx` |
| Inicio, menú de modelos, bienvenida y panel de papás | React | `screens/` |

Todo en `src/`:

- `data/` fichas, colores, modelos (portados del juego web) y niveles
- `store/save.ts` guardado: valida todo lo que lee (datos dañados se descartan), usa Capacitor Preferences en la app y localStorage en el navegador. Usa la misma clave que el juego web (`fichitas_v1`), así una copia de seguridad del juego web se puede recuperar en la app.
- `services/` sonido y música sintetizados, vibración nativa, voz en inglés (texto a voz nativo en la app), puerta de papás
- `game/art/pieceArt.ts` el único código que dibuja una ficha: lo usan Phaser (texturas) y React (bandeja, menú, victoria)
- `game/engine.ts` un solo juego Phaser en un lienzo transparente encima de la pantalla; React recibe los toques

## Puerta de papás (pensada para la categoría Niños de Apple y Familias de Google)

- Sin clave propia: hay que resolver una multiplicación. Con clave: se guarda solo su huella SHA-256 con sal.
- 5 errores seguidos bloquean 30 s; cada bloqueo nuevo dura el doble, hasta 15 min.
- "¿Olvidaste la clave?" permite quitarla resolviendo una cuenta más difícil.
- La bienvenida (solo la primera vez) pregunta edad, gustos y clave opcional; la edad abre los niveles que corresponden.
- Sin anuncios, sin compras, sin datos personales, sin internet.

## Trabajar

```
npm install
npm run dev          # navegador en http://localhost:5173
npm test             # pruebas de lógica (vitest)
npm run build        # revisa tipos y arma dist/
```

Pruebas de punta a punta (Playwright, con `npm run build` antes):

```
node e2e/smoke.mjs           # bienvenida → nivel 1 → armar y ganar
node e2e/free.mjs            # modo libre
node e2e/games.mjs           # Personajes, Trazos y Mundo
node e2e/playall.mjs ipad    # juega los 37 modelos completos (≈9 min)
```

## Empaquetar

**iPhone / iPad** (en una Mac con Xcode 16+):

```
npm run ios          # arma, copia a ios/ y abre Xcode
```

En Xcode: elegir el equipo en *Signing & Capabilities*, conectar el aparato y Run. Para la App Store: *Product → Archive*.
Ya están el manifiesto de privacidad (`ios/App/App/PrivacyInfo.xcprivacy`), la declaración de cifrado exento y los íconos.

**Android** (Android Studio):

```
npm run android      # arma, copia a android/ y abre Android Studio
```

Para la Play Store: *Build → Generate Signed App Bundle*.

**Íconos y pantalla de inicio:** se dibujan desde `assets/icon.svg`:

```
node assets/render.mjs && python3 assets/apply.py && npx cap sync
```

Al publicar una versión nueva: subir `version` en `package.json`, `MARKETING_VERSION`/`CURRENT_PROJECT_VERSION` en Xcode y `versionCode`/`versionName` en `android/app/build.gradle`.
