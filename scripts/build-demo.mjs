import { build } from "esbuild";
import { readFile, writeFile, readdir } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";

const result = await build({
  entryPoints: ["src/main.tsx"],
  outfile: "demo.js",
  bundle: true,
  write: false,
  metafile: true,
  format: "iife",
  platform: "browser",
  target: "es2022",
  jsx: "automatic",
  minify: true,
  legalComments: "eof",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
  loader: { ".woff2": "dataurl", ".woff": "dataurl" },
});
const script = result.outputFiles.find(
  (file) => extname(file.path) === ".js",
).text;
const css = result.outputFiles.find(
  (file) => extname(file.path) === ".css",
).text;
const icon = (await readFile("public/favicon.png")).toString("base64");
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>BugFlow · Issue board</title><link rel="icon" href="data:image/png;base64,${icon}"><style>${css}</style></head>
<body><div id="root"></div><script>${script.replace(/<\/script/gi, "<\\/script")}</script></body></html>`;
await writeFile("demo.html", html);

// Preserve the licenses of the libraries and fonts embedded in the offline file.
const packageRoots = new Set();
for (const file of Object.keys(result.metafile.inputs)) {
  const match = file.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
  if (match) packageRoots.add(match[1]);
}
const notices = [];
for (const root of [...packageRoots].sort()) {
  const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  let names = (await readdir(root)).filter((name) =>
    /^(license|licence|ofl|notice)(\..*)?$/i.test(name),
  );
  let dir = root;
  if (!names.length && root.includes("@firebase/")) {
    dir = dirname(resolve("node_modules/firebase/package.json"));
    names = (await readdir(dir)).filter((name) => /^license/i.test(name));
  }
  const terms = await Promise.all(
    names.sort().map((name) => readFile(join(dir, name), "utf8")),
  );
  notices.push(
    pkg.name +
      " " +
      pkg.version +
      "\n" +
      (terms.join("\n") || "Declared license: " + pkg.license),
  );
}
await writeFile(
  "THIRD-PARTY-NOTICES.txt",
  notices.join("\n\n----------------------------------------\n\n") + "\n",
);
console.log("Wrote demo.html and third-party notices.");
