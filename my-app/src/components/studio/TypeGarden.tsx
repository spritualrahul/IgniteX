'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

// Swap the serif display typeface on the line below:
const FONT_SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";
const FONT_MONO = "'DM Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

export interface GardenPalette {
  name: string;
  bg: string;
  petals: readonly [string, string, string]; // [outer, mid, heart]
  stem: string;
  flowerLine: string;
  type: string;
}

// Add a palette by appending one object to the array below:
export const GARDEN_PALETTES: readonly GardenPalette[] = [
  { name: 'Dusk', bg: '#0B0B12', petals: ['#FFB3C7', '#F06292', '#B0174F'], stem: '#3E8C72', flowerLine: '#FFE3EC', type: '#F5F0EA' },
  { name: 'Marigold', bg: '#15110A', petals: ['#FFD180', '#FF9800', '#D24A00'], stem: '#6A9A2E', flowerLine: '#FFF3D6', type: '#FFF8EC' },
  { name: 'Lavender', bg: '#EFEBF6', petals: ['#D9CCF0', '#9575CD', '#4B2A9B'], stem: '#2E5E4E', flowerLine: '#F6F1FF', type: '#1B1530' },
  { name: 'Coral reef', bg: '#0E1C1F', petals: ['#FFCCBC', '#FF7043', '#C2361A'], stem: '#4DB6AC', flowerLine: '#FFF1EA', type: '#FFFFFF' },
  { name: 'Peony', bg: '#FBF3EE', petals: ['#F8BBD0', '#EC407A', '#9C0F4E'], stem: '#1F5F2A', flowerLine: '#FFF0F5', type: '#151515' },
  { name: 'Indigo', bg: '#0A0F2C', petals: ['#C5CAE9', '#6F7FD6', '#2A3596'], stem: '#8BC34A', flowerLine: '#EEF0FF', type: '#FFFFFF' },
  { name: 'Saffron', bg: '#7A1F12', petals: ['#FFE7A3', '#FFC233', '#F08A00'], stem: '#F3D9B1', flowerLine: '#7A1F12', type: '#FFF4E0' },
  { name: 'Mint', bg: '#E6F2EC', petals: ['#FFD3C2', '#FF8A65', '#D84315'], stem: '#2F7D5B', flowerLine: '#FFF6F1', type: '#0F2A20' },
  { name: 'Ember', bg: '#000000', petals: ['#FF8A5B', '#FF3D00', '#9E0000'], stem: '#3257FF', flowerLine: '#FFD3C2', type: '#FFFFFF' },
  { name: 'Mono', bg: '#000000', petals: ['#F5F5F5', '#BDBDBD', '#7A7A7A'], stem: '#5A5A5A', flowerLine: '#111111', type: '#FFFFFF' },
];

export const GARDEN_PRESETS = [
  { id: 'breathe', label: 'Breathe', periodMs: 3000 },
  { id: 'grow-wither', label: 'Grow & wither', periodMs: 6000 },
  { id: 'typed', label: 'Typed', periodMs: 5000 },
  { id: 'gust', label: 'Gust', periodMs: 4000 },
  { id: 'reach', label: 'Reach', periodMs: 6000 },
  { id: 'scatter', label: 'Scatter', periodMs: 6000 },
  { id: 'visitor', label: 'Visitor', periodMs: 7000 },
] as const;

type PresetId = (typeof GARDEN_PRESETS)[number]['id'];
type GardenMode = 'type' | 'poster';

interface AnchorPoint {
  nx: number; // normalized [-0.5..0.5] across glyph width
  ny: number; // normalized [-1..0.2] relative to baseline (multiplied by fontSize)
}

interface RoseSpec {
  anchor: AnchorPoint;
  scale: number;
  rot: number;
  layer: 'back' | 'front';
  outerPts: Array<[number, number]>;
  midPts: Array<[number, number]>;
  heartPts: Array<[number, number]>;
  spiralPts: Array<[number, number]>;
}

interface LeafSpec {
  t: number; // stem progress fraction where leaf appears
  side: 1 | -1;
  len: number;
  wid: number;
  angle: number;
}

interface LetterNode {
  uid: number;
  ch: string;
  seed: number;
  born: number;
  death: number | null;
  cut: boolean;
  isSpace: boolean;
  advance: number;
  x: number;
  y: number;
  line: number;
  stemTarget: AnchorPoint;
  stemCtrlX: number;
  leaves: LeafSpec[];
  roses: RoseSpec[];
  cachedSize: number;
}

interface TypeGardenProps {
  embedded?: boolean;
  initialText?: string;
}

