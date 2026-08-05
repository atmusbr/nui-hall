<script setup>
/**
 * Dialog de adição de mídia do painel administrativo. Reaproveita a mesma
 * mecânica de resolução do fluxo do jogador (`AddMedia.vue`): detecta playlist
 * do YouTube pela URL e resolve a lista inteira, ou busca só os metadados
 * oEmbed de um vídeo único.
 *
 * Não fala com o Lua: emite `add` com as entradas já normalizadas no formato
 * que os callbacks QueueAdd/SavePlaylist esperam (PascalCase). Quem consome
 * decide se manda pra fila ou pro formulário de playlist.
 */
import { ref, watch } from "vue";
import {
  fetchMediaMeta,
  detectYoutubePlaylistId,
  resolveYoutubePlaylist,
} from "@utils/format";
import { notify } from "@stores/notifications";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import PlusSign from "@icons/PlusSign.vue";

const props = defineProps({
  show: { type: Boolean, default: false },
  // Limite restante de itens; a resolução de playlist é cortada nesse teto.
  remaining: { default: 50 },
});
const emit = defineEmits(["close", "add"]);

const url = ref("");
const loading = ref(false);

watch(
  () => props.show,
  (open) => {
    if (open) {
      url.value = "";
      loading.value = false;
    }
  },
);

function normalize(entry) {
  return {
    Url: entry.url,
    Title: entry.title ?? null,
    ThumbnailUrl: entry.thumbnailUrl ?? null,
    ThumbnailTitle: entry.title ?? null,
    Icon: "fas fa-film icon",
    Duration: entry.duration ?? null,
  };
}

async function submit() {
  const value = url.value.trim();
  if (!value || loading.value) return;

  try {
    new URL(value);
  } catch {
    notify({ type: "vermelho", title: "Hall", text: "URL inválida." });
    return;
  }

  loading.value = true;
  try {
    const playlistId = detectYoutubePlaylistId(value);

    if (playlistId) {
      const playlist = await resolveYoutubePlaylist(playlistId);
      const videos = playlist.videos.slice(0, Math.max(0, props.remaining));

      emit("add", videos.map(normalize));
      return;
    }

    const meta = await fetchMediaMeta(value);
    emit("add", [
      normalize({
        url: value,
        title: meta?.title ?? null,
        thumbnailUrl: meta?.thumbnailUrl ?? null,
      }),
    ]);
  } catch {
    notify({
      type: "vermelho",
      title: "Hall",
      text: "Não foi possível recuperar a mídia.",
    });
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <Dialog
    :show="show"
    title="Adicionar mídia"
    confirm-text="Adicionar"
    :icon="PlusSign"
    :loading="loading"
    @close="emit('close')"
    @confirm="submit"
  >
    <div class="space-y-4">
      <Input
        v-model="url"
        label="URL (Youtube/Twitch)"
        placeholder="https://www.youtube.com/watch?v=..."
        @keyup.enter="submit"
      />
      <p class="text-sm text-white/50">
        Links de playlist do YouTube são expandidos automaticamente, respeitando
        o limite restante de {{ remaining }} itens.
      </p>
    </div>
  </Dialog>
</template>
