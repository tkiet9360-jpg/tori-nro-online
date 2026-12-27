import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
const match = html.match(/<script\\s+type=["']module["']\\s*>([\\s\\S]*?)<\\/script>/i);
if (!match) {
  throw new Error("Could not find the browser module script in index.html");
}
const result = spawnSync(process.execPath, ["--check", "--input-type=module"], {
  input: match[1],
  encoding: "utf8"
});
if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
if (result.status !== 0) process.exit(result.status ?? 1);
console.log("Browser inline module syntax is valid.");
