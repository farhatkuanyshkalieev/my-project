import { Easing, interpolate } from "remotion";
import { continueRender, delayRender, staticFile } from "remotion";
import manifest from "./fontManifest.json";

// Fonts are bundled locally in public/fonts (see scripts-fetch-fonts.mjs).
if (typeof document !== "undefined") {
  // The script face has no italic: never let the browser fake one (or fake bold).
  document.documentElement.style.setProperty("font-synthesis", "none");
  const handle = delayRender("Loading local fonts");
  Promise.all(
    manifest.map((m) => {
      const fmt = m.file.endsWith(".ttf") ? "truetype" : "woff2";
      const face = new FontFace(m.family, `url(${staticFile(`fonts/${m.file}`)}) format("${fmt}")`, {
        style: m.style,
        weight: m.weight,
        unicodeRange: m.range,
      });
      document.fonts.add(face);
      return face.load();
    }),
  )
    .then(() => continueRender(handle))
    .catch((e) => {
      console.error(e);
      continueRender(handle);
    });
}

// SENSES Clinic Instagram style: thin wide grotesk in caps + calligraphic script accents.
export const fonts = {
  display: "'Montserrat', sans-serif",
  serif: "'Great Vibes', cursive", // script accents ("The", "wish list" in their posts)
  sans: "'Montserrat', sans-serif",
  ig: "'Onest', sans-serif", // Instagram-Sans-like grotesk, used for the chat-story video
  title: "'Cormorant SC', serif", // client's headline face
};

// SENSES Clinic palette (from their logo and feed). Key names kept from the first draft:
// wine = logo chocolate, coral = caramel-gold accent, powder = sand, ink = espresso.
export const colors = {
  cream: "#FFF8EC",
  powder: "#E9DCCB",
  coral: "#C49A6C",
  coralDeep: "#8E6844",
  wine: "#503421",
  wineDeep: "#35221A",
  ink: "#2A1C14",
  butter: "#E8CFA2",
};

// Tonal versions for the giant background marquees.
export const tones = {
  onPowder: "#DFCFBB",
  onWine: "#5C3D29",
  onCoral: "#BA8F61",
  onCream: "#F2E8D9",
};

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
export const easeBack = Easing.bezier(0.34, 1.56, 0.64, 1);
export const easeInExpo = Easing.bezier(0.7, 0, 0.84, 0);

export const ip = (
  frame: number,
  input: number[],
  output: number[],
  easing: (t: number) => number = easeOut,
) =>
  interpolate(frame, input, output, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });
