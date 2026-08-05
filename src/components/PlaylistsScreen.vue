<script setup>
/**
 * Tela "Playlists": listas de reprodução persistidas por área (KVP "playlists"
 * no server), independentes da fila em execução.
 *
 * Adicionar/remover música não são callbacks próprios — o formulário edita as
 * entradas localmente e salva a playlist inteira num único SavePlaylist, do
 * mesmo jeito que o painel de crafting reescreve as receitas de um modo.
 */
import { ref, computed, watch } from "vue";
import {
  admin,
  areaById,
  upsertPlaylist,
  removePlaylistLocal,
  pushDialog,
  popDialog,
} from "@stores/admin";
import { theme } from "@stores/theme";
import { formatTime, resolveTitle, resolveThumbnailUrl } from "@utils/format";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import AdminTabs from "@components/AdminTabs.vue";
import Container from "@components/Container.vue";
import Dropdown from "@components/Dropdown.vue";
import Input from "@components/Input.vue";
import Dialog from "@components/Dialog.vue";
import Empty from "@components/Empty.vue";
import ActionButton from "@components/ActionButton.vue";
import AdminAddMediaDialog from "@components/AdminAddMediaDialog.vue";
import ApplyPlaylistDialog from "@components/ApplyPlaylistDialog.vue";
import ChevronDown from "@icons/ChevronDown.vue";
import PlusSign from "@icons/PlusSign.vue";
import Trash from "@icons/Trash.vue";
import Playlist from "@icons/Playlist.vue";

const busy = ref(false);
const form = ref(null);
const confirmDelete = ref(false);
const showAddMedia = ref(false);
const showApply = ref(false);

const areaId = computed({
  get: () => admin.selectedPlaylistArea,
  set: (value) => {
    admin.selectedPlaylistArea = value;
    admin.selectedPlaylistId = null;
    form.value = null;
  },
});

const areaName = computed(
  () => areaById.value[areaId.value]?.Name ?? "Selecione uma área",
);

const playlists = computed(() => admin.playlists[areaId.value] ?? []);

const remaining = computed(() =>
  Math.max(0, admin.settings.PlaylistLimit - (form.value?.Entries.length ?? 0)),
);

watch(
  () => admin.selectedPlaylistId,
  (id) => {
    if (!id) return;

    const playlist = playlists.value.find((item) => item.Id === id);
    if (!playlist) return;

    // Cópia profunda: o form é rascunho até o Salvar, não pode mutar o store.
    form.value = {
      Id: playlist.Id,
      Name: playlist.Name,
      Entries: playlist.Entries.map((entry) => ({ ...entry })),
    };
  },
);

function selectPlaylist(id) {
  admin.selectedPlaylistId = id;
}

function newPlaylist() {
  admin.selectedPlaylistId = null;
  form.value = { Id: null, Name: "", Entries: [] };
}

function cancel() {
  admin.selectedPlaylistId = null;
  form.value = null;
}

// Refs de topo são desembrulhadas no template, então os handlers precisam ser
// nomeados — passar o ref como argumento entregaria o valor, não a referência.
const DIALOGS = {
  delete: confirmDelete,
  addMedia: showAddMedia,
  apply: showApply,
};

function openDialog(name) {
  DIALOGS[name].value = true;
  pushDialog();
}

function closeDialog(name) {
  DIALOGS[name].value = false;
  popDialog();
}

function onAddMedia(entries) {
  closeDialog("addMedia");
  if (!form.value || !entries.length) return;

  form.value.Entries.push(...entries);
}

function removeEntry(index) {
  form.value.Entries.splice(index, 1);
}

async function save() {
  if (busy.value || !form.value || !areaId.value) return;

  busy.value = true;
  try {
    const response = await fetchNui("SavePlaylist", {
      AreaId: areaId.value,
      Id: form.value.Id ?? undefined,
      Name: form.value.Name,
      Entries: form.value.Entries,
    });

    notify({
      type: response?.Success ? "verde" : "vermelho",
      title: "Hall",
      text: response?.Message || "Não foi possível salvar a playlist.",
    });

    if (response?.Success) {
      upsertPlaylist(response.AreaId, response.Playlist);
      admin.selectedPlaylistId = response.Playlist.Id;
      form.value.Id = response.Playlist.Id;
    }
  } finally {
    busy.value = false;
  }
}

