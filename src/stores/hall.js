import { defineStore } from "pinia";
import { ref } from "vue";
import fetchNui from "@utils/fetchNui";
import { resolveThumbnailUrl } from "@utils/format";
import { notify } from "@stores/notifications";
import { admin } from "@stores/admin";

/**
 * Store principal da NUI do hall. Importa 1:1 o comportamento do antigo
 * HallProvider (React/useReducer): mesmos guards otimistas (pendingSync/
 * pendingQueue), mesmo contrato de rede (SendNUIMessage com campo `type`,
 * não o formato {Action,Payload} do useNuiEvent do template — o client.lua
 * não muda).
 */
export const useHallStore = defineStore("hall", () => {
  // --- estado geral ---
  const visible = ref(false);
  const lang = ref({});
  const name = ref(null);
  const avatar = ref(null);

  // --- player ---
  const playing = ref(false);
  const stopped = ref(true);
  const loop = ref(false);
  const shuffle = ref(false);
  const volume = ref(50);
  const maxVolumePercent = ref(100);
  const mediaUrl = ref(null);
  const mediaTitle = ref(null);
  const mediaThumbnailUrl = ref(null);
  const mediaThumbnailTitle = ref(null);
  const mediaIcon = ref(null);
  const seekTime = ref(0);
  const seekDuration = ref(0);
  const pendingSeek = ref(false);

  // --- fila ---
  const queue = ref([]);
  const queueFilter = ref("");

  // --- efeitos/configurações do hall (vem do servidor) ---
  const settings = ref({
    scenesEnabled: false,
    bassSmoke: false,
    bassSparklers: false,
    whiteSpotlights: false,
    dynamicSpotlights: false,
    photorythmicSpotlights: false,
    whiteVehicles: false,
    dynamicVehicles: false,
    photorythmicVehicles: false,
    videoToggle: false,
  });
  const hasScreens = ref(false);
  const hasSmokers = ref(false);
  const hasSparklers = ref(false);
  const hasAutoSmokers = ref(false);
  const hasAutoSparklers = ref(false);
  const hasSpotlights = ref(false);
  const hasVehicles = ref(false);
  const hasSpeakers = ref(false);
  const remoteControl = ref(false);

  // --- locks otimistas ---
  const pendingSync = ref(false);
  const pendingQueue = ref(false);

  // --- contrato NUI: o client.lua manda {type, ...campos}, não {Action,Payload} ---
  function handleMessage(event) {
    const data = event.data || {};

    switch (data.type) {
      case "hall:ready":
        lang.value = data.lang || {};
        break;
      case "hall:show":
        visible.value = true;
        name.value = data.name ?? name.value;
        fetchNui("Avatar", undefined, "mugshot")
          .then((response) => {
            if (response) avatar.value = response;
          })
          .catch(() => {});
        break;
      case "hall:hide":
        visible.value = false;
        break;
      case "hall:sync": {
        const media = data.media;
        const mediaChanged =
          !media.url || media.stopped || media.url !== mediaUrl.value;
        const maxVol = data.maxVolumePercent || 100;
        const rawPercent = Math.round(100 * media.volume);
        const displayedVolume =
          maxVol <= 100 ? Math.round((rawPercent / maxVol) * 100) : rawPercent;

        playing.value = media.playing;
        stopped.value = media.stopped;
        volume.value = displayedVolume;
        maxVolumePercent.value = maxVol;
        loop.value = media.loop;
        mediaUrl.value = media.url;
        mediaTitle.value = media.title;
        mediaThumbnailUrl.value = resolveThumbnailUrl(media.thumbnailUrl);
        mediaThumbnailTitle.value = media.thumbnailTitle;
        mediaIcon.value = media.icon;
        settings.value = { ...data.settings };
        hasScreens.value = data.hasScreens;
        hasSmokers.value = data.hasSmokers;
        hasSparklers.value = data.hasSparklers;
        hasAutoSmokers.value = data.hasAutoSmokers;
        hasAutoSparklers.value = data.hasAutoSparklers;
        hasSpotlights.value = data.hasSpotlights;
        hasVehicles.value = data.hasVehicles;
        hasSpeakers.value = data.hasSpeakers;
        remoteControl.value = data.remoteControl;
        pendingSync.value = false;

        if (mediaChanged) {
          seekTime.value = 0;
          seekDuration.value = 0;
          pendingSeek.value = false;
        }

        if (media.url) {
          fetchNui("setSceneIdentifier", { identifier: `Url:${media.url}` });
        }
        break;
      }
      case "hall:info":
        if (pendingSeek.value) break;
        if (!data.duration || data.duration === -1 || stopped.value) {
          seekTime.value = 0;
          seekDuration.value = 0;
        } else {
          seekTime.value = Math.round(data.time);
          seekDuration.value = Math.round(data.duration);
        }
        break;
      case "hall:seeked":
        pendingSeek.value = false;
        break;
      case "hall:queue":
        queue.value = (data.queue || []).map((entry, index) => ({
          ...entry,
          _queueId: `${entry.url}_${index}`,
          icon: entry.icon ?? "fas fa-film icon",
          thumbnailUrl: resolveThumbnailUrl(entry.thumbnailUrl),
        }));
        pendingQueue.value = false;
        break;
      case "hall:error":
        addToast(data.error);
        break;
    }
  }

  window.addEventListener("message", handleMessage);

  // --- toasts: reaproveita o sistema padrão do template (stores/notifications) ---
  function addToast(text) {
    notify({ type: "vermelho", title: "Hall", text });
  }

  // --- atalhos de teclado globais (mesmo comportamento do app antigo) ---
  function handleKeyup(event) {
    // O painel administrativo é um fluxo irmão, com o próprio tratamento de Escape.
    // Sem esse guard, fechá-lo dispararia o hideUi da interface do jogador.
    if (admin.isOpen) return;

    if (event.key === "Escape") {
      fetchNui("hideUi");
      visible.value = false;
    }
    if (
      event.key === "Backspace" &&
      (!document.activeElement ||
        !document.activeElement.matches("input, textarea"))
    ) {
      fetchNui("hideUi");
      visible.value = false;
    }
  }
  function handleKeydown(event) {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
      event.preventDefault();
    }
  }
  window.addEventListener("keyup", handleKeyup);
  window.addEventListener("keydown", handleKeydown);

  // --- sinaliza que a NUI terminou de carregar, uma única vez ---
  fetchNui("nuiReady");

  // --- actions ---
  function toggleSetting(key) {
    if (pendingSync.value) return;
    pendingSync.value = true;
    fetchNui("toggleSetting", { key });
  }

  function triggerSetting(key) {
    if (pendingSync.value) return;
    fetchNui("triggerSetting", { key });
  }

  function play() {
    if (pendingSync.value) return;
    pendingSync.value = true;
    fetchNui(playing.value ? "playerPaused" : "playerPlayed");
  }

  function stop() {
    if (pendingSync.value) return;
    pendingSync.value = true;
    fetchNui("playerStopped");
  }

  function skip() {
    if (pendingQueue.value || pendingSync.value) return;
    pendingQueue.value = true;
    pendingSync.value = true;
    if (shuffle.value && queue.value.length > 1) {
      const index = 1 + Math.floor(Math.random() * queue.value.length);
      fetchNui("queueNow", { index });
    } else {
      fetchNui("playerSkipped");
    }
  }

  function toggleLoop() {
    if (pendingSync.value) return;
    pendingSync.value = true;
    fetchNui("playerLooped");
  }

  function changeVolume(value) {
    if (pendingSync.value) return;
    pendingSync.value = true;
    const parsed = parseInt(value);
    volume.value = parsed;
    const scaled =
      maxVolumePercent.value <= 100
        ? Math.round((parsed * maxVolumePercent.value) / 100)
        : parsed;
    fetchNui("changeVolume", { value: scaled });
  }

  function seek(value) {
    if (pendingSync.value || pendingSeek.value) return;
    const parsed = parseInt(value);
    seekTime.value = parsed;
    pendingSeek.value = true;
    pendingSync.value = true;
    fetchNui("seek", { value: parsed });
  }

  function addUrl(url, meta) {
    if (pendingQueue.value) return;
    pendingQueue.value = true;
    fetchNui("urlAdded", {
      url,
      thumbnailUrl: meta?.thumbnailUrl ?? null,
      thumbnailTitle: meta?.title ?? lang.value.frame ?? "",
      title: meta?.title ?? url,
      icon: "fas fa-film icon",
    });
  }

  function addUrlBatch(videos) {
    if (pendingQueue.value) return;
    pendingQueue.value = true;
    fetchNui("urlAddedBatch", {
      videos: videos.map((v) => ({
        url: v.url,
        thumbnailUrl: v.thumbnailUrl ?? null,
        thumbnailTitle: v.title ?? lang.value.frame ?? "",
        title: v.title ?? v.url,
        icon: "fas fa-film icon",
      })),
    });
  }

  function queueNow(index) {
    if (pendingQueue.value || pendingSync.value) return;
    pendingQueue.value = true;
    pendingSync.value = true;
    fetchNui("queueNow", { index });
  }

  function queueNext(index) {
    if (pendingQueue.value) return;
    pendingQueue.value = true;
    fetchNui("queueNext", { index });
  }

  function queueRemove(index) {
    if (pendingQueue.value) return;
    pendingQueue.value = true;
    fetchNui("queueRemove", { index });
  }

  function clearQueue() {
    if (pendingQueue.value) return;
    pendingQueue.value = true;
    fetchNui("queueClear");
  }

  function queueReorder(fromIndex, toIndex, reordered) {
    queue.value = reordered;
    fetchNui("queueReorder", { fromIndex, toIndex });
  }

  function toggleRemoteControl() {
    if (pendingSync.value) return;
    fetchNui("remoteControl");
  }

  function setQueueFilter(value) {
    queueFilter.value = value;
  }

  function toggleShuffle() {
    shuffle.value = !shuffle.value;
  }

  function hideUi() {
    visible.value = false;
    fetchNui("hideUi");
  }

  function inputFocus() {
    fetchNui("inputFocus");
  }

  function inputBlur() {
    fetchNui("inputBlur");
  }

  return {
    visible,
    lang,
    name,
    avatar,
    playing,
    stopped,
    loop,
    shuffle,
    volume,
    maxVolumePercent,
    mediaUrl,
    mediaTitle,
    mediaThumbnailUrl,
    mediaThumbnailTitle,
    mediaIcon,
    seekTime,
    seekDuration,
    pendingSeek,
    queue,
    queueFilter,
    settings,
    hasScreens,
    hasSmokers,
    hasSparklers,
    hasAutoSmokers,
    hasAutoSparklers,
    hasSpotlights,
    hasVehicles,
    hasSpeakers,
    remoteControl,
    pendingSync,
    pendingQueue,
    toggleSetting,
    triggerSetting,
    play,
    stop,
    skip,
    toggleLoop,
    changeVolume,
    seek,
    addUrl,
    addUrlBatch,
    queueNow,
    queueNext,
    queueRemove,
    clearQueue,
    queueReorder,
    toggleRemoteControl,
    setQueueFilter,
    toggleShuffle,
    hideUi,
    inputFocus,
    inputBlur,
    addToast,
  };
});
