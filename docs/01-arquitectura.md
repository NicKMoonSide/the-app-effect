# Arquitectura

The App Effect es una **aplicación web estática** (SPA). No tiene backend: la lectura del Excel, el dibujo de cada certificado y la creación del ZIP ocurren en el navegador del usuario. Los datos de los participantes nunca salen del equipo.

## Vista general

```mermaid
flowchart LR
    subgraph Navegador["Navegador del usuario"]
        UI["App.vue<br/>(interfaz)"]
        PE["PreviewEditor.vue<br/>(vista previa + arrastre)"]
        subgraph lib["src/lib"]
            PA["parse.ts<br/>Excel / CSV / JSON"]
            TE["templates.ts<br/>diseños"]
            RE["render.ts<br/>dibujo en canvas"]
            EX["export.ts<br/>PDF / PNG / ZIP"]
        end
    end
    T[("/templates<br/>diseños incluidos")] -->|import.meta.glob| TE
    U1["Archivo de participantes<br/>.xlsx .csv .json"] --> PA
    U2["Diseño subido<br/>.png .jpg .webp"] --> TE
    UI --> PA & TE & EX
    UI --> PE --> RE
    EX --> RE
    EX --> Z["certificados.zip"]
```

## Capas y responsabilidades

| Archivo | Responsabilidad |
|---|---|
| `src/App.vue` | Estado de la app y los 4 pasos de la interfaz (diseño, participantes, posición, generar). |
| `src/components/PreviewEditor.vue` | Dibuja la vista previa y deja mover/redimensionar la caja del nombre con el ratón. |
| `src/lib/parse.ts` | Lee `.xlsx` (read-excel-file), `.csv` (PapaParse) y `.json`; detecta la columna del nombre; normaliza mayúsculas. |
| `src/lib/templates.ts` | Carga los diseños de `/templates` en tiempo de compilación y crea diseños a partir de imágenes subidas. Valida `plantilla.json`. |
| `src/lib/render.ts` | Dibuja fondo + nombre en un `<canvas>` a resolución completa. Reduce la letra si el nombre no cabe. |
| `src/lib/export.ts` | Convierte cada canvas a PNG y PDF (pdf-lib) y los empaqueta en un ZIP (JSZip). |
| `src/lib/fonts.ts` | Lista de fuentes disponibles. Las de Google Fonts van empaquetadas con `@fontsource`. |

## Stack

| Capa | Tecnología |
|---|---|
| UI | Vue 3 + TypeScript |
| Build | Vite |
| Estilos | Tailwind CSS 4 con la paleta como tokens (`lava`, `brick`, `space`, `papaya`, `steel`) |
| Lectura de datos | read-excel-file, PapaParse |
| Salida | Canvas 2D, pdf-lib, JSZip |
| Fuentes | @fontsource (Cormorant Garamond, Great Vibes, Montserrat) |
| Despliegue | GitHub Pages (rama `gh-pages`, script `scripts/deploy.ps1`) |

## Decisiones

| Decisión | Motivo |
|---|---|
| Sin backend | Nada que mantener ni pagar; los datos personales no se suben a ningún servidor. |
| Posiciones en fracciones (0–1) | La misma configuración sirve aunque el diseño se reemplace por una versión de mayor resolución. |
| Excel/CSV como entrada principal | La directiva los edita sin saber programar. JSON queda para la configuración del diseño. |
| `read-excel-file` en vez de `xlsx` (SheetJS) | La versión de SheetJS publicada en npm está desactualizada y tiene vulnerabilidades conocidas. |
| Fuentes empaquetadas | El resultado no depende de las fuentes instaladas en cada equipo. |
