import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export function createTempDbPath(prefix = "firebot-tiltify-test-"): {
  dbPath: string;
  cleanup: () => void;
} {
  const dbPath = fs.mkdtempSync(path.join(os.tmpdir(), prefix));

  return {
    dbPath,
    cleanup: () => {
      fs.rmSync(dbPath, { recursive: true, force: true });
    },
  };
}

export function isExistingFile(dir: string, file: string): boolean {
  try {
    return fs.statSync(path.join(dir, file)).isFile();
  } catch {
    return false;
  }
}

export function readFileContent(dir: string, file: string, encoding: BufferEncoding = "utf8"): string {
  return fs.readFileSync(path.join(dir, file), { encoding });
}

export function readFileJSON(dir: string, file: string, encoding: BufferEncoding = "utf8"): any {
  return JSON.parse(readFileContent(dir, file, encoding))
}

export function writeFileContent(dir: string, file: string, data: string): void {
  fs.writeFileSync(path.join(dir, file), data);
}

export function writeFileJSON(dir: string, file: string, data: any): void {
  writeFileContent(dir, file, JSON.stringify(data));
}
