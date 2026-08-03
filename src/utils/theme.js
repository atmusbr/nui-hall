import fetchNui from "./fetchNui";
import useColors from "./useColors";
import { theme } from "@stores/theme";

/**
 * Aplica um hex como cor principal (--main/--mainHover/--from/--to), com a
 * mesma derivação HSL do `registerTheme` canônico do template. Usado tanto
 * pelo tema vindo do vRP quanto pela cor customizada escolhida pelo player em
 * Configurações — variante bespoke porque, ao contrário do `registerTheme`
 * genérico, precisamos reaplicar essa derivação a qualquer momento (custom
 * override, "Reiniciar") sem repetir o fetch de rede.
 */
export function applyMainColor(hex) {
  const { hexToRgb, rgbToHsl, hslToRgb, darkenColor } = useColors;

  const rgb = hexToRgb(hex);
  if (!rgb) return;

  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const baseFrom = rgbToHsl(18, 4, 2);
  const baseTo = rgbToHsl(31, 6, 3);

  document.documentElement.style.setProperty(
    "--main",
    `${rgb.r} ${rgb.g} ${rgb.b}`,
  );

  const from = hslToRgb(hsl.h, hsl.s === 0 ? hsl.s : baseFrom.s, baseFrom.l);
  const to = hslToRgb(hsl.h, hsl.s === 0 ? hsl.s : baseTo.s, baseTo.l);
  document.documentElement.style.setProperty(
    "--from",
    `${from.r} ${from.g} ${from.b}`,
  );
  document.documentElement.style.setProperty(
    "--to",
    `${to.r} ${to.g} ${to.b}`,
  );

  theme.value.grayscale = hsl.s === 0;

  const darkened = darkenColor(rgb.r, rgb.g, rgb.b, 20);
  if (darkened) {
    document.documentElement.style.setProperty(
      "--mainHover",
      `${darkened.r} ${darkened.g} ${darkened.b}`,
    );
  }
}

/**
 * Busca a cor principal no tema do vRP (`fetchNui("Theme", {}, "vrp")`, igual
 * às outras NUIs do projeto) e retorna o hex resolvido (fallback fixo do hall
 * se o fetch falhar/não existir "vrp"). Não aplica sozinho — quem chama decide
 * se aplica direto ou se uma cor customizada do player deve sobrepor.
 */
export async function fetchVrpMainHex() {
  const HALL_DEFAULT_ACCENT = "#00E27E";

  try {
    const response = await fetchNui("Theme", {}, "vrp");
    if (response?.main) return response.main;
  } catch {
    /* sem vrp/erro de rede: cai no fallback do hall */
  }

  return HALL_DEFAULT_ACCENT;
}
