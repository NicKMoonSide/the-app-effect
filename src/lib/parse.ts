import Papa from 'papaparse'
import { readSheet } from 'read-excel-file/browser'

export interface TablaLeida {
  columnas: string[]
  filas: Record<string, string>[]
}

const aTexto = (v: unknown) => (v == null ? '' : String(v).trim())

function desdeMatriz(matriz: unknown[][]): TablaLeida {
  const [cabecera = [], ...resto] = matriz
  const columnas = cabecera.map((c, i) => aTexto(c) || `Columna ${i + 1}`)
  const filas = resto
    .map((fila) => Object.fromEntries(columnas.map((c, i) => [c, aTexto(fila[i])])))
    .filter((f) => Object.values(f).some((v) => v !== ''))
  return { columnas, filas }
}

/** Lee .xlsx, .csv o .json y devuelve una tabla uniforme. */
export async function leerArchivo(archivo: File): Promise<TablaLeida> {
  const ext = archivo.name.split('.').pop()?.toLowerCase()

  if (ext === 'xlsx') {
    const filas = (await readSheet(archivo)) as unknown[][]
    return desdeMatriz(filas)
  }

  const texto = await archivo.text()

  if (ext === 'csv' || ext === 'txt') {
    const r = Papa.parse<string[]>(texto.replace(/^\uFEFF/, ''), { skipEmptyLines: true })
    return desdeMatriz(r.data)
  }

  if (ext === 'json') {
    const data = JSON.parse(texto)
    if (!Array.isArray(data)) throw new Error('El JSON debe ser una lista.')
    if (data.every((d) => typeof d === 'string')) {
      return { columnas: ['nombre'], filas: data.map((n) => ({ nombre: aTexto(n) })) }
    }
    const columnas = [...new Set(data.flatMap((d) => Object.keys(d)))]
    const filas = data.map((d) => Object.fromEntries(columnas.map((c) => [c, aTexto(d[c])])))
    return { columnas, filas }
  }

  throw new Error('Formato no soportado. Usa .xlsx, .csv o .json')
}

/** Elige la columna que más parece contener nombres. */
export function adivinarColumnaNombre(columnas: string[]): string {
  const pista = /nombre|name|participante|estudiante|apellido/i
  return columnas.find((c) => pista.test(c)) ?? columnas[0] ?? ''
}

/** "juan PÉREZ  soto" → "Juan Pérez Soto" (respeta partículas como de, del, la). */
export function normalizarNombre(nombre: string): string {
  const minusculas = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'van', 'von'])
  return nombre
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('es')
    .split(' ')
    .map((p, i) => (i > 0 && minusculas.has(p) ? p : p.charAt(0).toLocaleUpperCase('es') + p.slice(1)))
    .join(' ')
}
