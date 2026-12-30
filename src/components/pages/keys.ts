// The keyboard: a wide stroke of paint goes behind it, and once a light runs over its keys.
import { swoosh } from "./swoosh";

const LIGHT = { from: 0.5, takes: 0.95, wide: 0.13 }; // seconds, and how much of the keyboard is lit at once
const END = LIGHT.from + LIGHT.takes * (1 + LIGHT.wide);

/** `box` holds the canvas and the keyboard. Gives what ends it. */
export const switchOn = (box: HTMLElement) => {
  const board = box.querySelector<HTMLElement>(".pp-keys")!;
  const keys = [...board.querySelectorAll<HTMLElement>("li[data-key]")];
  /** Where each key is on the way of the light, 0 to 1. */
  let along: number[] | undefined;
  return swoosh(box.querySelector("canvas")!, board, END, (t) => {
    along ??= keys.map((li) => (li.offsetLeft + li.offsetTop * 0.35) / (board.offsetWidth * 1.08));
    const front = (t - LIGHT.from) / LIGHT.takes;
    keys.forEach((li, i) => {
      li.firstElementChild!.classList.toggle("is-lit", t < END && front > along![i] && front < along![i] + LIGHT.wide);
    });
  });
};
