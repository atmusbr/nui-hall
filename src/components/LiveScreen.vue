<script setup>
/**
 * Tela "Ao Vivo": estado em tempo real da área selecionada e todas as ações de
 * força do admin (reprodução, ocupantes, efeitos e telas).
 *
 * Toda ação devolve `Live` na resposta, aplicado na hora via `patchLive` — o
 * broadcast periódico (2s) é só a rede de segurança, não a fonte do feedback.
 */
import { ref, computed } from "vue";
import {
  admin,
  selectedLive,
  selectedArea,
  patchLive,
  pushDialog,
  popDialog,
} from "@stores/admin";
import { theme } from "@stores/theme";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import AreaSidebar from "@components/AreaSidebar.vue";
import AdminTabs from "@components/AdminTabs.vue";
import AdminPlayer from "@components/AdminPlayer.vue";
import Dialog from "@components/Dialog.vue";
import Empty from "@components/Empty.vue";
import vTooltip from "@directives/tooltip";
import PlayersLine from "@icons/PlayersLine.vue";
import Playlist from "@icons/Playlist.vue";
import RemoteControl from "@icons/RemoteControl.vue";
import RefreshCw from "@icons/RefreshCw.vue";
import AppWindow from "@icons/AppWindow.vue";
import Headphones from "@icons/Headphones.vue";
import Repeat from "@icons/Repeat.vue";
import CloudFog from "@icons/CloudFog.vue";
import Fireworks from "@icons/Fireworks.vue";
import Bulb from "@icons/Bulb.vue";
import Colors from "@icons/Colors.vue";
import AudioWave from "@icons/AudioWave.vue";
import Drama from "@icons/Drama.vue";
import Video from "@icons/Video.vue";
import Tv from "@icons/Tv.vue";
import MapPin from "@icons/MapPin.vue";
import Trash from "@icons/Trash.vue";

const busy = ref(false);
const confirmKick = ref(false);

// Só estes existem de fato em areaData[key].settings — os de veículo são
// controlados pelo sistema de Scenes local do client, não pelo server.
const SETTINGS = [
  { key: "bassSmoke", icon: CloudFog, requires: "HasBassSmoke" },
  { key: "bassSparklers", icon: Fireworks, requires: "HasBassSparklers" },
  { key: "whiteSpotlights", icon: Bulb, requires: "HasSpotlights" },
  { key: "dynamicSpotlights", icon: Colors, requires: "HasSpotlights" },
  { key: "photorythmicSpotlights", icon: AudioWave, requires: "HasSpotlights" },
  { key: "scenesEnabled", icon: Drama, requires: null },
  { key: "videoToggle", icon: Video, requires: null },
];

// Disparos momentâneos e controle das telas — mesma linguagem visual dos
// efeitos, mas sem estado ligado/desligado.
const TRIGGERS = [
  { key: "smoke", label: "Fumaça", icon: CloudFog, requires: "HasSmokers" },
  { key: "sparklers", label: "Faíscas", icon: Fireworks, requires: "HasSparklers" },
  { key: "screensAdvance", label: "Avançar", icon: Tv, requires: "HasScreens" },
  { key: "screensRetract", label: "Recolher", icon: Tv, requires: "HasScreens" },
  { key: "screensReset", label: "Resetar", icon: Tv, requires: "HasScreens" },
];

// config.lang não tem rótulo para estes dois — o painel é quem nomeia.
const SETTING_FALLBACK = {
  scenesEnabled: "Cenas ativadas",
  videoToggle: "Alternar vídeo",
};

const SCREEN_STATE_LABEL = {
  advanced: "Telas avançadas",
  advancing: "Avançando",
  retracting: "Recolhendo",
  retracted: "Telas recolhidas",
  none: "Sem telas",
};

const maxVolume = computed(() => selectedArea.value?.MaxVolumePercent ?? 100);

function label(key) {
  return admin.lang[key] || SETTING_FALLBACK[key] || key;
}

/**
 * Recursos que a área não possui fisicamente (sem holofotes, sem telas...) são
 * ocultados, não desabilitados: um botão morto só ocupa espaço e não informa
 * nada que o próprio sumiço já não diga.
 */
function supports(entry) {
  if (!entry.requires) return true;
  return selectedArea.value?.[entry.requires] === true;
}

const availableSettings = computed(() => SETTINGS.filter(supports));
const availableTriggers = computed(() => TRIGGERS.filter(supports));

