<script setup>
import { computed } from "vue";
import { theme } from "@stores/theme";

const props = defineProps({
  modelValue: { default: 0 },
  min: { default: 0 },
  max: { default: 100 },
  step: { default: 1 },
  disabled: { type: Boolean, default: false },
});
const emit = defineEmits(["update:modelValue", "change"]);

const percent = computed(() => {
  const range = props.max - props.min || 1;
  const clamped = Math.min(
    props.max,
    Math.max(props.min, Number(props.modelValue)),
  );
  return ((clamped - props.min) / range) * 100;
});

function onInput(e) {
  emit("update:modelValue", Number(e.target.value));
}

function onChange(e) {
  emit("change", Number(e.target.value));
}
</script>

<template>
  <input
    type="range"
    class="slider w-full"
    :class="{ grayscale: theme.grayscale }"
    :style="{ '--percent': percent + '%' }"
    :min="min"
    :max="max"
    :step="step"
    :value="modelValue"
    :disabled="disabled"
    @input="onInput"
    @change="onChange"
  />
</template>

<style scoped>
.slider {
  -webkit-appearance: none;
  appearance: none;
  height: 0.375rem;
  border-radius: 9999px;
  cursor: pointer;
  background: linear-gradient(
    to right,
    rgb(var(--main)) var(--percent),
    rgb(255 255 255 / 0.1) var(--percent)
  );
}
.slider.grayscale {
  background: linear-gradient(
    to right,
    rgb(200 200 200) var(--percent),
    rgb(255 255 255 / 0.1) var(--percent)
  );
}
.slider:disabled {
  opacity: 0.5;
  cursor: default;
}
.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 1rem;
  height: 1rem;
  border-radius: 9999px;
  background: #fff;
}
.slider::-moz-range-thumb {
  width: 1rem;
  height: 1rem;
  border: none;
  border-radius: 9999px;
  background: #fff;
}
</style>
