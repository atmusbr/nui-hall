<script setup>
/**
 * Dialog de aplicação de uma playlist salva na fila de uma instância viva.
 *
 * A instância de destino é escolhida aqui (pode não ser a mesma que está
 * selecionada nas telas), e o modo define se a fila atual é substituída ou se a
 * playlist é anexada ao final.
 */
import { ref, computed, watch } from "vue";
import { admin, patchLive, setQueue } from "@stores/admin";
import { theme } from "@stores/theme";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import Dialog from "@components/Dialog.vue";
import Dropdown from "@components/Dropdown.vue";
import Container from "@components/Container.vue";
import ChevronDown from "@icons/ChevronDown.vue";
import Playlist from "@icons/Playlist.vue";

const props = defineProps({
  show: { type: Boolean, default: false },
  areaId: {},
  // Quando informado, a playlist já vem escolhida (fluxo da tela de Playlists).
  playlistId: {},
});
const emit = defineEmits(["close", "applied"]);

const MODES = [
  { key: "append", label: "Anexar ao final da fila" },
  { key: "replace", label: "Substituir a fila atual" },
];

const selectedPlaylist = ref(null);
const targetKey = ref(null);
const mode = ref("append");
const loading = ref(false);

const playlists = computed(() => admin.playlists[props.areaId] ?? []);

// Só faz sentido aplicar numa instância viva daquela mesma área.
const targets = computed(() =>
  admin.live.filter((entry) => entry.AreaId === props.areaId),
);

const modeLabel = computed(
  () => MODES.find((item) => item.key === mode.value)?.label ?? "",
);

const targetLabel = computed(() => {
  const target = targets.value.find((entry) => entry.Key === targetKey.value);
  if (!target) return "Selecione a instância";

  return target.BucketId === 0
    ? target.Name
    : `${target.Name} · Bucket ${target.BucketId}`;
});

const playlistLabel = computed(
  () =>
    playlists.value.find((item) => item.Id === selectedPlaylist.value)?.Name ??
    "Selecione a playlist",
);

watch(
  () => props.show,
  (open) => {
    if (!open) return;

    selectedPlaylist.value = props.playlistId ?? playlists.value[0]?.Id ?? null;
    targetKey.value =
      targets.value.find((entry) => entry.Key === admin.selectedKey)?.Key ??
      targets.value[0]?.Key ??
      null;
    mode.value = "append";
  },
);

async function apply() {
  if (loading.value || !selectedPlaylist.value || !targetKey.value) {
    notify({
      type: "vermelho",
      title: "Hall",
      text: "Selecione a playlist e a instância de destino.",
    });
    return;
  }

  loading.value = true;
  try {
    const response = await fetchNui("ApplyPlaylist", {
      AreaId: props.areaId,
      Id: selectedPlaylist.value,
      Key: targetKey.value,
      Mode: mode.value,
    });

    if (response?.Live) patchLive(response.Live);
    if (response?.Queue) {
      setQueue({ Key: targetKey.value, Queue: response.Queue });
    }

    notify({
      type: response?.Success ? "verde" : "vermelho",
      title: "Hall",
      text: response?.Message || "Não foi possível aplicar a playlist.",
    });

    if (response?.Success) emit("applied", response);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <Dialog
    :show="show"
    title="Aplicar playlist"
    confirm-text="Aplicar"
    :icon="Playlist"
    :loading="loading"
    @close="emit('close')"
    @confirm="apply"
  >
    <div class="space-y-4">
      <Dropdown v-if="!playlistId">
        <template #trigger="{ isOpen }">
          <Container
            :class="[
              'relative z-0 w-full pl-5 pr-5 pt-7 pb-3 transition',
              isOpen ? (theme.grayscale ? '!ring-white' : '!ring-main') : '',
            ]"
          >
            <label
              class="absolute top-3 left-5 text-white/40 text-xs font-bold pointer-events-none"
            >
              Playlist
            </label>
            <div class="flex items-center gap-2">
              <p class="flex-1 truncate">{{ playlistLabel }}</p>
              <ChevronDown class="text-white/40 size-4 min-w-4" />
            </div>
          </Container>
        </template>
        <template #content="{ close }">
          <div class="bg-from ring-1 p-2 ring-white/5 rounded-lg mt-1 space-y-1">
            <button
              v-for="item in playlists"
              :key="item.Id"
              type="button"
              class="w-full text-left rounded px-3 py-2 text-sm transition-colors hover:bg-white/10"
              @click="
                selectedPlaylist = item.Id;
                close();
              "
            >
              {{ item.Name }}
              <span class="text-white/50">({{ item.Count }})</span>
            </button>
            <p
              v-if="!playlists.length"
              class="px-3 py-2 text-sm text-white/40"
            >
              Nenhuma playlist salva nesta área.
            </p>
          </div>
        </template>
      </Dropdown>

      <Dropdown>
        <template #trigger="{ isOpen }">
          <Container
            :class="[
              'relative z-0 w-full pl-5 pr-5 pt-7 pb-3 transition',
              isOpen ? (theme.grayscale ? '!ring-white' : '!ring-main') : '',
            ]"
          >
            <label
              class="absolute top-3 left-5 text-white/40 text-xs font-bold pointer-events-none"
            >
              Instância de destino
            </label>
            <div class="flex items-center gap-2">
              <p class="flex-1 truncate">{{ targetLabel }}</p>
              <ChevronDown class="text-white/40 size-4 min-w-4" />
            </div>
          </Container>
        </template>
        <template #content="{ close }">
          <div class="bg-from ring-1 p-2 ring-white/5 rounded-lg mt-1 space-y-1">
            <button
              v-for="entry in targets"
              :key="entry.Key"
              type="button"
              class="w-full text-left rounded px-3 py-2 text-sm transition-colors hover:bg-white/10"
              @click="
                targetKey = entry.Key;
                close();
              "
            >
              {{ entry.Name }}
              <span v-if="entry.BucketId !== 0" class="text-white/50">
                · Bucket {{ entry.BucketId }}
              </span>
            </button>
            <p v-if="!targets.length" class="px-3 py-2 text-sm text-white/40">
              Nenhuma instância viva desta área.
            </p>
          </div>
        </template>
      </Dropdown>

      <Dropdown>
        <template #trigger="{ isOpen }">
          <Container
            :class="[
              'relative z-0 w-full pl-5 pr-5 pt-7 pb-3 transition',
              isOpen ? (theme.grayscale ? '!ring-white' : '!ring-main') : '',
            ]"
          >
            <label
              class="absolute top-3 left-5 text-white/40 text-xs font-bold pointer-events-none"
            >
              Modo
            </label>
            <div class="flex items-center gap-2">
              <p class="flex-1 truncate">{{ modeLabel }}</p>
              <ChevronDown class="text-white/40 size-4 min-w-4" />
            </div>
          </Container>
        </template>
        <template #content="{ close }">
          <div class="bg-from ring-1 p-2 ring-white/5 rounded-lg mt-1 space-y-1">
            <button
              v-for="item in MODES"
              :key="item.key"
              type="button"
              class="w-full text-left rounded px-3 py-2 text-sm transition-colors hover:bg-white/10"
              @click="
                mode = item.key;
                close();
              "
            >
              {{ item.label }}
            </button>
          </div>
        </template>
      </Dropdown>
    </div>
  </Dialog>
</template>
