<script setup>
/**
 * Tela "Fila": a fila da instância selecionada, carregada sob demanda.
 *
 * A fila não vem no snapshot periódico (seriam 21 áreas x até 50 entradas a cada
 * 2s). O snapshot traz apenas `QueueCount`, que é observado aqui como sinal de
 * invalidação — quando muda, a fila é recarregada.
 */
import { ref, watch, onMounted, computed } from "vue";
import {
  admin,
  selectedLive,
  selectedArea,
  patchLive,
  setQueue,
  pushDialog,
  popDialog,
} from "@stores/admin";
import { theme } from "@stores/theme";
import { formatTime, resolveTitle, resolveThumbnailUrl } from "@utils/format";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import AreaSidebar from "@components/AreaSidebar.vue";
import AdminTabs from "@components/AdminTabs.vue";
import Container from "@components/Container.vue";
import ActionButton from "@components/ActionButton.vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import Empty from "@components/Empty.vue";
import AdminAddMediaDialog from "@components/AdminAddMediaDialog.vue";
import ApplyPlaylistDialog from "@components/ApplyPlaylistDialog.vue";
import Play from "@icons/Play.vue";
import Trash from "@icons/Trash.vue";
import PlusSign from "@icons/PlusSign.vue";
import Playlist from "@icons/Playlist.vue";
import PlayersLine from "@icons/PlayersLine.vue";

const busy = ref(false);
const loading = ref(false);
const confirmClear = ref(false);
const showAddMedia = ref(false);
const showApplyPlaylist = ref(false);
const showSaveAsPlaylist = ref(false);
const playlistName = ref("");

const entries = computed(() => admin.queue.Entries);

const remaining = computed(() =>
  Math.max(0, admin.settings.QueueLimit - entries.value.length),
);

async function loadQueue() {
  if (!admin.selectedKey) {
    setQueue(null);
    return;
  }

  loading.value = true;
  try {
    const response = await fetchNui("Queue", { Key: admin.selectedKey });
    setQueue(response || null);
  } finally {
    loading.value = false;
  }
}

onMounted(loadQueue);
watch(() => admin.selectedKey, loadQueue);
watch(() => selectedLive.value?.QueueCount, loadQueue);

async function send(callback, payload) {
  if (busy.value || !admin.selectedKey) return null;

  busy.value = true;
  try {
    const response = await fetchNui(callback, {
      Key: admin.selectedKey,
      ...payload,
    });

    if (response?.Live) patchLive(response.Live);
    if (response?.Queue) {
      setQueue({ Key: admin.selectedKey, Queue: response.Queue });
    }

    if (response && response.Success === false) {
      notify({
        type: "vermelho",
        title: "Hall",
        text: response.Message || "Não foi possível concluir a ação.",
      });
    } else if (response?.Message) {
      notify({ type: "verde", title: "Hall", text: response.Message });
    }

    return response;
  } finally {
    busy.value = false;
  }
}

const queueAction = (action, position) =>
  send("QueueAction", { Action: action, Position: position });

// Refs de topo são desembrulhadas no template, então os handlers precisam ser
// nomeados — passar o ref como argumento entregaria o valor, não a referência.
const DIALOGS = {
  clear: confirmClear,
  addMedia: showAddMedia,
  applyPlaylist: showApplyPlaylist,
  saveAsPlaylist: showSaveAsPlaylist,
};

function openDialog(name) {
  DIALOGS[name].value = true;
  pushDialog();
}

function closeDialog(name) {
  DIALOGS[name].value = false;
  popDialog();
}

async function clearQueue() {
  closeDialog("clear");
  await queueAction("clear");
}

async function onAddMedia(added) {
  closeDialog("addMedia");
  if (!added.length) return;

  await send("QueueAdd", { Entries: added });
}

function openSaveAsPlaylist() {
  playlistName.value = selectedLive.value?.Name
    ? `${selectedLive.value.Name} — fila`
    : "";
  openDialog("saveAsPlaylist");
}

