// Transforme les exports Figma (« Exporter les modes ») en variables CSS.
// 1. Normalise chaque fichier Figma en tokens DTCG (couleurs en hex, nombres en px,
//    alias Figma -> références {groupe.token}).
// 2. Style Dictionary génère les variables CSS, mode par mode, avec le bon sélecteur.
// 3. Tout est assemblé dans dist/tokens.css, avec la page de démo.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import StyleDictionary from 'style-dictionary';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const TOKENS_DIR = path.join(ROOT, 'tokens');
const TMP_DIR = path.join(ROOT, '.tokens-normalized');
const DIST_DIR = path.join(ROOT, 'dist');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens.config.json'), 'utf8'));

// ---------- 1. Normalisation des exports Figma ----------

function normalizeToken(token) {
  const ext = token.$extensions || {};
  const alias = ext['com.figma.aliasData'];
  const out = {};
  if (token.$description) out.$description = token.$description;

  // Alias vers une autre variable (ex. background/default -> grey/1000)
  if (alias && alias.targetVariableName) {
    out.$type = mapType(token);
    out.$value = '{' + alias.targetVariableName.split('/').join('.') + '}';
    return out;
  }

  const v = token.$value;
  switch (token.$type) {
    case 'color':
      out.$type = 'color';
      out.$value = typeof v === 'object' ? v.hex : v;
      if (typeof v === 'object' && v.alpha !== undefined && v.alpha < 1) {
        const [r, g, b] = v.components.map((c) => Math.round(c * 255));
        out.$value = `rgba(${r}, ${g}, ${b}, ${v.alpha})`;
      }
      break;
    case 'number':
      out.$type = 'dimension';
      out.$value = v === 0 ? '0' : `${v}px`;
      break;
    case 'duration':
      out.$type = 'duration';
      out.$value = typeof v === 'object' ? `${v.value}${v.unit}` : String(v);
      break;
    case 'easing':
      out.$type = 'cubicBezier';
      out.$value = v; // ease-out, ease-in, ease-in-out : mots-clés CSS valides
      break;
    case 'string':
      out.$type = mapType(token);
      out.$value = v;
      break;
    default:
      out.$type = token.$type;
      out.$value = v;
  }
  return out;
}

function mapType(token) {
  const scopes = token.$extensions?.['com.figma.scopes'] || [];
  if (token.$type === 'number') return 'dimension';
  if (token.$type === 'easing') return 'cubicBezier';
  if (token.$type === 'string' && scopes.includes('FONT_FAMILY')) return 'fontFamily';
  return token.$type;
}

function normalizeTree(node) {
  const out = {};
  for (const [key, value] of Object.entries(node)) {
    if (key.startsWith('$')) continue; // métadonnées Figma de niveau fichier
    if (value && typeof value === 'object' && '$value' in value) {
      out[key] = normalizeToken(value);
    } else if (value && typeof value === 'object') {
      out[key] = normalizeTree(value);
    }
  }
  return out;
}

function sourceFile(dir, mode) {
  return path.join(TOKENS_DIR, dir, `${mode}.tokens.json`);
}

function normalizedFile(dir, mode) {
  return path.join(TMP_DIR, dir, `${mode}.json`);
}

fs.rmSync(TMP_DIR, { recursive: true, force: true });
fs.rmSync(DIST_DIR, { recursive: true, force: true });

for (const entry of config.collections) {
  const src = sourceFile(entry.dir, entry.mode);
  if (!fs.existsSync(src)) {
    throw new Error(`Fichier introuvable : ${path.relative(ROOT, src)} (vérifiez tokens.config.json)`);
  }
  const normalized = normalizeTree(JSON.parse(fs.readFileSync(src, 'utf8')));
  const dest = normalizedFile(entry.dir, entry.mode);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, JSON.stringify(normalized, null, 2));
}

// ---------- 2. Style Dictionary, un passage par mode ----------

// Nom CSS = chemin du token avec des tirets : spacing/3w -> --spacing-3w
// (identique aux noms affichés par le Dev Mode de Figma)
StyleDictionary.registerTransform({
  name: 'name/figma',
  type: 'name',
  transform: (token) => token.path.join('-').toLowerCase(),
});

const primitivesEntry = config.collections.find((c) => c.dir === config.primitives);
const primitivesFile = normalizedFile(primitivesEntry.dir, primitivesEntry.mode);

async function buildMode(entry) {
  const file = normalizedFile(entry.dir, entry.mode);
  const sources = file === primitivesFile ? [file] : [primitivesFile, file];
  const sd = new StyleDictionary({
    source: sources,
    usesDtcg: true,
    log: { verbosity: 'silent', warnings: 'disabled' },
    platforms: {
      css: {
        transforms: ['name/figma'],
        files: [
          {
            destination: 'unused.css',
            format: 'css/variables',
            filter: (token) => path.resolve(token.filePath) === path.resolve(file),
            options: { outputReferences: true, selector: entry.selector, showFileHeader: false },
          },
        ],
      },
    },
  });
  const [result] = await sd.formatPlatform('css');
  return result.output.trim();
}

// ---------- 3. Assemblage ----------

const parts = [
  `/**\n * Tokens du fil rouge DSFR – IGN\n * Généré automatiquement depuis les exports Figma : ne pas modifier à la main.\n * Modifier les variables dans Figma, réexporter, puis relancer « npm run build ».\n */`,
];

for (const entry of config.collections) {
  const css = await buildMode(entry);
  parts.push(`/* ${entry.dir} › ${entry.mode} */\n${css}`);
  if (entry.media) {
    const rootCss = css.replace(entry.selector, ':root');
    const indented = rootCss.split('\n').map((l) => '  ' + l).join('\n');
    parts.push(`/* ${entry.dir} › ${entry.mode} (automatique sur petit écran) */\n@media ${entry.media} {\n${indented}\n}`);
  }
}

// Accessibilité : animations réduites si l'utilisateur le demande
parts.push(
  `/* Accessibilité : préférence « réduire les animations » */\n@media (prefers-reduced-motion: reduce) {\n  :root {\n    --duration-instant: 0ms;\n    --duration-fast: 0ms;\n    --duration-standard: 0ms;\n    --duration-slow: 0ms;\n  }\n}`
);

fs.mkdirSync(DIST_DIR, { recursive: true });
fs.writeFileSync(path.join(DIST_DIR, 'tokens.css'), parts.join('\n\n') + '\n');
fs.copyFileSync(path.join(ROOT, 'demo', 'index.html'), path.join(DIST_DIR, 'index.html'));
fs.rmSync(TMP_DIR, { recursive: true, force: true });

const count = (parts.join('').match(/--[a-z0-9-]+:/g) || []).length;
console.log(`✔ dist/tokens.css généré (${count} déclarations) + dist/index.html`);
