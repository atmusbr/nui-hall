<script setup>
/**
 * Player do painel administrativo — mesma composição visual do `Player.vue` do
 * fluxo do jogador (capa com brilho, faixa de seek, caixa de volume e a fileira
 * de controles com o play/pause em destaque).
 *
 * Diferenças de comportamento, não de forma: opera sobre a instância
 * selecionada no painel via `Media`, e não tem "aleatório" (embaralhar é estado
 * local do player de quem está na área, não do servidor).
 */
import { computed, ref, watch } from "vue";
import { theme } from "@stores/theme";
import { formatTime, resolveTitle, resolveProviderLabel } from "@utils/format";
import { useMarquee } from "@composables/useMarquee";
import Slider from "@components/Slider.vue";
import Container from "@components/Container.vue";
import vTooltip from "@directives/tooltip";
import MusicNote from "@icons/MusicNote.vue";
import VolumeHigh from "@icons/VolumeHigh.vue";
import Repeat from "@icons/Repeat.vue";
import Stop from "@icons/Stop.vue";
import Play from "@icons/Play.vue";
import Pause from "@icons/Pause.vue";
import SkipForward from "@icons/SkipForward.vue";

const props = defineProps({
  media: { default: () => ({}) },
  lang: { default: () => ({}) },
  maxVolume: { default: 100 },
  hasSpeakers: { type: Boolean, default: true },
});
const emit = defineEmits(["action"]);

const hasMedia = computed(() => !!props.media.Url);
const title = computed(() =>
  resolveTitle(props.media.ThumbnailTitle, props.media.Title, props.media.Url),
);
const provider = computed(() => resolveProviderLabel(props.media.Url));
const duration = computed(() => props.media.Duration || 0);

// Só depende da mídia, nunca de um "carregando": atrelar isso ao estado de
// requisição fazia a barra inteira cair para opacity-35 a cada clique, o que
// se via como um flash. A proteção contra duplo-clique é o guard no `send`.
const seekDisabled = computed(() => !hasMedia.value || duration.value <= 0);
const volumeMax = computed(() =>
  props.maxVolume > 100 ? props.maxVolume : 100,
);
const isBoosted = computed(() => localVolume.value > 100);

const {
  refs: titleMarqueeRefs,
  isHovering: titleHovering,
  onMouseEnter: onTitleEnter,
  onMouseLeave: onTitleLeave,
} = useMarquee(1);
const [titleRef] = titleMarqueeRefs;

// Sliders nativos disparam "input" a cada pixel arrastado. O arraste só mexe no
// valor local (visual, instantâneo); o envio ao servidor acontece no "change"
// (soltar o mouse), senão o snapshot de 2s puxaria a barra de volta no meio do
// arraste.
const draggingSeek = ref(false);
const localSeek = ref(props.media.Time || 0);
watch(
  () => props.media.Time,
  (value) => {
    if (!draggingSeek.value) localSeek.value = value || 0;
  },
);
function onSeekInput(value) {
  draggingSeek.value = true;
  localSeek.value = value;
}
function onSeekChange(value) {
  draggingSeek.value = false;
  localSeek.value = value;
  emit("action", "seek", value);
}

const draggingVolume = ref(false);
const localVolume = ref(props.media.Volume || 0);
watch(
  () => props.media.Volume,
  (value) => {
    if (!draggingVolume.value) localVolume.value = value || 0;
  },
);
function onVolumeInput(value) {
  draggingVolume.value = true;
  localVolume.value = value;
}
function onVolumeChange(value) {
  draggingVolume.value = false;
  localVolume.value = value;
  emit("action", "volume", value);
}
</script>

