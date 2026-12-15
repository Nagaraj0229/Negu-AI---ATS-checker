import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const workspaceFolders = ["apps", "packages"];
const manifestPaths = ["package.json"];
for (const folder of workspaceFolders) {
  for (const child of readdirSync(folder, { withFileTypes: true })) {
    if (child.isDirectory()) manifestPaths.push(join(folder, child.name, "package.json"));
  }
}

const scopes = manifestPaths.map((path) => {
  const manifest = JSON.parse(readFileSync(path, "utf8"));
  return { path, name: manifest.name };
});
const uniquePackages = new Map();
for (const scope of scopes) {
  const rawReport = execSync(
    `pnpm --filter "${scope.name}" licenses list --long --json`,
    { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
  );
  const grouped = JSON.parse(rawReport);
  for (const [licenseGroup, entries] of Object.entries(grouped)) {
    for (const entry of entries) {
      const versions = [...entry.versions].sort();
      const license = entry.license ?? licenseGroup;
      const key = `${entry.name}\0${versions.join(",")}\0${license}`;
      if (!uniquePackages.has(key)) {
        uniquePackages.set(key, {
          name: entry.name,
          versions,
          license,
          homepage: entry.homepage ?? null,
          description: entry.description ?? null,
        });
      }
    }
  }
}

const packages = [...uniquePackages.values()].sort((left, right) =>
  left.name.localeCompare(right.name) ||
  left.versions.join(",").localeCompare(right.versions.join(",")),
);
const licenseCounts = Object.fromEntries(
  [...packages.reduce((counts, entry) => counts.set(entry.license, (counts.get(entry.license) ?? 0) + 1), new Map())]
    .sort(([left], [right]) => left.localeCompare(right)),
);

const report = {
  generatedBy: "pnpm --filter <workspace> licenses list --long --json",
  scopes: scopes.map((scope) => scope.name),
  packageEntryCount: packages.length,
  licenseCounts,
  packages,
};

mkdirSync("docs", { recursive: true });
writeFileSync(
  "docs/dependency-licenses.json",
  `${JSON.stringify(report, null, 2)}\n`,
  "utf8",
);
console.log(
  `Wrote docs/dependency-licenses.json (${packages.length} unique package entries across ${Object.keys(licenseCounts).length} license groups).`,
);

