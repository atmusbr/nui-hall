import { ref } from "vue";

/**
 * Marquee ao passar o mouse: se o texto não couber no espaço disponível,
 * desliza pra revelar o conteúdo completo; senão não faz nada. `count` refs
 * são animadas juntas por um único hover (ex: título + subtítulo de uma
 * linha). Mesmo comportamento do CartItem.vue do shops.
 */
export function useMarquee(count = 1) {
  const refs = Array.from({ length: count }, () => ref(null));
  const isHovering = ref(false);
  let resetTimeout = null;
  let animateTimeouts = [];

  function clearAnimateTimeouts() {
    animateTimeouts.forEach((id) => clearTimeout(id));
    animateTimeouts = [];
  }

  function animate(el) {
    if (!el) return;
    el.style.transition = "none";
    el.style.transform = "translateX(0)";
    const overflow = el.scrollWidth - el.clientWidth;
    if (overflow <= 0) return;
    // Guarda o timer: se o mouse sair antes dele disparar, precisa ser
    // cancelado — senão o deslize começa depois que o hover já acabou e
    // o texto fica preso deslocado pra fora (nada mais chama reset()).
    animateTimeouts.push(
      setTimeout(() => {
        el.style.transition = `transform ${overflow / 60}s linear`;
        el.style.transform = `translateX(-${overflow}px)`;
      }, 150),
    );
  }

  function reset(el) {
    if (!el) return;
    el.style.transition = "transform 0.3s ease";
    el.style.transform = "translateX(0)";
  }

  function onMouseEnter() {
    if (resetTimeout !== null) {
      clearTimeout(resetTimeout);
      resetTimeout = null;
    }
    isHovering.value = true;
    refs.forEach((r) => animate(r.value));
  }

  function onMouseLeave() {
    clearAnimateTimeouts();
    refs.forEach((r) => reset(r.value));
    resetTimeout = setTimeout(() => {
      isHovering.value = false;
      resetTimeout = null;
    }, 300);
  }

  return { refs, isHovering, onMouseEnter, onMouseLeave };
}
