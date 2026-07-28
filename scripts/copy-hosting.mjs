import { cp, mkdir, readFile, writeFile } from "node:fs/promises";

await mkdir("dist/.openai", { recursive: true });
const source = JSON.parse(await readFile(".openai/hosting.json", "utf8"));
await writeFile(
  "dist/.openai/hosting.json",
  `${JSON.stringify({ d1: source.bindings?.d1 ?? source.d1 ?? null, r2: source.bindings?.r2 ?? source.r2 ?? null }, null, 2)}\n`,
);
await cp("drizzle", "dist/.openai/drizzle", { recursive: true });
