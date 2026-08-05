import { reactive, computed } from "vue";

/**
 * Estado do painel administrativo do hall.
 *
 * Singleton `reactive()` e não uma store Pinia de propósito: é o padrão dos
 * demais painéis do projeto (crafting/domination/garages/...), o hall já tem
 * singletons não-Pinia (`theme`, `notifications`), e principalmente porque o
 * `useHallStore` dispara `fetchNui("nuiReady")` e registra listeners globais no
 * próprio setup — o painel administrativo não pode ser arrastado por esse ciclo.
 *
 * Contrato de rede: `{Action, Payload}` via `useNuiEvent`, distinto do
 * `{type: "hall:*"}` que a interface do jogador usa. Os dois listeners de
 * `message` convivem sem conflito (cada um ignora o formato do outro).
 */
export const admin = reactive({
  isOpen: false,

  // 'live' | 'queue' | 'playlists'
  screen: "live",

  // Rótulos PT-BR vindos de config.lang (shared.lua) — evita duplicar strings aqui.
  lang: {},

  // Catálogo estático das áreas (o que existe fisicamente em cada uma).
  areas: [],

  // Snapshot ao vivo das instâncias carregadas em memória no server.
  live: [],

  // { [AreaId]: [{ Id, Name, Count, Entries }] }
  playlists: {},

  settings: { QueueLimit: 50, PlaylistLimit: 200 },

  selectedKey: null,
  selectedPlaylistArea: null,
  selectedPlaylistId: null,

  // Fila da instância selecionada, carregada sob demanda (fica fora do snapshot).
  queue: { Key: null, Entries: [] },

  search: "",

  // Contador, não booleano: um dialog pode abrir por cima de outro, e o Escape do
  // painel só pode fechá-lo quando não há nenhum dialog filho aberto.
  openDialogs: 0,
});

export const liveByKey = computed(() =>
  Object.fromEntries(admin.live.map((entry) => [entry.Key, entry])),
);

export const areaById = computed(() =>
  Object.fromEntries(admin.areas.map((area) => [area.AreaId, area])),
);

export const selectedLive = computed(
  () => liveByKey.value[admin.selectedKey] ?? null,
);

export const selectedArea = computed(() => {
  const live = selectedLive.value;
  return live ? (areaById.value[live.AreaId] ?? null) : null;
});

export function setLive(entries) {
  admin.live = Array.isArray(entries) ? entries : [];

  // Instância pode ter sido liberada da memória (bucket efêmero esvaziou).
  if (admin.selectedKey && !liveByKey.value[admin.selectedKey]) {
    admin.selectedKey = admin.live[0]?.Key ?? null;
  }
}

/** Aplica o retorno de uma ação sobre uma única instância, sem esperar o próximo tick. */
export function patchLive(entry) {
  if (!entry?.Key) return;

  const index = admin.live.findIndex((item) => item.Key === entry.Key);
  if (index === -1) {
    admin.live.push(entry);
  } else {
    admin.live[index] = entry;
  }
}

export function setQueue(payload) {
  admin.queue = {
    Key: payload?.Key ?? null,
    Entries: Array.isArray(payload?.Queue) ? payload.Queue : [],
  };
}

export function upsertPlaylist(areaId, playlist) {
  if (!areaId || !playlist?.Id) return;

  const list = admin.playlists[areaId] ?? [];
  const index = list.findIndex((item) => item.Id === playlist.Id);

  if (index === -1) {
    list.push(playlist);
  } else {
    list[index] = playlist;
  }

  admin.playlists[areaId] = list;
}

export function removePlaylistLocal(areaId, id) {
  const list = admin.playlists[areaId];
  if (!list) return;

  const next = list.filter((item) => item.Id !== id);

  if (next.length === 0) {
    delete admin.playlists[areaId];
  } else {
    admin.playlists[areaId] = next;
  }

  if (admin.selectedPlaylistId === id) {
    admin.selectedPlaylistId = null;
  }
}

export function pushDialog() {
  admin.openDialogs += 1;
}

export function popDialog() {
  admin.openDialogs = Math.max(0, admin.openDialogs - 1);
}
