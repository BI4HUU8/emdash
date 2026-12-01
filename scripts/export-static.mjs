import { spawnSync } from "node:child_process";
import {
	access,
	copyFile,
	mkdir,
	readdir,
	readFile,
	rm,
	writeFile,
} from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const astroCli = join(projectRoot, "node_modules/astro/bin/astro.mjs");
const build = spawnSync(process.execPath, [astroCli, "build"], {
	cwd: projectRoot,
	env: { ...process.env, PUBLIC_SHOP_ONLY_EXPORT: "true" },
	stdio: "inherit",
});

if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);

const clientDir = join(projectRoot, "dist/client");
const uploadsDir = join(projectRoot, "uploads");
const outputDir = join(projectRoot, "dist/shop-export");
const shopPagesDir = join(clientDir, "shop");
const cartPage = join(clientDir, "cart/index.html");
const notFoundPage = join(clientDir, "404.html");

await access(shopPagesDir);
await access(cartPage);
await rm(outputDir, { recursive: true, force: true });

async function findHtmlFiles(directory) {
	const files = [];
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) {
			files.push(...(await findHtmlFiles(path)));
		} else if (entry.isFile() && entry.name.endsWith(".html")) {
			files.push(path);
		}
	}
	return files;
}

const pages = [...(await findHtmlFiles(shopPagesDir)), cartPage];
try {
	await access(notFoundPage);
	pages.push(notFoundPage);
} catch (error) {
	if (error.code !== "ENOENT") throw error;
}

const assetPaths = new Set();
for (const page of pages) {
	const destination = join(outputDir, relative(clientDir, page));
	await mkdir(dirname(destination), { recursive: true });
	await copyFile(page, destination);
	const html = await readFile(page, "utf8");
	const assetPattern =
		/\/_astro\/[A-Za-z0-9_./-]+|\/_emdash\/api\/media\/file\/[A-Za-z0-9_./-]+/g;
	for (const match of html.matchAll(assetPattern)) {
		assetPaths.add(match[0]);
	}
}

let copiedAssets = 0;
for (const assetPath of assetPaths) {
	const relativeAssetPath = assetPath.slice(1);
	if (relativeAssetPath.split("/").includes("..")) {
		throw new Error(`Unsafe asset path in exported HTML: ${assetPath}`);
	}

	const source = assetPath.startsWith("/_astro/")
		? join(clientDir, relativeAssetPath)
		: join(uploadsDir, assetPath.slice("/_emdash/api/media/file/".length));
	const destination = join(outputDir, relativeAssetPath);
	const resolvedSource = resolve(source);
	const allowedRoot = assetPath.startsWith("/_astro/") ? clientDir : uploadsDir;
	if (!resolvedSource.startsWith(`${resolve(allowedRoot)}${sep}`)) {
		throw new Error(`Asset path escapes its source directory: ${assetPath}`);
	}
	await mkdir(dirname(destination), { recursive: true });
	await copyFile(resolvedSource, destination);
	copiedAssets++;
}

await writeFile(
	join(outputDir, "index.html"),
	'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/shop/"><title>Shop</title></head><body><a href="/shop/">Browse products</a></body></html>\n',
);
if (!pages.includes(notFoundPage)) {
	await writeFile(
		join(outputDir, "404.html"),
		'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Page not found</title></head><body><main><h1>Page not found</h1><a href="/shop/">Browse products</a></main></body></html>\n',
	);
}

await rm(clientDir, { recursive: true, force: true });
await rm(join(projectRoot, "dist/server"), { recursive: true, force: true });

console.log(
	`Store export created at dist/shop-export (${pages.length + 1} pages, ${copiedAssets} referenced assets).`,
);