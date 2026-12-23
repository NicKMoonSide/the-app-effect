<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import PreviewEditor from './components/PreviewEditor.vue'
import { cargarPlantillas, leerConfigCampo, plantillaDesdeArchivo } from './lib/templates'
import { adivinarColumnaNombre, leerArchivo, normalizarNombre, type TablaLeida } from './lib/parse'
import { descargar, generarZip, type Formato } from './lib/export'
import { FUENTES } from './lib/fonts'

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
const columna = ref('')
const normalizar = ref(true)
const formatos = ref<Formato[]>(['pdf'])
const error = ref('')
const progreso = ref<{ hechos: number; total: number } | null>(null)
const indicePrueba = ref(0)

const nombres = computed(() => {
  if (!tabla.value || !columna.value) return []
  return tabla.value.filas
    .map((f) => f[columna.value] ?? '')
    .filter(Boolean)
    .map((n) => (normalizar.value ? normalizarNombre(n) : n))
})
const nombrePrueba = computed(() => nombres.value[indicePrueba.value] ?? 'Nombre Apellido Apellido')

async function alSubir(e: Event) {
  const archivo = (e.target as HTMLInputElement).files?.[0]
  if (!archivo) return
  error.value = ''
  try {
    tabla.value = await leerArchivo(archivo)
    columna.value = adivinarColumnaNombre(tabla.value.columnas)
    indicePrueba.value = 0
  } catch (err) {
    tabla.value = null
    error.value = err instanceof Error ? err.message : String(err)
  }
}

