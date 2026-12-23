<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { AnimatePresence, MotionConfig } from 'motion-v'
import PreviewEditor from './components/PreviewEditor.vue'
import SelloListo from './components/SelloListo.vue'
import SplitFlapText from './components/vendor/SplitFlapText.vue'
import Confetti from './components/vendor/Confetti.vue'
import { cargarPlantillas, leerConfigCampo, plantillaDesdeArchivo } from './lib/templates'
import { adivinarColumnaNombre, leerArchivo, normalizarNombre, type TablaLeida } from './lib/parse'
import { descargar, generarZip, type Formato } from './lib/export'
import { FUENTES } from './lib/fonts'

const PALETA = ['#780000', '#c1121f', '#003049', '#fdf0d5', '#669bbc']

const plantillas = reactive(cargarPlantillas())
const idSeleccionada = ref(plantillas[0]?.id ?? '')
const plantilla = computed(() => plantillas.find((p) => p.id === idSeleccionada.value))
const errorDiseno = ref('')

async function alSubirDiseno(e: Event) {
  const input = e.target as HTMLInputElement
  const archivo = input.files?.[0]
  input.value = ''
  if (!archivo) return
  errorDiseno.value = ''
  try {
    const nueva = await plantillaDesdeArchivo(archivo)
    plantillas.push(nueva)
    idSeleccionada.value = nueva.id
  } catch (err) {
    errorDiseno.value = err instanceof Error ? err.message : String(err)
  }
}

async function alCargarConfig(e: Event) {
  const input = e.target as HTMLInputElement
  const archivo = input.files?.[0]
  input.value = ''
  if (!archivo || !plantilla.value) return
  errorDiseno.value = ''
  try {
    plantilla.value.campoNombre = await leerConfigCampo(archivo)
  } catch {
    errorDiseno.value = 'El archivo de configuración no es un JSON válido.'
  }
}

function quitarDiseno() {
  const p = plantilla.value
  if (!p?.subida) return
  URL.revokeObjectURL(p.fondoUrl)
  plantillas.splice(plantillas.indexOf(p), 1)
  idSeleccionada.value = plantillas[0]?.id ?? ''
}

const pesosDisponibles = computed(
  () => FUENTES.find((f) => f.nombre === plantilla.value?.campoNombre.fuente)?.pesos ?? [400, 700],
)
function alCambiarFuente() {
  const c = plantilla.value?.campoNombre
  if (c && !(pesosDisponibles.value as readonly number[]).includes(c.peso)) c.peso = pesosDisponibles.value[0]
}

const tabla = ref<TablaLeida | null>(null)
const nombreArchivo = ref('')
const columna = ref('')
const normalizar = ref(true)
const formatos = ref<Formato[]>(['pdf'])
const error = ref('')
const progreso = ref<{ hechos: number; total: number } | null>(null)
const indicePrueba = ref(0)
const listos = ref<number | null>(null)
const confetti = ref<InstanceType<typeof Confetti>>()

const nombres = computed(() => {
  if (!tabla.value || !columna.value) return []
  return tabla.value.filas
    .map((f) => f[columna.value] ?? '')
    .filter(Boolean)
    .map((n) => (normalizar.value ? normalizarNombre(n) : n))
})
const nombrePrueba = computed(() => nombres.value[indicePrueba.value] ?? 'Nombre Apellido Apellido')

// Tablero: el nombre se parte en dos filas (por la palabra más cercana a la mitad)
// y el tamaño de las fichas se calcula para que quepan sin barra de desplazamiento.
const tablero = ref<HTMLElement>()
const anchoTablero = ref(800)
let observador: ResizeObserver | undefined
onMounted(() => {
  observador = new ResizeObserver(([e]) => (anchoTablero.value = e.contentRect.width))
  if (tablero.value) observador.observe(tablero.value)
})
onBeforeUnmount(() => observador?.disconnect())

const lineasTablero = computed(() => {
  const texto = nombrePrueba.value.toLocaleUpperCase('es').replace(/\s+/g, ' ').trim()
  const palabras = texto.split(' ')
  const minFilas = texto.length > 16 ? 2 : 1
  const maxFilas = anchoTablero.value < 420 ? 3 : 2
  let mejor: string[] = [texto]
  let mejorTam = -1
  for (let filas = minFilas; filas <= Math.min(maxFilas, palabras.length); filas++) {
    const lineas = repartir(palabras, filas)
    const tam = tamanoPara(Math.max(...lineas.map((l) => l.length)))
    if (tam > mejorTam) [mejor, mejorTam] = [lineas, tam]
  }
  return mejor
})

