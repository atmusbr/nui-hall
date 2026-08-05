<script setup>
/**
 * Casca do painel administrativo do hall (Ao Vivo / Fila / Playlists). Overlay
 * full-viewport, irmão do fluxo do jogador — nunca entra no MediaPage, cuida da
 * própria visibilidade via AdminOpen/AdminClose e não depende de `hall.visible`.
 *
 * Diferente dos demais painéis do projeto, não chama `registerTheme`: o hall
 * aplica a cor principal em App.vue (`applyMainColor`), e aqui só consumimos
 * `theme.grayscale`. O ícone decorativo é o Scribble (marca do hall), não o
 * Creative genérico.
 */
import { admin, setLive, upsertPlaylist, removePlaylistLocal } from "@stores/admin";
import { theme } from "@stores/theme";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyboard } from "@composables/useKeyboard";
import fetchNui from "@utils/fetchNui";
import Scribble from "@icons/Scribble.vue";
import LiveScreen from "@components/LiveScreen.vue";
import QueueScreen from "@components/QueueScreen.vue";
import PlaylistsScreen from "@components/PlaylistsScreen.vue";

useNuiEvent("AdminOpen", (payload) => {
  admin.lang = payload?.Lang || {};
  admin.areas = payload?.Areas || [];
  admin.playlists = payload?.Playlists || {};
  admin.settings = payload?.Settings || admin.settings;
  admin.search = "";
  admin.openDialogs = 0;

  setLive(payload?.Live);

  if (!admin.selectedKey && admin.live.length) {
    admin.selectedKey = admin.live[0].Key;
  }

  if (!admin.selectedPlaylistArea && admin.areas.length) {
    admin.selectedPlaylistArea = admin.areas[0].AreaId;
  }

  admin.isOpen = true;
});

useNuiEvent("AdminClose", () => {
  admin.isOpen = false;
});

useNuiEvent("LiveUpdate", (live) => setLive(live));
useNuiEvent("PlaylistUpdated", (data) =>
  upsertPlaylist(data?.AreaId, data?.Playlist),
);
useNuiEvent("PlaylistRemoved", (data) =>
  removePlaylistLocal(data?.AreaId, data?.Id),
);

function close() {
  admin.isOpen = false;
  fetchNui("AdminClose", {});
}

useKeyboard("Escape", () => {
  // Não fecha o painel por cima de um dialog local — o dialog filho é fechado
  // pelo próprio X ou clique fora.
  if (admin.isOpen && admin.openDialogs === 0) close();
});
</script>

<template>
  <div
    :class="[
      'absolute inset-0 size-full flex items-center justify-center',
      admin.isOpen ? 'pointer-events-auto' : 'pointer-events-none',
    ]"
  >
    <Transition name="fade">
      <div
        v-if="admin.isOpen"
        class="absolute z-0 top-0 left-0 size-full bg-default pointer-events-none"
      >
        <div class="opacity-50">
          <Scribble
            :class="[
              'absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Scribble
            :class="[
              'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Scribble
            :class="[
              'absolute -bottom-[14.5rem] -right-[12rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Scribble
            :class="[
              'absolute -bottom-[12.5rem] -right-[5.75rem] w-[36rem] h-[35rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[20.5rem] -right-[17.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
        </div>
      </div>
    </Transition>

    <Transition name="zoom">
      <div
        v-if="admin.isOpen"
        class="relative w-[87rem] h-[51rem] rounded-2xl p-10 flex items-stretch gap-8 bg-from/90 ring-1 ring-white/10 overflow-hidden"
      >
        <!-- Sem Transition na troca de tela: a sidebar é parte da tela, e animá-la
             junto faria a lista de áreas piscar a cada clique nas abas. Cada tela
             anima só o próprio conteúdo (fade-fast com :key), como nos outros painéis. -->
        <PlaylistsScreen v-if="admin.screen === 'playlists'" />
        <QueueScreen v-else-if="admin.screen === 'queue'" />
        <LiveScreen v-else />
      </div>
    </Transition>
  </div>
</template>
