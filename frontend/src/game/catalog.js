export const names = ["Tobi", "Ada", "Kewe", "Fegiro", "Emmy"];
export const hasCustomRig = (skin) => skin === 1 || skin === 4;
export const designs = [
  {
    name: "Twin Stick",
    description: "Two smooth sticks tied together with twine.",
  },
  {
    name: "Triple Stick",
    description: "Three wooden sticks, a carved stock and two wrapped grips.",
  },
  {
    name: "Shakabulaa",
    description:
      "Carved wooden stock, wrapped handles and a round side emblem.",
  },
];
export const finishes = [
  { name: "Natural", color: "#c08345" },
  { name: "Palm green", color: "#1da87e" },
  { name: "Sunset", color: "#ed5729" },
  { name: "Lagoon", color: "#37b6f6" },
];

// Invalidate saved renders when the imported characters' poses change.
export function portraitKey(look) {
  return (hasCustomRig(look.skin) ? "grip2:" : "") + JSON.stringify(look);
}