/** Reparte las palabras en `filas` líneas minimizando la línea más larga. */
function repartir(palabras: string[], filas: number): string[] {
  if (filas <= 1) return [palabras.join(' ')]
  let mejor: string[] = []
  let peor = Infinity
  for (let i = 1; i <= palabras.length - filas + 1; i++) {
    const resto = repartir(palabras.slice(i), filas - 1)
    const lineas = [palabras.slice(0, i).join(' '), ...resto]
    const larga = Math.max(...lineas.map((l) => l.length))
    if (larga < peor) [mejor, peor] = [lineas, larga]
  }
  return mejor
}

const GAP_FICHA = 3
/** Tamaño de letra para que `n` fichas (0.78em + espacio) quepan en el ancho disponible. */
function tamanoPara(n: number) {
  n = Math.max(n, 10)
  const porAncho = (anchoTablero.value - GAP_FICHA * (n - 1)) / (0.78 * n)
  return Math.max(10, Math.min(34, Math.floor(porAncho)))
}
const columnasTablero = computed(() => Math.max(...lineasTablero.value.map((l) => l.length), 10))
const tamanoTablero = computed(() => tamanoPara(columnasTablero.value))

watch([nombres, idSeleccionada], () => (listos.value = null))

async function alSubir(e: Event) {
  const archivo = (e.target as HTMLInputElement).files?.[0]
  if (!archivo) return
  error.value = ''
  try {
    tabla.value = await leerArchivo(archivo)
    nombreArchivo.value = archivo.name
    columna.value = adivinarColumnaNombre(tabla.value.columnas)
    indicePrueba.value = 0
  } catch (err) {
    tabla.value = null
    nombreArchivo.value = ''
    error.value = err instanceof Error ? err.message : String(err)
  }
}

function mover(paso: number) {
  const n = nombres.value.length
  if (n) indicePrueba.value = (indicePrueba.value + paso + n) % n
}

async function generar() {
  if (!plantilla.value || !nombres.value.length || !formatos.value.length) return
  error.value = ''
  listos.value = null
  progreso.value = { hechos: 0, total: nombres.value.length }
  try {
    const zip = await generarZip(
      nombres.value,
      plantilla.value.fondoUrl,
      plantilla.value.campoNombre,
      formatos.value,
      (hechos, total) => (progreso.value = { hechos, total }),
    )
    descargar(zip, 'certificados.zip')
    listos.value = nombres.value.length
    confetti.value?.fire({ particleCount: 140, spread: 80, startVelocity: 45, origin: { x: 0.2, y: 0.9 }, colors: PALETA })
  } catch (err) {
    error.value = err instanceof Error ? err.message : String(err)
  } finally {
    progreso.value = null
  }
}

function guardarConfig() {
  if (!plantilla.value) return
  const { campoNombre, nombre } = plantilla.value
  descargar(
    new Blob([JSON.stringify({ nombre, fondo: 'fondo.png', campoNombre }, null, 2)], { type: 'application/json' }),
    'plantilla.json',
  )
}

const puedeGenerar = computed(() => !!plantilla.value && nombres.value.length > 0 && formatos.value.length > 0)
const textoBoton = computed(() => {
  if (progreso.value) return `Generando ${progreso.value.hechos} de ${progreso.value.total}`
  if (!nombres.value.length) return 'Generar certificados'
  return nombres.value.length === 1 ? 'Generar 1 certificado' : `Generar ${nombres.value.length} certificados`
})
</script>

