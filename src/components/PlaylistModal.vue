<script setup>
import { computed } from "vue";
import { theme } from "@stores/theme";
import Dialog from "@components/Dialog.vue";
import Spinner from "@icons/Spinner.vue";
import Playlist from "@icons/Playlist.vue";

const props = defineProps({
  open: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  detected: { type: Object, default: null },
  remaining: { type: Number, default: 50 },
});
const emit = defineEmits(["close", "add-single", "add-batch"]);

const batchCount = computed(() =>
  props.detected
    ? Math.min(props.detected.videos.length, props.remaining)
    : 0,
);

const confirmText = computed(() =>
  props.loading ? "Adicionar lista" : `Adicionar lista (${batchCount.value})`,
);

const isTruncated = computed(
  () => !!props.detected && props.detected.videos.length > props.remaining,
);
</script>

<template>
  <Dialog
    :show="open"
    :icon="Playlist"
    title="Playlist detectada"
    :confirm-text="confirmText"
    :loading="loading"
    @close="emit('close')"
    @confirm="emit('add-batch')"
  >
    <div v-if="loading" class="flex items-center gap-3 text-sm text-white/70">
      <Spinner
        class="size-4 min-w-4"
        :class="theme.grayscale ? 'text-white' : 'text-main'"
      />
      <p>Obtendo vídeos da playlist...</p>
    </div>

    <div v-else-if="detected" class="space-y-4 text-sm text-white/70">
      <p>
        Encontrados {{ detected.videos.length }} vídeos
        <template v-if="detected.name"> em "{{ detected.name }}"</template>.
      </p>
      <p
        v-if="isTruncated"
        class="bg-white/5 p-3 rounded-lg border border-white/5 text-xs text-white/50"
      >
        A fila só tem espaço pra {{ remaining }} novos itens — só os
        primeiros {{ remaining }} vão ser adicionados.
      </p>
      <button
        type="button"
        class="text-sm text-white/50 hover:text-white transition-colors underline underline-offset-2"
        @click="emit('add-single')"
      >
        Adicionar apenas este vídeo
      </button>
    </div>
  </Dialog>
</template>