/**
 * Papéis de um ocupante, como chips com ícone. São acumulativos: o mesmo player
 * costuma ser controlador e sincronizador ao mesmo tempo. "Ouvinte" só aparece
 * quando não há nenhum outro, para o card nunca ficar sem chip.
 */
function roles(player) {
  const list = [];

  if (player.IsController) {
    list.push({
      key: "controller",
      label: "Controlador",
      icon: RemoteControl,
      tooltip: "Controlador — tem o controle da reprodução desta área",
      classes: "text-emerald-400 bg-emerald-400/10 ring-emerald-400/20",
    });
  }

  if (player.IsUpdater) {
    list.push({
      key: "updater",
      label: "Sincronizador",
      icon: RefreshCw,
      tooltip: "Sincronizador — reporta ao servidor o tempo e a duração da mídia",
      classes: "text-indigo-400 bg-indigo-400/10 ring-indigo-400/20",
    });
  }

  if (player.HasPanel) {
    list.push({
      key: "panel",
      label: "Painel aberto",
      icon: AppWindow,
      tooltip: "Painel aberto — está com a interface do hall aberta",
      classes: "text-white/70 bg-white/5 ring-white/10",
    });
  }

  if (!list.length) {
    list.push({
      key: "listener",
      label: "Ouvinte",
      icon: Headphones,
      tooltip: "Ouvinte — está na área, apenas ouvindo",
      classes: "text-white/30 bg-white/[0.025] ring-white/5",
    });
  }

  return list;
}

