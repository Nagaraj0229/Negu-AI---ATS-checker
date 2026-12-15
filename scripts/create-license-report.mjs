import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const rawReport = execSync("pnpm licenses list --long --json", {
  encoding: "utf8",
});

const grouped = JSON.parse(rawReport);
const packages = Object.entries(grouped)
  .flatMap(([licenseGroup, entries]) =>
    entries.map((entry) => ({
      name: entry.name,
      versions: [...entry.versions].sort(),
      license: entry.license ?? licenseGroup,
      homepage: entry.homepage ?? null,
      description: entry.description ?? null,
    })),
  )
  .sort((left, right) =>
    left.name.localeCompare(right.name) ||
    left.versions.join(",").localeCompare(right.versions.join(",")),
  );

const licenseCounts = Object.fromEntries(
  Object.entries(grouped)
    .map(([license, entries]) => [license, entries.length])
    .sort(([left], [right]) => left.localeCompare(right)),
);

const report = {
  generatedBy: "pnpm licenses list --long --json",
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
  `Wrote docs/dependency-licenses.json (${packages.length} package entries across ${Object.keys(licenseCounts).length} license groups).`,
);

