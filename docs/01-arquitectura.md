# Arquitectura

The App Effect es una **aplicación web estática** (SPA). No tiene backend: la lectura del Excel, el dibujo de cada certificado y la creación del ZIP ocurren en el navegador del usuario. Los datos de los participantes nunca salen del equipo.

## Vista general
hi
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
| `src/components/SelloListo.vue` | Sello que se estampa sobre la vista previa al terminar un lote (motion-v). |
| `src/components/vendor/` | Componentes copiados de Vue Bits (tablero split-flap) e Inspira UI (confeti). Ver `THIRD_PARTY.md`. |

## Dirección de arte

Guiada por la skill `frontend-design` de Anthropic. La idea es una **imprenta**: la app es la mesa donde se preparan y estampan certificados.

```mermaid
flowchart TB
    H["Cabecera Molten Lava<br/>logo en Bowlby One"] --> B["Tablero split-flap<br/>muestra el nombre en vista previa"]
    B --> P["Pliego Papaya Whip<br/>pasos 1 a 4"] & M["Mesa de corte Deep Space Blue<br/>cuadrícula + certificado"]
    M --> S["Al generar: sello rojo + confeti con la paleta"]
```

| Token | Uso |
|---|---|
| Molten Lava `#780000` | Cabecera, hover del botón principal |
| Brick Red `#C1121F` | Acción principal, números de paso, sello |
| Deep Space Blue `#003049` | Fondo general, texto, mesa de corte |
| Papaya Whip `#FDF0D5` | Pliego de pasos, texto sobre oscuro |
| Steel Blue `#669BBC` | Cuadrícula de la mesa, foco del teclado |
| Bowlby One | Logo, números de paso, botón principal |
| Archivo | Todo el texto de la interfaz |

El único elemento llamativo es el **tablero split-flap**: anima cuando cambia el nombre (al cargar y con ‹ ›). El resto de la interfaz es plano. Las animaciones respetan `prefers-reduced-motion`.

## Stack

| Capa | Tecnología |
|---|---|
| UI | Vue 3 + TypeScript |
| Build | Vite |
| Estilos | Tailwind CSS 4 con la paleta como tokens (`lava`, `brick`, `space`, `papaya`, `steel`) |
| Animación | motion-v, canvas-confetti, componentes de Vue Bits e Inspira UI |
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
