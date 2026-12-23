export interface CampoNombre {
  /** Posición y tamaño de la caja, como fracción (0-1) del ancho/alto del fondo. */
  x: number
  y: number
  w: number
  h: number
  fuente: string
  estilo: 'normal' | 'italic'
  peso: number
  color: string
  /** Tamaño máximo de letra, como fracción del alto del fondo. */
  tamano: number
  alineacion: 'left' | 'center' | 'right'
}

export interface Plantilla {
  /** Identificador = nombre de la carpeta en /templates. */
  id: string
  nombre: string
  /** URL resuelta del fondo. */
  fondoUrl: string
  campoNombre: CampoNombre
  /** true si el usuario subió el diseño desde la interfaz (no viene de /templates). */
  subida?: boolean
}

export interface Participante {
  nombre: string
}