async function generar() {
  if (!plantilla.value || !nombres.value.length || !formatos.value.length) return
  error.value = ''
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

const num = 'w-full rounded border border-steel/60 bg-white px-2 py-1 text-sm'
</script>

<template>
  <header class="bg-space text-papaya">
    <div class="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
      <h1 class="text-2xl font-black uppercase tracking-wide">The App <span class="text-brick">Effect</span></h1>
      <p class="text-sm text-steel">Generador masivo de certificados</p>
    </div>
    <div class="h-1 bg-gradient-to-r from-lava via-brick to-steel" />
  </header>

  <main class="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-[360px_1fr]">
    <aside class="space-y-5">
      <section class="rounded-lg bg-white p-4 shadow">
        <h2 class="mb-2 font-bold text-lava">1. Diseño</h2>
        <select v-model="idSeleccionada" :class="num">
          <option v-for="p in plantillas" :key="p.id" :value="p.id">
            {{ p.subida ? '⬆ ' : '' }}{{ p.nombre }}
          </option>
        </select>
        <div class="mt-3 flex flex-wrap gap-2 text-sm">
          <label class="cursor-pointer rounded bg-space px-3 py-1.5 text-papaya hover:bg-lava">
            Subir mi diseño
            <input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" class="hidden" @change="alSubirDiseno" />
          </label>
          <button v-if="plantilla?.subida" class="rounded bg-steel/30 px-3 py-1.5" @click="quitarDiseno">Quitar</button>
        </div>
        <p class="mt-2 text-xs text-space/70">
          PNG, JPG o WEBP sin el nombre impreso. Para buena impresión, al menos 3000 px de ancho.
        </p>
        <p v-if="errorDiseno" class="mt-2 text-sm text-brick">{{ errorDiseno }}</p>
        <p v-if="!plantillas.length" class="mt-2 text-sm text-brick">
          No hay diseños. Sube uno o agrega una carpeta en /templates con fondo.png y plantilla.json.
        </p>
      </section>

      <section class="rounded-lg bg-white p-4 shadow">
        <h2 class="mb-2 font-bold text-lava">2. Participantes</h2>
        <input
          type="file"
          accept=".xlsx,.csv,.json,.txt"
          class="block w-full text-sm file:mr-3 file:rounded file:border-0 file:bg-space file:px-3 file:py-1.5 file:text-papaya"
          @change="alSubir"
        />
        <template v-if="tabla">
          <label class="mt-3 block text-sm">Columna con el nombre</label>
          <select v-model="columna" :class="num">
            <option v-for="c in tabla.columnas" :key="c" :value="c">{{ c }}</option>
          </select>
          <label class="mt-3 flex items-center gap-2 text-sm">
            <input v-model="normalizar" type="checkbox" class="accent-brick" />
            Normalizar mayúsculas (Juan Pérez Soto)
          </label>
          <p class="mt-2 text-sm text-space/70">{{ nombres.length }} participantes</p>
          <div v-if="nombres.length" class="mt-2 flex items-center gap-2 text-sm">
            <button class="rounded bg-steel/30 px-2 py-1" @click="indicePrueba = Math.max(0, indicePrueba - 1)">‹</button>
            <span class="flex-1 truncate text-center">Vista previa: {{ indicePrueba + 1 }}/{{ nombres.length }}</span>
            <button
              class="rounded bg-steel/30 px-2 py-1"
              @click="indicePrueba = Math.min(nombres.length - 1, indicePrueba + 1)"
            >
              ›
            </button>
          </div>
        </template>
      </section>

      <section v-if="plantilla" class="rounded-lg bg-white p-4 shadow">
        <h2 class="mb-2 font-bold text-lava">3. Posición del nombre</h2>
        <p class="mb-3 text-xs text-space/70">Arrastra la caja en la vista previa o ajusta aquí.</p>
        <div class="grid grid-cols-2 gap-2 text-sm">
          <label class="col-span-2">Fuente
            <select v-model="plantilla.campoNombre.fuente" :class="num" @change="alCambiarFuente">
              <option v-for="f in FUENTES" :key="f.nombre" :value="f.nombre">{{ f.nombre }}</option>
            </select>
          </label>
          <label>Grosor
            <select v-model.number="plantilla.campoNombre.peso" :class="num">
              <option v-for="w in pesosDisponibles" :key="w" :value="w">{{ w }}</option>
            </select>
          </label>
          <label>Estilo
            <select v-model="plantilla.campoNombre.estilo" :class="num">
              <option value="italic">Cursiva</option>
              <option value="normal">Normal</option>
            </select>
          </label>
          <label>Tamaño máx.
            <input v-model.number="plantilla.campoNombre.tamano" type="number" step="0.002" min="0.01" max="0.3" :class="num" />
          </label>
          <label>Color
            <input v-model="plantilla.campoNombre.color" type="color" class="h-8 w-full rounded border border-steel/60" />
          </label>
          <label class="col-span-2">Alineación
            <select v-model="plantilla.campoNombre.alineacion" :class="num">
              <option value="left">Izquierda</option>
              <option value="center">Centro</option>
              <option value="right">Derecha</option>
            </select>
          </label>
        </div>
        <div class="mt-3 flex flex-col items-start gap-1 text-sm">
          <button class="text-brick underline" @click="guardarConfig">Descargar configuración (plantilla.json)</button>
          <label class="cursor-pointer text-brick underline">
            Cargar configuración guardada
            <input type="file" accept=".json,application/json" class="hidden" @change="alCargarConfig" />
          </label>
        </div>
      </section>

      <section class="rounded-lg bg-white p-4 shadow">
        <h2 class="mb-2 font-bold text-lava">4. Generar</h2>
        <div class="flex gap-4 text-sm">
          <label class="flex items-center gap-1"><input v-model="formatos" type="checkbox" value="pdf" class="accent-brick" /> PDF</label>
          <label class="flex items-center gap-1"><input v-model="formatos" type="checkbox" value="png" class="accent-brick" /> PNG</label>
        </div>
        <button
          class="mt-3 w-full rounded bg-brick px-4 py-2 font-bold text-papaya transition hover:bg-lava disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="!nombres.length || !formatos.length || !!progreso"
          @click="generar"
        >
          {{ progreso ? `Generando ${progreso.hechos}/${progreso.total}…` : `Generar ${nombres.length || ''} certificados` }}
        </button>
        <div v-if="progreso" class="mt-2 h-2 overflow-hidden rounded bg-steel/30">
          <div class="h-full bg-brick transition-all" :style="{ width: (progreso.hechos / progreso.total) * 100 + '%' }" />
        </div>
        <p v-if="error" class="mt-2 text-sm text-brick">{{ error }}</p>
      </section>
    </aside>

    <section>
      <PreviewEditor
        v-if="plantilla"
        :key="plantilla.id"
        v-model:campo="plantilla.campoNombre"
        :fondo-url="plantilla.fondoUrl"
        :nombre="nombrePrueba"
      />
    </section>
  </main>
</template>
