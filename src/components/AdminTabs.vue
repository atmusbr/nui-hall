<script setup>
/**
 * Abas de navegação do painel administrativo, no canto direito do cabeçalho de
 * cada tela. Extraído em componente próprio porque as três telas compartilham a
 * mesma barra.
 */
import { admin } from "@stores/admin";
import { theme } from "@stores/theme";
import Play from "@icons/Play.vue";
import Playlist from "@icons/Playlist.vue";
import MusicNote from "@icons/MusicNote.vue";

const TABS = [
  { key: "live", label: "Ao Vivo", icon: Play },
  { key: "queue", label: "Fila", icon: Playlist },
  { key: "playlists", label: "Playlists", icon: MusicNote },
];
</script>

<template>
  <nav class="flex items-center gap-2 shrink-0">
    <button
      v-for="tab in TABS"
      :key="tab.key"
      type="button"
      :class="[
        'flex items-center gap-2 py-2.5 px-4 rounded-md text-sm font-bold transition-colors',
        admin.screen === tab.key
          ? theme.grayscale
            ? 'bg-white text-from'
            : 'bg-main text-mainText'
          : 'text-white/50 bg-white/5 hover:bg-white/10 hover:text-white',
      ]"
      @click="admin.screen = tab.key"
    >
      <component :is="tab.icon" class="size-4 min-w-4" />
      <span>{{ tab.label }}</span>
    </button>
  </nav>
</template>
