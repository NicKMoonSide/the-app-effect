import type { CampoNombre } from './types'

const cacheImagenes = new Map<string, Promise<HTMLImageElement>>()

export function cargarImagen(url: string): Promise<HTMLImageElement> {
  let p = cacheImagenes.get(url)
  if (!p) {
    p = new Promise((res, rej) => {
      const img = new Image()
      img.onload = () => res(img)
      img.onerror = () => rej(new Error(`No se pudo cargar ${url}`))
      img.src = url
    })
    cacheImagenes.set(url, p)
  }
  return p
}

/** Asegura que la fuente esté disponible antes de dibujar en el canvas. */
export async function asegurarFuente(c: CampoNombre, tamanoPx: number) {
  const spec = `${c.estilo} ${c.peso} ${tamanoPx}px "${c.fuente}"`
  await document.fonts.load(spec, 'AÁÉÍÓÚÑaáéíóúñ')
}

/** Dibuja fondo + nombre en el canvas. El nombre se reduce si no cabe en la caja. */
export async function dibujarCertificado(
  canvas: HTMLCanvasElement,
  fondoUrl: string,
  nombre: string,
  campo: CampoNombre,
) {
  const img = await cargarImagen(fondoUrl)
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0)
  if (!nombre) return

  const W = canvas.width
  const H = canvas.height
  const caja = { x: campo.x * W, y: campo.y * H, w: campo.w * W, h: campo.h * H }

  let tam = campo.tamano * H
  await asegurarFuente(campo, tam)
  const fuente = (s: number) => `${campo.estilo} ${campo.peso} ${s}px "${campo.fuente}"`

  ctx.font = fuente(tam)
  while (tam > 8 && (ctx.measureText(nombre).width > caja.w || tam > caja.h * 1.15)) {
    tam -= 1
    ctx.font = fuente(tam)
  }

  ctx.fillStyle = campo.color
  ctx.textBaseline = 'middle'
  ctx.textAlign = campo.alineacion
  const px = campo.alineacion === 'left' ? caja.x : campo.alineacion === 'right' ? caja.x + caja.w : caja.x + caja.w / 2
  ctx.fillText(nombre, px, caja.y + caja.h / 2)
}
