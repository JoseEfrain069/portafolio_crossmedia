# Cuaderno de Efraín Justiniano · Portafolio

Portafolio web en forma de cuaderno anillado, con mockups 3D interactivos (taza, polera, gorra, llavero, posavasos, mousepad, credencial, letrero y manual de identidad).

## Publicarlo en GitHub Pages

1. Entra a GitHub y crea un repositorio nuevo **público** llamado `portafolio` (botón **New**).
2. En el repositorio, haz clic en **Add file → Upload files**.
3. Arrastra **todo el contenido** de esta carpeta (no la carpeta en sí): `index.html`, `css`, `js`, `assets`, el PDF, `.nojekyll` y este `README.md`.
   - `.nojekyll` es un archivo oculto. Si tu computadora no lo muestra, no pasa nada; la web funciona igual.
4. Pulsa **Commit changes**.
5. Ve a **Settings → Pages**. En **Build and deployment**, elige **Deploy from a branch**, la rama **main** y la carpeta **/ (root)**, y luego **Save**.
6. Espera uno o dos minutos. Tu web quedará en:
   `https://TU-USUARIO.github.io/portafolio/`

## Que el enlace muestre la tapa al compartirlo (opcional)

Abre `index.html`, busca `TU-USUARIO` y cámbialo por tu usuario de GitHub. Así, en WhatsApp, Facebook o LinkedIn el enlace se ve con la tapa del cuaderno.

## Dónde editar tus datos

Todo está en `index.html`; búscalo con Ctrl+F:

| Qué | Busca |
|---|---|
| Tu bio | `Estudiante a punto de titularme` |
| Herramientas | `class="tools"` |
| Correo y WhatsApp | `mailto:` y `wa.me` |
| Programas del manual | `postit">Illustrator` |

## Cómo se usa

- Para pasar las hojas usa las flechas ← → (en pantalla o en el teclado), las pestañas de colores o el índice. En el celular, desliza el dedo.
- Arrastra los modelos 3D para girarlos y usa la rueda del mouse (o dos dedos) para acercar.
- En el manual de Sajama, los botones ◂ ▸ abren el cuaderno y pasan sus páginas.
- La última hoja tiene un botón para descargar el PDF.

Los modelos 3D usan three.js, que se carga desde cdn.jsdelivr.net, así que la web necesita internet.
