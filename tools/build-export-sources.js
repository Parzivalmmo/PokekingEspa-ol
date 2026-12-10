// Genera js/export-sources.js con el HTML, CSS y JS de la página.
// Ejecútalo (node tools/build-export-sources.js) cada vez que cambies index.html, css/ o js/,
// para que el botón "Descargar página" descargue la versión más reciente.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
const scripts = [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)]
  .map(m => m[1])
  .filter(f => f !== 'js/export-sources.js')
  .map(f => ({ src: f, code: fs.readFileSync(path.join(root, f), 'utf8') }));
const out = 'window.__EXPORT_SOURCES = ' + JSON.stringify({ html, css, scripts }) + ';\n';
fs.writeFileSync(path.join(root, 'js/export-sources.js'), out);
console.log('js/export-sources.js generado (' + Math.round(out.length / 1024) + ' KB, ' + scripts.length + ' scripts)');
