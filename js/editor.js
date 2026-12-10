/* ===== Edición total de textos (Modo Edición) =====
   1) Todos los textos fijos de la página se vuelven editables automáticamente.
   2) Doble clic sobre un entrenador o un Pokémon (en Modo Edición) permite renombrarlo.
   Los cambios se guardan por guía, igual que el resto de textos editables. */

const EDITOR_SKIP_SELECTOR = [
  '#leadersGrid', '#pokemonGrid', '#variantsContainer', '#interactiveBlocksContainer',
  '#recommendationsList', '#regionTeamsCatalogWrap', '#standaloneEditTeamsWrap',
  '#selectedPokemonBox', '#toastBanner', '#syncStatusBadge', '#btnToggleEdit',
  '#recChevron', '#prevLeaderLabel', '#nextLeaderLabel', '#mainPageTitle',
  '#detailLeaderName', '#detailPokemonCount', '#leaderNotesText', '#guideModalTitle',
  '#guideSelector', 'script', 'style', 'svg', 'input', 'textarea', 'select', 'option'
].join(',');

function autoTagStaticTexts() {
  if (window.__uiAutoTagged) return;
  window.__uiAutoTagged = true;
  let n = 0;
  document.body.querySelectorAll('*').forEach(el => {
    if (el.hasAttribute('data-ui')) return;
    if (el.children.length > 0) return;                       // solo elementos hoja
    if (el.closest(EDITOR_SKIP_SELECTOR)) return;
    if (!el.textContent.trim()) return;
    n += 1;                                                   // la numeración cuenta también los botones
    if (el.closest('button, a')) return;                      // los botones/enlaces siguen funcionando con clic
    el.setAttribute('data-ui', 'auto_' + n);                  // clave estable por orden en el HTML
  });
}

/* Doble clic en entrenador / Pokémon → renombrar (solo en Modo Edición).
   Se detecta con dos clics seguidos sobre el mismo elemento (id), porque la
   página se vuelve a dibujar después del primer clic. */
let __lastTileClick = { key: '', time: 0 };

function renameLeaderById(id) {
  const leader = getRegionLeaders(state.region).find(l => l.id === id);
  if (!leader) return;
  const val = window.prompt('Nuevo nombre del entrenador:', leader.name || '');
  if (val === null || !val.trim()) return;
  leader.name = val.trim();
  saveState(true);
  renderAll();
}

function renamePokemonById(id) {
  const leader = getActiveLeader();
  const pk = leader && (leader.pokemon || []).find(p => p.id === id);
  if (!pk) return;
  const val = window.prompt('Nuevo nombre del Pokémon:', pk.name || '');
  if (val === null || !val.trim()) return;
  pk.name = val.trim();
  pk.slug = slugifyPokemon(pk.name);
  saveState(true);
  renderAll();
}

function bindEditorExtras() {
  const btnDl = document.getElementById('btnDownloadPage');
  if (btnDl) btnDl.addEventListener('click', downloadFullPage);
  document.addEventListener('click', (e) => {
    if (!state.editMode || !e.target.closest) return;
    let key = '', kind = '', id = '';
    const leaderBtn = e.target.closest('#leadersGrid .leader-card');
    const pkBtn = e.target.closest('#pokemonGrid .pkmn-tile');
    if (leaderBtn) {
      const m = /selectLeader\('([^']+)'\)/.exec(leaderBtn.getAttribute('onclick') || '');
      if (m) { kind = 'leader'; id = m[1]; }
    } else if (pkBtn) {
      const m = /selectPokemon\('([^']+)'\)/.exec(pkBtn.getAttribute('onclick') || '');
      if (m) { kind = 'pokemon'; id = m[1]; }
    }
    if (!kind) return;
    key = kind + ':' + id;
    const now = Date.now();
    const isDouble = key === __lastTileClick.key && now - __lastTileClick.time < 450;
    __lastTileClick = isDouble ? { key: '', time: 0 } : { key, time: now };
    if (!isDouble) return;
    // esperar a que termine el redibujado del clic y luego preguntar
    setTimeout(() => (kind === 'leader' ? renameLeaderById(id) : renamePokemonById(id)), 0);
  }, true);
}


/* ===== Descargar toda la página tal como está (Modo Edición) =====
   Genera UN solo archivo .html con el CSS, el JavaScript y todos tus cambios
   actuales incluidos. Los fuentes se cargan desde js/export-sources.js (se genera
   con tools/build-export-sources.js) solo cuando se pulsa el botón. */
function loadExportSources() {
  return new Promise((resolve, reject) => {
    if (window.__EXPORT_SOURCES) return resolve(window.__EXPORT_SOURCES);
    const sc = document.createElement('script');
    sc.src = 'js/export-sources.js';
    sc.onload = () => window.__EXPORT_SOURCES ? resolve(window.__EXPORT_SOURCES) : reject(new Error('vacío'));
    sc.onerror = () => reject(new Error('No se encontró js/export-sources.js'));
    document.head.appendChild(sc);
  });
}

function safeInline(code, tag) {
  // evita que "</script>" o "</style>" dentro del código cierre la etiqueta
  return code.replace(new RegExp('</' + tag, 'gi'), '<\\/' + tag);
}

async function downloadFullPage() {
  try {
    const src = await loadExportSources();
    saveState(false);
    const exportId = 'exp_' + Date.now();
    const data = JSON.stringify(appData).replace(/<\/(script)/gi, '<\\/$1');
    const preamble =
      "<script>\n" +
      "// Estado guardado al momento de descargar: se aplica la primera vez que abres este archivo.\n" +
      "try {\n" +
      "  if (localStorage.getItem('pokemmo_export_seen') !== '" + exportId + "') {\n" +
      "    localStorage.setItem('" + STORAGE_KEY + "', JSON.stringify(" + data + "));\n" +
      "    localStorage.setItem('pokemmo_export_seen', '" + exportId + "');\n" +
      "  }\n" +
      "} catch (_) {}\n" +
      "</script>\n";

    let html = src.html;
    // En el archivo descargado no se incluye el botón (los fuentes viven en la carpeta del proyecto)
    html = html.replace(/\s*<button id="btnDownloadPage"[\s\S]*?<\/button>/, '');
    html = html.replace(/<link rel="stylesheet" href="css\/styles\.css"\s*\/?>/,
      () => '<style>\n' + safeInline(src.css, 'style') + '\n</style>');
    const inlineScripts = preamble + src.scripts
      .map(s => '<script>\n' + safeInline(s.code, 'script') + '\n</script>').join('\n') + '\n';
    html = html.replace(/(\s*<script src="js\/[^"]+"><\/script>)+/g, () => '\n' + inlineScripts);

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'farmeo_de_ligas_pokemmo.html';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    showToast('Página descargada');
  } catch (err) {
    showToast('No se pudo descargar: ' + err.message);
  }
}
