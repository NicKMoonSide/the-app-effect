import JSZip from 'jszip'
import { PDFDocument } from 'pdf-lib'
import { dibujarCertificado } from './render'
import type { CampoNombre } from './types'

export type Formato = 'pdf' | 'png'

const canvasABlob = (c: HTMLCanvasElement) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('toBlob falló'))), 'image/png'))

function nombreArchivo(nombre: string, usados: Set<string>) {
  const base =
    nombre
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\- ]+/g, '')
      .trim()
      .replace(/\s+/g, '_') || 'certificado'
  let n = base
  for (let i = 2; usados.has(n); i++) n = `${base}_${i}`
  usados.add(n)
  return n
}

/** Genera todos los certificados y los empaqueta en un ZIP. */
export async function generarZip(
  nombres: string[],
  fondoUrl: string,
  campo: CampoNombre,
  formatos: Formato[],
  onProgreso: (hechos: number, total: number) => void,
): Promise<Blob> {
  const zip = new JSZip()
  const usados = new Set<string>()
  const canvas = document.createElement('canvas')

  for (let i = 0; i < nombres.length; i++) {
    const nombre = nombres[i]
    await dibujarCertificado(canvas, fondoUrl, nombre, campo)
    const png = await canvasABlob(canvas)
    const archivo = nombreArchivo(nombre, usados)

    if (formatos.includes('png')) zip.file(`png/${archivo}.png`, png)

    if (formatos.includes('pdf')) {
      const pdf = await PDFDocument.create()
      const imagen = await pdf.embedPng(await png.arrayBuffer())
      // Página con la proporción del diseño (1 px = 0.5 pt).
      const pagina = pdf.addPage([imagen.width * 0.5, imagen.height * 0.5])
      pagina.drawImage(imagen, { x: 0, y: 0, width: pagina.getWidth(), height: pagina.getHeight() })
      pdf.setTitle(`Certificado - ${nombre}`)
      zip.file(`pdf/${archivo}.pdf`, await pdf.save())
    }

    onProgreso(i + 1, nombres.length)
    if (i % 3 === 0) await new Promise((r) => setTimeout(r))
  }

  return zip.generateAsync({ type: 'blob' })
}

export function descargar(blob: Blob, nombre: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