async function remove() {
  closeDialog("delete");

  if (busy.value || !form.value?.Id) return;

  busy.value = true;
  try {
    const response = await fetchNui("DeletePlaylist", {
      AreaId: areaId.value,
      Id: form.value.Id,
    });

    notify({
      type: response?.Success ? "verde" : "vermelho",
      title: "Hall",
      text: response?.Message || "Não foi possível excluir a playlist.",
    });

    if (response?.Success) {
      removePlaylistLocal(areaId.value, form.value.Id);
      form.value = null;
    }
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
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
          <Playlist class="size-5" />
        </div>
        <div class="min-w-0">
          <h1 class="text-lg font-bold leading-4">HALL</h1>
          <span class="text-xs text-white/40 font-bold leading-4">
            PAINEL ADMINISTRATIVO
          </span>
        </div>
      </div>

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
              Área
            </label>
            <div class="flex items-center gap-2">
              <p class="flex-1 truncate">{{ areaName }}</p>
              <ChevronDown class="text-white/40 size-4 min-w-4" />
            </div>
          </Container>
        </template>
        <template #content="{ close }">
          <div
            class="bg-from ring-1 p-2 ring-white/5 rounded-lg mt-1 space-y-1 max-h-80 overflow-y-auto scrollbar-hide"
          >
            <button
              v-for="area in admin.areas"
              :key="area.AreaId"
              type="button"
              class="w-full text-left rounded px-3 py-2 text-sm transition-colors hover:bg-white/10"
              @click="
                areaId = area.AreaId;
                close();
              "
            >
              {{ area.Name }}
            </button>
          </div>
        </template>
      </Dropdown>

      <div class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide">
        <Empty v-if="!playlists.length" text="Nenhuma playlist nesta área." />

        <div v-else class="space-y-2">
          <button
            v-for="item in playlists"
            :key="item.Id"
            type="button"
            :class="[
              'w-full flex items-center gap-2 py-3 px-4 rounded-md text-left ring-1 transition',
              admin.selectedPlaylistId === item.Id
                ? theme.grayscale
                  ? 'bg-white text-from'
                  : 'bg-main text-mainText'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            :disabled="admin.selectedPlaylistId === item.Id"
            @click="selectPlaylist(item.Id)"
          >
            <span class="min-w-0 flex flex-col gap-0.5">
              <p class="truncate">{{ item.Name }}</p>
              <p class="text-xs opacity-50">{{ item.Count }} música(s)</p>
            </span>
          </button>
        </div>
      </div>

      <button
        type="button"
        :class="[
          'w-full rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold p-3',
          theme.grayscale
            ? 'bg-white text-from hover:bg-neutral-300'
            : 'bg-main text-mainText hover:bg-mainHover',
        ]"
        @click="newPlaylist"
      >
        <PlusSign class="size-4 min-w-4" />
        <span>Adicionar</span>
      </button>
    </div>

    <section class="flex-1 flex flex-col gap-4 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="form" class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              theme.grayscale ? 'text-white/40' : 'text-main',
            ]"
          >
            {{ form.Id ? "PLAYLIST" : "NOVA PLAYLIST" }}
          </span>
          <h2 class="text-2xl font-semibold truncate">
            {{ form.Name || "Criar playlist" }}
          </h2>
          <p class="text-white/40 text-sm">
            Monte a lista de reprodução de {{ areaName }} e aplique na fila
            quando quiser.
          </p>
        </div>
        <div v-else />

        <AdminTabs />
      </div>

      <Transition name="fade-fast" mode="out-in">
      <div v-if="!form" key="empty" class="flex-1">
        <Empty text="Selecione uma playlist na lista para editar ou crie uma nova.">
          <button
            type="button"
            :class="[
              'rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold py-2 px-4',
              theme.grayscale
                ? 'bg-white text-from hover:bg-neutral-300'
                : 'bg-main text-mainText hover:bg-mainHover',
            ]"
            @click="newPlaylist"
          >
            <PlusSign class="size-4 min-w-4" />
            <span>Adicionar</span>
          </button>
        </Empty>
      </div>


        <div
          v-else
          :key="form.Id ?? 'nova'"
          class="flex-1 flex flex-col gap-4 overflow-hidden"
        >
          <Input v-model="form.Name" label="Nome da playlist" />

          <div class="grid grid-cols-2 gap-2 shrink-0">
            <div
              class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
            >
              <Playlist class="size-4 min-w-4 text-white/50" />
              <span class="text-sm text-white/70">
                {{ form.Entries.length }}
                {{ form.Entries.length === 1 ? "música" : "músicas" }}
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
          </div>

          <p
            class="text-xs uppercase tracking-widest font-bold text-white/40 shrink-0"
          >
            Músicas
          </p>

          <div
            v-if="!form.Entries.length"
            class="flex items-center justify-center py-3 px-3 rounded-md border border-dashed border-white/10 text-white/30 text-xs text-center"
          >
            <span>Nenhuma música nesta playlist ainda.</span>
          </div>

          <TransitionGroup
            v-else
            tag="div"
            name="list"
            class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-2"
          >
            <Container
              v-for="(entry, index) in form.Entries"
              :key="`${index}_${entry.Url}`"
              class="p-3 flex items-center gap-4"
            >
              <span class="w-6 text-center text-sm text-white/40 font-bold">
                {{ index + 1 }}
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
                type="destroy"
                :icon="Trash"
                tooltip="Remover da playlist"
                @click="removeEntry(index)"
              />
            </Container>
          </TransitionGroup>

          <div class="flex items-center justify-between gap-2 shrink-0">
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75 disabled:opacity-50"
                @click="openDialog('addMedia')"
              >
                <PlusSign class="size-4 min-w-4" />
                <span>Adicionar mídia</span>
              </button>

              <button
                v-if="form.Id"
                type="button"
                :class="[
                  'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                  theme.grayscale
                    ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                    : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
                ]"
                @click="openDialog('apply')"
              >
                <Playlist class="size-4 min-w-4" />
                <span>Aplicar na fila</span>
              </button>

              <button
                v-if="form.Id"
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-red-500 bg-red-500/10 ring-red-500/20 hover:bg-red-500 hover:text-white"
                @click="openDialog('delete')"
              >
                <Trash class="size-4 min-w-4" />
                <span>Excluir</span>
              </button>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
                @click="cancel"
              >
                Cancelar
              </button>

              <button
                type="button"
                :disabled="busy"
                :class="[
                  'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold transition',
                  theme.grayscale
                    ? 'bg-white text-from hover:bg-neutral-300'
                    : 'bg-main text-mainText hover:bg-mainHover',
                ]"
                @click="save"
              >
                {{ busy ? "Salvando" : "Salvar" }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </section>


    <Dialog
      :show="confirmDelete"
      title="Excluir playlist"
      confirm-text="Excluir"
      :icon="Trash"
      @close="closeDialog('delete')"
      @confirm="remove"
    >
      <p class="text-sm text-white/60 text-center">
        A playlist <b>{{ form?.Name }}</b> será excluída permanentemente. As
        filas já aplicadas nas áreas não são afetadas.
      </p>
    </Dialog>

    <AdminAddMediaDialog
      :show="showAddMedia"
      :remaining="remaining"
      @close="closeDialog('addMedia')"
      @add="onAddMedia"
    />

    <ApplyPlaylistDialog
      :show="showApply"
      :area-id="areaId"
      :playlist-id="form?.Id"
      @close="closeDialog('apply')"
      @applied="closeDialog('apply')"
    />
  </div>
</template>
