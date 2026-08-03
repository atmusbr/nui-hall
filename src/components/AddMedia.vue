<script setup>
import { ref } from "vue";
import { useHallStore } from "@stores/hall";
import { theme } from "@stores/theme";
import {
  fetchMediaMeta,
  detectYoutubePlaylistId,
  resolveYoutubePlaylist,
} from "@utils/format";
import PlaylistModal from "@components/PlaylistModal.vue";
import PlusSign from "@icons/PlusSign.vue";

const QUEUE_LIMIT = 50;

const hall = useHallStore();

const urlText = ref("");
const modalOpen = ref(false);
const loading = ref(false);
const detected = ref(null);
const pendingSingleUrl = ref("");

async function addSingle(url) {
  const meta = await fetchMediaMeta(url);
  hall.addUrl(url, meta);
}

async function submit() {
  const url = urlText.value.trim();
  if (!url) return;

  if (hall.queue.length >= QUEUE_LIMIT) {
    hall.addToast(
      hall.lang.queueLimitReached || "A playlist já está cheia demais.",
    );
    return;
  }

  try {
    new URL(url);
  } catch {
    hall.addToast(hall.lang.invalidUrl || "URL inválida.");
    return;
  }

  const playlistId = detectYoutubePlaylistId(url);
  if (playlistId) {
    pendingSingleUrl.value = url;
    modalOpen.value = true;
    loading.value = true;
    detected.value = null;
    try {
      detected.value = await resolveYoutubePlaylist(playlistId);
    } catch {
      modalOpen.value = false;
      hall.addToast("Não foi possível recuperar a playlist");
    } finally {
      loading.value = false;
    }
    return;
  }

  await addSingle(url);
  urlText.value = "";
}

function closeModal() {
  modalOpen.value = false;
}

async function onAddSingleFromModal() {
  await addSingle(pendingSingleUrl.value);
  urlText.value = "";
  modalOpen.value = false;
}

function onAddBatchFromModal() {
  if (!detected.value) return;
  const remaining = QUEUE_LIMIT - hall.queue.length;
  const videos = detected.value.videos.slice(
    0,
    Math.min(detected.value.videos.length, remaining),
  );
  hall.addUrlBatch(videos);
  urlText.value = "";
  modalOpen.value = false;
}
</script>

<template>
  <div class="flex items-center gap-2.5">
    <input
      v-model="urlText"
      type="text"
      :placeholder="hall.lang.allUrlPlaceholder || 'URL (Youtube/Twitch)'"
      class="flex-1 h-11 bg-white/[0.03] ring-1 ring-white/5 rounded-md px-4 placeholder:text-white/40 transition-colors focus:ring-1"
      :class="theme.grayscale ? 'focus:ring-white' : 'focus:ring-main'"
      @keyup.enter="submit"
      @focus="hall.inputFocus"
      @blur="hall.inputBlur"
    />
    <button
      type="button"
      class="size-11 min-w-11 rounded-md flex items-center justify-center transition-colors"
      :class="theme.grayscale ? 'bg-white text-from' : 'bg-main text-mainText'"
      @click="submit"
    >
      <PlusSign class="size-4" />
    </button>
  </div>

  <PlaylistModal
    :open="modalOpen"
    :loading="loading"
    :detected="detected"
    :remaining="QUEUE_LIMIT - hall.queue.length"
    @close="closeModal"
    @add-single="onAddSingleFromModal"
    @add-batch="onAddBatchFromModal"
  />
</template>
