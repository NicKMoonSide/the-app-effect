import { cargarImagen } from './render'
import type { CampoNombre, Plantilla } from './types'

const MAX_MB = 25
const TIPOS = ['image/png', 'image/jpeg', 'image/webp']

export const CAMPO_POR_DEFECTO: CampoNombre = {
  x: 0.15,
  y: 0.45,
  w: 0.7,
  h: 0.1,
  fuente: 'Cormorant Garamond',
  estilo: 'italic',
  peso: 500,
  color: '#14204f',
  tamano: 0.08,
  alineacion: 'center',
}

/** Crea una plantilla a partir de una imagen subida por el usuario. */
export async function plantillaDesdeArchivo(archivo: File): Promise<Plantilla> {
  if (archivo.type === 'application/pdf') {
    throw new Error('Los PDF aún no se aceptan como diseño. Expórtalo como PNG o JPG.')
  }
  if (!TIPOS.includes(archivo.type)) throw new Error('El diseño debe ser PNG, JPG o WEBP.')
  if (archivo.size > MAX_MB * 1024 * 1024) throw new Error(`El diseño supera ${MAX_MB} MB.`)

  const fondoUrl = URL.createObjectURL(archivo)
  try {
    await cargarImagen(fondoUrl) // valida que la imagen se pueda decodificar
  } catch {
    URL.revokeObjectURL(fondoUrl)
    throw new Error('No se pudo leer la imagen. ¿Está dañada?')
  }
  return {
    id: `subida-${Date.now()}`,
    nombre: archivo.name.replace(/\.[^.]+$/, ''),
    fondoUrl,
    campoNombre: structuredClone(CAMPO_POR_DEFECTO),
    subida: true,
  }
}

/** Valida y aplica un plantilla.json sobre el campo actual. */
export async function leerConfigCampo(archivo: File): Promise<CampoNombre> {
  const data = JSON.parse(await archivo.text())
  const c = data?.campoNombre ?? data
  const num = (v: unknown, def: number) => (typeof v === 'number' && Number.isFinite(v) ? v : def)
  const d = CAMPO_POR_DEFECTO
  return {
    x: num(c.x, d.x),
    y: num(c.y, d.y),
    w: num(c.w, d.w),
    h: num(c.h, d.h),
    fuente: typeof c.fuente === 'string' ? c.fuente : d.fuente,
    estilo: c.estilo === 'normal' ? 'normal' : 'italic',
    peso: num(c.peso, d.peso),
    color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : d.color,
    tamano: num(c.tamano, d.tamano),
    alineacion: ['left', 'center', 'right'].includes(c.alineacion) ? c.alineacion : d.alineacion,
  }
}

const configs = import.meta.glob('/templates/*/plantilla.json', { eager: true, import: 'default' }) as Record<
  string,
  Omit<Plantilla, 'id' | 'fondoUrl'> & { fondo: string }
>
const fondos = import.meta.glob('/templates/*/*.{png,jpg,jpeg,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

/** Carga todas las plantillas de la carpeta /templates (una subcarpeta por diseño). */
export function cargarPlantillas(): Plantilla[] {
  return Object.entries(configs)
    .map(([ruta, cfg]) => {
      const carpeta = ruta.replace('/plantilla.json', '')
      const fondoUrl = fondos[`${carpeta}/${cfg.fondo}`]
      if (!fondoUrl) {
        console.warn(`Plantilla ${carpeta}: no se encontró el fondo "${cfg.fondo}"`)
        return null
      }
      return {
        id: carpeta.split('/').pop()!,
        nombre: cfg.nombre,
        fondoUrl,
        campoNombre: structuredClone(cfg.campoNombre),
      } satisfies Plantilla
    })
    .filter((p): p is Plantilla => p !== null)
}
