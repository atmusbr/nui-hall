<script setup>
import { computed } from "vue";
import { useHallStore } from "@stores/hall";
import { resolveTitle, firstLetterAvatar } from "@utils/format";
import { useMarquee } from "@composables/useMarquee";
import ActionButton from "@components/ActionButton.vue";
import Play from "@icons/Play.vue";

const props = defineProps({
  entry: { type: Object, required: true },
  index: { type: Number, required: true },
});

const hall = useHallStore();

const title = computed(() =>
  resolveTitle(props.entry.thumbnailTitle, props.entry.title, props.entry.url),
);

const { refs, isHovering, onMouseEnter, onMouseLeave } = useMarquee(2);
const [titleRef, urlRef] = refs;

function playNow(event) {
  event.stopPropagation();
  hall.queueNow(props.index + 1);
}

function remove(event) {
  event.stopPropagation();
  hall.queueRemove(props.index + 1);
}
</script>

<template>
  <div
    class="flex items-center gap-3 py-2 px-2 border-b border-dashed border-white/[0.07] last:border-0 cursor-grab active:cursor-grabbing"
    @mouseenter="onMouseEnter"
    @mouseleave="onMouseLeave"
  >
    <div
      class="size-10 min-w-10 rounded-lg bg-white/5 ring-1 ring-white/10 bg-cover bg-center flex items-center justify-center text-main font-bold uppercase overflow-hidden"
      :style="entry.thumbnailUrl ? { backgroundImage: `url(${entry.thumbnailUrl})` } : {}"
    >
      <span v-if="!entry.thumbnailUrl">{{ firstLetterAvatar(title) }}</span>
    </div>
    <div class="flex-1 min-w-0 overflow-hidden">
      <p
        ref="titleRef"
        :class="['text-sm font-bold', isHovering ? 'whitespace-nowrap' : 'truncate']"
      >{{ title }}</p>
      <p
        ref="urlRef"
        :class="['text-xs text-white/30 mt-0.5', isHovering ? 'whitespace-nowrap' : 'truncate']"
      >{{ entry.url }}</p>
    </div>
    <div class="flex items-center gap-1.5 shrink-0">
      <ActionButton type="primary" :icon="Play" tooltip="Tocar agora" @click="playNow" />
      <ActionButton type="destroy" tooltip="Remover" @click="remove" />
    </div>
  </div>
</template>