<template>
  <Container class="p-6 flex flex-col gap-6">
    <div class="flex items-center gap-4">
      <div
        class="relative w-20 h-20 min-w-20 rounded-2xl overflow-hidden flex items-center justify-center bg-white/5"
      >
        <div
          class="absolute inset-0 rounded-2xl opacity-60 blur-xl scale-125"
          :class="
            theme.grayscale ? 'bg-shadow-circle-grayscale' : 'bg-shadow-circle'
          "
        ></div>
        <img
          v-if="media.ThumbnailUrl"
          :src="media.ThumbnailUrl"
          loading="lazy"
          class="relative z-10 size-full object-cover"
        />
        <MusicNote
          v-else
          class="relative z-10 size-8"
          :class="theme.grayscale ? 'text-white' : 'text-main'"
        />
      </div>

      <div class="flex-1 min-w-0 flex flex-col gap-1">
        <div class="flex items-center gap-1.5">
          <p class="text-xs uppercase font-bold tracking-wide text-white/40">
            Tocando agora
          </p>
          <span v-if="provider" class="text-xs text-white/25">
            · {{ provider }}
          </span>
        </div>
        <div
          v-if="hasMedia"
          class="overflow-hidden"
          @mouseenter="onTitleEnter"
          @mouseleave="onTitleLeave"
        >
          <p
            ref="titleRef"
            :class="[
              'text-base font-semibold',
              titleHovering ? 'whitespace-nowrap' : 'truncate',
            ]"
          >
            {{ title }}
          </p>
        </div>
        <p v-else class="text-sm text-white/50">
          Nenhuma reprodução em andamento
        </p>
      </div>

      <!-- Ações sobre a área (ex.: expulsar controlador) — ficam junto do que
           elas afetam, em vez de soltas no cabeçalho de outra seção. -->
      <div class="shrink-0">
        <slot name="actions" />
      </div>
    </div>

    <div
      class="flex items-center gap-3 transition-opacity"
      :class="{ 'opacity-35 pointer-events-none': seekDisabled }"
    >
      <span class="text-xs font-mono text-white/50 min-w-10 text-center">
        {{ formatTime(localSeek) }}
      </span>
      <Slider
        :model-value="localSeek"
        :min="0"
        :max="duration"
        class="flex-1"
        @update:model-value="onSeekInput"
        @change="onSeekChange"
      />
      <span class="text-xs font-mono text-white/50 min-w-10 text-center">
        {{ formatTime(duration) }}
      </span>
    </div>

    <div class="flex items-center justify-between gap-4">
      <div
        class="flex items-center gap-2.5 bg-white/[0.03] rounded-md py-2 px-4 flex-1 max-w-[16rem] transition-colors"
        :class="{
          'opacity-35 pointer-events-none': !hasSpeakers,
          'ring-1 ring-red-500/30 bg-red-500/[0.04]': isBoosted,
        }"
      >
        <VolumeHigh
          v-tooltip="lang.volume"
          class="size-4"
          :class="isBoosted ? 'text-red-500' : 'text-white/40'"
        />
        <Slider
          :model-value="localVolume"
          :min="0"
          :max="volumeMax"
          class="flex-1"
          @update:model-value="onVolumeInput"
          @change="onVolumeChange"
        />
        <span
          class="text-xs font-mono min-w-11 text-center px-2 py-1 rounded bg-white/5"
          :class="{ 'text-red-500 bg-red-500/10': isBoosted }"
        >
          {{ localVolume }}%
        </span>
      </div>

      <div class="flex items-center gap-2">
        <button
          v-tooltip="lang.loop"
          type="button"
          class="size-10 rounded-md ring-1 ring-white/5 flex items-center justify-center transition-colors"
          :class="
            media.Loop
              ? theme.grayscale
                ? 'text-white bg-white/10'
                : 'text-main bg-main/10'
              : 'text-white/60 hover:text-white bg-white/[0.03]'
          "
          @click="emit('action', 'loop')"
        >
          <Repeat class="size-4" />
        </button>
        <button
          v-tooltip="lang.stop"
          type="button"
          class="size-10 rounded-md ring-1 ring-white/5 bg-white/[0.03] text-white/60 hover:text-white flex items-center justify-center transition-colors"
          @click="emit('action', 'stop')"
        >
          <Stop class="size-4" />
        </button>
        <button
          v-tooltip="media.Playing ? lang.pause : lang.play"
          type="button"
          class="size-11 min-w-11 rounded-md flex items-center justify-center transition-colors"
          :class="
            theme.grayscale ? 'bg-white text-from' : 'bg-main text-mainText'
          "
          @click="emit('action', media.Playing ? 'pause' : 'play')"
        >
          <Pause v-if="media.Playing" class="size-4" />
          <Play v-else class="size-4" />
        </button>
        <button
          v-tooltip="lang.skip"
          type="button"
          class="size-10 rounded-md ring-1 ring-white/5 bg-white/[0.03] text-white/60 hover:text-white flex items-center justify-center transition-colors"
          @click="emit('action', 'skip')"
        >
          <SkipForward class="size-4" />
        </button>
      </div>
    </div>
  </Container>
</template>
