/**
 * A light tap under the finger, where the platform allows one.
 *
 * iOS has no vibration API for web pages. The one haptic it will play is the
 * tick of a native switch control, so a hidden switch is flipped on demand.
 * Android gets the ordinary vibration call. Anywhere neither exists this does
 * nothing, which is the right fallback: a haptic must never carry meaning on
 * its own.
 */
let label: HTMLLabelElement | null = null;

export function haptic() {
  if (typeof document === "undefined") return;
  // Browsers refuse a haptic that no touch led to, and say so in the console.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;

  if (typeof navigator.vibrate === "function") {
    navigator.vibrate(8);
    return;
  }

  if (!label) {
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    input.id = "haptic-switch";
    input.tabIndex = -1;
    label = document.createElement("label");
    label.htmlFor = input.id;
    label.setAttribute("aria-hidden", "true");
    label.style.cssText = "position:fixed;left:-100px;top:-100px;opacity:0;pointer-events:none";
    label.appendChild(input);
    document.body.appendChild(label);
  }
  label.click();
}
