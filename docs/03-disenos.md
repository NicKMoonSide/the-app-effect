# Diseños (plantillas)

Hay dos formas de usar un diseño.

```mermaid
flowchart LR
    subgraph Temporal["Subido desde la interfaz"]
        A[Subir mi diseño] --> B[Vive solo en esa pestaña]
        B --> C[Descargar plantilla.json<br/>para guardar la posición]
    end
    subgraph Fijo["Incluido en la app"]
        D["templates/mi-diseno/<br/>fondo.png + plantilla.json"] --> E[git push]
        E --> F[scripts/deploy.ps1 publica]
        F --> G[Disponible para todos]
    end
    C -. para hacerlo fijo .-> D
```

## 1. Subir un diseño (temporal)

1. En **1. Diseño**, pulsa **Subir mi diseño** y elige un PNG, JPG o WEBP de hasta 25 MB.
2. Arrastra la caja roja hasta donde va el nombre.
3. Opcional: **Descargar configuración** guarda la posición en `plantilla.json`. La próxima vez, sube el mismo diseño y usa **Cargar configuración guardada**.

El diseño no se sube a ningún servidor; al cerrar la pestaña desaparece.

## 2. Añadir un diseño fijo

Crea una carpeta en `templates/` con dos archivos:

```
templates/
└── taller-python-2027/
    ├── fondo.png
    └── plantilla.json
```

`plantilla.json`:

```json
{
  "nombre": "Taller Python 2027",
  "fondo": "fondo.png",
  "campoNombre": {
    "x": 0.18, "y": 0.445, "w": 0.64, "h": 0.095,
    "fuente": "Cormorant Garamond", "estilo": "italic", "peso": 500,
    "color": "#14204f", "tamano": 0.078, "alineacion": "center"
  }
}
```

| Campo | Significado |
|---|---|
| `x`, `y` | Esquina superior izquierda de la caja, como fracción del ancho/alto (0 = borde izquierdo/superior, 1 = borde derecho/inferior). |
| `w`, `h` | Ancho y alto de la caja, también en fracciones. |
| `tamano` | Tamaño máximo de letra, como fracción del alto del diseño. Si el nombre no cabe, se reduce. |
| `fuente` | `Cormorant Garamond`, `Great Vibes`, `Montserrat`, `Georgia`, `Times New Roman` o `Arial`. |
| `peso` | Grosor (400, 500, 600, 700 según la fuente). |
| `estilo` | `italic` o `normal`. |
| `alineacion` | `left`, `center` o `right`. |

El JSON más fácil de obtener es el que descarga la propia app tras ajustar la caja.

## Requisitos del diseño

- **Sin el nombre impreso.** El espacio del nombre debe estar vacío.
- **Resolución:** para imprimir en A4/carta, al menos 3000 px de ancho (≈ 300 ppp). La app respeta la resolución de la imagen.
- **Formato:** PNG para diseños con texto fino; JPG si pesa demasiado. PDF todavía no se acepta: expórtalo como PNG desde Canva, Figma o Illustrator.