<template>
  <MotionConfig reduced-motion="user">
    <Confetti
      ref="confetti"
      manualstart
      :global-options="{ disableForReducedMotion: true }"
      class="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />

    <div class="flex min-h-screen flex-col">
      <header class="bg-lava text-papaya">
        <div class="mx-auto flex max-w-[1400px] flex-wrap items-end justify-between gap-x-8 gap-y-1 px-6 pt-6 pb-4">
          <h1 class="font-display text-[clamp(2.2rem,5vw,3.75rem)] leading-[0.9]">The App Effect</h1>
          <p class="pb-1 text-sm text-papaya/75">IEEE Computer Society, rama estudiantil ESPOCH</p>
        </div>
      </header>

      <!-- Tablero: muestra el nombre que se está previsualizando -->
      <section class="border-b-4 border-brick bg-[#00202f]" aria-label="Nombre en la vista previa">
        <div class="mx-auto flex max-w-[1400px] items-center gap-2 px-3 py-4 sm:gap-4 sm:px-6">
          <button
            class="grid h-8 w-8 shrink-0 place-items-center border-2 sm:h-10 sm:w-10 border-steel text-xl text-papaya hover:bg-steel hover:text-space disabled:opacity-30"
            :disabled="nombres.length < 2"
            aria-label="Participante anterior"
            @click="mover(-1)"
          >
            ‹
          </button>
          <div ref="tablero" class="flex min-w-0 flex-1 flex-col items-center gap-1 overflow-hidden py-1">
            <SplitFlapText
              v-for="(linea, i) in lineasTablero"
              :key="i"
              :text="linea"
              :font-size="tamanoTablero"
              :pad-to="columnasTablero"
              align="center"
              :loop="false"
              :gap="GAP_FICHA"
              :tile-radius="3"
              :flips-per-char="6"
              :stagger="0.03"
              :depth="0.7"
              charset="alpha"
              tile-color="#0a3550"
              text-color="#fdf0d5"
            />
          </div>
          <p class="hidden shrink-0 text-right text-sm text-steel sm:block">
            <template v-if="nombres.length">
              <span class="font-display text-2xl text-papaya">{{ indicePrueba + 1 }}</span> de {{ nombres.length }}
            </template>
            <template v-else>Sube la lista para ver<br />cada nombre aquí</template>
          </p>
          <button
            class="grid h-8 w-8 shrink-0 place-items-center border-2 sm:h-10 sm:w-10 border-steel text-xl text-papaya hover:bg-steel hover:text-space disabled:opacity-30"
            :disabled="nombres.length < 2"
            aria-label="Participante siguiente"
            @click="mover(1)"
          >
            ›
          </button>
        </div>
      </section>

      <main class="mx-auto grid w-full max-w-[1400px] flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[390px_minmax(0,1fr)]">
        <!-- Pliego de pasos -->
        <aside class="bg-papaya text-space">
          <ol class="divide-y-2 divide-space/15">
            <li class="px-6 py-5">
              <h2 class="mb-3 flex items-baseline gap-3 text-lg font-bold">
                <span class="font-display text-3xl text-brick">1</span> Diseño
              </h2>
              <select v-model="idSeleccionada" class="campo" aria-label="Diseño">
                <option v-for="p in plantillas" :key="p.id" :value="p.id">
                  {{ p.nombre }}{{ p.subida ? ' (subido)' : '' }}
                </option>
              </select>
              <div class="mt-3 flex flex-wrap gap-2 text-sm">
                <label class="cursor-pointer bg-space px-3 py-1.5 font-semibold text-papaya hover:bg-[#00202f] focus-within:outline-3 focus-within:outline-steel">
                  Subir mi diseño
                  <input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" class="sr-only" @change="alSubirDiseno" />
                </label>
                <button v-if="plantilla?.subida" class="border-2 border-space px-3 py-1 font-semibold hover:bg-space/10" @click="quitarDiseno">
                  Quitar este diseño
                </button>
              </div>
              <p class="mt-2 text-xs text-space/70">
                PNG, JPG o WEBP con el espacio del nombre vacío. Para imprimir, mejor desde 3000 px de ancho.
              </p>
              <p v-if="errorDiseno" class="mt-2 text-sm font-semibold text-brick">{{ errorDiseno }}</p>
            </li>

            <li class="px-6 py-5">
              <h2 class="mb-3 flex items-baseline gap-3 text-lg font-bold">
                <span class="font-display text-3xl text-brick">2</span> Participantes
              </h2>
              <label class="flex cursor-pointer items-center gap-3 border-2 border-dashed border-space/50 px-3 py-3 text-sm hover:border-space focus-within:outline-3 focus-within:outline-steel">
                <span class="bg-space px-3 py-1.5 font-semibold text-papaya">Elegir archivo</span>
                <span class="truncate text-space/70">{{ nombreArchivo || 'Excel, CSV o JSON' }}</span>
                <input type="file" accept=".xlsx,.csv,.json,.txt" class="sr-only" @change="alSubir" />
              </label>
              <template v-if="tabla">
                <label class="mt-3 block text-sm font-semibold">Columna con el nombre
                  <select v-model="columna" class="campo mt-1 font-normal">
                    <option v-for="c in tabla.columnas" :key="c" :value="c">{{ c }}</option>
                  </select>
                </label>
                <label class="mt-3 flex items-center gap-2 text-sm">
                  <input v-model="normalizar" type="checkbox" class="h-4 w-4 accent-brick" />
                  Corregir mayúsculas («juan PÉREZ» pasa a «Juan Pérez»)
                </label>
                <p class="mt-2 text-sm">
                  <strong>{{ nombres.length }}</strong> {{ nombres.length === 1 ? 'nombre encontrado' : 'nombres encontrados' }}
                </p>
              </template>
              <p v-if="error && !progreso" class="mt-2 text-sm font-semibold text-brick">{{ error }}</p>
            </li>

            <li v-if="plantilla" class="px-6 py-5">
              <h2 class="mb-1 flex items-baseline gap-3 text-lg font-bold">
                <span class="font-display text-3xl text-brick">3</span> Nombre en el certificado
              </h2>
              <p class="mb-3 text-xs text-space/70">Arrastra el recuadro rojo sobre el diseño. La esquina cambia su tamaño.</p>
              <div class="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                <label class="col-span-2">Fuente
                  <select v-model="plantilla.campoNombre.fuente" class="campo mt-1" @change="alCambiarFuente">
                    <option v-for="f in FUENTES" :key="f.nombre" :value="f.nombre">{{ f.nombre }}</option>
                  </select>
                </label>
                <label>Grosor
                  <select v-model.number="plantilla.campoNombre.peso" class="campo mt-1">
                    <option v-for="w in pesosDisponibles" :key="w" :value="w">{{ w }}</option>
                  </select>
                </label>
                <label>Estilo
                  <select v-model="plantilla.campoNombre.estilo" class="campo mt-1">
                    <option value="italic">Cursiva</option>
                    <option value="normal">Normal</option>
                  </select>
                </label>
                <label>Tamaño máximo
                  <input v-model.number="plantilla.campoNombre.tamano" type="number" step="0.002" min="0.01" max="0.3" class="campo mt-1" />
                </label>
                <label>Color
                  <input v-model="plantilla.campoNombre.color" type="color" class="mt-1 h-[34px] w-full border-2 border-space bg-white p-0.5" />
                </label>
                <label class="col-span-2">Alineación
                  <select v-model="plantilla.campoNombre.alineacion" class="campo mt-1">
                    <option value="left">Izquierda</option>
                    <option value="center">Centro</option>
                    <option value="right">Derecha</option>
                  </select>
                </label>
              </div>
              <div class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-brick">
                <button class="underline decoration-2 underline-offset-2 hover:text-lava" @click="guardarConfig">Guardar posición</button>
                <label class="cursor-pointer underline decoration-2 underline-offset-2 hover:text-lava focus-within:outline-3 focus-within:outline-steel">
                  Cargar posición guardada
                  <input type="file" accept=".json,application/json" class="sr-only" @change="alCargarConfig" />
                </label>
              </div>
            </li>

            <li class="px-6 py-5">
              <h2 class="mb-3 flex items-baseline gap-3 text-lg font-bold">
                <span class="font-display text-3xl text-brick">4</span> Descargar
              </h2>
              <fieldset class="flex gap-5 text-sm">
                <legend class="sr-only">Formatos</legend>
                <label class="flex items-center gap-2"><input v-model="formatos" type="checkbox" value="pdf" class="h-4 w-4 accent-brick" /> PDF</label>
                <label class="flex items-center gap-2"><input v-model="formatos" type="checkbox" value="png" class="h-4 w-4 accent-brick" /> PNG</label>
              </fieldset>
              <button
                class="relative mt-4 w-full overflow-hidden bg-brick px-4 py-4 font-display text-xl text-papaya transition-[transform,background-color] hover:bg-lava active:translate-y-0.5 disabled:cursor-not-allowed disabled:bg-space/25 disabled:text-space/50"
                :disabled="!puedeGenerar || !!progreso"
                @click="generar"
              >
                <span
                  v-if="progreso"
                  class="absolute inset-y-0 left-0 bg-lava transition-[width]"
                  :style="{ width: (progreso.hechos / progreso.total) * 100 + '%' }"
                />
                <span class="relative">{{ textoBoton }}</span>
              </button>
              <p v-if="!formatos.length" class="mt-2 text-sm text-brick">Marca al menos un formato.</p>
            </li>
          </ol>
        </aside>

        <!-- Mesa de corte con la vista previa -->
        <section class="mesa-corte relative flex items-start justify-center p-6 lg:p-12" aria-label="Vista previa">
          <div v-if="plantilla" class="relative w-full max-w-[1100px]">
            <PreviewEditor
              :key="plantilla.id"
              v-model:campo="plantilla.campoNombre"
              :fondo-url="plantilla.fondoUrl"
              :nombre="nombrePrueba"
            />
            <AnimatePresence>
              <SelloListo v-if="listos" :key="listos" :total="listos" />
            </AnimatePresence>
          </div>
          <p v-else class="mt-20 max-w-sm text-center text-papaya">
            Sube un diseño en el paso 1 para empezar.
          </p>
        </section>
      </main>
    </div>
  </MotionConfig>
</template>
