<script setup>
import { computed } from "vue";
import draggable from "vuedraggable";
import { useHallStore } from "@stores/hall";
import QueueItem from "./QueueItem.vue";
import Empty from "@components/Empty.vue";

const hall = useHallStore();

const isFiltering = computed(() => hall.queueFilter.trim().length > 0);

// Enquanto filtrando, o índice real (não-filtrado) é usado pra tocar/remover —
// mesma regra do app original. Arrastar-pra-reordenar fica desabilitado
// enquanto o filtro está ativo (evita ambiguidade de "reordenar dentro de um
// subconjunto visível"; o app original também resolvia isso operando sempre
// sobre a fila completa).
const filtered = computed(() => {
  const term = hall.queueFilter.trim().toLowerCase();
  if (!term) return hall.queue;
  return hall.queue.filter((entry) => {
    const title = (
      entry.thumbnailTitle ||
      entry.title ||
      entry.url ||
      ""
    ).toLowerCase();
    return title.includes(term);
  });
});

function realIndex(entry) {
  return hall.queue.findIndex((e) => e._queueId === entry._queueId);
}

function onEnd(evt) {
  if (isFiltering.value || evt.oldIndex === evt.newIndex) return;
  hall.queueReorder(evt.oldIndex + 1, evt.newIndex + 1, hall.queue);
}
</script>

<template>
  <Empty v-if="hall.queue.length === 0" text="A fila está vazia." />
  <Empty v-else-if="filtered.length === 0" text="Sem resultados." />
  <draggable
    v-else
    :list="filtered"
    :disabled="isFiltering"
    item-key="_queueId"
    tag="div"
    class="flex flex-col overflow-y-auto scrollbar-hide h-full pr-1"
    ghost-class="opacity-40"
    :animation="150"
    :force-fallback="true"
    @end="onEnd"
  >
    <template #item="{ element, index }">
      <QueueItem :entry="element" :index="isFiltering ? realIndex(element) : index" />
    </template>
  </draggable>
</template>