async function saveAsPlaylist() {
  if (busy.value || !selectedArea.value) return;

  busy.value = true;
  try {
    const response = await fetchNui("SavePlaylist", {
      AreaId: selectedArea.value.AreaId,
      Name: playlistName.value,
      Entries: entries.value.map((entry) => ({
        Url: entry.Url,
        Title: entry.Title,
        ThumbnailUrl: entry.ThumbnailUrl,
        ThumbnailTitle: entry.ThumbnailTitle,
        Icon: entry.Icon,
        Duration: entry.Duration,
      })),
    });

    notify({
      type: response?.Success ? "verde" : "vermelho",
      title: "Hall",
      text: response?.Message || "Não foi possível salvar a playlist.",
    });

    if (response?.Success) closeDialog("saveAsPlaylist");
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
    <AreaSidebar />

    <section class="flex-1 flex flex-col gap-4 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="selectedLive" class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              theme.grayscale ? 'text-white/40' : 'text-main',
            ]"
          >
            FILA DE REPRODUÇÃO
          </span>
          <h2 class="text-2xl font-semibold truncate">
            {{ selectedLive.Name }}
          </h2>
          <p class="text-white/40 text-sm">
            {{ entries.length }} de {{ admin.settings.QueueLimit }} itens na
            fila desta área.
          </p>
        </div>
        <div v-else />

        <AdminTabs />
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div v-if="!selectedLive" key="empty" class="flex-1">
          <Empty text="Selecione uma área na lista para gerenciar." />
        </div>
        <div v-else-if="loading" key="loading" class="flex-1">
          <Empty text="Carregando fila" />
        </div>
        <div v-else-if="!entries.length" key="vazia" class="flex-1 flex flex-col gap-4">
          <div class="flex-1">
            <Empty text="A fila desta área está vazia." />
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
                            :class="[
                'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold transition',
                theme.grayscale
                  ? 'bg-white text-from hover:bg-neutral-300'
                  : 'bg-main text-mainText hover:bg-mainHover',
              ]"
              @click="openDialog('addMedia')"
            >
              <PlusSign class="size-4 min-w-4" />
              <span>Adicionar mídia</span>
            </button>

            <button
              type="button"
                            class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75 disabled:opacity-50"
              @click="openDialog('applyPlaylist')"
            >
              <Playlist class="size-4 min-w-4" />
              <span>Aplicar playlist</span>
            </button>

            <button
              type="button"
              :disabled="!entries.length"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75 disabled:opacity-50"
              @click="openSaveAsPlaylist"
            >
              Salvar como playlist
            </button>

            <button
              type="button"
              :disabled="!entries.length"
              class="ml-auto py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-red-500 bg-red-500/10 ring-red-500/20 hover:bg-red-500 hover:text-white"
              @click="openDialog('clear')"
            >
              <Trash class="size-4 min-w-4" />
              <span>Limpar fila</span>
            </button>
          </div>
        </div>

        <div
          v-else
          :key="admin.selectedKey"
          class="flex-1 flex flex-col gap-4 overflow-hidden"
        >
          <div class="grid grid-cols-3 gap-2 shrink-0">
            <div
              class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
            >
              <Playlist class="size-4 min-w-4 text-white/50" />
              <span class="text-sm text-white/70">
                {{ entries.length }}
                {{ entries.length === 1 ? "item" : "itens" }} na fila
              </span>
            </div>
            <div
              class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
            >
              <PlusSign class="size-4 min-w-4 text-white/50" />
              <span class="text-sm text-white/70">
                {{ remaining }} {{ remaining === 1 ? "vaga" : "vagas" }}
              </span>
            </div>
            <div
              class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
            >
              <PlayersLine class="size-4 min-w-4 text-white/50" />
              <span class="text-sm text-white/70">
                {{ selectedLive.PlayerCount }}
                {{ selectedLive.PlayerCount === 1 ? "ocupante" : "ocupantes" }}
              </span>
            </div>
          </div>

          <p
            class="text-xs uppercase tracking-widest font-bold text-white/40 shrink-0"
          >
            Próximas da fila
          </p>

          <TransitionGroup
            tag="div"
            name="list"
            class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-2"
          >
            <Container
              v-for="entry in entries"
              :key="`${entry.Position}_${entry.Url}`"
              class="p-3 flex items-center gap-4"
            >
              <span class="w-6 text-center text-sm text-white/40 font-bold">
                {{ entry.Position }}
              </span>

              <img
                :src="resolveThumbnailUrl(entry.ThumbnailUrl || entry.Url)"
                loading="lazy"
                class="w-16 h-10 min-w-16 rounded object-cover bg-white/5"
              />

              <div class="flex-1 overflow-hidden">
                <p class="truncate text-sm">
                  {{ resolveTitle(entry.ThumbnailTitle, entry.Title, entry.Url) }}
                </p>
                <p class="truncate text-xs text-white/40">
                  {{ formatTime(entry.Duration) }}
                </p>
              </div>

              <ActionButton
                type="primary"
                :icon="Play"
                tooltip="Tocar agora"
                                @click="queueAction('now', entry.Position)"
              />
              <ActionButton
                type="destroy"
                :icon="Trash"
                tooltip="Remover da fila"
                                @click="queueAction('remove', entry.Position)"
              />
            </Container>
          </TransitionGroup>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
                            :class="[
                'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold transition',
                theme.grayscale
                  ? 'bg-white text-from hover:bg-neutral-300'
                  : 'bg-main text-mainText hover:bg-mainHover',
              ]"
              @click="openDialog('addMedia')"
            >
              <PlusSign class="size-4 min-w-4" />
              <span>Adicionar mídia</span>
            </button>

            <button
              type="button"
                            class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75 disabled:opacity-50"
              @click="openDialog('applyPlaylist')"
            >
              <Playlist class="size-4 min-w-4" />
              <span>Aplicar playlist</span>
            </button>

            <button
              type="button"
              :disabled="!entries.length"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75 disabled:opacity-50"
              @click="openSaveAsPlaylist"
            >
              Salvar como playlist
            </button>

            <button
              type="button"
              :disabled="!entries.length"
              class="ml-auto py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-red-500 bg-red-500/10 ring-red-500/20 hover:bg-red-500 hover:text-white"
              @click="openDialog('clear')"
            >
              <Trash class="size-4 min-w-4" />
              <span>Limpar fila</span>
            </button>
          </div>
        </div>
      </Transition>

    </section>

    <Dialog
      :show="confirmClear"
      title="Limpar fila"
      confirm-text="Limpar"
      :icon="Trash"
      @close="closeDialog('clear')"
      @confirm="clearQueue"
    >
      <p class="text-sm text-white/60 text-center">
        Todos os {{ entries.length }} itens da fila de
        <b>{{ selectedLive?.Name }}</b> serão removidos. A mídia que está tocando
        agora não é interrompida.
      </p>
    </Dialog>

    <Dialog
      :show="showSaveAsPlaylist"
      title="Salvar como playlist"
      confirm-text="Salvar"
      :icon="Playlist"
      :loading="busy"
      @close="closeDialog('saveAsPlaylist')"
      @confirm="saveAsPlaylist"
    >
      <div class="space-y-4">
        <Input
          v-model="playlistName"
          label="Nome da playlist"
          placeholder="Ex.: Set de sábado"
        />
        <p class="text-sm text-white/60 text-center">
          Os {{ entries.length }} itens da fila atual serão salvos como uma
          playlist de <b>{{ selectedArea?.Name }}</b
          >.
        </p>
      </div>
    </Dialog>

    <AdminAddMediaDialog
      :show="showAddMedia"
      :remaining="remaining"
      @close="closeDialog('addMedia')"
      @add="onAddMedia"
    />

    <ApplyPlaylistDialog
      :show="showApplyPlaylist"
      :area-id="selectedArea?.AreaId"
      @close="closeDialog('applyPlaylist')"
      @applied="closeDialog('applyPlaylist')"
    />
  </div>
</template>
