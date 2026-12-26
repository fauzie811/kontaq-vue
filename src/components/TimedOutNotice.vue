<template>
  <div class="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-2xl border border-border bg-card p-5 text-center text-card-foreground sm:p-6">
    <h3 class="flex items-center gap-2 text-base font-bold text-foreground">
      <ClockAlert class="h-5 w-5 shrink-0" />
      <span>Waktu Habis</span>
    </h3>
    <p class="text-sm text-muted-foreground">
      Waktu habis sebelum jawaban dikumpulkan. Nilai dihitung dari jawaban yang sudah tersimpan, dan kunci jawaban tidak ditampilkan.
    </p>

    <p v-if="item?.late_permission_status === 'pending'" class="text-sm font-medium text-amber-700 dark:text-amber-400">
      Pengajuan izin telat Anda sedang ditinjau admin.
    </p>
    <p v-else-if="item?.late_permission_status === 'rejected'" class="text-sm font-medium text-rose-700 dark:text-rose-400">
      Pengajuan izin telat ditolak{{ item.late_permission_review_note ? `: ${item.late_permission_review_note}` : '.' }}
    </p>

    <button
      v-if="item?.can_request_late_permission"
      type="button"
      class="flex cursor-pointer items-center justify-center gap-2 rounded-full bg-amber-600 px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-amber-700 active:scale-[0.98]"
      @click="$emit('request')"
    >
      <Send class="h-4 w-4" />
      <span>Ajukan Izin Telat</span>
    </button>
  </div>
</template>

<script setup>
import { ClockAlert, Send } from 'lucide-vue-next';

defineProps({
  /** The quiz or evaluation's list row, which says whether a late permission can be requested */
  item: { type: Object, default: null },
});

defineEmits(['request']);
</script>
