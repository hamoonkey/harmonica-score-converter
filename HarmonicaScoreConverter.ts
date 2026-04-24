type Key = string; // C, D, E, ...
type Position = number; // 1, 2, 3, ...
enum Direction {
  Blow = "Blow",
  Draw = "Draw",
}
type Spec = {
  key: Key;
  position: Position;
  direction: Direction;
}; // Pitch を導く仕様ということで命名
type Pitch = string; // C4, D4, E4, ...
type Play = string;

import fs from "fs";
import { parse } from "csv-parse/sync";

type CsvRecord = {
  Key: string;
  Hole: string;
  Blow: string;
  Draw: string;
};

type Row = {
  spec: Spec;
  pitch: Pitch;
};
type Table = Row[];

type ConvertResult = {
  text: string;
  success: boolean;
};

export class HarmonicaScoreConverter {
  private table: Table = [];
  private keyAndPitchToSpec = new Map<string, Spec>();
  private availableKeys = new Set<Key>();

  constructor(path: string) {
    this.loadCsv(path);
  }

  loadCsv(path: string): void {
    const csvFile = fs.readFileSync(path, "utf-8");

    const records = parse(csvFile, {
      columns: true,
      trim: true,
    }) as CsvRecord[];

    for (const record of records) {
      this.availableKeys.add(record["Key"]);

      const blowSpec: Spec = {
        key: record["Key"],
        position: parseInt(record["Hole"]),
        direction: Direction.Blow,
      };
      const drawSpec = {
        key: record["Key"],
        position: parseInt(record["Hole"]),
        direction: Direction.Draw,
      };
      this.table.push({
        spec: blowSpec,
        pitch: record["Blow"],
      });
      this.table.push({
        spec: drawSpec,
        pitch: record["Draw"],
      });

      this.keyAndPitchToSpec.set(`${record.Key}|${record.Blow}`, blowSpec);
      this.keyAndPitchToSpec.set(`${record.Key}|${record.Draw}`, drawSpec);
    }
  }

  showTable(): void {
    console.log(this.table.length);
    for (const row of this.table) {
      console.log(row);
    }
  }
  getAvailableKeys(): Key[] {
    return Array.from(this.availableKeys).sort();
  }
  getSamePitchSpecByKey(sourcePitch: Pitch, targetKey: Key): Spec {
    const foundRow = this.table.find(
      (row: Row) => row.spec.key == targetKey && row.pitch == sourcePitch,
    );
    if (!foundRow) throw new Error();
    return {
      key: targetKey,
      position: foundRow.spec.position,
      direction: foundRow.spec.direction,
    };
  }
  listSamePitchSpec(sourcePitch: Pitch): Spec[] {
    const foundRows = this.table.filter((row: Row) => row.pitch == sourcePitch);
    return foundRows.map((row: Row) => row.spec);
  }
  convertScoreText(scoreText: string, targetKey: Key): ConvertResult {
    const lines = scoreText.split("\n");

    // --- 1. Key 行を解析 ---
    const keyLine = lines.find((line) => line.startsWith("Key:"));
    if (!keyLine) {
      throw new Error("Score does not contain 'Key:' line");
    }

    const sourceKey = keyLine.replace("Key:", "").trim();

    let success = true;
    const result: string[] = [];

    for (const line of lines) {
      // --- 2. Key 行は書き換える ---
      if (line.startsWith("Key:")) {
        result.push(`Key: ${targetKey}`);
        continue;
      }

      // --- 3. 通常の演奏指示行 ---
      const tokens = line.split(/(\s+)/);

      const converted = tokens.map((token) => {
        if (!token.trim()) return token;

        const isDraw = token.endsWith("-");
        const position = parseInt(isDraw ? token.slice(0, -1) : token, 10);
        if (Number.isNaN(position)) return token;

        // source key → pitch
        const sourceRow = this.table.find(
          (row) =>
            row.spec.key === sourceKey &&
            row.spec.position === position &&
            row.spec.direction === (isDraw ? Direction.Draw : Direction.Blow),
        );
        if (!sourceRow) {
          success = false;
          return token;
        }

        const pitch = sourceRow.pitch;

        // target key で同じ pitch を引く（Map）
        const targetSpec = this.keyAndPitchToSpec.get(`${targetKey}|${pitch}`);
        if (!targetSpec) {
          success = false;
          console.error(
            `Warning: pitch ${pitch} not found in key ${targetKey}`,
          );
          return `?${token}`;
        }

        return (
          targetSpec.position +
          (targetSpec.direction === Direction.Draw ? "-" : "")
        );
      });

      result.push(converted.join(""));
    }

    return {
      text: result.join("\n"),
      success,
    };
  }
  convertScoreFile(scoreFilePath: string, targetKey: Key): ConvertResult {
    const scoreText = fs.readFileSync(scoreFilePath, "utf-8");
    return this.convertScoreText(scoreText, targetKey);
  }
}
