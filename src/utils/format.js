/** Formata segundos como mm:ss, sempre com 2 dígitos em cada parte. */
export function formatTime(seconds) {
  const total = Math.round(seconds || 0);
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/** Resolve o título exibido de uma mídia/item de fila, com fallback em cadeia. */
export function resolveTitle(thumbnailTitle, title, url) {
  return thumbnailTitle || title || url || "";
}

/** Primeira letra maiúscula de um texto, usada como avatar-placeholder. */
export function firstLetterAvatar(text) {
  const trimmed = (text || "").trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

/** Nome legível da plataforma da URL, quando reconhecida (Youtube/Twitch). */
export function resolveProviderLabel(url) {
  if (!url) return null;
  try {
    const { hostname } = new URL(url);
    if (hostname.endsWith("youtube.com") || hostname.endsWith("youtu.be"))
      return "YouTube";
    if (hostname.endsWith("twitch.tv")) return "Twitch";
    return null;
  } catch {
    return null;
  }
}

/** Normaliza thumbnails relativas (`/vi/...`) do YouTube para URL absoluta. */
export function resolveThumbnailUrl(url) {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  if (url.startsWith("/vi/")) return `https://i.ytimg.com${url}`;
  return url;
}

const OEMBED_HOSTS = ["youtube.com", "youtu.be", "twitch.tv"];

function matchesHost(url, hosts) {
  try {
    const { hostname } = new URL(url);
    return hosts.some((h) => hostname === h || hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/** Fetch com timeout via AbortController (usado nos resolvers de playlist). */
async function fetchWithTimeout(url, ms = 8000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

const oembedCache = new Map();

/** Metadados oEmbed (noembed.com) de uma URL de mídia, só para hosts suportados. */
export async function fetchMediaMeta(url) {
  if (!matchesHost(url, OEMBED_HOSTS)) return null;
  if (oembedCache.has(url)) return oembedCache.get(url);

  try {
    const response = await fetchWithTimeout(
      `https://noembed.com/embed?url=${encodeURIComponent(url)}`,
    );
    const data = await response.json();
    const meta = {
      title: data?.title ?? null,
      thumbnailUrl: data?.thumbnail_url ?? null,
    };
    oembedCache.set(url, meta);
    return meta;
  } catch {
    oembedCache.set(url, null);
    return null;
  }
}

/** Extrai o id de playlist do YouTube de uma URL, se houver (`?list=...`). */
export function detectYoutubePlaylistId(url) {
  try {
    const parsed = new URL(url);
    if (
      !["youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"].includes(
        parsed.hostname,
      )
    ) {
      return null;
    }
    return parsed.searchParams.get("list");
  } catch {
    return null;
  }
}

const INVIDIOUS_MIRRORS = [
  "https://inv.nadeko.net",
  "https://invidious.nerdvpn.de",
  "https://invidious.jing.rocks",
  "https://iv.nbooo.com",
  "https://invidious.privacyredirect.com",
];

const PIPED_MIRRORS = [
  "https://pipedapi.kavin.rocks",
  "https://pipedapi.adminforge.de",
  "https://api.piped.yt",
];

async function resolveViaInvidious(id) {
  for (const mirror of INVIDIOUS_MIRRORS) {
    try {
      const response = await fetchWithTimeout(
        `${mirror}/api/v1/playlists/${id}`,
      );
      if (!response.ok) continue;
      const data = await response.json();
      const videos = (data?.videos || []).map((v) => ({
        url: `https://www.youtube.com/watch?v=${v.videoId}`,
        title: v.title,
        thumbnailUrl: `https://i.ytimg.com/vi/${v.videoId}/mqdefault.jpg`,
      }));
      if (videos.length > 0) return { name: data?.title, videos };
    } catch {
      /* tenta o próximo mirror */
    }
  }
  return null;
}

function extractYoutubeIdFromRelativeUrl(relativeUrl) {
  const match = /[?&]v=([^&]+)/.exec(relativeUrl || "");
  return match ? match[1] : null;
}

async function resolveViaPiped(id) {
  for (const mirror of PIPED_MIRRORS) {
    try {
      let nextpage = null;
      let pageCount = 0;
      const videos = [];
      let name;

      do {
        const url = nextpage
          ? `${mirror}/playlists/${id}?nextpage=${encodeURIComponent(nextpage)}`
          : `${mirror}/playlists/${id}`;
        const response = await fetchWithTimeout(url);
        if (!response.ok) break;
        const data = await response.json();
        name = name ?? data?.name;

        for (const stream of data?.relatedStreams || []) {
          if (stream.type !== "stream") continue;
          const videoId = extractYoutubeIdFromRelativeUrl(stream.url);
          videos.push({
            url: `https://www.youtube.com${stream.url}`,
            title: stream.title,
            thumbnailUrl: videoId
              ? `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`
              : null,
          });
        }

        nextpage = data?.nextpage || null;
        pageCount++;
      } while (nextpage && pageCount < 5);

      if (videos.length > 0) return { name, videos };
    } catch {
      /* tenta o próximo mirror */
    }
  }
  return null;
}

/** Resolve uma playlist do YouTube via Invidious, com fallback pro Piped. */
export async function resolveYoutubePlaylist(id) {
  const result = (await resolveViaInvidious(id)) || (await resolveViaPiped(id));
  if (result && result.videos.length > 0) return result;
  throw new Error("Não foi possível obter a playlist");
}
