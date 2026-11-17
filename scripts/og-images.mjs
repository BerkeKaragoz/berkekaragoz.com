// Generates the 1200x630 social preview cards into public/og/.
// Run with: pnpm og. Fonts are fetched once from Google Fonts and cached.
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { existsSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const OUT_DIR = path.join(ROOT, "public", "og")
const FONT_DIR = path.join(ROOT, "node_modules", ".cache", "og-fonts")
const W = 1200
const H = 630
const PAD = 64

const loadImageResponse = async () => {
   try {
      return (await import("next/og")).ImageResponse
   } catch {
      const mod = await import("next/dist/compiled/@vercel/og/index.node.js")
      return mod.ImageResponse
   }
}

// ---------------------------------------------------------------- helpers

const h = (type, props, ...children) => ({
   type,
   props: { ...props, children: children.length === 1 ? children[0] : children },
})
const div = (style, ...children) =>
   h("div", { style: { display: "flex", ...style } }, ...children)

const C = {
   bg0: "#020617",
   bg1: "#0f172a",
   slate50: "#f8fafc",
   slate200: "#e2e8f0",
   slate300: "#cbd5e1",
   slate700: "#334155",
   sky400: "#38bdf8",
}

const PLUS_TILE =
   "data:image/svg+xml," +
   "%3Csvg width='120' height='120' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg%3E%3Cpath fill='%2394a3b8' fill-opacity='0.04' d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E"

const fileToDataUri = async (rel) => {
   const buf = await readFile(path.join(ROOT, "public", rel))
   const ext = path.extname(rel).slice(1).replace("jpg", "jpeg")
   return `data:image/${ext};base64,${buf.toString("base64")}`
}

// ------------------------------------------------------------------ fonts

const FAMILIES = [
   { name: "Saira", weights: [400, 600, 700] },
   // Saira has no IPA glyphs; Source Code Pro covers ˈ ð ə.
   { name: "Source Code Pro", weights: [400, 600] },
   // Proportional IPA for the big line: in monospace ˈ takes a full cell and reads as a gap.
   { name: "Noto Sans", weights: [500] },
]

const loadFamily = async ({ name, weights }) => {
   await mkdir(FONT_DIR, { recursive: true })
   const slug = name.toLowerCase().replace(/ /g, "-")
   const files = weights.map((w) => path.join(FONT_DIR, `${slug}-${w}.ttf`))
   if (!files.every(existsSync)) {
      // An old UA makes Google Fonts answer with truetype instead of woff2.
      const css = await (
         await fetch(
            `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, "+")}:wght@${weights.join(";")}`,
            { headers: { "User-Agent": "Mozilla/4.0" } }
         )
      ).text()
      const blocks = css.split("@font-face").slice(1)
      for (const [i, w] of weights.entries()) {
         const block = blocks.find((b) =>
            new RegExp(`font-weight:\\s*${w}\\b`).test(b)
         )
         const url = block?.match(/url\(([^)]+)\)/)?.[1]
         if (!url || !/\.ttf/.test(url))
            throw new Error(`No truetype url for ${name} ${w}: ${url}`)
         const res = await fetch(url)
         await writeFile(files[i], Buffer.from(await res.arrayBuffer()))
      }
   }
   return Promise.all(
      weights.map(async (w, i) => ({
         name,
         data: await readFile(files[i]),
         weight: w,
         style: "normal",
      }))
   )
}

const loadFonts = async () => (await Promise.all(FAMILIES.map(loadFamily))).flat()

// ------------------------------------------------------- pitch graph hero

const smooth = (x) => {
   const t = Math.min(1, Math.max(0, x))
   return t * t * (3 - 2 * t)
}

// Phrases of [time, midi] knots; time is 0..1 across the plot. Gaps between phrases break the line.
const PHRASES = [
   {
      t0: 0.0,
      t1: 1.0,
      knots: [
         [0, 64],
         [0.26, 69],
         [0.52, 66],
         [0.76, 67],
      ],
   },
]

const GLIDE = 0.025

const tabPitch = (t) => {
   const p = PHRASES.find((ph) => t >= ph.t0 && t <= ph.t1)
   if (!p) return null
   const local = t - p.t0
   let m = p.knots[0][1]
   for (let k = 1; k < p.knots.length; k++) {
      m +=
         (p.knots[k][1] - p.knots[k - 1][1]) *
         smooth((local - (p.knots[k][0] - GLIDE)) / (2 * GLIDE))
   }
   return m + 0.05 * Math.sin(t * 60) * smooth((local - 0.03) / 0.05)
}

