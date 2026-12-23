# The App Effect

Generador masivo de certificados para IEEE CS ESPOCH. Subes un Excel, CSV o JSON con los nombres, eliges o subes un diseño, colocas el nombre con el ratón y descargas un ZIP con un PDF o PNG por participante.

Todo ocurre en el navegador: los datos no se envían a ningún servidor.

**App publicada:** https://nickmoonside.github.io/the-app-effect/

## Uso rápido

1. **Diseño:** elige uno incluido o pulsa **Subir mi diseño** (PNG/JPG/WEBP sin el nombre).
2. **Participantes:** sube el archivo y elige la columna del nombre.
3. **Posición:** arrastra la caja roja; ajusta fuente, tamaño y color. Revisa varios nombres con ‹ ›.
4. **Generar:** marca PDF y/o PNG y descarga `certificados.zip`.

Ejemplo de entrada: [`datos/ejemplo.csv`](datos/ejemplo.csv).

## Desarrollo

```powershell
npm.cmd install
npm.cmd run dev
```

## Documentación

| Documento | Contenido |
|---|---|
| [Arquitectura](docs/01-arquitectura.md) | Componentes, stack y decisiones |
| [Cómo funciona](docs/02-como-funciona.md) | Flujo de usuario, generación del lote y formatos de entrada |
| [Diseños](docs/03-disenos.md) | Subir un diseño o añadir uno fijo con `plantilla.json` |
| [Despliegue](docs/04-despliegue.md) | Comparativa de plataformas y publicación en GitHub Pages |

## Stack

Vue 3 · TypeScript · Vite · Tailwind CSS · read-excel-file · PapaParse · pdf-lib · JSZip · GitHub Pages