/** Todo callback de ação retorna { Success, Message, Live } — tratamento único. */
async function send(callback, payload) {
  if (busy.value || !selectedLive.value) return null;

  busy.value = true;
  try {
    const response = await fetchNui(callback, {
      Key: selectedLive.value.Key,
      ...payload,
    });

    if (response?.Live) patchLive(response.Live);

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

const media = (action, value) => send("Media", { Action: action, Value: value });
const effects = (action, setting) =>
  send("Effects", { Action: action, Setting: setting });

function openKickDialog() {
  confirmKick.value = true;
  pushDialog();
}

function closeKickDialog() {
  confirmKick.value = false;
  popDialog();
}

async function kickController() {
  closeKickDialog();
  await send("KickController", {});
}

async function goToArea() {
  if (!selectedLive.value) return;
  await fetchNui("GoToArea", { AreaId: selectedLive.value.AreaId });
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
            {{ selectedLive.Media.Playing ? "ÁREA ATIVA" : "ÁREA OCIOSA" }}
          </span>
          <h2 class="text-2xl font-semibold truncate">
            {{ selectedLive.Name }}
          </h2>
          <p class="text-white/40 text-sm">
            Bucket {{ selectedLive.BucketId }}
            <span v-if="selectedArea?.Permission">
              · {{ selectedArea.Permission }}
            </span>
          </p>
        </div>
        <div v-else />

        <AdminTabs />
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div v-if="!selectedLive" key="empty" class="flex-1">
          <Empty text="Selecione uma área na lista para gerenciar." />
        </div>

        <div
          v-else
          :key="selectedLive.Key"
          class="flex-1 flex flex-col gap-4 overflow-hidden"
        >
          <div class="grid grid-cols-3 gap-2 shrink-0">
            <div
              class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
            >
              <PlayersLine class="size-4 min-w-4 text-white/50" />
              <span class="text-sm text-white/70">
                {{ selectedLive.PlayerCount }}
                {{ selectedLive.PlayerCount === 1 ? "ocupante" : "ocupantes" }}
              </span>
            </div>
            <div
              class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
            >
              <Playlist class="size-4 min-w-4 text-white/50" />
              <span class="text-sm text-white/70">
                {{ selectedLive.QueueCount }}
                {{ selectedLive.QueueCount === 1 ? "item" : "itens" }} na fila
              </span>
            </div>
            <div
              class="flex items-center gap-2 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
            >
              <Tv class="size-4 min-w-4 text-white/50" />
              <span class="text-sm text-white/70 truncate">
                {{ SCREEN_STATE_LABEL[selectedLive.Screens.State] }}
              </span>
            </div>
          </div>

          <div
            class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide flex flex-col gap-4"
          >
            <AdminPlayer
              :media="selectedLive.Media"
              :lang="admin.lang"
              :max-volume="maxVolume"
              :has-speakers="selectedArea?.HasSpeakers !== false"
              @action="media"
            >
              <template #actions>
                <button
                  v-if="selectedLive.Controller"
                  type="button"
                  class="py-2.5 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-red-500 bg-red-500/10 ring-red-500/20 hover:bg-red-500 hover:text-white"
                  @click="openKickDialog"
                >
                  <Trash class="size-4 min-w-4" />
                  <span>Expulsar controlador</span>
                </button>
              </template>
            </AdminPlayer>

            <div class="flex flex-col gap-2">
              <p
                class="text-xs uppercase tracking-widest font-bold text-white/40 shrink-0"
              >
                Ocupantes ({{ selectedLive.PlayerCount }})
              </p>

              <div
                v-if="!selectedLive.Players.length"
                class="flex items-center justify-center py-3 px-3 rounded-md border border-dashed border-white/10 text-white/30 text-xs text-center"
              >
                <span>Ninguém nesta área no momento.</span>
              </div>
              <TransitionGroup
                v-else
                tag="div"
                name="list"
                class="grid grid-cols-3 auto-rows-min gap-2"
              >
                <div
                  v-for="player in selectedLive.Players"
                  :key="player.Source"
                  class="flex items-center gap-3 py-3 px-5 rounded-md ring-1 ring-white/5 bg-white/5"
                >
                  <div class="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      :class="[
                        'size-6 min-w-6 rounded flex items-center justify-center',
                        theme.grayscale
                          ? 'text-white bg-white/10'
                          : 'text-main bg-main/10',
                      ]"
                    >
                      <PlayersLine class="size-3.5" />
                    </span>
                    <div class="min-w-0">
                      <p class="text-sm font-semibold truncate">
                        {{ player.Name }}
                      </p>
                      <p class="text-xs text-white/40">#{{ player.Passport }}</p>
                    </div>
                  </div>

                  <div class="flex items-center gap-1.5 shrink-0">
                    <span
                      v-for="role in roles(player)"
                      :key="role.key"
                      v-tooltip="role.tooltip"
                      :class="[
                        'size-7 min-w-7 rounded flex items-center justify-center ring-1',
                        role.classes,
                      ]"
                    >
                      <component :is="role.icon" class="size-3.5" />
                    </span>
                  </div>
                </div>
              </TransitionGroup>
            </div>

            <div v-if="availableSettings.length" class="flex flex-col gap-2">
              <p
                class="text-xs uppercase tracking-widest font-bold text-white/40 shrink-0"
              >
                Efeitos
              </p>

              <div class="grid grid-cols-4 gap-2">
                <button
                  v-for="setting in availableSettings"
                  :key="setting.key"
                  type="button"
                  :class="[
                    'py-3 px-4 rounded-md flex items-center justify-center gap-2 text-sm font-bold ring-1 transition-colors',
                    selectedLive.Settings[setting.key]
                      ? theme.grayscale
                        ? 'text-white bg-white/10 ring-white/20'
                        : 'text-main bg-main/10 ring-main/20'
                      : 'text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75',
                  ]"
                  @click="effects('toggle', setting.key)"
                >
                  <component :is="setting.icon" class="size-4 min-w-4" />
                  <span class="truncate">{{ label(setting.key) }}</span>
                </button>
              </div>
            </div>

            <div v-if="availableTriggers.length" class="flex flex-col gap-2">
              <p
                class="text-xs uppercase tracking-widest font-bold text-white/40 shrink-0"
              >
                Disparos e telas
              </p>

              <div class="grid grid-cols-4 gap-2">
                <button
                  v-for="trigger in availableTriggers"
                  :key="trigger.key"
                  type="button"
                  class="py-3 px-4 rounded-md flex items-center justify-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
                  @click="effects(trigger.key)"
                >
                  <component :is="trigger.icon" class="size-4 min-w-4" />
                  <span class="truncate">{{ trigger.label }}</span>
                </button>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
              @click="send('Resync', {})"
            >
              <Repeat class="size-4 min-w-4" />
              <span>Forçar sincronização</span>
            </button>

            <button
              type="button"
              :class="[
                'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                theme.grayscale
                  ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                  : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
              ]"
              @click="goToArea"
            >
              <MapPin class="size-4 min-w-4" />
              <span>Ir até o local</span>
            </button>
          </div>
        </div>
      </Transition>
    </section>

    <Dialog
      :show="confirmKick"
      title="Expulsar controlador"
      confirm-text="Expulsar"
      :icon="Trash"
      @close="closeKickDialog"
      @confirm="kickController"
    >
      <p class="text-sm text-white/60 text-center">
        O painel de controle de
        <b>{{ selectedLive?.Controller?.Name }}</b> será fechado e o controle da
        área ficará livre. A reprodução atual não é interrompida.
      </p>
    </Dialog>
  </div>
</template>
