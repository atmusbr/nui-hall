<script setup>
/**
 * Sidebar compartilhada pelas telas Ao Vivo e Fila: lista as instâncias vivas
 * (as 21 áreas de bucket 0 mais eventuais instâncias de bucket isolado) com um
 * resumo do que está acontecendo em cada uma.
 *
 * Não há botão "Adicionar": as áreas do hall são fixas em shared.lua, o painel
 * não faz CRUD delas.
 */
import { computed } from "vue";
import { admin } from "@stores/admin";
import { theme } from "@stores/theme";
import SearchInput from "@components/SearchInput.vue";
import Empty from "@components/Empty.vue";
import Theater from "@icons/Theater.vue";

const filtered = computed(() => {
  const term = admin.search.trim().toLowerCase();
  if (!term) return admin.live;

  return admin.live.filter((entry) => entry.Name.toLowerCase().includes(term));
});

function subtitle(entry) {
  const state = entry.Media.Playing
    ? "tocando"
    : entry.Media.Url
      ? "pausado"
      : "ocioso";

  const bucket = entry.BucketId !== 0 ? `Bucket ${entry.BucketId} · ` : "";

  return `${bucket}${entry.PlayerCount} dentro · ${state}`;
}
</script>

<template>
  <div class="w-80 min-w-80 flex flex-col gap-4">
    <div class="flex items-center gap-3 min-w-0">
      <div
        :class="[
          'size-11 min-w-11 rounded-lg flex items-center justify-center ring-1',
          theme.grayscale
            ? 'bg-white/10 text-white ring-white/20'
            : 'bg-main/10 text-main ring-main/20',
        ]"
      >
        <Theater class="size-5" />
      </div>
      <div class="min-w-0">
        <h1 class="text-lg font-bold leading-4">HALL</h1>
        <span class="text-xs text-white/40 font-bold leading-4">
          PAINEL ADMINISTRATIVO
        </span>
      </div>
    </div>

    <SearchInput v-model="admin.search" placeholder="Buscar..." />

    <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
      <Empty v-if="!filtered.length" text="Nenhuma área encontrada." />

      <div v-else class="space-y-2">
        <button
          v-for="entry in filtered"
          :key="entry.Key"
          type="button"
          :class="[
            'w-full flex items-center gap-3 py-3 px-4 rounded-md text-left ring-1 transition',
            admin.selectedKey === entry.Key
              ? theme.grayscale
                ? 'bg-white text-from'
                : 'bg-main text-mainText'
              : 'bg-white/5 ring-white/10 hover:bg-white/10',
          ]"
          :disabled="admin.selectedKey === entry.Key"
          @click="admin.selectedKey = entry.Key"
        >
          <span class="min-w-0 flex-1 flex flex-col gap-0.5">
            <p class="truncate">{{ entry.Name }}</p>
            <p class="text-xs opacity-50 truncate">{{ subtitle(entry) }}</p>
          </span>

          <span
            :class="[
              'size-2 min-w-2 rounded-full',
              entry.Media.Playing ? 'bg-emerald-400' : 'bg-red-500',
            ]"
          />
        </button>
      </div>
    </div>
  </div>
</template>
