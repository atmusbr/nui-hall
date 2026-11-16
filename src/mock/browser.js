/**
 * Mock de ambiente NUI (FiveM) do hall para rodar no navegador durante o dev.
 *
 * Segue o mesmo padrão das outras NUIs do projeto: tema e fundo vêm do CDN
 * real (`cdn.atmus.dev.br`), não de valores inventados — assim a cor herdada
 * e o cenário atrás da NUI batem com o que se vê nas outras interfaces.
 * Simula também o contrato de rede do hall (`SendNUIMessage({type, ...})`,
 * não o {Action,Payload} genérico) e os ~20 callbacks (`fetchNui`) que o
 * client.lua normalmente responderia.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {

  const notifyResult = (success, message, result = success) => {
    if (message) {
      window.postMessage({
        Action: "Notify",
        Payload: { Title: success ? "Sucesso" : "Atenção", Message: message, Type: success ? "verde" : "amarelo" },
      }, "*");
    }

    return result;
  };

  const RESOURCE = "hall";
  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";

  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => RESOURCE;
  }

  const realFetch = window.fetch.bind(window);

  // Tema: busca o JSON real do CDN; fallback com `main` válido (applyMainColor
  // deriva de hexToRgb(main), então o fallback precisa ter cor — `{}` quebraria).
  let themeCache = null;
  const getTheme = async () => {
    if (themeCache) return themeCache;
    try {
      const res = await realFetch(THEME_URL);
      themeCache = await res.json();
    } catch (err) {
      console.warn("[mock] falha ao buscar theme.json, usando defaults", err);
      themeCache = { main: "#00E27E", mainText: "#ffffff" };
    }
    return themeCache;
  };

  const LANG = {
    frame: "Quadro",
    volume: "Volume",
    play: "Reproduzir",
    pause: "Pausar",
    stop: "Parar",
    skip: "Pular",
    loop: "Repetir",
    queueLimitReached: "A playlist já está cheia demais.",
    invalidUrl: "URL inválida.",
    allUrlPlaceholder: "URL (Youtube/Twitch)",
    queueNow: "Tocar agora",
    remove: "Remover",
    scenes: "Cenas",
    bassSmoke: "Fumaça do grave",
    bassSparklers: "Faíscas do grave",
    triggerSmoke: "Ativar fumaça",
    triggerSparklers: "Ativar faíscas",
    whiteSpotlights: "Holofotes brancos",
    dynamicSpotlights: "Holofotes dinâmicos",
    photorythmicSpotlights: "Holofotes fotorítmicos",
    whiteVehicles: "Veículos brancos",
    dynamicVehicles: "Veículos dinâmicos",
    photorythmicVehicles: "Veículos fotorítmicos",
    videoToggle: "Alternar vídeo",
    screenControl: "Controle da tela",
    remoteControl: "Controle remoto",
  };

  const send = (type, data = {}) => window.postMessage({ type, ...data }, "*");

  // O painel administrativo usa o contrato {Action,Payload} do useNuiEvent, não
  // o {type,...} da interface do jogador — daí um emissor separado.
  const sendAdmin = (Action, Payload) =>
    window.postMessage({ Action, Payload }, "*");

  const mockQueue = [
    {
      url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      title: "Never Gonna Give You Up",
      thumbnailTitle: "Never Gonna Give You Up",
      thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
      icon: "fas fa-film icon",
      duration: 213,
    },
    {
      url: "https://www.twitch.tv/videos/123456789",
      title: "Stream antiga",
      thumbnailTitle: "Stream antiga",
      thumbnailUrl: null,
      icon: "fas fa-film icon",
      duration: null,
    },
  ];

  const media = {
    playing: true,
    stopped: false,
    volume: 0.5,
    loop: false,
    url: mockQueue[0].url,
    title: mockQueue[0].title,
    thumbnailUrl: mockQueue[0].thumbnailUrl,
    thumbnailTitle: mockQueue[0].thumbnailTitle,
    icon: mockQueue[0].icon,
    duration: 213,
    time: 12,
  };

  const settings = {
    scenesEnabled: false,
    bassSmoke: false,
    bassSparklers: false,
    whiteSpotlights: true,
    dynamicSpotlights: false,
    photorythmicSpotlights: false,
    whiteVehicles: false,
    dynamicVehicles: false,
    photorythmicVehicles: false,
    videoToggle: true,
  };

  function sendSync(overrides = {}) {
    send("hall:sync", {
      media: { ...media },
      screens: {},
      settings: { ...settings },
      hasScreens: true,
      hasSmokers: true,
      hasSparklers: true,
      hasAutoSmokers: true,
      hasAutoSparklers: true,
      hasSpotlights: true,
      hasVehicles: true,
      hasSpeakers: true,
      remoteControl: false,
      maxVolumePercent: 100,
      ...overrides,
    });
  }

  function sendQueue() {
    send("hall:queue", { queue: mockQueue });
  }

  const callbacks = {
    Theme: () => getTheme(),

    nuiReady: () => {
      console.log("[mock] nuiReady");
      return {};
    },
    hideUi: () => {
      console.log("[mock] hideUi");
      return {};
    },
    inputFocus: () => ({}),
    inputBlur: () => ({}),
    setSceneIdentifier: (body) => {
      console.log("[mock] setSceneIdentifier", body);
      return {};
    },

    toggleSetting: (body) => {
      settings[body.key] = !settings[body.key];
      setTimeout(sendSync, 150);
      return {};
    },
    triggerSetting: (body) => {
      console.log("[mock] triggerSetting", body.key);
      return {};
    },
    remoteControl: () => {
      console.log("[mock] remoteControl toggled");
      return {};
    },

    playerPaused: () => {
      media.playing = false;
      setTimeout(sendSync, 100);
      return {};
    },
    playerPlayed: () => {
      media.playing = true;
      media.stopped = false;
      setTimeout(sendSync, 100);
      return {};
    },
    playerStopped: () => {
      media.playing = false;
      media.stopped = true;
      media.time = 0;
      setTimeout(sendSync, 100);
      return {};
    },
    playerSkipped: () => {
      console.log("[mock] playerSkipped");
      setTimeout(sendSync, 100);
      return {};
    },
    playerLooped: () => {
      media.loop = !media.loop;
      setTimeout(sendSync, 100);
      return {};
    },
    changeVolume: (body) => {
      media.volume = body.value / 100;
      setTimeout(sendSync, 100);
      return {};
    },
    seek: (body) => {
      media.time = body.value;
      setTimeout(() => send("hall:seeked"), 150);
      return {};
    },

    urlAdded: (body) => {
      mockQueue.push({ ...body, duration: null });
      setTimeout(sendQueue, 150);
      return {};
    },
    urlAddedBatch: (body) => {
      for (const video of body.videos || []) {
        mockQueue.push({ ...video, duration: null });
      }
      setTimeout(sendQueue, 150);
      return {};
    },
    queueNow: (body) => {
      const index = body.index - 1;
      const [selected] = mockQueue.splice(index, 1);
      if (selected) {
        media.url = selected.url;
        media.title = selected.title;
        media.thumbnailUrl = selected.thumbnailUrl;
        media.thumbnailTitle = selected.thumbnailTitle;
        media.playing = true;
        media.stopped = false;
        media.time = 0;
      }
      setTimeout(() => {
        sendQueue();
        sendSync();
      }, 150);
      return {};
    },
    queueNext: (body) => {
      const index = body.index - 1;
      const [item] = mockQueue.splice(index, 1);
      if (item) mockQueue.splice(0, 0, item);
      setTimeout(sendQueue, 150);
      return {};
    },
    queueRemove: (body) => {
      mockQueue.splice(body.index - 1, 1);
      setTimeout(sendQueue, 150);
      return {};
    },
    queueClear: () => {
      mockQueue.length = 0;
      setTimeout(sendQueue, 150);
      return {};
    },
    queueReorder: (body) => {
      console.log("[mock] queueReorder", body);
      return {};
    },
  };

  // ---------------------------------------------------------------------------
  // Painel administrativo
  // ---------------------------------------------------------------------------
  const adminAreas = [
    {
      AreaId: "Legion",
      Name: "Legion Square",
      Permission: "Admin-2",
      Enabled: true,
      MaxVolumePercent: 100,
      HasScreens: false,
      HasSmokers: false,
      HasSparklers: false,
      HasSpotlights: true,
      HasSpeakers: true,
      HasBassSmoke: false,
      HasBassSparklers: false,
      Coords: { x: 195.0, y: -933.0, z: 30.0 },
    },
    {
      AreaId: "Vanilla",
      Name: "Vanilla Unicorn",
      Permission: "Vanilla-2",
      Enabled: true,
      MaxVolumePercent: 80,
      HasScreens: true,
      HasSmokers: true,
      HasSparklers: true,
      HasSpotlights: true,
      HasSpeakers: true,
      HasBassSmoke: true,
      HasBassSparklers: true,
      Coords: { x: 127.0, y: -1298.0, z: 29.0 },
    },
    {
      AreaId: "VinewoodBowl",
      Name: "Vinewood Bowl",
      Permission: "Admin-2",
      Enabled: true,
      MaxVolumePercent: 100,
      HasScreens: true,
      HasSmokers: true,
      HasSparklers: true,
      HasSpotlights: true,
      HasSpeakers: true,
      HasBassSmoke: true,
      HasBassSparklers: true,
      Coords: { x: 678.75, y: 556.23, z: 129.05 },
    },
  ];

  const defaultSettings = () => ({
    bassSmoke: false,
    bassSparklers: false,
    whiteSpotlights: false,
    dynamicSpotlights: false,
    scenesEnabled: false,
    photorythmicSpotlights: true,
    videoToggle: true,
  });

  const adminQueues = {
    Legion: mockQueue.map((entry) => ({ ...entry })),
    Vanilla: [],
    VinewoodBowl: mockQueue.slice(0, 1).map((entry) => ({ ...entry })),
  };

  const adminLive = [
    {
      Key: "Legion",
      AreaId: "Legion",
      BucketId: 0,
      Name: "Legion Square",
      PlayerCount: 2,
      Players: [
        {
          Source: 12,
          Passport: 3311,
          Name: "Felipe Medeiros",
          IsController: true,
          IsUpdater: true,
          HasPanel: true,
        },
        {
          Source: 27,
          Passport: 4102,
          Name: "Ana Souza",
          IsController: false,
          IsUpdater: false,
          HasPanel: false,
        },
      ],
      Controller: { Source: 12, Passport: 3311, Name: "Felipe Medeiros" },
      Updater: { Source: 12, Passport: 3311, Name: "Felipe Medeiros" },
      Media: {
        Playing: true,
        Stopped: false,
        Time: 87,
        Duration: 213,
        Volume: 50,
        Loop: false,
        Url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        Title: "Never Gonna Give You Up",
        ThumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
        ThumbnailTitle: "Never Gonna Give You Up",
        Icon: "fas fa-film icon",
      },
      Screens: {
        AdvancingAt: null,
        AdvancedAt: null,
        RetractingAt: null,
        RetractedAt: null,
        Now: 0,
        State: "none",
      },
      Settings: defaultSettings(),
      QueueCount: adminQueues.Legion.length,
    },
    {
      Key: "Vanilla",
      AreaId: "Vanilla",
      BucketId: 0,
      Name: "Vanilla Unicorn",
      PlayerCount: 0,
      Players: [],
      Controller: null,
      Updater: null,
      Media: {
        Playing: false,
        Stopped: true,
        Time: 0,
        Duration: null,
        Volume: 40,
        Loop: false,
        Url: null,
        Title: null,
        ThumbnailUrl: null,
        ThumbnailTitle: null,
        Icon: null,
      },
      Screens: {
        AdvancingAt: 1000,
        AdvancedAt: 2000,
        RetractingAt: null,
        RetractedAt: null,
        Now: 5000,
        State: "advanced",
      },
      Settings: { ...defaultSettings(), bassSmoke: true },
      QueueCount: 0,
    },
    {
      Key: "VinewoodBowl:42",
      AreaId: "VinewoodBowl",
      BucketId: 42,
      Name: "Vinewood Bowl",
      PlayerCount: 1,
      Players: [
        {
          Source: 55,
          Passport: 7788,
          Name: "Carlos Lima",
          IsController: false,
          IsUpdater: true,
          HasPanel: false,
        },
      ],
      Controller: null,
      Updater: { Source: 55, Passport: 7788, Name: "Carlos Lima" },
      Media: {
        Playing: false,
        Stopped: false,
        Time: 12,
        Duration: 240,
        Volume: 70,
        Loop: true,
        Url: "https://www.twitch.tv/videos/123456789",
        Title: "Live de teste",
        ThumbnailUrl: null,
        ThumbnailTitle: "Live de teste",
        Icon: "fas fa-film icon",
      },
      Screens: {
        AdvancingAt: null,
        AdvancedAt: null,
        RetractingAt: 1000,
        RetractedAt: 2000,
        Now: 5000,
        State: "retracted",
      },
      Settings: defaultSettings(),
      QueueCount: adminQueues.VinewoodBowl.length,
    },
  ];

  const adminPlaylists = {
    Legion: [
      {
        Id: "pl_mock_1",
        Name: "Set de sábado",
        Count: 2,
        Entries: mockQueue.slice(0, 2).map((entry) => ({
          Url: entry.url,
          Title: entry.title,
          ThumbnailUrl: entry.thumbnailUrl,
          ThumbnailTitle: entry.thumbnailTitle,
          Icon: entry.icon,
          Duration: entry.duration,
        })),
      },
    ],
  };

  let playlistSequence = 1;

  const liveByKey = (key) => adminLive.find((entry) => entry.Key === key);

  const queueOf = (key) => {
    const entry = liveByKey(key);
    return entry ? (adminQueues[entry.AreaId] ??= []) : [];
  };

  const queuePayload = (key) =>
    queueOf(key).map((entry, index) => ({
      Position: index + 1,
      Url: entry.url ?? entry.Url,
      Title: entry.title ?? entry.Title,
      ThumbnailUrl: entry.thumbnailUrl ?? entry.ThumbnailUrl,
      ThumbnailTitle: entry.thumbnailTitle ?? entry.ThumbnailTitle,
      Icon: entry.icon ?? entry.Icon,
      Duration: entry.duration ?? entry.Duration,
      Manual: false,
    }));

  const syncQueueCount = (key) => {
    const entry = liveByKey(key);
    if (entry) entry.QueueCount = queueOf(key).length;
  };

  const adminResult = (key, message) => {
    syncQueueCount(key);
    return notifyResult(true, message, { Live: liveByKey(key), Queue: queuePayload(key) });
  };

  const adminCallbacks = {
    AdminClose: () => {
      sendAdmin("AdminClose");
      return true;
    },
    Queue: (body) => ({ Key: body.Key, Queue: queuePayload(body.Key) }),
    Media: (body) => {
      const entry = liveByKey(body.Key);
      if (!entry) return notifyResult(false, "Área não encontrada.");

      const queue = queueOf(body.Key);

      switch (body.Action) {
        case "play":
          entry.Media.Playing = true;
          entry.Media.Stopped = false;
          break;
        case "pause":
          entry.Media.Playing = false;
          break;
        case "stop":
          entry.Media.Playing = false;
          entry.Media.Stopped = true;
          entry.Media.Time = 0;
          break;
        case "skip": {
          const next = queue.shift();
          if (next) {
            entry.Media.Url = next.url ?? next.Url;
            entry.Media.Title = next.title ?? next.Title;
            entry.Media.ThumbnailUrl = next.thumbnailUrl ?? next.ThumbnailUrl;
            entry.Media.ThumbnailTitle =
              next.thumbnailTitle ?? next.ThumbnailTitle;
            entry.Media.Duration = next.duration ?? next.Duration;
            entry.Media.Time = 0;
          } else {
            entry.Media.Playing = false;
            entry.Media.Stopped = true;
          }
          break;
        }
        case "loop":
          entry.Media.Loop = !entry.Media.Loop;
          break;
        case "volume":
          entry.Media.Volume = Number(body.Value) || 0;
          break;
        case "seek":
          entry.Media.Time = Number(body.Value) || 0;
          break;
      }

      syncQueueCount(body.Key);
      return entry;
    },
    QueueAction: (body) => {
      const queue = queueOf(body.Key);
      const index = Number(body.Position) - 1;

      switch (body.Action) {
        case "clear":
          queue.length = 0;
          break;
        case "remove":
          queue.splice(index, 1);
          break;
        case "now": {
          const [item] = queue.splice(index, 1);
          const entry = liveByKey(body.Key);
          if (item && entry) {
            entry.Media.Url = item.url ?? item.Url;
            entry.Media.Title = item.title ?? item.Title;
            entry.Media.ThumbnailUrl = item.thumbnailUrl ?? item.ThumbnailUrl;
            entry.Media.Duration = item.duration ?? item.Duration;
            entry.Media.Time = 0;
          }
          break;
        }
        case "next": {
          const [item] = queue.splice(index, 1);
          if (item) queue.unshift(item);
          break;
        }
        case "reorder": {
          const [item] = queue.splice(index, 1);
          if (item) queue.splice(Number(body.ToPosition) - 1, 0, item);
          break;
        }
      }

      return adminResult(body.Key);
    },
    QueueAdd: (body) => {
      const queue = queueOf(body.Key);
      const entries = body.Entries || [];
      if (!entries.length) return notifyResult(false, "Nenhuma mídia válida.");
      queue.push(...entries);

      return {
        ...adminResult(body.Key, `${entries.length} mídia(s) adicionada(s).`),
        Added: entries.length,
        Skipped: 0,
      };
    },
    Effects: (body) => {
      const entry = liveByKey(body.Key);
      if (!entry) return notifyResult(false, "Área não encontrada.");

      if (body.Action === "toggle" && body.Setting) {
        entry.Settings[body.Setting] = !entry.Settings[body.Setting];

        if (entry.Settings[body.Setting]) {
          if (body.Setting === "whiteSpotlights")
            entry.Settings.dynamicSpotlights = false;
          if (body.Setting === "dynamicSpotlights")
            entry.Settings.whiteSpotlights = false;
        }
      } else if (body.Action === "screensAdvance") {
        entry.Screens.State = "advanced";
      } else if (body.Action === "screensRetract") {
        entry.Screens.State = "retracted";
      } else if (body.Action === "screensReset") {
        entry.Screens.State = "none";
      }

      console.log("[mock] Effects", body);
      return entry;
    },
    KickController: (body) => {
      const entry = liveByKey(body.Key);
      if (!entry?.Controller)
        return notifyResult(false, "Nenhum controlador ativo.");

      entry.Players = entry.Players.map((player) => ({
        ...player,
        IsController: false,
        HasPanel: false,
      }));
      entry.Controller = null;

      return notifyResult(true, "Controlador removido.", entry);
    },
    Resync: (body) => {
      const entry = liveByKey(body.Key);
      return entry ? notifyResult(true, "Área sincronizada.", entry) : false;
    },
    SavePlaylist: (body) => {
      const list = (adminPlaylists[body.AreaId] ??= []);
      const entries = body.Entries || [];

      let playlist = list.find((item) => item.Id === body.Id);
      if (playlist) {
        playlist.Name = body.Name;
        playlist.Entries = entries;
        playlist.Count = entries.length;
      } else {
        playlist = {
          Id: `pl_mock_${++playlistSequence}`,
          Name: body.Name,
          Count: entries.length,
          Entries: entries,
        };
        list.push(playlist);
      }

      sendAdmin("PlaylistUpdated", { AreaId: body.AreaId, Playlist: playlist });

      return notifyResult(true, body.Id ? "Playlist atualizada." : "Playlist criada.", { AreaId: body.AreaId, Playlist: playlist });
    },
    DeletePlaylist: (body) => {
      const list = adminPlaylists[body.AreaId] || [];
      const index = list.findIndex((item) => item.Id === body.Id);
      if (index === -1)
        return notifyResult(false, "Playlist não encontrada.");

      list.splice(index, 1);
      sendAdmin("PlaylistRemoved", { AreaId: body.AreaId, Id: body.Id });

      return notifyResult(true, "Playlist excluída.");
    },
    ApplyPlaylist: (body) => {
      const playlist = (adminPlaylists[body.AreaId] || []).find(
        (item) => item.Id === body.Id,
      );
      if (!playlist)
        return notifyResult(false, "Playlist não encontrada.");

      const queue = queueOf(body.Key);
      if (body.Mode === "replace") queue.length = 0;
      queue.push(...playlist.Entries);

      return {
        ...adminResult(
          body.Key,
          `${playlist.Entries.length} mídia(s) adicionada(s) à fila.`,
        ),
        Added: playlist.Entries.length,
      };
    },
    GoToArea: (body) => {
      console.log("[mock] GoToArea", body);
      sendAdmin("AdminClose");
      return true;
    },
  };

  Object.assign(callbacks, adminCallbacks);

  const openAdmin = () =>
    sendAdmin("AdminOpen", {
      Lang: LANG,
      Settings: { QueueLimit: 50, PlaylistLimit: 200 },
      Areas: adminAreas,
      Live: adminLive,
      Playlists: adminPlaylists,
      Form: null,
    });

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match = /^https?:\/\/(?:hall|vrp|nui-fallback)\/(.+)$/.exec(url);
    if (!match) return realFetch(input, init);

    const method = match[1];
    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      /* corpo não-JSON, ignora */
    }
    const handler = callbacks[method];
    const data = handler ? await handler(body) : {};
    return new Response(JSON.stringify(data ?? {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  // Favicon + fundo (simula a cena do jogo atrás da NUI transparente).
  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;

    const s = document.body.style;
    s.backgroundImage = `url("${BACKGROUND_URL}")`;
    s.backgroundSize = "cover";
    s.backgroundPosition = "center";
    s.backgroundRepeat = "no-repeat";
  };
  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  window.nui = {
    open: () => send("hall:show", { name: "Felipe Medeiros" }),
    close: () => send("hall:hide"),
    sync: (overrides) => sendSync(overrides),
    error: (message) => send("hall:error", { error: message }),
    admin: () => openAdmin(),
    adminClose: () => sendAdmin("AdminClose"),
  };

  const seed = () => {
    send("hall:ready", { lang: LANG });
    sendQueue();
    sendSync();
    send("hall:show", { name: "Felipe Medeiros" });

    // Avança o tempo de reprodução, igual ao tick do servidor real.
    setInterval(() => {
      if (media.playing && media.duration) {
        media.time = Math.min(media.time + 1, media.duration);
        send("hall:info", { time: media.time, duration: media.duration });
      }
    }, 1000);

    // Broadcast do snapshot administrativo, no mesmo intervalo da thread do
    // server — exercita o caminho ao vivo do painel.
    setInterval(() => {
      for (const entry of adminLive) {
        if (entry.Media.Playing && entry.Media.Duration) {
          entry.Media.Time = Math.min(
            entry.Media.Time + 2,
            entry.Media.Duration,
          );
        }
      }

      sendAdmin("LiveUpdate", adminLive);
    }, 2000);

    console.log(
      [
        "%c[mock] Helpers de teste (window.nui):",
        "  nui.open()                          // abre a NUI",
        "  nui.close()                         // fecha",
        "  nui.sync({ media: {...} })          // força um hall:sync",
        "  nui.error('mensagem')               // dispara um toast de erro",
        "  nui.admin()                         // abre o painel administrativo",
        "  nui.adminClose()                    // fecha o painel administrativo",
      ].join("\n"),
      "font-weight:bold",
    );
  };

  setTimeout(seed, 50);
}
