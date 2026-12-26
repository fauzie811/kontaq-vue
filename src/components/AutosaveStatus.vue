<template>
  <div
    v-if="status === 'error'"
    role="alert"
    class="sticky top-24 z-20 mx-auto flex max-w-xl items-center gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
  >
    <CloudOff class="h-5 w-5 shrink-0" />
    <span>Jawaban terakhir belum tersimpan. Periksa koneksi internet Anda. Kami terus mencoba menyimpannya.</span>
  </div>
  <p v-else class="text-center text-xs text-muted-foreground sm:text-sm">{{ TEXT[status] }}</p>
</template>

<script setup>
import { CloudOff } from 'lucide-vue-next';

const TEXT = {
  idle: 'Jawaban disimpan otomatis.',
  saving: 'Menyimpan jawaban…',
  saved: 'Jawaban tersimpan.',
};

defineProps({
  /** The status of useAutosave */
  status: { type: String, required: true },
});
</script>
