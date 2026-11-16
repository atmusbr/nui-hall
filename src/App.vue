<script setup>
import { useNuiEvent } from "@composables/useNuiEvent";
import { notify } from "@stores/notifications";
import { onMounted } from "vue";
import { useHallStore } from "@stores/hall";
import { theme } from "@stores/theme";
import { applyMainColor, fetchVrpMainHex } from "@utils/theme";
import Toasts from "@components/Toasts.vue";
import MediaPage from "@views/MediaPage.vue";
import EffectsBar from "@components/EffectsBar.vue";
import AdminPanel from "@components/AdminPanel.vue";
import Scribble from "@icons/Scribble.vue";

const hall = useHallStore();

const onAvatarError = (e) => {
  e.target.src = "./images/user.svg";
};

onMounted(async () => {
  applyMainColor(await fetchVrpMainHex());
});

useNuiEvent("Notify", (payload) => {
  const { Title, Message, Type } = payload ?? {};
  if (Message) notify({ type: Type, title: Title, text: Message });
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

          <div class="flex items-center gap-4 overflow-hidden">
            <div class="flex flex-col items-end text-right overflow-hidden">
              <p class="text-sm text-white/50">Olá, seja bem-vindo(a)</p>
              <p class="font-semibold truncate">{{ hall.name }}</p>
            </div>
            <div class="size-12 min-w-12">
              <img
                :src="hall.avatar ?? './images/user.svg'"
                class="w-full h-full rounded-full object-cover object-center"
                @error="onAvatarError"
              />
            </div>
          </div>
        </div>

        <div class="relative flex-1 overflow-hidden">
          <Transition name="fade">
            <MediaPage class="absolute top-0 left-0 size-full" />
          </Transition>
        </div>
      </div>
    </Transition>
    <AdminPanel />
    <Toasts />
  </div>
</template>