// Someone singing along: a little late and not quite on the note.
const MIC_DELAY = 0.05
const micPitch = (t) => {
   const m = tabPitch(Math.max(0, t - MIC_DELAY))
   return m === null ? null : m + 0.12 * Math.sin(t * 13 + 1) - 0.05
}

const pitchHero = ({ width, height }) => {
   const FIRST = 62 // D4
   const ROWS = 9 // D4 .. A#4
   const GUTTER = 84
   const METER_W = 16
   const RIGHT = 110
   const plotW = width - GUTTER - RIGHT
   const rh = height / ROWS
   const yOf = (m) => height - (m - FIRST + 0.5) * rh
   const xOf = (t) => GUTTER + t * plotW
   const names = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"]
   const isSharp = (pc) => [1, 3, 6, 8, 10].includes(pc)

   const path = (fn, samples = 520) => {
      let d = ""
      let pen = false
      for (let i = 0; i <= samples; i++) {
         const t = i / samples
         const m = fn(t)
         if (m === null) {
            pen = false
            continue
         }
         d += `${pen ? "L" : "M"}${xOf(t).toFixed(1)} ${yOf(m).toFixed(1)} `
         pen = true
      }
      return d.trim()
   }
   const tabD = path(tabPitch)
   const micD = path(micPitch)
   const micEnd = micPitch(1)
   const micRow = Math.round(micEnd)
   const headX = xOf(1)
   const headY = yOf(micEnd)
   const lineW = width - GUTTER - RIGHT + 12

   const rows = []
   for (let i = 0; i < ROWS; i++) {
      const midi = FIRST + i
      const pc = midi % 12
      rows.push(
         h("line", {
            x1: GUTTER,
            x2: GUTTER + lineW,
            y1: yOf(midi),
            y2: yOf(midi),
            stroke: pc === 0 ? "#383835" : "#2c2c2a",
            strokeWidth: 2,
            strokeOpacity: isSharp(pc) ? 0.5 : 1,
         })
      )
   }

   const labels = []
   for (let i = 0; i < ROWS; i++) {
      const midi = FIRST + i
      const pc = midi % 12
      const active = midi === micRow
      if (!active && ![4, 9].includes(pc)) continue
      const octave = Math.floor(midi / 12) - 1
      labels.push(
         div(
            {
               position: "absolute",
               left: 0,
               width: GUTTER - 14,
               top: height - (i + 1) * rh,
               height: rh,
               alignItems: "center",
               justifyContent: "flex-end",
               fontSize: 26,
               fontWeight: active ? 700 : 400,
               color: active ? "#1fbd85" : "#a8a69f",
            },
            `${names[pc]}${octave}`
         )
      )
   }

   const meterX = width - METER_W - 50
   const meterH = height - 80
   const svg = h(
      "svg",
      {
         width,
         height,
         viewBox: `0 0 ${width} ${height}`,
         xmlns: "http://www.w3.org/2000/svg",
         style: { position: "absolute", left: 0, top: 0 },
      },
      h("rect", {
         x: GUTTER,
         y: height - (micRow - FIRST + 1) * rh,
         width: lineW,
         height: rh,
         fill: "rgba(27,175,122,0.35)",
      }),
      ...rows,
      h("path", {
         d: tabD,
         fill: "none",
         stroke: "#d95926",
         strokeWidth: 9,
         strokeLinecap: "round",
         strokeLinejoin: "round",
      }),
      h("path", {
         d: micD,
         fill: "none",
         stroke: "#3987e5",
         strokeWidth: 30,
         strokeOpacity: 0.22,
         strokeLinecap: "round",
         strokeLinejoin: "round",
      }),
      h("path", {
         d: micD,
         fill: "none",
         stroke: "#3987e5",
         strokeWidth: 14,
         strokeLinecap: "round",
         strokeLinejoin: "round",
      }),
      h("circle", {
         cx: headX,
         cy: headY,
         r: 40,
         fill: "#3987e5",
         fillOpacity: 0.18,
      }),
      h("circle", {
         cx: headX,
         cy: headY,
         r: 28,
         fill: "#3987e5",
         fillOpacity: 0.3,
      }),
      h("circle", { cx: headX, cy: headY, r: 16, fill: "#5aa0f0" }),
      h("rect", {
         x: meterX,
         y: 40,
         width: METER_W,
         height: meterH,
         rx: 6,
         fill: "#2c2c2a",
      }),
      h("rect", {
         x: meterX,
         y: 40 + meterH * 0.35,
         width: METER_W,
         height: meterH * 0.65,
         rx: 6,
         fill: "#3987e5",
      })
   )
   return { svg, labels }
}

