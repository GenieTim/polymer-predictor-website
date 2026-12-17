import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import type { HtmlTagDescriptor, Plugin, ResolvedConfig } from 'vite';

interface PngSpec {
  fileName: string;
  size: number;
}

const PNG_SPECS: readonly PngSpec[] = [
  { fileName: 'favicon-16x16.png', size: 16 },
  { fileName: 'favicon-32x32.png', size: 32 },
  { fileName: 'apple-touch-icon.png', size: 180 },
  { fileName: 'icon-192.png', size: 192 },
  { fileName: 'icon-512.png', size: 512 },
];

/**
 * Encodes one or more PNG buffers into a standard multi-resolution ICO file
 * using the PNG-in-ICO format supported by all modern browsers and OSes.
 */
function buildIco(entries: ReadonlyArray<{ size: number; png: Buffer }>): Buffer {
  const headerSize = 6;
  const dirEntrySize = 16;
  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type: 1 = ICO
  header.writeUInt16LE(entries.length, 4);

  const dirEntries: Buffer[] = [];
  let offset = headerSize + dirEntrySize * entries.length;

  for (const { size, png } of entries) {
    const entry = Buffer.alloc(dirEntrySize);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // Width (0 means 256)
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // Height
    entry.writeUInt8(0, 2); // Color palette
    entry.writeUInt8(0, 3); // Reserved
    entry.writeUInt16LE(1, 4); // Color planes
    entry.writeUInt16LE(32, 6); // Bits per pixel
    entry.writeUInt32LE(png.length, 8); // Image data size
    entry.writeUInt32LE(offset, 12); // Offset to image data
    dirEntries.push(entry);
    offset += png.length;
  }

  return Buffer.concat([header, ...dirEntries, ...entries.map((e) => e.png)]);
}

function renderPng(svgSource: string, size: number): Buffer {
  const resvg = new Resvg(svgSource, {
    fitTo: { mode: 'width', value: size },
  });
  return Buffer.from(resvg.render().asPng());
}

function buildManifest(base: string): Buffer {
  const manifest = {
    name: 'Polymer Predictor',
    short_name: 'Polymer Predictor',
    description:
      'Physics-based and machine learning tools for predicting polymer network properties.',
    start_url: base,
    display: 'standalone',
    theme_color: '#145694',
    background_color: '#0f172a',
    icons: [
      {
        src: `${base}icon-192.png`,
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: `${base}icon-512.png`,
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: `${base}icon.svg`,
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
  return Buffer.from(JSON.stringify(manifest, null, 2) + '\n', 'utf8');
}

function generateAssets(svgPath: string, base: string): Map<string, { content: Buffer; mime: string }> {
  const svgSource = fs.readFileSync(svgPath, 'utf8');
  const assets = new Map<string, { content: Buffer; mime: string }>();

  const pngBySize = new Map<number, Buffer>();
  for (const spec of PNG_SPECS) {
    const png = renderPng(svgSource, spec.size);
    pngBySize.set(spec.size, png);
    assets.set(spec.fileName, { content: png, mime: 'image/png' });
  }

  const ico = buildIco([
    { size: 16, png: pngBySize.get(16)! },
    { size: 32, png: pngBySize.get(32)! },
  ]);
  assets.set('favicon.ico', { content: ico, mime: 'image/x-icon' });
  assets.set('site.webmanifest', {
    content: buildManifest(base),
    mime: 'application/manifest+json',
  });

  return assets;
}

/**
 * Vite plugin that derives all raster favicon PNGs, multi-size favicon.ico,
 * and site.webmanifest from a single SVG source (`public/icon.svg`) during
 * build and serves them on the fly during dev.
 */
export function generateIconsPlugin(svgRelativePath = 'public/icon.svg'): Plugin {
  let config: ResolvedConfig;
  let cachedAssets: Map<string, { content: Buffer; mime: string }> | null = null;
  let cachedMtimeMs = -1;

  const getAssets = () => {
    const svgPath = path.resolve(config.root, svgRelativePath);
    const stat = fs.statSync(svgPath);
    if (!cachedAssets || stat.mtimeMs !== cachedMtimeMs) {
      cachedAssets = generateAssets(svgPath, config.base);
      cachedMtimeMs = stat.mtimeMs;
    }
    return cachedAssets;
  };

  return {
    name: 'generate-icons',
    configResolved(resolvedConfig) {
      config = resolvedConfig;
    },
    transformIndexHtml() {
      const base = config.base;
      const tags: HtmlTagDescriptor[] = [
        {
          tag: 'link',
          attrs: { rel: 'icon', type: 'image/png', sizes: '32x32', href: `${base}favicon-32x32.png` },
          injectTo: 'head',
        },
        {
          tag: 'link',
          attrs: { rel: 'icon', type: 'image/png', sizes: '16x16', href: `${base}favicon-16x16.png` },
          injectTo: 'head',
        },
        {
          tag: 'link',
          attrs: { rel: 'shortcut icon', href: `${base}favicon.ico` },
          injectTo: 'head',
        },
        {
          tag: 'link',
          attrs: { rel: 'apple-touch-icon', sizes: '180x180', href: `${base}apple-touch-icon.png` },
          injectTo: 'head',
        },
        {
          tag: 'link',
          attrs: { rel: 'manifest', href: `${base}site.webmanifest` },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: { name: 'theme-color', content: '#145694' },
          injectTo: 'head',
        },
      ];
      return tags;
    },
    generateBundle() {
      const assets = getAssets();
      for (const [fileName, { content }] of assets) {
        this.emitFile({
          type: 'asset',
          fileName,
          source: content,
        });
      }
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url) {
          next();
          return;
        }
        const urlPath = req.url.split('?')[0] ?? '';
        const base = config.base;
        const relative = urlPath.startsWith(base) ? urlPath.slice(base.length) : urlPath.replace(/^\//, '');
        const assets = getAssets();
        const asset = assets.get(relative);
        if (!asset) {
          next();
          return;
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', asset.mime);
        res.end(asset.content);
      });
    },
  };
}
