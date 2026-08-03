<script setup>
import { computed } from "vue";
import { useHallStore } from "@stores/hall";
import { theme } from "@stores/theme";
import vTooltip from "@directives/tooltip";
import Theater from "@icons/Theater.vue";
import CloudFog from "@icons/CloudFog.vue";
import Fireworks from "@icons/Fireworks.vue";
import Lightbulb from "@icons/Lightbulb.vue";
import Car from "@icons/Car.vue";
import Video from "@icons/Video.vue";
import Tv from "@icons/Tv.vue";
import SmartPhone from "@icons/SmartPhone.vue";

const hall = useHallStore();

const groups = computed(() =>
  [
    {
      label: "Cenas",
      buttons: [
        {
          key: "scenesEnabled",
          kind: "toggle",
          icon: Theater,
          label: hall.lang.scenes,
        },
      ],
    },
    {
      label: "Fumaça & Faíscas",
      buttons: [
        {
          key: "bassSmoke",
          kind: "toggle",
          icon: CloudFog,
          label: hall.lang.bassSmoke,
          unavailable: !hall.hasSmokers || !hall.hasAutoSmokers,
        },
        {
          key: "bassSparklers",
          kind: "toggle",
          icon: Fireworks,
          label: hall.lang.bassSparklers,
          unavailable: !hall.hasSparklers || !hall.hasAutoSparklers,
        },
        {
          key: "triggerSmoke",
          kind: "trigger",
          icon: CloudFog,
          label: hall.lang.triggerSmoke,
          unavailable: !hall.hasSmokers,
        },
        {
          key: "triggerSparklers",
          kind: "trigger",
          icon: Fireworks,
          label: hall.lang.triggerSparklers,
          unavailable: !hall.hasSparklers,
        },
      ],
    },
    {
      label: "Holofotes",
      buttons: [
        {
          key: "whiteSpotlights",
          kind: "toggle",
          icon: Lightbulb,
          label: hall.lang.whiteSpotlights,
          unavailable: !hall.hasSpotlights,
        },
        {
          key: "dynamicSpotlights",
          kind: "toggle",
          icon: Lightbulb,
          label: hall.lang.dynamicSpotlights,
          unavailable: !hall.hasSpotlights,
        },
        {
          key: "photorythmicSpotlights",
          kind: "toggle",
          icon: Lightbulb,
          label: hall.lang.photorythmicSpotlights,
          unavailable: !hall.hasSpotlights,
        },
      ],
    },
    {
      label: "Veículos",
      buttons: [
        {
          key: "whiteVehicles",
          kind: "toggle",
          icon: Car,
          label: hall.lang.whiteVehicles,
          unavailable: !hall.hasVehicles,
        },
        {
          key: "dynamicVehicles",
          kind: "toggle",
          icon: Car,
          label: hall.lang.dynamicVehicles,
          unavailable: !hall.hasVehicles,
        },
        {
          key: "photorythmicVehicles",
          kind: "toggle",
          icon: Car,
          label: hall.lang.photorythmicVehicles,
          unavailable: !hall.hasVehicles,
        },
      ],
    },
    {
      label: "Telas & Vídeo",
      buttons: [
        {
          key: "videoToggle",
          kind: "toggle",
          icon: Video,
          label: hall.lang.videoToggle,
        },
        {
          key: "screenControl",
          kind: "trigger",
          icon: Tv,
          label: hall.lang.screenControl,
          unavailable: !hall.hasScreens,
        },
        {
          key: "remoteControl",
          kind: "remote",
          icon: SmartPhone,
          label: hall.lang.remoteControl,
        },
      ],
    },
  ].filter((group) => group.buttons.some((button) => !button.unavailable)),
);

const flatButtons = computed(() =>
  groups.value.flatMap((group) => group.buttons.filter((b) => !b.unavailable)),
);

function isEnabled(button) {
  if (button.kind === "remote") return hall.remoteControl;
  if (button.kind === "toggle") return !!hall.settings[button.key];
  return false;
}

function onEffectClick(button) {
  if (button.kind === "toggle") hall.toggleSetting(button.key);
  else if (button.kind === "trigger") hall.triggerSetting(button.key);
  else if (button.kind === "remote") hall.toggleRemoteControl();
}
</script>

<template>
  <div
    class="bg-white/[0.025] ring-1 ring-white/5 rounded-md py-2 px-2.5 flex items-center justify-center gap-1.5"
  >
    <button
      v-for="button in flatButtons"
      :key="button.key"
      v-tooltip="button.label"
      type="button"
      class="size-9 min-w-9 rounded-md flex items-center justify-center transition-colors"
      :class="
        isEnabled(button)
          ? theme.grayscale
            ? 'bg-white text-from'
            : 'bg-main text-mainText'
          : 'text-white/50 hover:text-white hover:bg-white/10'
      "
      @click="onEffectClick(button)"
    >
      <component :is="button.icon" class="size-4" />
    </button>
  </div>
</template>
