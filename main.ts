// TAILWIND hand-in program: copies the playable game and its screenshots to
// the output directory and writes the dossier the judge reads.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Read a JPEG's frame size from its SOF segment, or a PNG's from IHDR, so a
// wrong-sized or oversized screenshot fails here instead of at the gate.
function imageSize(bytes: Buffer): { width: number; height: number } {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let at = 2;
    while (at + 9 < bytes.length) {
      if (bytes[at] !== 0xff) break;
      const marker = bytes[at + 1];
      const length = bytes.readUInt16BE(at + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: bytes.readUInt16BE(at + 5), width: bytes.readUInt16BE(at + 7) };
      }
      at += 2 + length;
    }
  }
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  throw new Error("screenshot is neither JPEG nor PNG");
}

function checkScreenshots(dir: string): string[] {
  const names = readdirSync(dir).filter((n) => !n.startsWith(".")).sort();
  if (names.length < 3 || names.length > 4) {
    throw new Error(`need 3 or 4 screenshots, found ${names.length}`);
  }
  for (const name of names) {
    const path = join(dir, name);
    const size = statSync(path).size;
    if (size > 256 * 1024) throw new Error(`${name} is ${size} bytes, over the 256 KiB cap`);
    const { width, height } = imageSize(readFileSync(path));
    if (Math.max(width, height) > 1280 || Math.min(width, height) < 480) {
      throw new Error(`${name} is ${width}x${height}, outside the gate's size window`);
    }
    console.log(`  ${name}: ${width}x${height}, ${size} bytes`);
  }
  return names;
}

const shots = checkScreenshots(join(root, "screenshots"));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const part of ["game", "screenshots"]) {
  cpSync(join(root, part), join(out, part), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 1536 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
});
writeFileSync(join(out, "dossier.json"), dossier);

if (dossier.length > 1536 * 1024) throw new Error(`dossier is ${dossier.length} bytes, over 1.5 MiB`);
console.log(`TAILWIND handed in: ${shots.length} screenshots, dossier ${dossier.length} bytes`);