const SENTINEL = '\u200B';
const GROWTH_MS = 900;
const WITHER_MS = 700;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function easeOutBack(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c1 = 1.55;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function hashSeed(index: number, code: number): number {
  let h = (index * 374761393 + code * 668265263) >>> 0;
  h = ((h ^ (h >>> 13)) * 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function makeRng(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r},${g},${bl})`;
}

function isLightBg(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 > 145;
}

function buildWobbledEllipse(
  rx: number,
  ry: number,
  lobes: number,
  wobbleAmp: number,
  rng: () => number,
): Array<[number, number]> {
  const count = 20;
  const pts: Array<[number, number]> = [];
  const phase = rng() * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const wave = 1 + Math.sin(a * lobes + phase) * wobbleAmp + (rng() - 0.5) * wobbleAmp * 0.9;
    pts.push([Math.cos(a) * rx * wave, Math.sin(a) * ry * wave]);
  }
  return pts;
}

function buildSpiral(maxR: number, rng: () => number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const startAng = rng() * Math.PI * 2;
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const ang = startAng + frac * Math.PI * 3.1;
    const r = frac * maxR;
    pts.push([Math.cos(ang) * r, Math.sin(ang) * r]);
  }
  return pts;
}

/**
 * Sample real inked outline points from a rendered serif glyph so stems and
 * roses land directly along the character's curves.
 */
function sampleGlyphOutline(
  ch: string,
  fontSize: number,
  rng: () => number,
  scratchCanvas: HTMLCanvasElement,
): { stemTarget: AnchorPoint; anchors: AnchorPoint[] } {
  const size = Math.max(96, Math.ceil(fontSize * 1.45));
  scratchCanvas.width = size;
  scratchCanvas.height = size;
  const sctx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  if (!sctx || ch.trim() === '') {
    return {
      stemTarget: { nx: 0, ny: -0.58 },
      anchors: [
        { nx: -0.12, ny: -0.64 },
        { nx: 0.14, ny: -0.34 },
      ],
    };
  }

  sctx.clearRect(0, 0, size, size);
  sctx.font = `700 ${fontSize}px ${FONT_SERIF}`;
  sctx.textAlign = 'center';
  sctx.textBaseline = 'alphabetic';
  sctx.fillStyle = '#000';
  const baseX = size / 2;
  const baseY = size * 0.78;
  sctx.fillText(ch, baseX, baseY);

  const metrics = sctx.measureText(ch);
  const gw = Math.max(metrics.width, fontSize * 0.35);
  const img = sctx.getImageData(0, 0, size, size).data;

  const edgePoints: AnchorPoint[] = [];
  const upperEdgePoints: AnchorPoint[] = [];

  for (let y = 2; y < size - 2; y += 2) {
    for (let x = 2; x < size - 2; x += 2) {
      const idx = (y * size + x) * 4 + 3;
      if (img[idx] < 120) continue;
      const up = img[((y - 2) * size + x) * 4 + 3];
      const dn = img[((y + 2) * size + x) * 4 + 3];
      const lf = img[(y * size + (x - 2)) * 4 + 3];
      const rt = img[(y * size + (x + 2)) * 4 + 3];
      if (up < 110 || dn < 110 || lf < 110 || rt < 110) {
        const pt: AnchorPoint = {
          nx: (x - baseX) / gw,
          ny: (y - baseY) / fontSize,
        };
        edgePoints.push(pt);
        if (pt.ny < -0.22 && pt.ny > -0.82) {
          upperEdgePoints.push(pt);
        }
      }
    }
  }

  if (edgePoints.length < 4) {
    return {
      stemTarget: { nx: 0, ny: -0.58 },
      anchors: [
        { nx: -0.1, ny: -0.62 },
        { nx: 0.14, ny: -0.3 },
      ],
    };
  }

  const pickUpper = upperEdgePoints.length > 0 ? upperEdgePoints : edgePoints;
  const stemTarget = pickUpper[Math.floor(rng() * pickUpper.length)];

  const anchors: AnchorPoint[] = [stemTarget];
  const desired = 2 + (rng() > 0.48 ? 1 : 0);
  for (let k = 1; k < desired; k++) {
    let best = edgePoints[Math.floor(rng() * edgePoints.length)];
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = edgePoints[Math.floor(rng() * edgePoints.length)];
      const minDist = Math.min(
        ...anchors.map((a) => Math.hypot((a.nx - candidate.nx) * 1.1, a.ny - candidate.ny)),
      );
      if (minDist > 0.24) {
        best = candidate;
        break;
      }
    }
    anchors.push(best);
  }

  return { stemTarget, anchors };
}

function createLetterNode(
  uid: number,
  ch: string,
  index: number,
  born: number,
  fontSize: number,
  scratchCanvas: HTMLCanvasElement,
  fixedSeed?: number,
): LetterNode {
  const seed = fixedSeed ?? hashSeed(index + uid * 13, ch.charCodeAt(0));
  const rng = makeRng(seed);
  const isSpace = ch === ' ';

  if (isSpace) {
    return {
      uid,
      ch,
      seed,
      born,
      death: null,
      cut: false,
      isSpace: true,
      advance: 0,
      x: 0,
      y: 0,
      line: 0,
      stemTarget: { nx: 0, ny: -0.5 },
      stemCtrlX: 0,
      leaves: [],
      roses: [],
      cachedSize: fontSize,
    };
  }

  const { stemTarget, anchors } = sampleGlyphOutline(ch, fontSize, rng, scratchCanvas);
  const stemCtrlX = (rng() - 0.5) * 0.34;
  const leaves: LeafSpec[] = [
    {
      t: 0.28 + rng() * 0.14,
      side: rng() > 0.5 ? 1 : -1,
      len: 0.19 + rng() * 0.08,
      wid: 0.085 + rng() * 0.03,
      angle: 0.55 + rng() * 0.35,
    },
    {
      t: 0.56 + rng() * 0.14,
      side: rng() > 0.5 ? -1 : 1,
      len: 0.16 + rng() * 0.07,
      wid: 0.075 + rng() * 0.025,
      angle: 0.48 + rng() * 0.35,
    },
  ];
  if (leaves[0].side === leaves[1].side) {
    leaves[1].side = (leaves[0].side * -1) as 1 | -1;
  }

  const roses: RoseSpec[] = anchors.map((anchor, idx) => {
    const scale = (idx === 0 ? 1 : 0.72 + rng() * 0.28) * (0.9 + rng() * 0.22);
    const outerRx = 1 + (rng() - 0.5) * 0.22;
    const outerRy = 0.88 + (rng() - 0.5) * 0.2;
    const midRx = 0.68 + (rng() - 0.5) * 0.16;
    const midRy = 0.62 + (rng() - 0.5) * 0.16;
    const heartRx = 0.38 + (rng() - 0.5) * 0.1;
    const heartRy = 0.36 + (rng() - 0.5) * 0.1;
    return {
      anchor,
      scale,
      rot: (rng() - 0.5) * 0.9,
      layer: idx === 1 && rng() > 0.45 ? 'back' : 'front',
      outerPts: buildWobbledEllipse(outerRx, outerRy, 5 + Math.floor(rng() * 2), 0.16, rng),
      midPts: buildWobbledEllipse(midRx, midRy, 4 + Math.floor(rng() * 2), 0.18, rng),
      heartPts: buildWobbledEllipse(heartRx, heartRy, 3 + Math.floor(rng() * 2), 0.15, rng),
      spiralPts: buildSpiral(0.32, rng),
    };
  });

  return {
    uid,
    ch,
    seed,
    born,
    death: null,
    cut: false,
    isSpace: false,
    advance: 0,
    x: 0,
    y: 0,
    line: 0,
    stemTarget,
    stemCtrlX,
    leaves,
    roses,
    cachedSize: fontSize,
  };
}

function drawPolygonPath(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  scale: number,
) {
  if (!pts.length) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0] * scale, pts[0][1] * scale);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0] * scale, pts[i][1] * scale);
  }
  ctx.closePath();
}

function drawTeardropLeaf(
  ctx: CanvasRenderingContext2D,
  len: number,
  wid: number,
  color: string,
) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawRose(
  ctx: CanvasRenderingContext2D,
  rose: RoseSpec,
  cx: number,
  cy: number,
  radius: number,
  petals: readonly [string, string, string],
  lineColor: string,
) {
  const r = radius * rose.scale;
  if (r <= 0.6) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rose.rot);

  // Outer rim -> mid -> heart back to front
  drawPolygonPath(ctx, rose.outerPts, r);
  ctx.fillStyle = petals[0];
  ctx.fill();

  drawPolygonPath(ctx, rose.midPts, r);
  ctx.fillStyle = petals[1];
  ctx.fill();

  drawPolygonPath(ctx, rose.heartPts, r);
  ctx.fillStyle = petals[2];
  ctx.fill();

  // Single spiral line over the heart
  const sp = rose.spiralPts;
  if (sp.length > 1) {
    ctx.beginPath();
    ctx.moveTo(sp[0][0] * r, sp[0][1] * r);
    for (let i = 1; i < sp.length; i++) {
      ctx.lineTo(sp[i][0] * r, sp[i][1] * r);
    }
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = Math.max(0.85, r * 0.075);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  ctx.restore();
}

function drawTaperedQuadStem(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  tMax: number,
  baseWidth: number,
  color: string,
) {
  const segs = 10;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  let px = x0;
  let py = y0;
  for (let i = 1; i <= segs; i++) {
    const t = (i / segs) * tMax;
    const inv = 1 - t;
    const nx = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
    const ny = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(nx, ny);
    ctx.lineWidth = Math.max(0.7, baseWidth * (1 - t * 0.72));
    ctx.stroke();
    px = nx;
    py = ny;
  }
}

export default function TypeGarden({
  embedded = false,
  initialText = 'IgniteX',
}: TypeGardenProps) {
  const appRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [paletteIdx, setPaletteIdx] = useState(0);
  const [preset, setPreset] = useState<PresetId>('breathe');
  const [mode, setMode] = useState<GardenMode>('type');

  const paletteRef = useRef<GardenPalette>(GARDEN_PALETTES[0]);
  const presetRef = useRef<PresetId>('breathe');
  const modeRef = useRef<GardenMode>('type');
  const reducedMotionRef = useRef(false);

  const nodesRef = useRef<LetterNode[]>([]);
  const lastTextRef = useRef(initialText);
  const nextUidRef = useRef(1);
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fontSizeRef = useRef(120);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const visibleRef = useRef(true);
  const drawOnceRef = useRef<(now: number) => void>(() => {});

  useEffect(() => {
    paletteRef.current = GARDEN_PALETTES[paletteIdx];
    drawOnceRef.current(performance.now());
  }, [paletteIdx]);

  useEffect(() => {
    presetRef.current = preset;
    drawOnceRef.current(performance.now());
  }, [preset]);

  const layoutNodes = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, forceResample = false) => {
      const alive = nodesRef.current;
      const isPoster = modeRef.current === 'poster';
      const stageW = isPoster ? Math.min(width * 0.72, height * 0.74 * 0.78) : width;
      const stageH = isPoster ? stageW / 0.78 : height;
      const baseScale = clamp(Math.min(stageW * 0.145, stageH * 0.24), 48, isPoster ? 132 : 168);

      const visibleCount = alive.filter((n) => n.death === null).length;
      const densityFactor = visibleCount > 14 ? clamp(14 / visibleCount, 0.54, 1) : 1;
      const fontSize = Math.round(baseScale * densityFactor);
      fontSizeRef.current = fontSize;

      ctx.font = `700 ${fontSize}px ${FONT_SERIF}`;

      const maxLineW = (isPoster ? stageW : width) * 0.86;
      for (const node of alive) {
        node.advance = ctx.measureText(node.ch).width;
        if ((forceResample || node.cachedSize !== fontSize) && !node.isSpace && scratchCanvasRef.current) {
          const refreshed = createLetterNode(
            node.uid,
            node.ch,
            node.uid,
            node.born,
            fontSize,
            scratchCanvasRef.current,
            node.seed,
          );
          node.stemTarget = refreshed.stemTarget;
          node.stemCtrlX = refreshed.stemCtrlX;
          node.leaves = refreshed.leaves;
          node.roses = refreshed.roses;
          node.cachedSize = fontSize;
        }
      }

    // Group indices into wrapped lines at spaces where possible
    const lines: number[][] = [[]];
    let currentW = 0;
    let lastSpaceIdxInLine = -1;

    for (let i = 0; i < alive.length; i++) {
      const node = alive[i];
      if (node.isSpace) lastSpaceIdxInLine = lines[lines.length - 1].length;
      if (currentW + node.advance > maxLineW && lines[lines.length - 1].length > 0) {
        const activeLine = lines[lines.length - 1];
        if (lastSpaceIdxInLine > 0 && lastSpaceIdxInLine < activeLine.length - 1) {
          const carry = activeLine.splice(lastSpaceIdxInLine + 1);
          lines.push(carry);
          currentW = carry.reduce((sum, idx) => sum + alive[idx].advance, 0);
        } else {
          lines.push([]);
          currentW = 0;
        }
        lastSpaceIdxInLine = -1;
      }
      lines[lines.length - 1].push(i);
      currentW += node.advance;
    }

    const lineHeight = fontSize * 1.24;
    const totalH = (lines.length - 1) * lineHeight;
    const startY = height / 2 - totalH / 2 + fontSize * 0.34;

    for (let l = 0; l < lines.length; l++) {
      const lineIndices = lines[l];
      const lineW = lineIndices.reduce((s, idx) => s + alive[idx].advance, 0);
      let cursorX = width / 2 - lineW / 2;
      const baseY = startY + l * lineHeight;
      for (const idx of lineIndices) {
        const node = alive[idx];
        node.x = cursorX + node.advance / 2;
        node.y = baseY;
        node.line = l;
        cursorX += node.advance;
      }
    }
  }, []);

  useEffect(() => {
    modeRef.current = mode;
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && sizeRef.current.width > 0) {
      layoutNodes(ctx, sizeRef.current.width, sizeRef.current.height);
    }
    drawOnceRef.current(performance.now());
  }, [layoutNodes, mode]);

  const renderScene = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      now: number,
      forPosterExport = false,
    ) => {
      const pal = paletteRef.current;
      const isPoster = forPosterExport || modeRef.current === 'poster';
      const fontSize = fontSizeRef.current;
      const reduced = reducedMotionRef.current && !forPosterExport;

      ctx.clearRect(0, 0, width, height);

      // Poster backing & frame
      if (isPoster) {
        const pH = forPosterExport ? height * 0.92 : Math.min(height * 0.78, width * 0.9);
        const pW = pH * 0.78;
        const px = (width - pW) / 2;
        const py = (height - pH) / 2;

        ctx.fillStyle = pal.bg;
        ctx.fillRect(px, py, pW, pH);
        ctx.strokeStyle = isLightBg(pal.bg) ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, pW - 1, pH - 1);

        ctx.save();
        ctx.beginPath();
        ctx.rect(px, py, pW, pH);
        ctx.clip();

        ctx.font = `500 10px ${FONT_MONO}`;
        ctx.fillStyle = isLightBg(pal.bg) ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.48)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(`IGNITEX SOLUTION · ${pal.name.toUpperCase()}`, width / 2, py + pH - 22);
      }

      // Prune finished withered nodes
      const nodes = nodesRef.current;
      let pruned = false;
      for (let i = nodes.length - 1; i >= 0; i--) {
        const d = nodes[i].death;
        if (d !== null && now - d >= WITHER_MS) {
          nodes.splice(i, 1);
          pruned = true;
        }
      }
      if (pruned) layoutNodes(ctx, width, height);

      const presetDef = GARDEN_PRESETS.find((p) => p.id === presetRef.current) || GARDEN_PRESETS[0];
      const loopT = reduced ? 0 : (now % presetDef.periodMs) / presetDef.periodMs;
      const loopRad = loopT * Math.PI * 2;
      const activePreset = reduced ? 'none' : presetRef.current;

      // Light source for Reach preset
      const lightX = width * (0.5 + 0.35 * Math.cos(loopRad));

      const aliveCount = nodes.length;

      for (let i = 0; i < aliveCount; i++) {
        const node = nodes[i];
        if (node.isSpace) continue;

        let growth = reduced ? 1 : clamp((now - node.born) / GROWTH_MS, 0, 1);
        let sway = 0;
        let gustBend = 0;
        let reachBend = 0;

        if (!reduced) {
          if (activePreset === 'breathe') {
            sway = Math.sin(loopRad + i * 0.65) * 0.055;
          } else if (activePreset === 'grow-wither') {
            const wave = loopT < 0.5 ? loopT * 2 : (1 - loopT) * 2;
            growth = Math.min(growth, clamp(wave * 1.25, 0.04, 1));
          } else if (activePreset === 'typed') {
            const slot = i / Math.max(1, aliveCount);
            const windowPhase = loopT < 0.78 ? (loopT / 0.78 - slot * 0.7) * 2.8 : (1 - loopT) / 0.22;
            growth = Math.min(growth, clamp(windowPhase, 0, 1));
          } else if (activePreset === 'gust') {
            const xNorm = clamp(node.x / Math.max(1, width), 0, 1);
            const gustWave = Math.sin((loopT * 2 - xNorm * 0.8) * Math.PI);
            gustBend = Math.max(0, gustWave) * 0.26;
          } else if (activePreset === 'reach') {
            reachBend = clamp((lightX - node.x) / Math.max(240, width * 0.45), -1, 1) * 0.18;
          } else if (activePreset === 'scatter') {
            const offset = ((node.seed % 100) / 100) * Math.PI * 2;
            const pulse = 0.5 + 0.5 * Math.sin(loopRad + offset);
            growth = Math.min(growth, clamp(0.18 + pulse * 0.92, 0.05, 1));
          }
        }

        const wither = node.death !== null ? clamp((now - node.death) / WITHER_MS, 0, 1) : 0;
        const easedGrowth = reduced ? 1 : easeOutBack(growth);
        const plantScale = easedGrowth * (1 - wither * 0.78);
        if (plantScale <= 0.01 && wither > 0.98) continue;

        const stemColor = wither > 0 ? mixHex(pal.stem, '#5D4632', wither * 0.88) : pal.stem;
        const petalColors: [string, string, string] =
          wither > 0
            ? [
                mixHex(pal.petals[0], '#6B523B', wither * 0.85),
                mixHex(pal.petals[1], '#59422D', wither * 0.85),
                mixHex(pal.petals[2], '#473322', wither * 0.85),
              ]
            : [pal.petals[0], pal.petals[1], pal.petals[2]];

        const glyphAlpha = 1 - wither;
        const droopY = wither * fontSize * 0.22;
        const droopAngle = wither * (node.seed % 2 === 0 ? 0.24 : -0.24);
        const bend = sway + gustBend + reachBend + droopAngle;

        const baseX = node.x;
        const baseY = node.y + droopY;
        const gw = Math.max(node.advance, fontSize * 0.42);
        const stemEndX = baseX + node.stemTarget.nx * gw + bend * fontSize * 0.42;
        const stemEndY = baseY + node.stemTarget.ny * fontSize;
        const ctrlX = baseX + node.stemCtrlX * gw + bend * fontSize * 0.24;
        const ctrlY = (baseY + stemEndY) * 0.5;

        // 1. Stems & leaves behind glyph
        const stemProgress = clamp(growth * 1.18, 0, 1) * (1 - wither * 0.5);
        if (stemProgress > 0.02) {
          drawTaperedQuadStem(
            ctx,
            baseX,
            baseY + fontSize * 0.04,
            ctrlX,
            ctrlY,
            stemEndX,
            stemEndY,
            stemProgress,
            Math.max(1.8, fontSize * 0.03),
            stemColor,
          );

          // Cut mark on space boundary
          if (node.cut) {
            ctx.beginPath();
            ctx.moveTo(baseX - fontSize * 0.04, baseY + fontSize * 0.06);
            ctx.lineTo(baseX + fontSize * 0.06, baseY + fontSize * 0.02);
            ctx.strokeStyle = stemColor;
            ctx.lineWidth = Math.max(1.4, fontSize * 0.02);
            ctx.stroke();
          } else if (i < aliveCount - 1 && !nodes[i + 1].isSpace && nodes[i + 1].line === node.line) {
            // Subtle baseline tendril linking letters within the same word clump
            const next = nodes[i + 1];
            const tendrilEndX = baseX + (next.x - baseX) * stemProgress;
            ctx.beginPath();
            ctx.moveTo(baseX, baseY + fontSize * 0.04);
            ctx.quadraticCurveTo(
              (baseX + tendrilEndX) / 2,
              baseY + fontSize * 0.075,
              tendrilEndX,
              next.y + fontSize * 0.04,
            );
            ctx.strokeStyle = stemColor;
            ctx.lineWidth = Math.max(1, fontSize * 0.014);
            ctx.stroke();
          }

          for (const leaf of node.leaves) {
            const lp = clamp((stemProgress - leaf.t) / 0.28, 0, 1);
            if (lp <= 0.02) continue;
            const inv = 1 - leaf.t;
            const lx = inv * inv * baseX + 2 * inv * leaf.t * ctrlX + leaf.t * leaf.t * stemEndX;
            const ly =
              inv * inv * (baseY + fontSize * 0.04) +
              2 * inv * leaf.t * ctrlY +
              leaf.t * leaf.t * stemEndY;
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(leaf.side * leaf.angle + bend * 0.7 - Math.PI / 2);
            drawTeardropLeaf(ctx, leaf.len * fontSize * lp, leaf.wid * fontSize * lp, stemColor);
            ctx.restore();
          }
        }

        // Back-layer roses behind glyph
        const baseRoseR = fontSize * 0.145 * plantScale;
        for (const rose of node.roses) {
          if (rose.layer !== 'back') continue;
          const rx = baseX + rose.anchor.nx * gw + bend * fontSize * 0.34;
          const ry = baseY + rose.anchor.ny * fontSize;
          drawRose(ctx, rose, rx, ry, baseRoseR, petalColors, pal.flowerLine);
        }

        // 2. Serif Glyph
        ctx.save();
        ctx.globalAlpha = glyphAlpha;
        ctx.font = `700 ${fontSize}px ${FONT_SERIF}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = pal.type;
        ctx.fillText(node.ch, baseX, baseY);
        ctx.restore();

        // 3. Front flowers over glyph outline
        for (const rose of node.roses) {
          if (rose.layer !== 'front') continue;
          const rx = baseX + rose.anchor.nx * gw + bend * fontSize * 0.36;
          const ry = baseY + rose.anchor.ny * fontSize;
          drawRose(ctx, rose, rx, ry, baseRoseR, petalColors, pal.flowerLine);
        }
      }

      // Visitor preset: butterfly drops in, rests near center rose, and leaves
      if (activePreset === 'visitor' && nodes.length > 0 && !reduced) {
        const targetNode = nodes[Math.floor(nodes.length / 2)] || nodes[0];
        const destX = targetNode.x + targetNode.stemTarget.nx * fontSize * 0.35;
        const destY = targetNode.y + targetNode.stemTarget.ny * fontSize - fontSize * 0.16;
        let bx = destX;
        let by = destY;
        let bAlpha = 1;
        if (loopT < 0.32) {
          const t = loopT / 0.32;
          const inv = 1 - t;
          bx = inv * inv * -40 + 2 * inv * t * (destX * 0.45) + t * t * destX;
          by = inv * inv * (height * 0.18) + 2 * inv * t * (destY - 90) + t * t * destY;
          bAlpha = clamp(t * 3, 0, 1);
        } else if (loopT > 0.68) {
          const t = (loopT - 0.68) / 0.32;
          const inv = 1 - t;
          bx = inv * inv * destX + 2 * inv * t * (destX + width * 0.2) + t * t * (width + 50);
          by = inv * inv * destY + 2 * inv * t * (destY - 120) + t * t * (height * 0.15);
          bAlpha = clamp((1 - t) * 3, 0, 1);
        } else {
          by = destY + Math.sin(loopT * 24) * 3;
        }
        const wingFlap = 0.35 + 0.65 * Math.abs(Math.sin(now * 0.016));
        const bSize = Math.max(10, fontSize * 0.12);
        ctx.save();
        ctx.globalAlpha = bAlpha;
        ctx.translate(bx, by);
        ctx.rotate(-0.2);
        ctx.fillStyle = pal.petals[1];
        ctx.beginPath();
        ctx.ellipse(-bSize * 0.45 * wingFlap, -bSize * 0.2, bSize * 0.55 * wingFlap, bSize * 0.45, -0.35, 0, Math.PI * 2);
        ctx.ellipse(bSize * 0.45 * wingFlap, -bSize * 0.2, bSize * 0.55 * wingFlap, bSize * 0.45, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.flowerLine;
        ctx.fillRect(-1, -bSize * 0.45, 2, bSize * 0.85);
        ctx.restore();
      }

      if (isPoster) ctx.restore();
    },
    [layoutNodes],
  );

  // Sync typed text into animated LetterNode list
  const applyTextDiff = useCallback(
    (rawValue: string) => {
      const clean = rawValue.replace(/\u200B/g, '');
      const prev = lastTextRef.current;
      if (clean === prev) return;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const scratch = scratchCanvasRef.current;
      const now = performance.now();

      // Common prefix length
      let prefix = 0;
      while (prefix < prev.length && prefix < clean.length && prev[prefix] === clean[prefix]) {
        prefix++;
      }

      // Common suffix length after prefix
      let prevEnd = prev.length;
      let cleanEnd = clean.length;
      while (prevEnd > prefix && cleanEnd > prefix && prev[prevEnd - 1] === clean[cleanEnd - 1]) {
        prevEnd--;
        cleanEnd--;
      }

      const aliveNodes = nodesRef.current.filter((n) => n.death === null);
      const removedCount = prevEnd - prefix;
      for (let r = 0; r < removedCount; r++) {
        const idx = prefix + r;
        if (aliveNodes[idx]) {
          aliveNodes[idx].death = now;
        }
      }

      const addedStr = clean.slice(prefix, cleanEnd);
      if (addedStr.length > 0 && scratch) {
        const inserted: LetterNode[] = [];
        for (let k = 0; k < addedStr.length; k++) {
          const ch = addedStr[k];
          if (ch === ' ' && prefix + k > 0 && aliveNodes[prefix + k - 1]) {
            aliveNodes[prefix + k - 1].cut = true;
          }
          const uid = nextUidRef.current++;
          inserted.push(
            createLetterNode(uid, ch, prefix + k, now + k * 45, fontSizeRef.current, scratch),
          );
        }
        // Splice after the corresponding live position in nodesRef
        const anchorLive = aliveNodes[prefix];
        const insertAt = anchorLive ? nodesRef.current.indexOf(anchorLive) : nodesRef.current.length;
        nodesRef.current.splice(insertAt >= 0 ? insertAt : nodesRef.current.length, 0, ...inserted);
      }

      lastTextRef.current = clean;

      if (ctx) {
        layoutNodes(ctx, sizeRef.current.width, sizeRef.current.height);
        drawOnceRef.current(now);
      }
    },
    [layoutNodes],
  );

  const clearGarden = useCallback(() => {
    const now = performance.now();
    for (const node of nodesRef.current) {
      if (node.death === null) node.death = now;
    }
    lastTextRef.current = '';
    if (inputRef.current) {
      inputRef.current.value = SENTINEL;
      inputRef.current.setSelectionRange(1, 1);
    }
    drawOnceRef.current(now);
  }, []);

  const exportPosterPng = useCallback(() => {
    const exportCanvas = document.createElement('canvas');
    const w = 1400;
    const h = 1800;
    const scale = 2; // Export at 2x
    exportCanvas.width = w * scale;
    exportCanvas.height = h * scale;
    const ectx = exportCanvas.getContext('2d');
    if (!ectx) return;

    const pal = paletteRef.current;
    ectx.setTransform(scale, 0, 0, scale, 0, 0);
    ectx.fillStyle = pal.bg;
    ectx.fillRect(0, 0, w, h);

    const prevFont = fontSizeRef.current;
    layoutNodes(ectx, w, h);
    renderScene(ectx, w, h, performance.now(), true);
    fontSizeRef.current = prevFont;

    const mainCtx = canvasRef.current?.getContext('2d');
    if (mainCtx) layoutNodes(mainCtx, sizeRef.current.width, sizeRef.current.height);

    const link = document.createElement('a');
    link.download = `ignitex-type-garden-${pal.name.toLowerCase().replace(/\s+/g, '-')}-2x.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  }, [layoutNodes, renderScene]);

  const exportPosterSvg = useCallback(() => {
    const pal = paletteRef.current;
    const w = 1400;
    const h = 1800;
    const nodes = nodesRef.current.filter((n) => n.death === null && !n.isSpace);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    layoutNodes(ctx, w, h);
    const fs = fontSizeRef.current;
    const parts: string[] = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">`,
      `<rect width="${w}" height="${h}" fill="${pal.bg}"/>`,
      `<rect x="40" y="40" width="${w - 80}" height="${h - 80}" fill="none" stroke="${pal.type}" stroke-opacity="0.16"/>`,
    ];

    const polyStr = (pts: Array<[number, number]>, r: number) =>
      pts.map(([x, y]) => `${(x * r).toFixed(2)},${(y * r).toFixed(2)}`).join(' ');

    for (const node of nodes) {
      const gw = Math.max(node.advance, fs * 0.42);
      const sx = node.x + node.stemTarget.nx * gw;
      const sy = node.y + node.stemTarget.ny * fs;
      const cx = node.x + node.stemCtrlX * gw;
      const cy = (node.y + sy) / 2;
      parts.push(
        `<path d="M ${node.x.toFixed(1)} ${(node.y + fs * 0.04).toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${sx.toFixed(1)} ${sy.toFixed(1)}" fill="none" stroke="${pal.stem}" stroke-width="${Math.max(2, fs * 0.026).toFixed(1)}" stroke-linecap="round"/>`,
      );
      const safeChar = node.ch.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      parts.push(
        `<text x="${node.x.toFixed(1)}" y="${node.y.toFixed(1)}" text-anchor="middle" fill="${pal.type}" font-family="${FONT_SERIF.replace(/"/g, "'")}" font-weight="700" font-size="${fs}">${safeChar}</text>`,
      );
      for (const rose of node.roses) {
        const rx = node.x + rose.anchor.nx * gw;
        const ry = node.y + rose.anchor.ny * fs;
        const r = fs * 0.145 * rose.scale;
        const deg = ((rose.rot * 180) / Math.PI).toFixed(1);
        const sp = rose.spiralPts
          .map(([px, py], idx) => `${idx === 0 ? 'M' : 'L'} ${(px * r).toFixed(2)} ${(py * r).toFixed(2)}`)
          .join(' ');
        parts.push(
          `<g transform="translate(${rx.toFixed(1)} ${ry.toFixed(1)}) rotate(${deg})">`,
          `<polygon points="${polyStr(rose.outerPts, r)}" fill="${pal.petals[0]}"/>`,
          `<polygon points="${polyStr(rose.midPts, r)}" fill="${pal.petals[1]}"/>`,
          `<polygon points="${polyStr(rose.heartPts, r)}" fill="${pal.petals[2]}"/>`,
          `<path d="${sp}" fill="none" stroke="${pal.flowerLine}" stroke-width="${Math.max(1, r * 0.08).toFixed(2)}" stroke-linecap="round"/>`,
          `</g>`,
        );
      }
    }
    parts.push(
      `<text x="${w / 2}" y="${h - 76}" text-anchor="middle" fill="${pal.type}" fill-opacity="0.48" font-family="monospace" font-size="18" letter-spacing="3">IGNITEX SOLUTION · ${pal.name.toUpperCase()}</text>`,
      `</svg>`,
    );

    layoutNodes(ctx, sizeRef.current.width, sizeRef.current.height);
    const blob = new Blob([parts.join('')], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `ignitex-type-garden-${pal.name.toLowerCase().replace(/\s+/g, '-')}.svg`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [layoutNodes]);

  useEffect(() => {
    const app = appRef.current;
    const canvas = canvasRef.current;
    const input = inputRef.current;
    if (!app || !canvas || !input) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;

    if (!scratchCanvasRef.current) {
      scratchCanvasRef.current = document.createElement('canvas');
    }

    // Load Playfair Display 700 & DM Mono 400/500 cleanly in browser
    const fontHref =
      'https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Playfair+Display:wght@700&display=swap';
    if (!document.querySelector(`link[href="${fontHref}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = fontHref;
      document.head.appendChild(link);
    }

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = motionQuery.matches;

    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (!embedded && isCoarsePointer) {
      document.documentElement.setAttribute('data-touch', 'true');
    }

      const resize = (forceResample = false) => {
      if (!embedded && isCoarsePointer && window.visualViewport) {
        app.style.height = `${window.visualViewport.height}px`;
      } else if (!embedded) {
        app.style.height = '';
      }
      const rect = app.getBoundingClientRect();
      const width = Math.max(320, rect.width);
      const height = Math.max(360, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      sizeRef.current = { width, height, dpr };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      layoutNodes(ctx, width, height, forceResample);
      renderScene(ctx, width, height, performance.now());
    };

    const seedInitial = () => {
      if (nodesRef.current.length > 0 || !scratchCanvasRef.current) return;
      const now = performance.now();
      const chars = initialText.split('');
      nodesRef.current = chars.map((ch, idx) =>
        createLetterNode(
          nextUidRef.current++,
          ch,
          idx,
          now + idx * 55,
          fontSizeRef.current,
          scratchCanvasRef.current!,
        ),
      );
      lastTextRef.current = initialText;
      input.value = SENTINEL + initialText;
    };

    drawOnceRef.current = (now: number) => {
      renderScene(ctx, sizeRef.current.width, sizeRef.current.height, now);
    };

    const frame = (now: number) => {
      if (disposed || document.hidden || !visibleRef.current || reducedMotionRef.current) {
        rafId = 0;
        return;
      }
      renderScene(ctx, sizeRef.current.width, sizeRef.current.height, now);
      rafId = requestAnimationFrame(frame);
    };

    const startLoop = () => {
      if (reducedMotionRef.current) {
        drawOnceRef.current(performance.now());
        return;
      }
      if (!rafId && !document.hidden && visibleRef.current) {
        rafId = requestAnimationFrame(frame);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    const onMotionChange = () => {
      reducedMotionRef.current = motionQuery.matches;
      if (motionQuery.matches && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      startLoop();
    };

    const ro = new ResizeObserver(() => resize(false));
    ro.observe(app);

    const io = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
      if (entry.isIntersecting) startLoop();
      else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
    io.observe(app);

    const onVisualResize = () => resize(false);
    window.visualViewport?.addEventListener('resize', onVisualResize);
    document.addEventListener('visibilitychange', onVisibility);
    motionQuery.addEventListener('change', onMotionChange);

    void document.fonts?.ready.then(() => {
      if (disposed) return;
      seedInitial();
      resize(true);
      startLoop();
    });

    seedInitial();
    resize(false);
    startLoop();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      window.visualViewport?.removeEventListener('resize', onVisualResize);
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery.removeEventListener('change', onMotionChange);
      if (!embedded) document.documentElement.removeAttribute('data-touch');
    };
  }, [embedded, initialText, layoutNodes, renderScene]);

  const pal = GARDEN_PALETTES[paletteIdx];
  const light = isLightBg(pal.bg);

  const focusInput = () => {
    const el = inputRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    const len = el.value.length;
    el.setSelectionRange(len, len);
  };

  return (
    <div
      ref={appRef}
      id={embedded ? undefined : 'garden-app'}
      className={`ix-garden ${embedded ? 'ix-garden--embedded' : 'ix-garden--full'} ${light ? 'is-light' : 'is-dark'}`}
      style={{ backgroundColor: pal.bg, color: pal.type }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button, a, [role="radiogroup"]')) return;
        focusInput();
      }}
    >
      <canvas ref={canvasRef} className="ix-garden__canvas" aria-hidden="true" />

      <input
        ref={inputRef}
        type="text"
        className="ix-garden__input"
        aria-label="Type to grow a botanical word garden"
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        defaultValue={SENTINEL + initialText}
        onInput={(e) => {
          const el = e.currentTarget;
          if (!el.value.startsWith(SENTINEL)) {
            const stripped = el.value.replace(/\u200B/g, '');
            el.value = SENTINEL + stripped;
            el.setSelectionRange(el.value.length, el.value.length);
          }
          applyTextDiff(el.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            clearGarden();
          }
        }}
      />

      {/* Top Left Chrome */}
      <div className="ix-garden__brand">
        {embedded ? (
          <span className="ix-garden__title">Type Garden</span>
        ) : (
          <Link href="/" className="ix-garden__title">
            IgniteX Garden
          </Link>
        )}
        <span className="ix-garden__credit">
          {embedded ? 'IGNITEX SOLUTION · CLICK & TYPE' : 'IGNITEX SOLUTION · BOTANICAL TYPE'}
        </span>
      </div>

      {/* Top Right Mode Pill + Preset Strip */}
      <div className="ix-garden__top-right">
        <div className="ix-garden__presets" role="group" aria-label="Looping animation presets">
          {GARDEN_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={preset === p.id}
              onClick={() => setPreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="ix-garden__pill" role="group" aria-label="View mode">
          <button type="button" aria-pressed={mode === 'type'} onClick={() => setMode('type')}>
            Type
          </button>
          <button type="button" aria-pressed={mode === 'poster'} onClick={() => setMode('poster')}>
            Poster
          </button>
        </div>
      </div>

      {/* Right Edge Vertical Palette Swatch Rail */}
      <div className="ix-garden__swatches" role="radiogroup" aria-label="Colour palettes">
        {GARDEN_PALETTES.map((item, idx) => (
          <button
            key={item.name}
            type="button"
            role="radio"
            aria-checked={paletteIdx === idx}
            aria-label={item.name}
            title={item.name}
            className="ix-garden__swatch"
            style={{
              background: `conic-gradient(${item.petals[0]} 0deg 120deg, ${item.petals[1]} 120deg 240deg, ${item.petals[2]} 240deg 360deg)`,
            }}
            onClick={() => setPaletteIdx(idx)}
          />
        ))}
      </div>

      {/* Bottom Left Key Hints */}
      <div className="ix-garden__hints" aria-hidden="true">
        <div>
          <span>type -&gt; grow</span>
          <span>space -&gt; cut</span>
        </div>
        <div>
          <span>backspace -&gt; wither</span>
          <span>enter -&gt; clear</span>
        </div>
      </div>

      {/* Bottom Right Export Buttons (Poster mode) */}
      {mode === 'poster' && (
        <div className="ix-garden__export">
          <button type="button" onClick={exportPosterPng}>
            PNG 2×
          </button>
          <button type="button" onClick={exportPosterSvg}>
            SVG
          </button>
        </div>
      )}
    </div>
  );
}
