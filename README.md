# The App Effect

App de certificados de IEEE CS ESPOCH. Subes un Excel, CSV o JSON con los nombres, eliges o subes un diseÃ±o, colocas el nombre con el ratÃ³n y descargas un ZIP con un PDF o PNG por participante.

Todo ocurre en el navegador: los datos no se envÃ­an a ningÃºn servidor.

**App publicada:** https://nickmoonside.github.io/the-app-effect/

## Uso rÃ¡pido

1. **DiseÃ±o:** elige uno incluido o pulsa **Subir mi diseÃ±o** (PNG/JPG/WEBP sin el nombre).
2. **Participantes:** sube el archivo y elige la columna del nombre.
3. **PosiciÃ³n:** arrastra la caja roja; ajusta fuente, tamaÃ±o y color. Revisa varios nombres con â€¹ â€º.
4. **Generar:** marca PDF y/o PNG y descarga `certificados.zip`.

Ejemplo de entrada: [`datos/ejemplo.csv`](datos/ejemplo.csv).

## Desarrollo

```powershell
npm.cmd install
npm.cmd run dev
```

## DocumentaciÃ³n

| Documento | Contenido |
|---|---|
| [Arquitectura](docs/01-arquitectura.md) | Componentes, stack y decisiones |
| [CÃ³mo funciona](docs/02-como-funciona.md) | Flujo de usuario, generaciÃ³n del lote y formatos de entrada |
| [DiseÃ±os](docs/03-disenos.md) | Subir un diseÃ±o o aÃ±adir uno fijo con `plantilla.json` |
| [Despliegue](docs/04-despliegue.md) | Comparativa de plataformas y publicaciÃ³n en GitHub Pages |

## Stack

Vue 3 Â· TypeScript Â· Vite Â· Tailwind CSS Â· read-excel-file Â· PapaParse Â· pdf-lib Â· JSZip Â· GitHub Pages
