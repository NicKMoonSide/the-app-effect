<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { dibujarCertificado } from '../lib/render'
import type { CampoNombre } from '../lib/types'

const props = defineProps<{ fondoUrl: string; nombre: string; campo: CampoNombre }>()
const emit = defineEmits<{ 'update:campo': [CampoNombre] }>()

const canvas = ref<HTMLCanvasElement>()
const contenedor = ref<HTMLDivElement>()

async function redibujar() {
  if (canvas.value) await dibujarCertificado(canvas.value, props.fondoUrl, props.nombre, props.campo)
}
onMounted(redibujar)
watch(() => [props.fondoUrl, props.nombre, props.campo], redibujar, { deep: true })

type Modo = 'mover' | 'redimensionar'
function iniciar(e: PointerEvent, modo: Modo) {
  e.preventDefault()
  const rect = contenedor.value!.getBoundingClientRect()
  const inicio = { px: e.clientX, py: e.clientY, ...props.campo }
  const el = e.currentTarget as HTMLElement
  el.setPointerCapture(e.pointerId)

  const mover = (ev: PointerEvent) => {
    const dx = (ev.clientX - inicio.px) / rect.width
    const dy = (ev.clientY - inicio.py) / rect.height
    const c = { ...props.campo }
    if (modo === 'mover') {
      c.x = Math.min(Math.max(inicio.x + dx, 0), 1 - c.w)
      c.y = Math.min(Math.max(inicio.y + dy, 0), 1 - c.h)
    } else {
      c.w = Math.min(Math.max(inicio.w + dx, 0.05), 1 - c.x)
      c.h = Math.min(Math.max(inicio.h + dy, 0.02), 1 - c.y)
    }
    emit('update:campo', c)
  }
  const soltar = () => {
    el.removeEventListener('pointermove', mover)
    el.removeEventListener('pointerup', soltar)
  }
  el.addEventListener('pointermove', mover)
  el.addEventListener('pointerup', soltar)
}
</script>

<template>
  <div ref="contenedor" class="relative w-full select-none overflow-hidden shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)]">
    <canvas ref="canvas" class="block h-auto w-full" />
    <div
      class="absolute cursor-move border-2 border-dashed border-brick bg-brick/10 touch-none"
      :style="{
        left: campo.x * 100 + '%',
        top: campo.y * 100 + '%',
        width: campo.w * 100 + '%',
        height: campo.h * 100 + '%',
      }"
      @pointerdown="iniciar($event, 'mover')"
    >
      <span
        class="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-sm border-2 border-papaya bg-brick"
        @pointerdown.stop="iniciar($event, 'redimensionar')"
      />
    </div>
  </div>
</template>
