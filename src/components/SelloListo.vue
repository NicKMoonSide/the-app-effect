<script setup lang="ts">
import { motion } from 'motion-v'

defineProps<{ total: number }>()
</script>

<template>
  <motion.div
    class="pointer-events-none absolute bottom-[16%] left-[5%] grid aspect-square w-[15%] min-w-24 place-items-center rounded-full border-[5px] border-brick text-center text-brick outline-2 outline-offset-[-10px] outline-brick mix-blend-multiply"
    :initial="{ scale: 2.4, rotate: -30, opacity: 0 }"
    :animate="{ scale: 1, rotate: -12, opacity: 0.9 }"
    :exit="{ opacity: 0, scale: 0.9 }"
    :transition="{ type: 'spring', stiffness: 520, damping: 22 }"
    role="status"
  >
    <div class="leading-none">
      <div class="font-display text-[clamp(1.4rem,3vw,2.6rem)]">{{ total }}</div>
      <div class="mt-1 text-[clamp(0.6rem,1vw,0.85rem)] font-bold">
        {{ total === 1 ? 'certificado listo' : 'certificados listos' }}
      </div>
    </div>
  </motion.div>
</template>
