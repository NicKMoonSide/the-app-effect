# Cómo funciona

## Flujo del usuario

```mermaid
flowchart TD
    A([Abrir la app]) --> B{¿Diseño propio?}
    B -- No --> C[Elegir un diseño incluido]
    B -- Sí --> D[Subir PNG / JPG / WEBP]
    C & D --> E[Subir Excel, CSV o JSON con los nombres]
    E --> F[Elegir la columna del nombre]
    F --> G[Arrastrar la caja del nombre y ajustar fuente, tamaño y color]
    G --> H{¿Se ve bien con<br/>varios participantes?}
    H -- No --> G
    H -- Sí --> I[Elegir PDF y/o PNG]
    I --> J[Generar]
    J --> K([Descargar certificados.zip])
    G -.opcional.-> L[Descargar plantilla.json<br/>para reutilizar la posición]
```

## Generación de un lote

```mermaid
sequenceDiagram
    actor U as Usuario
    participant App as App.vue
    participant Ex as export.ts
    participant R as render.ts
    participant C as Canvas
    participant Z as JSZip

    U->>App: Clic en «Generar»
    App->>Ex: generarZip(nombres, fondo, campo, formatos)
    loop por cada participante
        Ex->>R: dibujarCertificado(nombre)
        R->>C: fondo a tamaño real
        R->>R: reducir letra hasta que quepa en la caja
        R->>C: escribir nombre
        Ex->>C: toBlob(PNG)
        opt PDF
            Ex->>Ex: pdf-lib: página del tamaño del diseño + PNG
        end
        Ex->>Z: añadir png/ y pdf/
        Ex-->>App: progreso (i / total)
    end
    Ex->>Z: generateAsync()
    Z-->>U: certificados.zip
```

## Ajuste automático del nombre

```mermaid
flowchart LR
    S[Tamaño máx.<br/>= tamano × alto del diseño] --> M{¿Ancho del texto ≤ ancho de la caja<br/>y alto ≤ alto de la caja?}
    M -- No --> R[Restar 1 px] --> M
    M -- Sí --> D[Dibujar centrado en la caja]
```

## Archivos de entrada

**Participantes** (la primera fila es la cabecera):

| nombre |
|---|
| Juan Pérez Soto |
| María Fernanda Guamán |

En JSON se aceptan dos formas:

```json
["Juan Pérez Soto", "María Fernanda Guamán"]
```

```json
[{ "nombre": "Juan Pérez Soto", "correo": "juan@espoch.edu.ec" }]
```

**Nombres de salida:** `Juan_Perez_Soto.pdf`. Sin tildes ni símbolos, y con `_2`, `_3`… si hay nombres repetidos.
