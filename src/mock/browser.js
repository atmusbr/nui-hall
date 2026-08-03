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

    console.log(
      [
        "%c[mock] Helpers de teste (window.nui):",
        "  nui.open()                          // abre a NUI",
        "  nui.close()                         // fecha",
        "  nui.sync({ media: {...} })          // força um hall:sync",
        "  nui.error('mensagem')               // dispara um toast de erro",
      ].join("\n"),
      "font-weight:bold",
    );
  };

  setTimeout(seed, 50);
}
