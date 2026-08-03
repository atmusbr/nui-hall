<script setup>
import { onMounted } from "vue";
import { useHallStore } from "@stores/hall";
import { theme } from "@stores/theme";
import { applyMainColor, fetchVrpMainHex } from "@utils/theme";
import Toasts from "@components/Toasts.vue";
import MediaPage from "@views/MediaPage.vue";
import EffectsBar from "@components/EffectsBar.vue";
import Close from "@icons/Close.vue";
import Scribble from "@icons/Scribble.vue";

const hall = useHallStore();

onMounted(async () => {
  applyMainColor(await fetchVrpMainHex());
});
</script>

<template>
  <div class="size-full flex items-center justify-center">
    <Transition name="fade">
      <div
        v-if="hall.visible"
        class="absolute z-0 top-0 left-0 size-full bg-default pointer-events-none"
      >
        <div class="opacity-50">
          <Scribble
            :class="[
              'absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          ></div>
          <Scribble
            :class="[
              'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          ></div>
          <Scribble
            :class="[
              'absolute -bottom-[14.5rem] -right-[12rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          ></div>
          <Scribble
            :class="[
              'absolute -bottom-[12.5rem] -right-[5.75rem] w-[36rem] h-[35rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[20.5rem] -right-[17.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          ></div>
        </div>
      </div>
    </Transition>
    <Transition name="zoom">
      <div
        v-if="hall.visible"
        class="relative w-[87rem] h-[51rem] rounded-2xl p-10 flex flex-col gap-10 bg-from/90 ring-1 ring-white/10"
      >
        <div class="flex items-center justify-between gap-4">
          <div class="size-10"></div>

          <EffectsBar />

          <button
            type="button"
            class="size-10 min-w-10 rounded-full bg-white/[0.05] ring-1 ring-white/10 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10 transition-colors"
            @click="hall.hideUi"
          >
            <Close class="size-4" />
          </button>
        </div>

        <div class="relative flex-1 overflow-hidden">
          <Transition name="fade">
            <MediaPage class="absolute top-0 left-0 size-full" />
          </Transition>
        </div>
      </div>
    </Transition>
    <Toasts />
  </div>
</template>
