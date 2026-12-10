import * as THREE from "three";
import type { WallTexture } from "./house-params";

export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finish(canvas: HTMLCanvasElement) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Procedural wall pattern drawn on a canvas, tinted by the palette wall color. */
export function makeWallTexture(kind: WallTexture, base: string): THREE.CanvasTexture {
  const S = 256;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const rand = seeded(kind.length * 97);
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);

  if (kind === "siding") {
    for (let y = 0; y < S; y += 32) {
      const grad = g.createLinearGradient(0, y, 0, y + 32);
      grad.addColorStop(0, "rgba(255,255,255,0.14)");
      grad.addColorStop(1, "rgba(0,0,0,0.10)");
      g.fillStyle = grad;
      g.fillRect(0, y, S, 32);
      g.fillStyle = "rgba(0,0,0,0.28)";
      g.fillRect(0, y + 30, S, 2);
    }
  } else if (kind === "logs") {
    for (let y = 0; y < S; y += 42.67) {
      const grad = g.createLinearGradient(0, y, 0, y + 42.67);
      grad.addColorStop(0, "rgba(0,0,0,0.25)");
      grad.addColorStop(0.35, "rgba(255,255,255,0.10)");
      grad.addColorStop(0.7, "rgba(0,0,0,0.05)");
      grad.addColorStop(1, "rgba(0,0,0,0.38)");
      g.fillStyle = grad;
      g.fillRect(0, y, S, 42.67);
      g.strokeStyle = "rgba(60,30,10,0.18)";
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        const yy = y + 8 + rand() * 26;
        g.moveTo(0, yy);
        g.bezierCurveTo(S * 0.3, yy + rand() * 4 - 2, S * 0.6, yy + rand() * 4 - 2, S, yy);
        g.stroke();
      }
    }
  } else if (kind === "brick") {
    const rows = 12, bw = 64, bh = S / rows;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? bw / 2 : 0;
      for (let x = -bw; x < S + bw; x += bw) {
        const shade = rand() * 0.22 - 0.11;
        g.fillStyle = shade > 0 ? `rgba(255,255,255,${shade})` : `rgba(0,0,0,${-shade + 0.12})`;
        g.fillRect(x + off + 2, r * bh + 2, bw - 4, bh - 4);
      }
    }
    g.fillStyle = "rgba(240,236,228,0.55)";
    for (let r = 0; r <= rows; r++) g.fillRect(0, r * bh - 1.5, S, 3);
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? bw / 2 : 0;
      for (let x = off; x < S + bw; x += bw) g.fillRect(x - 1.5, r * bh, 3, bh);
    }
  } else if (kind === "stone") {
    g.fillStyle = "rgba(60,55,50,0.45)";
    g.fillRect(0, 0, S, S);
    let y = 0;
    while (y < S) {
      const h = 28 + rand() * 22;
      let x = -rand() * 40;
      while (x < S) {
        const w = 36 + rand() * 50;
        const shade = rand() * 0.3 - 0.15;
        g.fillStyle = base;
        g.beginPath();
        g.roundRect(x + 3, y + 3, w - 6, h - 6, 7);
        g.fill();
        g.fillStyle = shade > 0 ? `rgba(255,255,255,${shade})` : `rgba(0,0,0,${-shade})`;
        g.fill();
        x += w;
      }
      y += h;
    }
  } else {
    for (let i = 0; i < 9000; i++) {
      const a = rand() * 0.07;
      g.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
      g.fillRect(rand() * S, rand() * S, 1.5, 1.5);
    }
  }
  return finish(c);
}

export function makeGarageDoorTexture(base: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 21.3) {
    g.fillStyle = "rgba(0,0,0,0.22)";
    g.fillRect(0, y, 128, 2);
    g.fillStyle = "rgba(255,255,255,0.12)";
    g.fillRect(0, y + 2, 128, 2);
  }
  return finish(c);
}