// ------------------------------------------------------------------ cards

// A hero is a transparent container { left, top, width, height, children } placed on the card; its
// children are panels (see panelEl) positioned inside it. Layout "side": text left, hero right.
// Layout "bottom": text on top, hero bleeds off the bottom-right corner.
const panelEl = ({ left, top, width, height, style = {}, children }) =>
   div(
      {
         position: "absolute",
         overflow: "hidden",
         borderRadius: 16,
         boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
         backgroundColor: "#0f172a",
         border: `1px solid ${C.slate700}`,
         left,
         top,
         width,
         height,
         ...style,
      },
      ...children
   )

// Shows the source-pixel region crop = { x, y, w, h } of an image, scaled to fill width x height.
const cropImg = (src, iw, ih, crop, width, height, filter) => {
   const scale = width / crop.w
   const imgW = Math.round(iw * scale)
   const imgH = Math.round(ih * scale)
   return h("img", {
      src,
      width: imgW,
      height: imgH,
      style: {
         position: "absolute",
         left: -Math.round(crop.x * scale),
         top: -Math.round(crop.y * scale),
         width: imgW,
         height: imgH,
         ...(filter ? { filter } : {}),
      },
   })
}

const CARDS = [
   {
      name: "pitch-graph",
      title: "Pitch graph",
      tagline: "Live pitch of your mic, and of any tab you share.",
      footer: "berkekaragoz.com/pitch-graph",
      layout: "side",
      hero: async () => {
         const width = 640
         const height = 550
         const { svg, labels } = pitchHero({ width, height })
         return {
            left: 615,
            top: 40,
            width,
            height,
            children: [
               panelEl({
                  left: 0,
                  top: 0,
                  width,
                  height,
                  style: { backgroundColor: "#1b1b19", border: "1px solid #33332f" },
                  children: [svg, ...labels],
               }),
            ],
         }
      },
   },
   {
      name: "graphitect",
      title: "Graphitect",
      tagline:
         "A node editor for code. Functions are cards, the graph is a text file.",
      footer: "berkekaragoz.com/projects/graphitect",
      layout: "bottom",
      hero: async () => {
         const src = await fileToDataUri("assets/projects/graphitect/run-poster.png")
         // Sample + Decode/Save nodes with their wires, and the lighthouse output on top.
         const nodes = { x: 615, y: 315, w: 470, h: 400 }
         const lighthouse = { x: 1176, y: 94, w: 308, h: 308 }
         return {
            left: 620,
            top: 250,
            width: 600,
            height: 380,
            children: [
               panelEl({
                  left: 0,
                  top: 50,
                  width: 400,
                  height: 340,
                  style: { backgroundColor: "#1b1d22" },
                  children: [cropImg(src, 1500, 840, nodes, 400, 340)],
               }),
               panelEl({
                  left: 260,
                  top: 0,
                  width: 340,
                  height: 340,
                  style: { border: "2px solid #475569" },
                  children: [cropImg(src, 1500, 840, lighthouse, 340, 340)],
               }),
            ],
         }
      },
   },
   {
      name: "english-ipa",
      title: "English IPA",
      tagline: "Convert English text to IPA and hear each of the 44 sounds.",
      footer: "berkekaragoz.com/english-ipa",
      layout: "bottom",
      hero: async () => {
         const mono = (style, text) =>
            div({ fontFamily: "Source Code Pro", ...style }, text)
         const chip = (sound) =>
            mono(
               {
                  fontSize: 52,
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  fontWeight: 600,
                  color: "#7dd3fc",
                  backgroundColor: "rgba(56,189,248,0.14)",
                  border: "2px solid rgba(56,189,248,0.6)",
                  borderRadius: 16,
                  padding: "6px 18px",
                  marginRight: 14,
               },
               "/" + sound + "/"
            )
         const width = 690
         const height = 380
         return {
            left: 520,
            top: 270,
            width,
            height,
            children: [
               panelEl({
                  left: 0,
                  top: 0,
                  width,
                  height,
                  style: { flexDirection: "column", padding: "30px 40px" },
                  children: [
                     div(
                        {
                           fontSize: 40,
                           color: "#94a3b8",
                           fontWeight: 400,
                           flexShrink: 0,
                        },
                        "weather"
                     ),
                     mono(
                        {
                           fontFamily: "Noto Sans",
                           fontSize: 140,
                           fontWeight: 500,
                           color: C.slate50,
                           lineHeight: 1.15,
                           flexShrink: 0,
                        },
                        "/ˈweðə/"
                     ),
                     div(
                        { marginTop: 14, alignItems: "flex-start", flexShrink: 0 },
                        ...["w", "e", "ð", "ə"].map(chip)
                     ),
                  ],
               }),
            ],
         }
      },
   },
   {
      name: "lobium",
      title: "Lobium",
      tagline: "Tournament management bundle for competitive games.",
      footer: "berkekaragoz.com/projects/lobium",
      layout: "bottom",
      hero: async () => {
         const src = await fileToDataUri("assets/projects/Lobium-4.jpg")
         const width = 660
         const height = 400
         return {
            left: 560,
            top: 250,
            width,
            height,
            children: [
               panelEl({
                  left: 0,
                  top: 0,
                  width,
                  height,
                  children: [
                     cropImg(
                        src,
                        1232,
                        634,
                        { x: 425, y: 205, w: 425, h: 258 },
                        width,
                        height,
                        "brightness(1.25) contrast(1.15)"
                     ),
                  ],
               }),
            ],
         }
      },
   },
]

