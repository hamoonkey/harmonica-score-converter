import { HarmonicaScoreConverter } from "./HarmonicaScoreConverter";

import path from "path";
import fs from "fs";

// argv:
// [0] bun
// [1] main.ts
// [2] score file path
const [, , scoreFilePath] = process.argv;

if (!scoreFilePath) {
  console.error("Usage: bun run main.ts <scoreFile.dat>");
  process.exit(1);
}

const converter = new HarmonicaScoreConverter("./data/Hole-Note.csv");

const baseName = path.basename(scoreFilePath, ".dat");

fs.mkdirSync("out/possible", { recursive: true });
fs.mkdirSync("out/impossible", { recursive: true });

for (const key of converter.getAvailableKeys()) {
  const { text, success } = converter.convertScoreFile(scoreFilePath, key);

  const dir = success ? "possible" : "impossible";
  const outPath = path.join("out", dir, `${baseName}_${key}.dat`);

  fs.writeFileSync(outPath, text, "utf-8");

  console.log(`${success ? "OK" : "NG"}: ${outPath}`);
}
