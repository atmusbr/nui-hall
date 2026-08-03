<script setup>
import { computed, ref, watch } from "vue";
import { useHallStore } from "@stores/hall";
import { theme } from "@stores/theme";
import { formatTime, resolveTitle, resolveProviderLabel } from "@utils/format";
import { useMarquee } from "@composables/useMarquee";
import Slider from "@components/Slider.vue";
import Card from "@components/Card.vue";
import vTooltip from "@directives/tooltip";
import MusicNote from "@icons/MusicNote.vue";
import VolumeHigh from "@icons/VolumeHigh.vue";
import Shuffle from "@icons/Shuffle.vue";
import Repeat from "@icons/Repeat.vue";
import Stop from "@icons/Stop.vue";
import Play from "@icons/Play.vue";
import Pause from "@icons/Pause.vue";
import SkipForward from "@icons/SkipForward.vue";

const hall = useHallStore();

const hasMedia = computed(() => !!hall.mediaUrl);
const title = computed(() =>
  resolveTitle(hall.mediaThumbnailTitle, hall.mediaTitle, hall.mediaUrl),
);
const seekDisabled = computed(
  () => !hasMedia.value || hall.stopped || hall.seekDuration <= 0,
);
const provider = computed(() => resolveProviderLabel(hall.mediaUrl));

const { refs: titleMarqueeRefs, isHovering: titleHovering, onMouseEnter: onTitleEnter, onMouseLeave: onTitleLeave } = useMarquee(1);
const [titleRef] = titleMarqueeRefs;
const volumeMax = computed(() =>
  hall.maxVolumePercent > 100 ? hall.maxVolumePercent : 100,
);
const isBoosted = computed(() => localVolume.value > 100);

// Sliders nativos disparam "input" a cada pixel arrastado. Enviar pro
// servidor a cada tick trava a barra (fica esperando pendingSync/pendingSeek
// liberar antes de aceitar o próximo valor). Por isso o arraste só atualiza
// o valor local (visual, instantâneo); o envio real só acontece no "change"
// (soltar o mouse / fim do passo do teclado).
const draggingSeek = ref(false);
const localSeek = ref(hall.seekTime);
watch(
  () => hall.seekTime,
  (value) => {
    if (!draggingSeek.value) localSeek.value = value;
  },
);
function onSeekInput(value) {
  draggingSeek.value = true;
  localSeek.value = value;
}
function onSeekChange(value) {
  draggingSeek.value = false;
  localSeek.value = value;
  hall.seek(value);
}

const draggingVolume = ref(false);
const localVolume = ref(hall.volume);
watch(
  () => hall.volume,
  (value) => {
    if (!draggingVolume.value) localVolume.value = value;
  },
);
function onVolumeInput(value) {
  draggingVolume.value = true;
  localVolume.value = value;
}
function onVolumeChange(value) {
  draggingVolume.value = false;
  localVolume.value = value;
  hall.changeVolume(value);
}
</script>

<template>
  <Card class="p-6 gap-6">
    <div class="flex items-center gap-4">
      <div
        class="relative w-20 h-20 min-w-20 rounded-2xl overflow-hidden flex items-center justify-center bg-white/5"
      >
        <div
          class="absolute inset-0 rounded-2xl opacity-60 blur-xl scale-125"
          :class="theme.grayscale ? 'bg-shadow-circle-grayscale' : 'bg-shadow-circle'"
        ></div>
        <img
          v-if="hall.mediaThumbnailUrl"
          :src="hall.mediaThumbnailUrl"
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
          <span v-if="provider" class="text-xs text-white/25">· {{ provider }}</span>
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
    </div>

    <div
      class="flex items-center gap-3 transition-opacity"
      :class="{ 'opacity-35 pointer-events-none': seekDisabled }"
    >
      <span class="text-xs font-mono text-white/50 min-w-10 text-center">{{
        formatTime(localSeek)
      }}</span>
      <Slider
        :model-value="localSeek"
        :min="0"
        :max="hall.seekDuration || 0"
        class="flex-1"
        @update:model-value="onSeekInput"
        @change="onSeekChange"
      />
      <span class="text-xs font-mono text-white/50 min-w-10 text-center">{{
        formatTime(hall.seekDuration)
      }}</span>
    </div>

    <div class="flex items-center justify-between gap-4">
      <div
        class="flex items-center gap-2.5 bg-white/[0.03] rounded-md py-2 px-4 flex-1 max-w-[16rem] transition-colors"
        :class="{
          'opacity-35 pointer-events-none': !hall.hasSpeakers,
          'ring-1 ring-red-500/30 bg-red-500/[0.04]': isBoosted,
        }"
      >
        <VolumeHigh
          v-tooltip="hall.lang.volume"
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
          >{{ localVolume }}%</span
        >
      </div>

      <div class="flex items-center gap-2">
        <button
          v-tooltip="'Aleatório'"
          type="button"
          class="size-10 rounded-md ring-1 ring-white/5 flex items-center justify-center transition-colors"
          :class="
            hall.shuffle
              ? theme.grayscale
                ? 'text-white bg-white/10'
                : 'text-main bg-main/10'
              : 'text-white/60 hover:text-white bg-white/[0.03]'
          "
          @click="hall.toggleShuffle"
        >
          <Shuffle class="size-4" />
        </button>
        <button
          v-tooltip="hall.lang.loop"
          type="button"
          class="size-10 rounded-md ring-1 ring-white/5 flex items-center justify-center transition-colors"
          :class="
            hall.loop
              ? theme.grayscale
                ? 'text-white bg-white/10'
                : 'text-main bg-main/10'
              : 'text-white/60 hover:text-white bg-white/[0.03]'
          "
          @click="hall.toggleLoop"
        >
          <Repeat class="size-4" />
        </button>
        <button
          v-tooltip="hall.lang.stop"
          type="button"
          class="size-10 rounded-md ring-1 ring-white/5 bg-white/[0.03] text-white/60 hover:text-white flex items-center justify-center transition-colors"
          @click="hall.stop"
        >
          <Stop class="size-4" />
        </button>
        <button
          v-tooltip="hall.playing ? hall.lang.pause : hall.lang.play"
          type="button"
          class="size-11 min-w-11 rounded-md flex items-center justify-center transition-colors"
          :class="theme.grayscale ? 'bg-white text-from' : 'bg-main text-mainText'"
          @click="hall.play"
        >
          <Pause v-if="hall.playing" class="size-4" />
          <Play v-else class="size-4" />
        </button>
        <button
          v-tooltip="hall.lang.skip"
          type="button"
          class="size-10 rounded-md ring-1 ring-white/5 bg-white/[0.03] text-white/60 hover:text-white flex items-center justify-center transition-colors"
          @click="hall.skip"
        >
          <SkipForward class="size-4" />
        </button>
      </div>
    </div>
  </Card>
</template>
