import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { defineConfig, searchForWorkspaceRoot } from 'vite';
import react from '@vitejs/plugin-react';

// Puerto del servidor Express: el PORT de src/server/.env (cada uno puede tener uno distinto), o 3000.
// Se lee el archivo sin cargarlo en process.env, para no mezclar las variables del servidor con las de Vite.
function serverPort() {
  try {
    const raw = readFileSync(new URL('../server/.env', import.meta.url), 'utf8').replace(/^\uFEFF/, '');
    const env = parseEnv(raw);
    return Number(env.PORT) || 3000;
  } catch {
    return 3000; // Sin .env en el servidor
  }
}

// Divide una lista de selectores por comas de nivel superior (respeta paréntesis como :not(.a, .b) y comillas).
function splitSelectors(selectorList) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;

  for (let i = 0; i < selectorList.length; i += 1) {
    const ch = selectorList[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '(' || ch === '[') {
      depth += 1;
    } else if (ch === ')' || ch === ']') {
      depth = Math.max(0, depth - 1);
    } else if (ch === ',' && depth === 0) {
      parts.push(selectorList.slice(start, i));
      start = i + 1;
    }
  }

  parts.push(selectorList.slice(start));
  return parts;
}

// Aísla un selector individual bajo el atributo [data-theme="..."] usando :where() para mantener intacta
// la especificidad original (0,0,0 añadida), evitando colisiones entre los cuatro diseños.
function scopeSelector(rawSelector, themeId) {
  const sel = rawSelector.trim();
  if (!sel || sel.includes('[data-theme=')) return sel;

  if (/^:root(?=$|[\s.#[:>+~])/.test(sel)) {
    return sel.replace(/^:root/, `:root:where([data-theme="${themeId}"])`);
  }
  if (/^html(?=$|[\s.#[:>+~])/.test(sel)) {
    return sel.replace(/^html/, `html:where([data-theme="${themeId}"])`);
  }
  return `:where(html[data-theme="${themeId}"]) ${sel}`;
}

function insideKeyframesOrFontFace(node) {
  let parent = node.parent;
  while (parent) {
    if (parent.type === 'atrule' && /^(-webkit-|-moz-)?keyframes$|^font-face$/i.test(parent.name)) {
      return true;
    }
    parent = parent.parent;
  }
  return false;
}

// Plugin PostCSS que aísla cada hoja CSS bajo su diseño correspondiente:
//  - src/client/themes/<id>/... → [data-theme="<id>"]
//  - resto de hojas CSS del cliente → [data-theme="classic"]
//  - Las hojas de SHARED_STYLES quedan compartidas porque se adaptan con las variables CSS del tema activo.
const SHARED_STYLES = [
  '/ThemeSwitcher.css',
  '/styles/shared.css', // Lo añadido al validar la app (29/11/2026)
  '/Layout/Layout.css',
  '/ConnectionBanner/ConnectionBanner.css',
  '/GlobalNotice/GlobalNotice.css',
];

function themeScopePostcssPlugin() {
  return {
    postcssPlugin: 'futkingva-theme-scope',
    Once(root, { result }) {
      const file = (result.opts.from ?? '').replace(/\\/g, '/');
      if (!file || SHARED_STYLES.some((shared) => file.endsWith(shared))) return;

      const match = file.match(/\/themes\/(broadcast|editorial|scouting)\//);
      const themeId = match ? match[1] : 'classic';

      const keyframes = new Set();
      root.walkAtRules(/^(-webkit-|-moz-)?keyframes$/i, (atRule) => {
        const name = atRule.params.trim();
        if (name && !name.startsWith(`${themeId}-`)) {
          keyframes.add(name);
          atRule.params = `${themeId}-${name}`;
        }
      });

      if (keyframes.size > 0) {
        root.walkDecls(/^(-webkit-)?animation(-name)?$/i, (decl) => {
          let nextValue = decl.value;
          for (const name of keyframes) {
            const pattern = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g');
            nextValue = nextValue.replace(pattern, `${themeId}-${name}`);
          }
          decl.value = nextValue;
        });
      }

      root.walkRules((rule) => {
        if (insideKeyframesOrFontFace(rule)) return;
        rule.selector = splitSelectors(rule.selector)
          .map((sel) => scopeSelector(sel, themeId))
          .join(', ');
      });
    },
  };
}
themeScopePostcssPlugin.postcss = true;

// La entrega se abre con doble clic en index.html (file://, sin servidor). Chrome bloquea ahí los
// scripts de tipo «module» y los archivos pedidos con «crossorigin», que es lo que genera Vite por
// defecto, y la página sale en blanco. Este plugin cambia el index.html final para que funcione:
// <script type="module" crossorigin> → <script defer> y quita «crossorigin» del CSS.
// Solo afecta a «npm run build»; con «npm run dev» todo sigue igual.
function openFromFile() {
  return {
    name: 'futkingva-open-from-file',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (html) =>
        html.replace(/<script type="module" crossorigin/g, '<script defer').replace(/ crossorigin(?=[ >])/g, ''),
    },
  };
}

// Configuración de Vite: traduce el JSX de React y sirve la web en local.
export default defineConfig({
  plugins: [react(), openFromFile()],
  base: './', // Rutas relativas (./assets/…) para poder abrir dist/index.html desde cualquier carpeta
  css: {
    postcss: {
      plugins: [themeScopePostcssPlugin()],
    },
  },
  // Solo con «npm run dev»: las peticiones a /api las reenvía Vite al servidor Express. Para el
  // navegador todo viene del mismo sitio (localhost:5173), así no hay CORS y la cookie de sesión funciona.
  server: {
    // src/shared (reglas de los formularios comunes con el servidor) está fuera de src/client:
    // hay que permitir a Vite servirlo en desarrollo (en el build ya va dentro del JS)
    fs: {
      allow: [searchForWorkspaceRoot(process.cwd()), fileURLToPath(new URL('../shared', import.meta.url))],
    },
    proxy: {
      '/api': `http://localhost:${serverPort()}`,
      // Conexión en directo (Socket.IO, RF9): mismo servidor, con WebSocket
      '/socket.io': { target: `http://localhost:${serverPort()}`, ws: true },
    },
  },
  preview: {
    proxy: {
      '/api': `http://localhost:${serverPort()}`,
      '/socket.io': { target: `http://localhost:${serverPort()}`, ws: true },
    },
  },
  build: {
    // Un solo JS normal (no módulo) para que funcione con <script defer> en file://
    rolldownOptions: {
      output: { format: 'iife' },
      // Aviso sin importancia en ese formato: viene de código de React Router y Vite para cargar
      // archivos bajo demanda, que esta web no usa
      onLog(level, log, handler) {
        if (log.code === 'EMPTY_IMPORT_META') return;
        handler(level, log);
      },
    },
    // Los SVG van siempre dentro del código: en file:// las máscaras CSS (iconos del menú móvil,
    // notificaciones…) no pueden cargar archivos sueltos
    assetsInlineLimit: (file) => (file.endsWith('.svg') ? true : undefined),
  },
});