const frame = (card, hero) => {
   const side = card.layout === "side"
   const titleEl = div(
      {
         fontSize: 96,
         fontWeight: 700,
         color: C.slate50,
         lineHeight: 1.05,
         letterSpacing: -1.5,
      },
      card.title
   )
   const taglineEl = div(
      {
         fontSize: 36,
         fontWeight: 400,
         color: C.slate200,
         lineHeight: 1.25,
         marginTop: 20,
         maxWidth: side ? 500 : 960,
         textWrap: "balance",
      },
      card.tagline
   )
   const footerEl = div(
      {
         position: "absolute",
         left: PAD,
         bottom: PAD,
         fontSize: 28,
         fontWeight: 600,
         color: C.sky400,
      },
      card.footer
   )
   const text = div(
      side
         ? {
              position: "absolute",
              left: PAD,
              top: PAD,
              bottom: PAD + 40,
              flexDirection: "column",
              justifyContent: "center",
              width: 520,
           }
         : {
              position: "absolute",
              left: PAD,
              top: PAD,
              flexDirection: "column",
              width: W - PAD * 2,
           },
      titleEl,
      taglineEl
   )
   const heroEl = div(
      {
         position: "absolute",
         left: hero.left,
         top: hero.top,
         width: hero.width,
         height: hero.height,
      },
      ...hero.children
   )

   return div(
      {
         position: "relative",
         width: W,
         height: H,
         backgroundImage: `url("${PLUS_TILE}"), linear-gradient(135deg, ${C.bg0}, ${C.bg1})`,
         backgroundSize: "120px 120px, 100% 100%",
         backgroundRepeat: "repeat, no-repeat",
         fontFamily: "Saira",
      },
      text,
      heroEl,
      footerEl
   )
}

// ------------------------------------------------------------------- main

const main = async () => {
   const ImageResponse = await loadImageResponse()
   const fonts = await loadFonts()
   await mkdir(OUT_DIR, { recursive: true })
   for (const card of CARDS) {
      const hero = await card.hero()
      const res = new ImageResponse(frame(card, hero), {
         width: W,
         height: H,
         fonts,
      })
      const buf = Buffer.from(await res.arrayBuffer())
      const file = path.join(OUT_DIR, `${card.name}.png`)
      await writeFile(file, buf)
      console.log(`${card.name}.png ${(buf.length / 1024).toFixed(0)} KB`)
   }
}

main().catch((error) => {
   console.error(error)
   process.exit(1)
})
