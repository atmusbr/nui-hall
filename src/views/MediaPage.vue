<script setup>
import { ref } from "vue";
import { useHallStore } from "@stores/hall";
import AddMedia from "@components/AddMedia.vue";
import Player from "@components/Player.vue";
import QueueList from "@components/QueueList.vue";
import Card from "@components/Card.vue";
import Container from "@components/Container.vue";
import Trash from "@icons/Trash.vue";
import vTooltip from "@directives/tooltip";

const hall = useHallStore();

const confirmingClear = ref(false);

function onClearTrigger() {
  confirmingClear.value = true;
}
function onClearConfirm() {
  confirmingClear.value = false;
  hall.clearQueue();
}
function onClearCancel() {
  confirmingClear.value = false;
}
</script>

<template>
  <div class="flex gap-6 size-full">
    <div class="flex-1 flex flex-col gap-6 min-w-0">
      <AddMedia />
      <Player />
    </div>

    <Card class="w-96 min-w-[18rem] shrink-0 flex flex-col p-6 px-4 space-y-4">
      <div class="flex items-center justify-between px-2">
        <p class="font-bold text-lg">Playlist</p>
        <Container class="py-1.5 px-3 text-sm whitespace-nowrap">
          {{ hall.queue.length }}
        </Container>
      </div>

      <input
        v-if="hall.queue.length > 3"
        v-model="hall.queueFilter"
        type="text"
        placeholder="Buscar na playlist..."
        class="bg-white/[0.03] ring-1 ring-white/5 rounded-md py-2.5 px-3.5 text-sm placeholder:text-white/40 mx-2"
        @focus="hall.inputFocus"
        @blur="hall.inputBlur"
      />

      <div class="flex-1 min-h-0">
        <QueueList />
      </div>

      <div
        v-if="hall.queue.length > 0"
        class="shrink-0 pt-4 px-2 border-t border-white/[0.06] flex gap-2"
      >
        <template v-if="!confirmingClear">
          <button
            type="button"
            v-tooltip="'Limpar fila'"
            class="size-9 rounded-md flex items-center justify-center bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors"
            @click="onClearTrigger"
          >
            <Trash class="size-4" />
          </button>
        </template>
        <template v-else>
          <button
            type="button"
            class="flex-1 py-2.5 rounded-lg text-[0.65rem] font-bold uppercase tracking-widest bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-colors"
            @click="onClearConfirm"
          >
            Confirmar limpeza
          </button>
          <button
            type="button"
            class="flex-1 py-2.5 rounded-lg text-[0.65rem] font-bold uppercase tracking-widest bg-white/5 hover:bg-white/10 text-white/50 transition-colors"
            @click="onClearCancel"
          >
            Cancelar
          </button>
        </template>
      </div>
    </Card>
  </div>
</template>
