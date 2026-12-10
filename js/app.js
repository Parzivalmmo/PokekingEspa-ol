    let appData = loadAppData();

    let state = {
      region: 'teselia',
      leaderId: appData.guides[0].regions.teselia[0].id,
      selectedPokemonId: appData.guides[0].regions.teselia[0].pokemon[0]?.id || null,
      openVariantIds: new Set(),
      openWidgetKeys: new Set(),
      selectedDropdownOptions: {},
      recommendationsOpen: false,
      leaderNotesOpen: false,
      editMode: false,
      guideModalMode: 'clone',
      activeTeamNumber: 1,
      teamsFilterSlug: null,
      teamsFilterLabel: '',
      teamsOpenForVariantId: null,
      teamsPanelVisible: false,
      showAllRegionTeams: false
    };

    function esc(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function showToast(message) {
      const banner = document.getElementById('toastBanner');
      banner.textContent = message;
      banner.classList.remove('hidden');
      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(() => {
        banner.classList.add('hidden');
      }, 2600);
    }

    function getActiveGuide() {
      return appData.guides.find(g => g.id === appData.activeGuideId) || appData.guides[0];
    }

    function getRegionLeaders(regionId = state.region) {
      const guide = getActiveGuide();
      return guide.regions[regionId] || [];
    }

    function getActiveLeader() {
      const leaders = getRegionLeaders(state.region);
      let leader = leaders.find(l => l.id === state.leaderId);
      if (!leader && leaders.length > 0) {
        leader = leaders[0];
        state.leaderId = leader.id;
      }
      return leader || null;
    }

    function ensureSelectedPokemon() {
      const leader = getActiveLeader();
      if (!leader || !Array.isArray(leader.pokemon) || leader.pokemon.length === 0) {
        state.selectedPokemonId = null;
        return null;
      }
      let pk = leader.pokemon.find(p => p.id === state.selectedPokemonId);
      if (!pk) {
        pk = leader.pokemon[0];
        state.selectedPokemonId = pk.id;
      }
      return pk;
    }

    function saveState(syncCloud = true) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
        updateSyncBadge('local');
      } catch (_) {
        showToast('No se pudo guardar en localStorage');
      }
    }

    function updateSyncBadge(mode, customText = '') {
      const badge = document.getElementById('syncStatusBadge');
      {
        badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#0d1912] text-[#21ff00] border border-[#1f3b29] edit-only';
        badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-[#21ff00]"></span><span>${customText || 'Guardado Local'}</span>`;
      }
    }

    function applyUiTexts() {
      if (typeof autoTagStaticTexts === 'function') autoTagStaticTexts();
      document.body.classList.toggle('edit-on', !!state.editMode);
      const g = getActiveGuide();
      const overrides = (g && g.uiTexts) || {};
      document.querySelectorAll('[data-ui]').forEach(el => {
        const key = el.dataset.ui;
        const hasOverride = Object.prototype.hasOwnProperty.call(overrides, key);
        if (document.activeElement !== el) {
          if (hasOverride) {
            if (el.dataset.uiDefault === undefined) el.dataset.uiDefault = el.textContent.trim();
            el.textContent = overrides[key];
          } else {
            // Sin cambios del usuario: se respeta el texto actual (por si el código lo actualiza)
            el.dataset.uiDefault = el.textContent.trim();
          }
        } else if (el.dataset.uiDefault === undefined) {
          el.dataset.uiDefault = el.textContent.trim();
        }
        if (state.editMode) el.setAttribute('contenteditable', 'true');
        else el.removeAttribute('contenteditable');
        el.classList.toggle('ui-editable', state.editMode);
      });
    }

    function renderAll() {
      renderGuideSelector();
      renderHeaderAndRoute();
      renderTipsAccordion();
      renderRegionTabs();
      renderLeadersGrid();
      renderDetailPanel();
      renderFooterNav();
      applyEditModeVisibility();
      applyUiTexts();
    }

    function selectRegion(regionId) {
      if (!REGIONS.some(r => r.id === regionId)) return;
      state.region = regionId;
      const leaders = getRegionLeaders(regionId);
      state.leaderId = leaders[0]?.id || null;
      state.selectedPokemonId = leaders[0]?.pokemon?.[0]?.id || null;
      state.teamsPanelVisible = false;
      state.teamsOpenForVariantId = null;
      renderAll();
    }

    function renderFooterNav() {
      const leaders = getRegionLeaders(state.region);
      const active = getActiveLeader();
      const prevEl = document.getElementById('prevLeaderLabel');
      const nextEl = document.getElementById('nextLeaderLabel');
      if (!prevEl || !nextEl) return;

      if (!active || leaders.length === 0) {
        prevEl.textContent = '—';
        nextEl.textContent = '—';
        return;
      }

      const idx = leaders.findIndex(l => l.id === active.id);
      const safeIdx = idx >= 0 ? idx : 0;
      const prevLeader = leaders[(safeIdx - 1 + leaders.length) % leaders.length];
      const nextLeader = leaders[(safeIdx + 1) % leaders.length];

      prevEl.textContent = prevLeader?.name || 'Anterior';
      nextEl.textContent = nextLeader?.name || 'Siguiente';
    }

    function applyEditModeVisibility() {
      const btnToggle = document.getElementById('btnToggleEdit');
      const subBar = document.getElementById('editSubBar');
      const pageTitleWrap = document.getElementById('inputPageTitleWrap');
      const routeEditWrap = document.getElementById('routeEditContainer');
      const leaderEditControls = document.getElementById('leaderEditControls');
      const btnAddVariant = document.getElementById('btnAddVariant');
      const btnAddAccordion = document.getElementById('btnAddInteractiveBlock');

      if (btnToggle) {
        btnToggle.textContent = `Modo Edición: ${state.editMode ? 'ON' : 'OFF'}`;
        btnToggle.classList.toggle('bg-[#16a34a]', state.editMode);
        btnToggle.classList.toggle('text-white', state.editMode);
        btnToggle.classList.toggle('border-[#4ade80]', state.editMode);
        btnToggle.classList.toggle('bg-[#141c22]', !state.editMode);
        btnToggle.classList.toggle('text-slate-100', !state.editMode);
        btnToggle.classList.toggle('border-[#2b3b47]', !state.editMode);
      }

      if (subBar) subBar.classList.toggle('hidden', !state.editMode);
      document.body.classList.toggle('edit-on', !!state.editMode);
      if (pageTitleWrap) pageTitleWrap.classList.toggle('hidden', !state.editMode);
      if (routeEditWrap) routeEditWrap.classList.toggle('hidden', !state.editMode);
      if (leaderEditControls) leaderEditControls.classList.toggle('hidden', !state.editMode);
      // La línea "Líder • N equipos • N Pokémon registrados • Ver notas" solo se muestra en Modo Edición
      const leaderHeaderRow = document.getElementById('leaderHeaderRow');
      if (leaderHeaderRow) leaderHeaderRow.classList.toggle('hidden', !state.editMode);
      if (!state.editMode) {
        state.leaderNotesOpen = false;
        const notesBox = document.getElementById('leaderNotesBox');
        if (notesBox) notesBox.classList.add('hidden');
      }
      if (btnAddVariant) btnAddVariant.classList.toggle('hidden', !state.editMode);
      if (btnAddAccordion) btnAddAccordion.classList.toggle('hidden', !state.editMode);
    }

    function renderGuideSelector() {
      const sel = document.getElementById('guideSelector');
      sel.innerHTML = appData.guides.map(g =>
        `<option value="${esc(g.id)}" ${g.id === appData.activeGuideId ? 'selected' : ''}>${esc(g.name)}</option>`
      ).join('');
    }

    function renderHeaderAndRoute() {
      const guide = getActiveGuide();
      const titleEl = document.getElementById('mainPageTitle');
      const titleInput = document.getElementById('inputPageTitle');
      const routeInput = document.getElementById('inputRouteText');
      if (titleEl) titleEl.textContent = guide.pageTitle || 'FARMEO DE LIGAS POKEMMO';
      if (titleInput) titleInput.value = guide.pageTitle || 'FARMEO DE LIGAS POKEMMO';
      if (routeInput) routeInput.value = guide.routeText || '';

      const rawRoute = guide.routeText || '';
      const tokens = rawRoute.split(/\s*(?:->|→)\s*/).map(s => s.trim()).filter(Boolean);
      const routeContainer = document.getElementById('routeStepsRender');

      if (tokens.length === 0) {
        routeContainer.innerHTML = `<span class="neon-text">${esc(rawRoute)}</span>`;
        return;
      }

      routeContainer.innerHTML = tokens.map((token, index) => {
        const hasHouse = /\(casa\)/i.test(token);
        const cleanLabel = token.replace(/\(casa\)/gi, '').trim();
        const houseIcon = hasHouse
          ? `<svg class="inline w-3.5 h-3.5 text-amber-300 -mt-0.5 ml-0.5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3l9-8z"/></svg>`
          : '';
        const arrow = index < tokens.length - 1
          ? `<span class="text-slate-400 font-bold mx-0.5">→</span>`
          : '';
        return `<span class="inline-flex items-center neon-text font-extrabold">${esc(cleanLabel)}${houseIcon}</span>${arrow}`;
      }).join('');
    }

    function renderTipsAccordion() {
      const guide = getActiveGuide();
      const panel = document.getElementById('recommendationsPanel');
      const chevron = document.getElementById('recChevron');
      const list = document.getElementById('recommendationsList');
      const editBox = document.getElementById('recommendationsEditBox');
      const textarea = document.getElementById('inputRecommendationsLines');

      chevron.textContent = state.recommendationsOpen ? '^' : 'V';
      panel.classList.toggle('hidden', !state.recommendationsOpen);
      editBox.classList.toggle('hidden', !state.editMode);

      const items = Array.isArray(guide.recommendations) ? guide.recommendations : DEFAULT_RECOMMENDATIONS;
      textarea.value = items.join('\n');

      list.innerHTML = items.map(line => {
        const urlMatch = line.match(/(https?:\/\/[^\s]+)/i);
        const isNecessaryTeamLine = /EQUIPO NECESARIO/i.test(line);

        if (isNecessaryTeamLine) {
          const parts = line.split(/Hacer Click Aqu[íi]/i);
          const before = parts[0] || 'EQUIPO NECESARIO: 👉 ';
          const after = parts[1] || ' 👉';
          return `
            <li class="flex items-start gap-2 leading-relaxed">
              <span class="neon-text font-black mt-0.5">•</span>
              <span class="font-bold text-white">
                ${esc(before)}
                <button type="button" onclick="openTeamsModal(null, 'Equipo Necesario')"
                  class="underline decoration-[#21ff00] neon-text hover:brightness-125 font-extrabold cursor-pointer">
                  Hacer Click Aquí
                </button>
                ${esc(after)}
              </span>
            </li>
          `;
        }

        if (urlMatch) {
          const url = urlMatch[1];
          const beforeUrl = line.slice(0, urlMatch.index);
          const afterUrl = line.slice(urlMatch.index + url.length);
          return `
            <li class="flex items-start gap-2 leading-relaxed">
              <span class="neon-text font-black mt-0.5">•</span>
              <span class="font-semibold text-slate-100 break-all">
                ${esc(beforeUrl)}
                <a href="${esc(url)}" target="_blank" rel="noopener noreferrer"
                  class="text-sky-400 hover:text-sky-300 underline font-bold">${esc(url)}</a>
                ${esc(afterUrl)}
              </span>
            </li>
          `;
        }

        return `
          <li class="flex items-start gap-2 leading-relaxed">
            <span class="neon-text font-black mt-0.5">•</span>
            <span class="font-semibold text-slate-100 step-text-safe">${esc(line)}</span>
          </li>
        `;
      }).join('');
    }

    function renderRegionTabs() {
      document.querySelectorAll('[data-region]').forEach(btn => {
        const isActive = btn.dataset.region === state.region;
        btn.classList.toggle('active', isActive);
      });
    }

    function renderLeadersGrid() {
      const leaders = getRegionLeaders(state.region);
      const activeLeader = getActiveLeader();
      const grid = document.getElementById('leadersGrid');

      grid.innerHTML = leaders.map(ld => {
        const isSelected = activeLeader && ld.id === activeLeader.id;
        return `
          <button type="button" onclick="selectLeader('${esc(ld.id)}')"
            class="leader-card ${isSelected ? 'active' : ''} rounded-xl text-center cursor-pointer">
            <span class="leader-name">${esc(ld.name)}</span>
            <span class="leader-img-box font-mono text-xs sm:text-sm font-black text-slate-200">
              ${(() => {
                const cands = getLeaderImageCandidates(ld);
                const code = ld.code || ld.name.slice(0, 2).toUpperCase();
                if (!cands.length) return esc(code);
                return `<img src="${esc(cands[0])}" alt="${esc(ld.name)}" data-candidates="${esc(JSON.stringify(cands))}" data-candidate-idx="0" data-code="${esc(code)}" onerror="handleLeaderImgError(this)" class="object-contain select-none pointer-events-none" loading="lazy" />`;
              })()}
            </span>
          </button>
        `;
      }).join('');
    }

    function renderDetailPanel() {
      const leader = getActiveLeader();
      const pk = ensureSelectedPokemon();
      const standaloneEditTeamsWrap = document.getElementById('standaloneEditTeamsWrap');
      const regionTeamsCatalogWrap = document.getElementById('regionTeamsCatalogWrap');

      if (!leader) {
        document.getElementById('detailLeaderName').textContent = 'Sin líder';
        document.getElementById('detailPokemonCount').textContent = '0 Pokémon registrados';
        document.getElementById('pokemonGrid').innerHTML = '';
        document.getElementById('variantsContainer').innerHTML = '';
        if (regionTeamsCatalogWrap) regionTeamsCatalogWrap.innerHTML = '';
        if (standaloneEditTeamsWrap) {
          standaloneEditTeamsWrap.classList.add('hidden');
          standaloneEditTeamsWrap.innerHTML = '';
        }
        return;
      }

      if (!Array.isArray(leader.teams) || leader.teams.length === 0) {
        leader.teams = getRegionTeamFallback(leader);
      }

      const activeTeamObj = leader.teams.find(t => Number(t.number) === Number(state.activeTeamNumber)) || leader.teams[0];
      state.activeTeamNumber = Number(activeTeamObj?.number || 1);
      const activeTeamCountLabel = activeTeamObj ? ` • Mostrando Eq. ${activeTeamObj.number}` : '';

      document.getElementById('detailLeaderName').textContent = `${leader.name} (${leader.teams.length} equipos${activeTeamCountLabel})`;
      const count = Array.isArray(leader.pokemon) ? leader.pokemon.length : 0;
      document.getElementById('detailPokemonCount').textContent = `${count} Pokémon registrados`;

      document.getElementById('leaderNotesBox').classList.toggle('hidden', !state.leaderNotesOpen);
      document.getElementById('leaderNotesText').textContent = leader.notes || 'Sin notas adicionales para este líder.';
      document.getElementById('leaderNotesEditWrap').classList.toggle('hidden', !state.editMode);
      document.getElementById('inputLeaderName').value = leader.name || '';
      document.getElementById('inputLeaderCode').value = leader.code || '';
      document.getElementById('inputLeaderNotes').value = leader.notes || '';

      const pkGrid = document.getElementById('pokemonGrid');
      pkGrid.innerHTML = (leader.pokemon || []).map(item => {
        const isSel = pk && item.id === pk.id;
        return `
          <button type="button" onclick="selectPokemon('${esc(item.id)}')"
            class="pkmn-tile ${isSel ? 'selected' : ''} rounded-xl cursor-pointer">
            <div class="pk-sprite">
              ${renderPokemonSprite(item.name, item.slug, 'w-[72px] h-[72px]')}
            </div>
            <span class="pk-name">
              ${esc(item.name)}
            </span>
          </button>
        `;
      }).join('');

      const selectedBox = document.getElementById('selectedPokemonBox');
      const renameRow = document.getElementById('pokemonRenameRow');
      const variantsContainer = document.getElementById('variantsContainer');
      const interactiveBlocksContainer = document.getElementById('interactiveBlocksContainer');

      if (!pk) {
        selectedBox.classList.add('hidden');
        variantsContainer.innerHTML = '';
        if (interactiveBlocksContainer) interactiveBlocksContainer.innerHTML = '';
      } else {
        selectedBox.classList.remove('hidden');
        const pkVariants = Array.isArray(pk.variants) ? pk.variants : [];
        document.getElementById('selectedPokemonSpriteWrap').innerHTML = renderPokemonSprite(pk.name, pk.slug, 'w-14 h-14');
        document.getElementById('selectedPokemonTitle').textContent = pk.name.toUpperCase();
        document.getElementById('selectedPokemonBadge').textContent = `${leader.name} • ${pkVariants.length} variante(s)`;
        document.getElementById('selectedPokemonSubtitle').textContent = pk.tag
          ? `${pk.tag} — Cerradas por defecto, clic para abrir/cerrar.`
          : (pkVariants.length > 0
              ? 'Cerradas por defecto — haz clic en una variante para desplegarla.'
              : 'Sin variantes registradas — puedes añadir una nueva con "+ Variante".');

        renameRow.classList.toggle('hidden', !state.editMode);
        renameRow.classList.toggle('grid', state.editMode);
        document.getElementById('inputPokemonName').value = pk.name || '';
        document.getElementById('inputPokemonTag').value = pk.tag || '';

        const availableTeams = Array.isArray(leader.teams) && leader.teams.length > 0
          ? leader.teams
          : cloneObj(TESELIA_TEAMS_DATA.anis.teams);

        variantsContainer.innerHTML = pkVariants.length > 0 ? pkVariants.map((v, idx) => {
          const isOpen = state.openVariantIds.has(v.id);
          const steps = Array.isArray(v.steps) ? v.steps : [];
          const teamNum = Number(v.teamNumber || 1);
          const showTeamBelowThisVariant = state.teamsPanelVisible && state.teamsOpenForVariantId === v.id;

          return `
            <div class="space-y-3">
              <div class="bg-[#0b1116] border ${isOpen ? 'border-[#21ff00]/55' : 'border-[#1b2634]'} rounded-xl overflow-hidden transition">
                <div class="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#0e151d]">
                  <button type="button" onclick="toggleVariantAccordion('${esc(v.id)}')"
                    class="flex-1 flex items-center justify-between gap-2 text-left cursor-pointer min-w-0">
                    <div class="flex flex-wrap items-center gap-2 min-w-0">
                      <span class="font-mono text-xs font-extrabold text-[#21ff00] w-4 shrink-0">${isOpen ? '▾' : '▸'}</span>
                      <span class="text-xs sm:text-sm font-extrabold text-white break-words">${esc(v.title || `Variante ${idx + 1}`)}</span>
                      ${v.itemOrRole ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#14221a] text-[#21ff00] border border-[#21ff00]/30">${esc(v.itemOrRole)}</span>` : ''}
                    </div>
                    <span class="text-[11px] font-semibold text-slate-400 shrink-0">${isOpen ? 'Cerrar' : 'Abrir'}</span>
                  </button>

                  ${state.editMode ? `
                    <div class="flex items-center gap-1 shrink-0">
                      <button type="button" onclick="cloneVariant('${esc(v.id)}')"
                        class="px-2 py-1 rounded text-[10px] font-bold bg-sky-950/80 text-sky-300 border border-sky-700/50 hover:bg-sky-900 cursor-pointer">
                        Clonar
                      </button>
                      <button type="button" onclick="deleteVariant('${esc(v.id)}')"
                        class="px-2 py-1 rounded text-[10px] font-bold bg-rose-950/80 text-rose-300 border border-rose-700/50 hover:bg-rose-900 cursor-pointer">
                        Borrar
                      </button>
                    </div>
                  ` : ''}
                </div>

                ${isOpen ? `
                  <div class="px-4 py-3 border-t border-[#18222e] space-y-2.5 bg-[#070b09]">
                    ${state.editMode ? `
                      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <label class="block text-[10px] text-slate-400 mb-0.5">Nombre / encabezado de variante</label>
                          <input type="text" value="${esc(v.title || '')}"
                            oninput="updateVariantMeta('${esc(v.id)}', 'title', this.value)"
                            class="dark-input w-full px-2.5 py-1 text-xs font-bold" />
                        </div>
                        <div>
                          <label class="block text-[10px] text-slate-400 mb-0.5">Rol / Objeto / Condición</label>
                          <input type="text" value="${esc(v.itemOrRole || '')}"
                            oninput="updateVariantMeta('${esc(v.id)}', 'itemOrRole', this.value)"
                            class="dark-input w-full px-2.5 py-1 text-xs" />
                        </div>
                        <div>
                          <label class="block text-[10px] text-slate-400 mb-0.5">Equipo asignado ("Ver equipo N")</label>
                          <select onchange="updateVariantTeam('${esc(v.id)}', this.value)"
                            class="dark-input w-full px-2.5 py-1 text-xs font-bold text-[#21ff00] cursor-pointer">
                            ${availableTeams.map(tm => `
                              <option value="${tm.number}" ${Number(tm.number) === teamNum ? 'selected' : ''}>
                                Equipo ${tm.number}
                              </option>
                            `).join('')}
                          </select>
                        </div>
                      </div>
                      <div>
                        <label class="block text-[10px] text-slate-400 mb-0.5">Texto o pasos de la variante (párrafos largos y saltos de línea conservados sin romper numeración)</label>
                        <textarea rows="5" oninput="updateVariantSteps('${esc(v.id)}', this.value)"
                          class="dark-input w-full p-2.5 text-xs font-mono step-text-safe">${esc(steps.join('\n\n'))}</textarea>
                      </div>
                    ` : `
                      <div class="space-y-2 text-xs sm:text-sm text-slate-200">
                        ${steps.length > 0
                          ? steps.map((st, sIdx) => `
                              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0d141c] border border-[#1b2836] rounded-xl px-3.5 py-2.5">
                                <div class="flex items-start gap-2.5 flex-1 min-w-0">
                                  <span class="font-mono text-xs font-bold text-[#21ff00] shrink-0 pt-0.5">${sIdx + 1}.</span>
                                  <div class="step-text-safe font-semibold text-rose-300/95">${esc(st)}</div>
                                </div>
                                <button type="button" onclick="openSpecificTeamModal(${teamNum}, '${esc(pk.slug)}', '${esc(pk.name)}', '${esc(v.id)}')"
                                  class="self-end sm:self-center shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0b1912] hover:bg-[#122b1e] border border-[#22c55e]/60 text-white text-xs font-extrabold shadow transition cursor-pointer">
                                  <svg class="w-4 h-4 text-[#21ff00]" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
                                  </svg>
                                  <span>Ver equipo</span>
                                  <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#21ff00] text-slate-950 font-mono text-[11px] font-black">
                                    ${esc(teamNum)}
                                  </span>
                                </button>
                              </div>
                            `).join('')
                          : `<div class="flex items-center justify-between gap-3 bg-[#0d141c] border border-[#1b2836] rounded-xl px-3.5 py-2.5">
                              <span class="text-slate-400 text-xs">Sin notas registradas en esta variante.</span>
                              <button type="button" onclick="openSpecificTeamModal(${teamNum}, '${esc(pk.slug)}', '${esc(pk.name)}', '${esc(v.id)}')"
                                class="shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0b1912] hover:bg-[#122b1e] border border-[#22c55e]/60 text-white text-xs font-extrabold transition cursor-pointer">
                                <span>Ver equipo</span>
                                <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#21ff00] text-slate-950 font-mono text-[11px] font-black">
                                  ${esc(teamNum)}
                                </span>
                              </button>
                            </div>`
                        }
                      </div>
                    `}
                  </div>
                ` : ''}
              </div>

              ${showTeamBelowThisVariant ? buildEmbeddedTeamSectionHtml(leader, Number(state.activeTeamNumber || teamNum)) : ''}
            </div>
          `;
        }).join('') : `
          <div class="bg-[#0b1116] border border-dashed border-[#243444] rounded-xl p-4 text-center space-y-2">
            <p class="text-xs sm:text-sm text-slate-400">No hay variantes en este Pokémon.</p>
            ${state.editMode ? `
              <button type="button" onclick="document.getElementById('btnAddVariant')?.click()"
                class="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#16a34a] hover:bg-[#15803d] text-white cursor-pointer">
                + Añadir primera variante
              </button>
            ` : ''}
          </div>
        `;

        if (interactiveBlocksContainer) {
          interactiveBlocksContainer.innerHTML = renderPokemonInteractiveWidgets(pk);
        }
      }

      if (regionTeamsCatalogWrap) {
        if (state.editMode) {
          regionTeamsCatalogWrap.classList.remove('hidden');
          regionTeamsCatalogWrap.innerHTML = buildRegionTeamsCatalogHtml(leader);
        } else {
          regionTeamsCatalogWrap.classList.add('hidden');
          regionTeamsCatalogWrap.innerHTML = '';
        }
      }

      const hasVariantEmbeddedTeam = state.teamsPanelVisible && Boolean(state.teamsOpenForVariantId);
      if (standaloneEditTeamsWrap) {
        if (!hasVariantEmbeddedTeam && (state.teamsPanelVisible || state.editMode)) {
          standaloneEditTeamsWrap.classList.remove('hidden');
          standaloneEditTeamsWrap.innerHTML = buildEmbeddedTeamSectionHtml(leader, Number(state.activeTeamNumber || 1));
        } else {
          standaloneEditTeamsWrap.classList.add('hidden');
          standaloneEditTeamsWrap.innerHTML = '';
        }
      }
    }

    function buildEmbeddedTeamSectionHtml(leader, teamNum) {
      const teams = Array.isArray(leader?.teams) && leader.teams.length > 0 ? leader.teams : [];
      const team = teams.find(t => Number(t.number) === Number(teamNum)) || teams[0];
      if (!team) return '';
      const activeNum = Number(team.number);
      const stages = getRouteStagesList();

      return `
        <div class="embedded-team-panel rounded-2xl p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#182634] pb-2.5">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs sm:text-sm font-black uppercase tracking-wide text-[#21ff00]">
                Equipo ${esc(activeNum)} — ${esc(leader.name)}
              </span>
              ${state.teamsFilterLabel ? `
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-950 text-sky-300 border border-sky-700/60">
                  <span>Filtro: ${esc(state.teamsFilterLabel)}</span>
                  <button type="button" onclick="clearTeamsPokemonFilter()" class="hover:text-white cursor-pointer">✕</button>
                </span>
              ` : ''}
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              ${teams.map(t => `
                <button type="button" onclick="switchEmbeddedTeamNumber(${Number(t.number)})"
                  class="px-2.5 py-1 rounded-lg text-xs font-extrabold border transition cursor-pointer ${Number(t.number) === activeNum
                    ? 'bg-[#21ff00] text-slate-950 border-[#21ff00]'
                    : 'bg-[#0e161f] text-slate-300 border-[#223242] hover:border-slate-500'}">
                  Eq. ${esc(t.number)}
                </button>
              `).join('')}
              ${state.editMode ? `
                <span class="text-[11px] font-bold text-slate-500 px-1">${teams.length}/${getMaxTeamsForLeader(leader)}</span>
                ${teams.length < getMaxTeamsForLeader(leader) ? `
                <button type="button" onclick="addTeamToActiveLeader(false)"
                  class="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-950 text-emerald-300 border border-emerald-700/50 hover:bg-emerald-900 cursor-pointer">
                  + Equipo
                </button>` : ''}
                <button type="button" onclick="deleteSpecificTeamNumber(${activeNum})"
                  class="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-800/50 cursor-pointer">
                  Eliminar Eq. ${esc(activeNum)}
                </button>
              ` : ''}
              <button type="button" onclick="hideEmbeddedTeamPanel()"
                class="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-800/50 cursor-pointer">
                Cerrar
              </button>
            </div>
          </div>

          ${state.editMode ? `
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#080d12] border border-[#16222e] rounded-xl p-2.5">
              <div class="flex flex-wrap items-center gap-2">
                <label for="inlineRouteStageSelect" class="text-slate-400 font-semibold">Asignar a ruta:</label>
                <select id="inlineRouteStageSelect" class="dark-input px-2.5 py-1 text-xs font-bold cursor-pointer">
                  ${getRouteStagesForCurrentRegion(stages).map(st => `<option value="${esc(st)}">${esc(st)}</option>`).join('')}
                </select>
                <button type="button" onclick="assignTeamToSelectedRoute()"
                  class="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#16a34a] hover:bg-[#15803d] text-white cursor-pointer">
                  Asignar Equipo
                </button>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
                <button type="button" onclick="openPresetTeamPicker()"
                  class="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-950 text-amber-300 border border-amber-700/50 hover:bg-amber-900 cursor-pointer">
                  + Desde Catálogo
                </button>
              </div>
            </div>
          ` : ''}

          ${state.editMode ? `
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <label class="block text-[10px] text-slate-400 mb-0.5">Número de Equipo</label>
                <input type="number" min="1" value="${esc(activeNum)}"
                  onchange="renameActiveTeamNumber(this.value)"
                  class="dark-input w-full px-2.5 py-1 text-xs font-bold" />
              </div>
              <div class="sm:col-span-3">
                <label class="block text-[10px] text-slate-400 mb-0.5">Advertencias del equipo (separadas por coma)</label>
                <input type="text" value="${esc((team.warnings || []).filter(Boolean).join(', '))}"
                  oninput="updateActiveTeamWarnings(this.value)"
                  placeholder="Ej: No cae de un golpe, Cuidado con el bloqueo"
                  class="dark-input w-full px-2.5 py-1 text-xs" />
              </div>
            </div>
          ` : (Array.isArray(team.warnings) && team.warnings.filter(Boolean).length > 0 ? `
            <div class="flex flex-wrap items-center gap-1.5">
              ${team.warnings.filter(Boolean).map(w => `
                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-950/70 text-amber-300 border border-amber-700/50">
                  ⚠ ${esc(w)}
                </span>
              `).join('')}
            </div>
          ` : '')}

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            ${(team.members || []).map((m, mIdx) => {
              const memberSlug = slugifyPokemon(m.name, m.slug);
              const isMatch = state.teamsFilterSlug && memberSlug === state.teamsFilterSlug;
              const itemName = typeof m.item === 'object' ? (m.item?.name || '') : (m.item || '');
              const types = Array.isArray(m.types) ? m.types : [];
              const moves = Array.isArray(m.moves) ? m.moves : [];

              return `
                <div class="team-pkmn-card ${isMatch ? 'highlighted-match' : ''} rounded-xl p-3 space-y-2 flex flex-col justify-between">
                  <div class="space-y-2">
                    <div class="flex items-start justify-between gap-2">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <div class="w-16 h-16 rounded-xl bg-[#091017] border border-[#1c2b3a] flex items-center justify-center shrink-0">
                          ${renderPokemonSprite(m.name, m.slug, 'w-14 h-14')}
                        </div>
                        <div class="min-w-0">
                          <div class="text-xs sm:text-sm font-extrabold text-white truncate">${esc(m.name)}</div>
                          <div class="flex flex-wrap gap-1 mt-0.5">
                            ${types.map(t => `<span class="px-1.5 py-0.2 rounded text-[10px] font-bold ${TYPE_STYLES[t] || 'bg-slate-700 text-white'}">${esc(t)}</span>`).join('')}
                          </div>
                        </div>
                      </div>
                      ${state.editMode ? `
                        <button type="button" onclick="removeTeamMember(${mIdx})"
                          class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-800/50 hover:bg-rose-900 cursor-pointer">
                          ✕
                        </button>
                      ` : ''}
                    </div>

                    ${state.editMode ? `
                      <div class="space-y-1.5 text-[11px]">
                        <input type="text" value="${esc(m.name)}" oninput="updateTeamMemberField(${mIdx}, 'name', this.value)" placeholder="Nombre" class="dark-input w-full px-2 py-1 text-xs font-bold" />
                        <input type="text" value="${esc(itemName)}" oninput="updateTeamMemberField(${mIdx}, 'item', this.value)" placeholder="Objeto" class="dark-input w-full px-2 py-1 text-xs" />
                        <input type="text" value="${esc(m.ability || '')}" oninput="updateTeamMemberField(${mIdx}, 'ability', this.value)" placeholder="Habilidad" class="dark-input w-full px-2 py-1 text-xs" />
                        <input type="text" value="${esc(types.join(', '))}" oninput="updateTeamMemberField(${mIdx}, 'types', this.value)" placeholder="Tipos (coma)" class="dark-input w-full px-2 py-1 text-xs" />
                        <input type="text" value="${esc(moves.join(', '))}" oninput="updateTeamMemberField(${mIdx}, 'moves', this.value)" placeholder="4 Movimientos (coma)" class="dark-input w-full px-2 py-1 text-xs" />
                      </div>
                    ` : `
                      <div class="text-[11px] text-slate-300 space-y-0.5">
                        ${itemName ? `<div><span class="text-slate-400">Objeto:</span> <strong class="text-amber-300">${esc(itemName)}</strong></div>` : ''}
                        ${m.ability ? `<div><span class="text-slate-400">Habilidad:</span> <strong class="text-slate-100">${esc(m.ability)}</strong></div>` : ''}
                        ${m.nature ? `<div><span class="text-slate-400">Naturaleza:</span> <strong class="text-sky-300">${esc(m.nature)}</strong></div>` : ''}
                        ${m.note ? `<div class="text-[11px] text-rose-300/90 italic pt-0.5">${esc(m.note)}</div>` : ''}
                      </div>

                      <div class="grid grid-cols-2 gap-1 pt-1">
                        ${moves.map(mv => `
                          <span class="move-chip px-2 py-1 rounded-md text-[10px] font-bold truncate" title="${esc(mv)}">
                            ${esc(mv)}
                          </span>
                        `).join('')}
                      </div>
                    `}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    function buildRegionTeamsCatalogHtml(leader) {
      const teams = Array.isArray(leader?.teams) ? leader.teams : [];
      if (teams.length === 0) return '';

      return `
        <div class="bg-[#070b0e] border border-[#18232d] rounded-xl p-3 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Equipos registrados de ${esc(leader.name)} (${teams.length})
            </span>
            <div class="flex flex-wrap items-center gap-1.5">
              ${teams.map(t => `
                <button type="button" onclick="openSpecificTeamModal(${Number(t.number)}, null, '', null)"
                  class="px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${Number(t.number) === Number(state.activeTeamNumber) && state.teamsPanelVisible
                    ? 'bg-[#21ff00] text-slate-950 border-[#21ff00]'
                    : 'bg-[#0e151c] text-slate-200 border-[#22313f] hover:border-[#21ff00]/60'}">
                  Equipo ${esc(t.number)}
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }

    function selectLeader(leaderId) {
      const leaders = getRegionLeaders(state.region);
      const found = leaders.find(l => l.id === leaderId);
      if (!found) return;
      state.leaderId = found.id;
      state.selectedPokemonId = found.pokemon?.[0]?.id || null;
      state.teamsPanelVisible = false;
      state.teamsOpenForVariantId = null;
      renderAll();
    }

    function selectLeaderAndTeam(leaderId, teamNumber = 1) {
      selectLeader(leaderId);
      openSpecificTeamModal(teamNumber, null, '', null);
    }

    function selectPokemon(pokemonId) {
      state.selectedPokemonId = pokemonId;
      state.teamsOpenForVariantId = null;
      renderDetailPanel();
    }

    function renderPokemonInteractiveWidgets(pk) {
      const widgets = Array.isArray(pk?.widgets) ? pk.widgets : [];
      if (widgets.length === 0) return '';

      return widgets.map((w) => {
        const typeLabelMap = {
          accordion: 'ACCORDION',
          collapsible: 'COLLAPSIBLE',
          dropdown: 'DROPDOWN'
        };
        const badgeColorMap = {
          accordion: 'bg-[#21ff00]/15 text-[#21ff00] border-[#21ff00]/35',
          collapsible: 'bg-sky-500/15 text-sky-300 border-sky-400/35',
          dropdown: 'bg-amber-500/15 text-amber-300 border-amber-400/35'
        };

        const headerControls = state.editMode ? `
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="addInteractiveWidgetItem('${esc(w.id)}')"
              class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950/90 text-emerald-300 border border-emerald-700/50 hover:bg-emerald-900 cursor-pointer">
              + Opción
            </button>
            <button type="button" onclick="deleteInteractiveWidget('${esc(w.id)}')"
              class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950/90 text-rose-300 border border-rose-700/50 hover:bg-rose-900 cursor-pointer">
              Eliminar
            </button>
          </div>
        ` : '';

        const titleBlock = state.editMode ? `
          <input type="text" value="${esc(w.title || '')}"
            oninput="updateInteractiveWidgetTitle('${esc(w.id)}', this.value)"
            placeholder="Título del bloque"
            class="dark-input px-2.5 py-1 text-xs font-extrabold flex-1 min-w-[160px]" />
        ` : `<span class="text-xs sm:text-sm font-extrabold text-white">${esc(w.title || typeLabelMap[w.type] || 'Bloque')}</span>`;

        let bodyHtml = '';

        if (w.type === 'accordion') {
          const items = Array.isArray(w.items) ? w.items : [];
          bodyHtml = renderNestedAccordionTree(w.id, items, 0);
        } else if (w.type === 'collapsible') {
          const isOpen = state.openWidgetKeys.has(w.id);
          if (state.editMode) {
            bodyHtml = `
              <textarea rows="3"
                oninput="updateCollapsibleWidgetContent('${esc(w.id)}', this.value)"
                placeholder="Contenido que se expande y contrae..."
                class="dark-input w-full p-2.5 text-xs step-text-safe">${esc(w.content || '')}</textarea>
            `;
          } else {
            bodyHtml = `
              <div class="rounded-lg border border-[#1a2634] overflow-hidden bg-[#090f15]">
                <button type="button" onclick="toggleCollapsibleWidget('${esc(w.id)}')"
                  class="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left hover:bg-[#101923] transition cursor-pointer">
                  <span class="text-xs font-bold text-sky-300">${isOpen ? 'Contraer contenido' : 'Expandir contenido'}</span>
                  <span class="font-mono text-xs font-extrabold text-sky-300">${isOpen ? '−' : '+'}</span>
                </button>
                ${isOpen ? `
                  <div class="px-3.5 py-2.5 bg-[#070b0f] border-t border-[#16212d] text-xs sm:text-sm text-slate-200 step-text-safe">
                    ${esc(w.content || '')}
                  </div>
                ` : ''}
              </div>
            `;
          }
        } else if (w.type === 'dropdown') {
          const items = Array.isArray(w.items) ? w.items : [];
          const activeItemId = state.selectedDropdownOptions[w.id] && items.some(i => i.id === state.selectedDropdownOptions[w.id])
            ? state.selectedDropdownOptions[w.id]
            : (items[0]?.id || '');
          const currentItem = items.find(i => i.id === activeItemId) || items[0];

          if (state.editMode) {
            bodyHtml = `
              <div class="space-y-2">
                ${items.map((it, idx) => `
                  <div class="p-2.5 rounded-lg bg-[#080d12] border border-[#1a2634] space-y-1.5">
                    <div class="flex items-center gap-2">
                      <input type="text" value="${esc(it.label || '')}"
                        oninput="updateInteractiveWidgetItem('${esc(w.id)}', '${esc(it.id)}', 'label', this.value)"
                        placeholder="Opción del menú ${idx + 1}"
                        class="dark-input flex-1 px-2.5 py-1 text-xs font-bold" />
                      ${items.length > 1 ? `
                        <button type="button" onclick="deleteInteractiveWidgetItem('${esc(w.id)}', '${esc(it.id)}')"
                          class="px-2 py-1 rounded text-[10px] font-bold bg-rose-950/80 text-rose-300 border border-rose-800/50 cursor-pointer">
                          ✕
                        </button>
                      ` : ''}
                    </div>
                    <textarea rows="2"
                      oninput="updateInteractiveWidgetItem('${esc(w.id)}', '${esc(it.id)}', 'content', this.value)"
                      placeholder="Detalle mostrado al elegir esta opción..."
                      class="dark-input w-full p-2 text-xs step-text-safe">${esc(it.content || '')}</textarea>
                  </div>
                `).join('')}
              </div>
            `;
          } else {
            bodyHtml = `
              <div class="space-y-2">
                <select onchange="selectDropdownWidgetOption('${esc(w.id)}', this.value)"
                  class="dark-input w-full px-3 py-2 text-xs sm:text-sm font-bold text-amber-300 cursor-pointer">
                  ${items.map((it, idx) => `
                    <option value="${esc(it.id)}" ${it.id === activeItemId ? 'selected' : ''}>
                      ${esc(it.label || `Opción ${idx + 1}`)}
                    </option>
                  `).join('')}
                </select>
                ${currentItem?.content ? `
                  <div class="px-3.5 py-2.5 rounded-lg bg-[#070b0f] border border-[#1a2634] text-xs sm:text-sm text-slate-200 step-text-safe">
                    ${esc(currentItem.content)}
                  </div>
                ` : ''}
              </div>
            `;
          }
        }

        return `
          <div class="bg-[#0b1116] border border-[#1b2836] rounded-xl p-3 space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                ${state.editMode ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-black border ${badgeColorMap[w.type] || 'bg-slate-800 text-slate-200 border-slate-600'}">
                  ${typeLabelMap[w.type] || 'BLOQUE'}
                </span>` : ''}
                ${titleBlock}
              </div>
              ${headerControls}
            </div>
            ${bodyHtml}
          </div>
        `;
      }).join('');
    }

    function addInteractiveBlock(type) {
      const pk = ensureSelectedPokemon();
      if (!pk) return;
      pk.widgets = Array.isArray(pk.widgets) ? pk.widgets : [];

      const id = uid('ui');
      let widget;
      if (type === 'accordion') {
        const firstOptId = uid('opt');
        const subOptId = uid('opt');
        widget = {
          id,
          type: 'accordion',
          title: 'Accordion Anidado — Estrategia / Niveles',
          items: [
            {
              id: firstOptId,
              label: 'Nivel 1: Apertura principal',
              content: 'Contenido principal del nivel 1. Puedes expandir su subnivel o añadir más ramas.',
              children: [
                {
                  id: subOptId,
                  label: 'Nivel 2: Detalle de cobertura',
                  content: 'Subsección anidada independiente con su propio contenido y posibles hijos.',
                  children: []
                }
              ]
            },
            {
              id: uid('opt'),
              label: 'Nivel 1: Si el rival cambia',
              content: 'Plan alternativo independiente cuando el líder cambia de Pokémon.',
              children: []
            }
          ]
        };
        state.openWidgetKeys.add(`${id}:${firstOptId}`);
        state.openWidgetKeys.add(`${id}:${subOptId}`);
      } else if (type === 'collapsible') {
        widget = {
          id,
          type: 'collapsible',
          title: 'Collapsible — Notas Rápidas',
          content: 'Contenido desplegable para notas rápidas o recordatorios.'
        };
        state.openWidgetKeys.add(id);
      } else {
        const opt1 = uid('opt');
        const opt2 = uid('opt');
        widget = {
          id,
          type: 'dropdown',
          title: 'Dropdown — Opciones de Combate',
          items: [
            { id: opt1, label: 'Opción A', content: 'Detalle de la Opción A.' },
            { id: opt2, label: 'Opción B', content: 'Detalle de la Opción B.' }
          ]
        };
        state.selectedDropdownOptions[id] = opt1;
      }

      pk.widgets.push(widget);
      saveState(true);
      renderDetailPanel();
      showToast('Bloque interactivo añadido');
    }

    function deleteInteractiveWidget(widgetId) {
      const pk = ensureSelectedPokemon();
      if (!pk || !Array.isArray(pk.widgets)) return;
      pk.widgets = pk.widgets.filter(w => w.id !== widgetId);
      saveState(true);
      renderDetailPanel();
      showToast('Bloque eliminado');
    }

    function updateInteractiveWidgetTitle(widgetId, title) {
      const pk = ensureSelectedPokemon();
      const w = pk?.widgets?.find(item => item.id === widgetId);
      if (!w) return;
      w.title = title;
      saveState(true);
    }

    function updateCollapsibleWidgetContent(widgetId, content) {
      const pk = ensureSelectedPokemon();
      const w = pk?.widgets?.find(item => item.id === widgetId);
      if (!w) return;
      w.content = content;
      saveState(true);
    }

    function findAccordionNodeById(items, nodeId) {
      if (!Array.isArray(items)) return null;
      for (const node of items) {
        if (node.id === nodeId) return node;
        if (Array.isArray(node.children) && node.children.length > 0) {
          const found = findAccordionNodeById(node.children, nodeId);
          if (found) return found;
        }
      }
      return null;
    }

    function removeAccordionNodeById(items, nodeId) {
      if (!Array.isArray(items)) return false;
      const idx = items.findIndex(n => n.id === nodeId);
      if (idx >= 0) {
        items.splice(idx, 1);
        return true;
      }
      for (const node of items) {
        if (Array.isArray(node.children) && removeAccordionNodeById(node.children, nodeId)) {
          return true;
        }
      }
      return false;
    }

    function countAccordionNodes(items) {
      if (!Array.isArray(items)) return 0;
      let total = 0;
      for (const node of items) {
        total += 1;
        total += countAccordionNodes(node.children || []);
      }
      return total;
    }

    function renderNestedAccordionTree(widgetId, items, depth = 0) {
      if (!Array.isArray(items) || items.length === 0) {
        return `<div class="text-xs text-slate-400 italic py-2 px-3">Sin secciones en este nivel.</div>`;
      }

      const depthPalette = [
        'border-[#223446] bg-[#090f16]',
        'border-sky-800/60 bg-[#081018]',
        'border-emerald-800/60 bg-[#081310]',
        'border-amber-800/60 bg-[#120f08]'
      ];
      const depthBadgePalette = [
        'bg-[#21ff00]/15 text-[#21ff00] border-[#21ff00]/30',
        'bg-sky-500/15 text-sky-300 border-sky-400/30',
        'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
        'bg-amber-500/15 text-amber-300 border-amber-400/30'
      ];
      const cardStyle = depthPalette[depth % depthPalette.length];
      const badgeStyle = depthBadgePalette[depth % depthBadgePalette.length];

      const wrapperClass = depth === 0
        ? 'space-y-2 rounded-xl border border-[#1a2634] p-2.5 bg-[#070b0f]'
        : 'nested-branch mt-2 space-y-2';

      return `
        <div class="${wrapperClass}">
          ${items.map((it, idx) => {
            const key = `${widgetId}:${it.id}`;
            const isOpen = state.openWidgetKeys.has(key);
            const children = Array.isArray(it.children) ? it.children : [];
            const hasChildren = children.length > 0;
            const rowWrapperClass = depth > 0 ? 'nested-node-row' : '';

            if (state.editMode) {
              return `
                <div class="${rowWrapperClass}">
                  <div class="p-2.5 rounded-xl border ${cardStyle} space-y-2">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-black border ${badgeStyle}">
                        NIVEL ${depth + 1}
                      </span>
                      <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" onclick="addNestedAccordionChild('${esc(widgetId)}', '${esc(it.id)}')"
                          class="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-950/90 text-sky-300 border border-sky-700/50 hover:bg-sky-900 cursor-pointer">
                          + Subnivel
                        </button>
                        <button type="button" onclick="addInteractiveWidgetItem('${esc(widgetId)}', '${esc(it.id)}')"
                          class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950/90 text-emerald-300 border border-emerald-700/50 hover:bg-emerald-900 cursor-pointer">
                          + Hermano
                        </button>
                        ${countAccordionNodes(items) > 1 || depth > 0 ? `
                          <button type="button" onclick="deleteInteractiveWidgetItem('${esc(widgetId)}', '${esc(it.id)}')"
                            class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950/80 text-rose-300 border border-rose-800/50 hover:bg-rose-900 cursor-pointer">
                            ✕
                          </button>
                        ` : ''}
                      </div>
                    </div>

                    <input type="text" value="${esc(it.label || '')}"
                      oninput="updateInteractiveWidgetItem('${esc(widgetId)}', '${esc(it.id)}', 'label', this.value)"
                      placeholder="Título de sección (Nivel ${depth + 1}, #${idx + 1})"
                      class="dark-input w-full px-2.5 py-1 text-xs font-bold" />

                    <textarea rows="2"
                      oninput="updateInteractiveWidgetItem('${esc(widgetId)}', '${esc(it.id)}', 'content', this.value)"
                      placeholder="Contenido o nota de esta sección..."
                      class="dark-input w-full p-2 text-xs step-text-safe">${esc(it.content || '')}</textarea>

                    <div class="rounded-lg border border-[#1a2634] bg-[#070b0f] p-2 space-y-2">
                      <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span class="text-slate-400 font-semibold">Equipos:</span>
                        <select id="accTeamSel_${esc(widgetId)}_${esc(it.id)}"
                          onchange="addTeamToAccordionNode('${esc(widgetId)}', '${esc(it.id)}')"
                          class="dark-input px-2 py-0.5 text-[11px] font-bold cursor-pointer">
                          <option value="">+ Añadir equipo…</option>
                          ${(getActiveLeader()?.teams || []).map(t => `<option value="${Number(t.number)}">Equipo ${esc(t.number)}</option>`).join('')}
                        </select>
                      </div>
                      ${buildAccordionTeamsHtml(widgetId, it.id, Array.isArray(it.teamNumbers) ? it.teamNumbers : [], true)}
                    </div>

                    ${hasChildren ? renderNestedAccordionTree(widgetId, children, depth + 1) : ''}
                  </div>
                </div>
              `;
            }

            return `
              <div class="${rowWrapperClass}">
                <div class="rounded-xl border ${cardStyle} overflow-hidden transition">
                  <button type="button" onclick="toggleAccordionWidgetItem('${esc(widgetId)}', '${esc(it.id)}')"
                    class="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-white/[0.03] transition cursor-pointer">
                    <div class="flex items-center gap-2 min-w-0">
                      <span class="font-mono text-xs font-extrabold text-[#21ff00] shrink-0">${isOpen ? '▾' : '▸'}</span>
                      <span class="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold border ${badgeStyle} shrink-0">
                        N${depth + 1}
                      </span>
                      <span class="text-xs sm:text-sm font-bold text-slate-100 break-words">
                        ${esc(it.label || `Sección ${idx + 1}`)}
                      </span>
                      ${hasChildren ? `
                        <span class="text-[10px] font-semibold text-slate-400 shrink-0">
                          (${children.length} ${children.length === 1 ? 'subsección' : 'subsecciones'})
                        </span>
                      ` : ''}
                    </div>
                    <span class="text-[11px] font-semibold text-slate-400 shrink-0">${isOpen ? 'Cerrar' : 'Abrir'}</span>
                  </button>

                  ${isOpen ? `
                    <div class="px-3.5 py-2.5 bg-[#070b0f] border-t border-[#16212d] space-y-2">
                      ${it.content ? `
                        <div class="text-xs sm:text-sm text-slate-200 step-text-safe">
                          ${esc(it.content)}
                        </div>
                      ` : ''}
                      ${Array.isArray(it.teamNumbers) && it.teamNumbers.length > 0 ? buildAccordionTeamsHtml(widgetId, it.id, it.teamNumbers, false) : ''}
                      ${hasChildren ? renderNestedAccordionTree(widgetId, children, depth + 1) : ''}
                    </div>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    function buildAccordionTeamsHtml(widgetId, nodeId, teamNumbers, canRemove) {
      const leader = getActiveLeader();
      const teams = Array.isArray(leader?.teams) ? leader.teams : [];
      return teamNumbers.map(n => {
        const team = teams.find(t => Number(t.number) === Number(n));
        const removeBtn = canRemove ? `
          <button type="button" onclick="removeTeamFromAccordionNode('${esc(widgetId)}', '${esc(nodeId)}', ${Number(n)})"
            class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950/80 text-rose-300 border border-rose-800/50 hover:bg-rose-900 cursor-pointer">
            Quitar equipo
          </button>` : '';
        if (!team) {
          return `
            <div class="flex items-center justify-between gap-2 rounded-lg border border-[#1a2634] bg-[#080d12] px-2.5 py-1.5 text-[11px] text-slate-400">
              <span>Equipo ${esc(n)} ya no existe en este líder.</span>
              ${removeBtn}
            </div>`;
        }
        return `
          <div class="rounded-xl border border-[#1b2a38] bg-[#080d12] p-2.5 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-[11px] font-black uppercase tracking-wide text-[#21ff00]">Equipo ${esc(team.number)} — ${esc(leader?.name || '')}</span>
              ${removeBtn}
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              ${(team.members || []).map(m => {
                const itemName = typeof m.item === 'object' ? (m.item?.name || '') : (m.item || '');
                const types = Array.isArray(m.types) ? m.types : [];
                const moves = Array.isArray(m.moves) ? m.moves : [];
                return `
                  <div class="team-pkmn-card rounded-lg p-2 space-y-1.5">
                    <div class="flex items-center gap-2 min-w-0">
                      <div class="w-16 h-16 rounded-lg bg-[#091017] border border-[#1c2b3a] flex items-center justify-center shrink-0">
                        ${renderPokemonSprite(m.name, m.slug, 'w-14 h-14')}
                      </div>
                      <div class="min-w-0">
                        <div class="text-xs font-extrabold text-white truncate">${esc(m.name)}</div>
                        <div class="flex flex-wrap gap-1">
                          ${types.map(t => `<span class="px-1.5 rounded text-[10px] font-bold ${TYPE_STYLES[t] || 'bg-slate-700 text-white'}">${esc(t)}</span>`).join('')}
                        </div>
                      </div>
                    </div>
                    <div class="text-[11px] text-slate-300 space-y-0.5">
                      ${itemName ? `<div><span class="text-slate-400">Objeto:</span> <strong class="text-amber-300">${esc(itemName)}</strong></div>` : ''}
                      ${m.ability ? `<div><span class="text-slate-400">Habilidad:</span> <strong class="text-slate-100">${esc(m.ability)}</strong></div>` : ''}
                    </div>
                    <div class="grid grid-cols-2 gap-1">
                      ${moves.map(mv => `<span class="move-chip px-1.5 py-0.5 rounded text-[10px] font-bold truncate" title="${esc(mv)}">${esc(mv)}</span>`).join('')}
                    </div>
                  </div>`;
              }).join('')}
            </div>
          </div>`;
      }).join('');
    }

    function addTeamToAccordionNode(widgetId, nodeId) {
      const sel = document.getElementById(`accTeamSel_${widgetId}_${nodeId}`);
      const num = Number(sel?.value);
      if (!num) return;
      const pk = ensureSelectedPokemon();
      const w = pk?.widgets?.find(item => item.id === widgetId);
      if (!w) return;
      const node = findAccordionNodeById(w.items, nodeId);
      if (!node) return;
      node.teamNumbers = Array.isArray(node.teamNumbers) ? node.teamNumbers : [];
      if (node.teamNumbers.includes(num)) {
        showToast(`El equipo ${num} ya está en esta sección`);
        return;
      }
      node.teamNumbers.push(num);
      state.openWidgetKeys.add(`${widgetId}:${nodeId}`);
      saveState(true);
      renderDetailPanel();
      showToast(`Equipo ${num} añadido a la sección`);
    }

    function removeTeamFromAccordionNode(widgetId, nodeId, teamNum) {
      const pk = ensureSelectedPokemon();
      const w = pk?.widgets?.find(item => item.id === widgetId);
      if (!w) return;
      const node = findAccordionNodeById(w.items, nodeId);
      if (!node || !Array.isArray(node.teamNumbers)) return;
      node.teamNumbers = node.teamNumbers.filter(n => Number(n) !== Number(teamNum));
      saveState(true);
      renderDetailPanel();
      showToast(`Equipo ${teamNum} quitado de la sección`);
    }

    function addNestedAccordionChild(widgetId, parentNodeId) {
      const pk = ensureSelectedPokemon();
      const w = pk?.widgets?.find(item => item.id === widgetId);
      if (!w) return;
      w.items = Array.isArray(w.items) ? w.items : [];
      const parentNode = findAccordionNodeById(w.items, parentNodeId);
      if (!parentNode) return;
      parentNode.children = Array.isArray(parentNode.children) ? parentNode.children : [];
      const nextNum = parentNode.children.length + 1;
      const childId = uid('opt');
      parentNode.children.push({
        id: childId,
        label: `Subsección ${nextNum}`,
        content: 'Detalle anidado dentro de la sección padre.',
        children: []
      });
      state.openWidgetKeys.add(`${widgetId}:${parentNodeId}`);
      state.openWidgetKeys.add(`${widgetId}:${childId}`);
      saveState(true);
      renderDetailPanel();
      showToast('Subsección anidada añadida');
    }

    function addInteractiveWidgetItem(widgetId, targetNodeId = null) {
      const pk = ensureSelectedPokemon();
      const w = pk?.widgets?.find(item => item.id === widgetId);
      if (!w || !Array.isArray(w.items)) return;
      const nextIdx = countAccordionNodes(w.items) + 1;
      const newItem = {
        id: uid('opt'),
        label: `Opción ${nextIdx}`,
        content: 'Escribe aquí el contenido desplegable.',
        children: []
      };

      if (targetNodeId) {
        const insertSibling = (list) => {
          const idx = list.findIndex(n => n.id === targetNodeId);
          if (idx >= 0) {
            list.splice(idx + 1, 0, newItem);
            return true;
          }
          for (const n of list) {
            if (Array.isArray(n.children) && insertSibling(n.children)) return true;
          }
          return false;
        };
        if (!insertSibling(w.items)) {
          w.items.push(newItem);
        }
      } else {
        w.items.push(newItem);
      }

      state.openWidgetKeys.add(`${widgetId}:${newItem.id}`);
      saveState(true);
      renderDetailPanel();
      showToast('Sección añadida');
    }

    function deleteInteractiveWidgetItem(widgetId, itemId) {
      const pk = ensureSelectedPokemon();
      const w = pk?.widgets?.find(item => item.id === widgetId);
      if (!w || !Array.isArray(w.items)) return;
      if (countAccordionNodes(w.items) <= 1) {
        showToast('Debe quedar al menos una sección en el acordeón');
        return;
      }
      removeAccordionNodeById(w.items, itemId);
      state.openWidgetKeys.delete(`${widgetId}:${itemId}`);
      saveState(true);
      renderDetailPanel();
      showToast('Sección eliminada');
    }

    function updateInteractiveWidgetItem(widgetId, itemId, field, value) {
      const pk = ensureSelectedPokemon();
      const w = pk?.widgets?.find(item => item.id === widgetId);
      const it = findAccordionNodeById(w?.items || [], itemId);
      if (!it) return;
      it[field] = value;
      saveState(true);
    }

    function toggleAccordionWidgetItem(widgetId, itemId) {
      const key = `${widgetId}:${itemId}`;
      if (state.openWidgetKeys.has(key)) {
        state.openWidgetKeys.delete(key);
      } else {
        state.openWidgetKeys.add(key);
      }
      renderDetailPanel();
    }

    function toggleCollapsibleWidget(widgetId) {
      if (state.openWidgetKeys.has(widgetId)) {
        state.openWidgetKeys.delete(widgetId);
      } else {
        state.openWidgetKeys.add(widgetId);
      }
      renderDetailPanel();
    }

    function selectDropdownWidgetOption(widgetId, optionId) {
      state.selectedDropdownOptions[widgetId] = optionId;
      renderDetailPanel();
    }

    function toggleVariantAccordion(variantId) {
      if (state.openVariantIds.has(variantId)) {
        state.openVariantIds.delete(variantId);
        if (state.teamsOpenForVariantId === variantId) {
          state.teamsPanelVisible = false;
          state.teamsOpenForVariantId = null;
        }
      } else {
        state.openVariantIds.add(variantId);
      }
      renderDetailPanel();
    }

    function openSpecificTeamModal(teamNumber = 1, filterSlug = null, filterLabel = '', variantId = null) {
      const leader = getActiveLeader();
      if (!leader) return;

      if (!Array.isArray(leader.teams) || leader.teams.length === 0) {
        leader.teams = getRegionTeamFallback(leader);
      }

      const requestedNum = Number(teamNumber || state.activeTeamNumber || leader.teams[0]?.number || 1);
      const matchedTeam = leader.teams.find(t => Number(t.number) === requestedNum) || leader.teams[0];

      state.activeTeamNumber = Number(matchedTeam?.number || 1);
      state.teamsFilterSlug = filterSlug ? slugifyPokemon(filterSlug) : null;
      state.teamsFilterLabel = filterLabel || '';
      state.teamsOpenForVariantId = variantId || null;
      state.teamsPanelVisible = true;
      renderDetailPanel();
    }

    function hideEmbeddedTeamPanel() {
      state.teamsPanelVisible = false;
      state.teamsOpenForVariantId = null;
      renderDetailPanel();
    }

    function switchEmbeddedTeamNumber(teamNum) {
      const leader = getActiveLeader();
      if (!leader) return;
      if (!Array.isArray(leader.teams) || leader.teams.length === 0) {
        leader.teams = getRegionTeamFallback(leader);
      }
      const parsedNum = Number(teamNum);
      const target = leader.teams.find(t => Number(t.number) === parsedNum) || leader.teams[0];
      state.activeTeamNumber = Number(target?.number || parsedNum || 1);
      renderDetailPanel();
    }

    function clearTeamsPokemonFilter() {
      state.teamsFilterSlug = null;
      state.teamsFilterLabel = '';
      renderDetailPanel();
    }

    function openTeamsModal(filterSlug = null, filterLabel = '') {
      const leader = getActiveLeader();
      if (!leader) return;
      if (!Array.isArray(leader.teams) || leader.teams.length === 0) {
        leader.teams = getRegionTeamFallback(leader);
      }
      state.activeTeamNumber = Number(leader.teams[0]?.number || 1);
      state.teamsFilterSlug = filterSlug ? slugifyPokemon(filterSlug) : null;
      state.teamsFilterLabel = filterLabel || '';
      state.teamsOpenForVariantId = null;
      state.teamsPanelVisible = true;
      renderDetailPanel();
    }

    function getActiveLeaderTeamsMutable() {
      const leader = getActiveLeader();
      if (!leader) return null;
      if (!Array.isArray(leader.teams) || leader.teams.length === 0) {
        leader.teams = getRegionTeamFallback(leader);
      }
      return { leader, teams: leader.teams };
    }

    function getCurrentTeamMutable() {
      const ctx = getActiveLeaderTeamsMutable();
      if (!ctx) return null;
      const team = ctx.teams.find(t => Number(t.number) === Number(state.activeTeamNumber)) || ctx.teams[0];
      state.activeTeamNumber = Number(team.number);
      return { ...ctx, team };
    }

    function assignTeamToSelectedRoute() {
      const guide = getActiveGuide();
      const ctx = getCurrentTeamMutable();
      if (!guide || !ctx || !ctx.team) return;
      const sel = document.getElementById('inlineRouteStageSelect');
      const stage = sel ? sel.value : getRouteStagesList()[0];
      if (!stage) return;
      guide.routeAssignments = guide.routeAssignments || {};
      guide.routeAssignments[stage] = {
        regionId: state.region,
        leaderId: ctx.leader.id,
        leaderName: ctx.leader.name,
        teamNumber: Number(ctx.team.number)
      };
      saveState(true);
      renderDetailPanel();
      showToast(`${stage} asignado a ${ctx.leader.name} (Eq. ${ctx.team.number})`);
    }

    // Máximo de equipos por líder: Azul (Kanto) 12, todos los demás 8
    function getMaxTeamsForLeader(leader) {
      return String(leader?.id || '') === 'azul' ? 12 : 8;
    }

    function addTeamToActiveLeader(cloneCurrent = false, customTeamData = null) {
      const ctx = getActiveLeaderTeamsMutable();
      if (!ctx) return;

      const maxTeams = getMaxTeamsForLeader(ctx.leader);
      if (ctx.teams.length >= maxTeams) {
        showToast(`${ctx.leader.name} ya tiene el máximo de ${maxTeams} equipos`);
        return;
      }

      const existingNumbers = new Set(ctx.teams.map(t => Number(t.number) || 0));
      let nextNum = 1;
      while (existingNumbers.has(nextNum)) {
        nextNum += 1;
      }

      const sourceTeam = customTeamData || (cloneCurrent ? ctx.team : null);
      let newTeam;

      if (sourceTeam) {
        const clonedSource = cloneObj(sourceTeam);
        newTeam = {
          number: nextNum,
          warnings: Array.isArray(clonedSource.warnings) ? [...clonedSource.warnings] : [],
          members: Array.isArray(clonedSource.members) ? clonedSource.members : []
        };
      } else {
        const sourcesByRegion = getAllPresetSourcesByRegion();
        const regionLeaders = sourcesByRegion[state.region] || [];
        const matchedLeader = regionLeaders.find(l => l.id === ctx.leader.id) || regionLeaders[0];
        const presetCandidates = matchedLeader?.teams || [];
        const matchedPreset = presetCandidates.find(t => Number(t.number) === nextNum) || presetCandidates[0];

        if (matchedPreset && Array.isArray(matchedPreset.members) && matchedPreset.members.length > 0) {
          const clonedPreset = cloneObj(matchedPreset);
          newTeam = {
            number: nextNum,
            warnings: Array.isArray(clonedPreset.warnings) ? [...clonedPreset.warnings] : [],
            members: clonedPreset.members
          };
        } else {
          newTeam = {
            number: nextNum,
            warnings: [],
            members: [
              {
                slug: 'absol',
                name: 'Absol',
                types: ['Siniestro'],
                ability: 'Justiciero',
                item: { name: 'Vidasfera', icon: 'life-orb' },
                moves: ['Golpe Bajo', 'A Bocajarro', 'Cabezazo Zen', 'Lanzallamas']
              }
            ]
          };
        }
      }

      ctx.teams.push(newTeam);
      ctx.teams.sort((a, b) => Number(a.number) - Number(b.number));
      state.activeTeamNumber = nextNum;

      const pk = ensureSelectedPokemon();
      const targetVar = pk?.variants?.find(v => v.id === state.teamsOpenForVariantId) || pk?.variants?.[0];
      if (targetVar) {
        state.openVariantIds.add(targetVar.id);
        state.teamsOpenForVariantId = targetVar.id;
      }
      state.teamsPanelVisible = true;

      saveState(true);
      renderDetailPanel();
      showToast(customTeamData ? `Equipo completo añadido como Eq. ${nextNum}` : (cloneCurrent ? `Equipo ${nextNum} clonado` : `Equipo ${nextNum} añadido`));
    }

    function getAllPresetSourcesByRegion() {
      const guide = getActiveGuide();
      const map = {
        teselia: [],
        sinnoh: [],
        hoenn: [],
        johto: [],
        kanto: []
      };

      const defaultGuide = createDefaultGuide();

      Object.keys(map).forEach(regId => {
        const leadersInGuide = Array.isArray(guide?.regions?.[regId]) ? guide.regions[regId] : [];
        const defaultLeaders = Array.isArray(defaultGuide?.regions?.[regId]) ? defaultGuide.regions[regId] : [];

        const combined = new Map();

        defaultLeaders.forEach((baseLd) => {
          const teams = Array.isArray(baseLd?.teams) && baseLd.teams.length > 0 ? baseLd.teams : [];
          if (teams.length > 0) {
            combined.set(baseLd.id, {
              id: baseLd.id,
              label: `${baseLd.name} (${teams.length} eq.)`,
              teams: cloneObj(teams)
            });
          }
        });

        leadersInGuide.forEach((ld, idx) => {
          const baseLd = defaultLeaders.find(d => d.id === ld.id) || defaultLeaders[idx];
          const guideTeams = Array.isArray(ld?.teams) ? ld.teams : [];
          const baseTeams = Array.isArray(baseLd?.teams) ? baseLd.teams : [];
          const bestTeams = guideTeams.length >= baseTeams.length && guideTeams.length > 0
            ? guideTeams
            : (baseTeams.length > 0 ? baseTeams : guideTeams);

          if (bestTeams.length > 0) {
            combined.set(ld.id, {
              id: ld.id,
              label: `${ld.name} (${bestTeams.length} eq.)`,
              teams: cloneObj(bestTeams)
            });
          }
        });

        // Asegurar explícitamente que todos los packs de Teselia estén disponibles aunque cambie el id
        if (regId === 'teselia') {
          Object.entries(TESELIA_TEAMS_DATA).forEach(([packKey, packVal]) => {
            if (Array.isArray(packVal?.teams) && packVal.teams.length > 0) {
              const prettyName = packKey.charAt(0).toUpperCase() + packKey.slice(1);
              const existingEntry = Array.from(combined.values()).find(
                item => item.id === packKey || item.label.toLowerCase().startsWith(packKey.toLowerCase() + ' ')
              );
              if (!existingEntry) {
                combined.set(packKey, {
                  id: packKey,
                  label: `${prettyName} (${packVal.teams.length} eq.)`,
                  teams: cloneObj(packVal.teams)
                });
              }
            }
          });
        }

        map[regId] = Array.from(combined.values());
      });

      return map;
    }

    function getSelectedPresetTeamFromModal() {
      const sourcesByRegion = getAllPresetSourcesByRegion();
      const regSelect = document.getElementById('presetRegionSelect');
      const leaderSelect = document.getElementById('presetLeaderSelect');
      const teamSelect = document.getElementById('presetTeamNumberSelect');

      const regId = regSelect?.value || state.region || 'teselia';
      const leaders = sourcesByRegion[regId] || [];
      const chosenLeader = leaders.find(l => l.id === leaderSelect?.value) || leaders[0];
      const teams = chosenLeader?.teams || [];

      const rawVal = teamSelect?.value ?? '';
      let chosenTeam = teams.find(t => String(t.number) === String(rawVal));
      if (!chosenTeam) {
        const idx = Number(rawVal);
        if (!Number.isNaN(idx) && teams[idx]) {
          chosenTeam = teams[idx];
        }
      }
      if (!chosenTeam && teams.length > 0) {
        chosenTeam = teams[0];
      }

      return { regId, chosenLeader, teams, chosenTeam };
    }

    function populatePresetTeamSelectors(selectedRegion = null, selectedLeaderId = null, selectedTeamNumber = null) {
      const sourcesByRegion = getAllPresetSourcesByRegion();
      const regSelect = document.getElementById('presetRegionSelect');
      const leaderSelect = document.getElementById('presetLeaderSelect');
      const teamSelect = document.getElementById('presetTeamNumberSelect');
      if (!regSelect || !leaderSelect || !teamSelect) return;

      const regId = selectedRegion || (sourcesByRegion[state.region]?.length ? state.region : 'teselia');
      const allowedRegions = REGIONS.filter(r => r.id === state.region);
      regSelect.innerHTML = (allowedRegions.length > 0 ? allowedRegions : REGIONS).map(r =>
        `<option value="${esc(r.id)}" ${r.id === regId ? 'selected' : ''}>${esc(r.name)}</option>`
      ).join('');

      const leaders = sourcesByRegion[regId] || [];
      const activeLeaderId = selectedLeaderId && leaders.some(l => l.id === selectedLeaderId)
        ? selectedLeaderId
        : (leaders.some(l => l.id === state.leaderId) ? state.leaderId : leaders[0]?.id || '');

      leaderSelect.innerHTML = leaders.map(l =>
        `<option value="${esc(l.id)}" ${l.id === activeLeaderId ? 'selected' : ''}>${esc(l.label)}</option>`
      ).join('');

      const chosenLeader = leaders.find(l => l.id === leaderSelect.value) || leaders[0];
      const teams = chosenLeader?.teams || [];
      const currentTeamNum = selectedTeamNumber ?? teamSelect.value;

      teamSelect.innerHTML = teams.map((t, idx) => {
        const isSel = String(t.number) === String(currentTeamNum) || (currentTeamNum === '' && idx === 0);
        return `<option value="${esc(t.number)}" ${isSel ? 'selected' : ''}>Equipo ${esc(t.number)} (${(t.members || []).length} Pokémon)</option>`;
      }).join('');

      renderPresetTeamPreview();
    }

    function renderPresetTeamPreview() {
      const { chosenTeam } = getSelectedPresetTeamFromModal();
      const previewEl = document.getElementById('presetTeamPreview');
      if (!previewEl) return;

      if (!chosenTeam) {
        previewEl.innerHTML = `<p class="text-slate-400">No hay equipos disponibles para esta selección.</p>`;
        return;
      }

      const members = chosenTeam.members || [];
      previewEl.innerHTML = `
        <div class="flex items-center justify-between text-slate-300 font-bold pb-1 border-b border-[#16222e]">
          <span>Vista previa — Equipo ${esc(chosenTeam.number)}</span>
          <span class="text-[#21ff00]">${members.length} Pokémon</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          ${members.map(m => {
            const itemName = typeof m.item === 'object' ? (m.item?.name || '') : (m.item || '');
            const moves = Array.isArray(m.moves) ? m.moves.filter(Boolean).join(', ') : '';
            return `
              <div class="bg-[#0c131a] border border-[#1b2938] rounded-lg p-2 space-y-0.5">
                <div class="font-extrabold text-white">${esc(m.name)} <span class="text-amber-300 font-semibold">${itemName ? `• ${esc(itemName)}` : ''}</span></div>
                <div class="text-[11px] text-slate-400">${m.ability ? `Hab: ${esc(m.ability)}` : ''}</div>
                <div class="text-[11px] text-[#21ff00] truncate">${esc(moves)}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    function openPresetTeamPicker() {
      populatePresetTeamSelectors(state.region, state.leaderId);
      document.getElementById('modalPresetTeam').classList.remove('hidden');
    }

    function deleteActiveTeam() {
      const ctx = getCurrentTeamMutable();
      if (!ctx) return;
      deleteSpecificTeamNumber(Number(ctx.team.number));
    }

    function deleteSpecificTeamNumber(targetNum) {
      const ctx = getActiveLeaderTeamsMutable();
      if (!ctx) return;
      if (ctx.teams.length <= 1) {
        showToast('Debe quedar al menos un equipo en el líder');
        return;
      }
      const deletedNum = Number(targetNum);
      const idx = ctx.teams.findIndex(t => Number(t.number) === deletedNum);
      if (idx < 0) return;
      ctx.teams.splice(idx, 1);

      const fallbackTeamNum = Number(ctx.teams[0]?.number || 1);
      if (Number(state.activeTeamNumber) === deletedNum) {
        state.activeTeamNumber = fallbackTeamNum;
      }

      // Reasignar variantes que apuntaban al equipo eliminado para evitar referencias rotas
      (ctx.leader.pokemon || []).forEach(p => {
        (p.variants || []).forEach(v => {
          if (Number(v.teamNumber) === deletedNum) {
            v.teamNumber = fallbackTeamNum;
          }
        });
      });

      saveState(true);
      renderDetailPanel();
      showToast(`Equipo ${deletedNum} eliminado`);
    }

    function renameActiveTeamNumber(rawVal) {
      const ctx = getCurrentTeamMutable();
      if (!ctx) return;
      const parsed = Math.max(1, parseInt(rawVal, 10) || 1);
      ctx.team.number = parsed;
      state.activeTeamNumber = parsed;
      saveState(true);
      renderDetailPanel();
    }

    function updateActiveTeamWarnings(rawText) {
      const ctx = getCurrentTeamMutable();
      if (!ctx) return;
      ctx.team.warnings = String(rawText || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      saveState(true);
      renderDetailPanel();
    }

    function updateTeamMemberField(memberIdx, field, value) {
      const ctx = getCurrentTeamMutable();
      if (!ctx || !ctx.team.members?.[memberIdx]) return;
      const member = ctx.team.members[memberIdx];
      if (field === 'name') {
        member.name = value;
        member.slug = slugifyPokemon(value);
      } else if (field === 'item') {
        member.item = { name: value, icon: 'life-orb' };
      } else if (field === 'ability') {
        member.ability = value;
      } else if (field === 'types') {
        member.types = String(value || '').split(',').map(s => s.trim()).filter(Boolean);
      } else if (field === 'moves') {
        member.moves = String(value || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 4);
      }
      saveState(true);
      renderDetailPanel();
    }

    function addTeamMemberToActive() {
      const ctx = getCurrentTeamMutable();
      if (!ctx) return;
      ctx.team.members = ctx.team.members || [];
      if (ctx.team.members.length >= 6) {
        showToast('Máximo 6 Pokémon por equipo');
        return;
      }
      ctx.team.members.push({
        slug: 'lucario',
        name: 'Lucario',
        types: ['Lucha', 'Acero'],
        ability: 'Justiciero',
        item: { name: 'Vidasfera', icon: 'life-orb' },
        moves: ['A Bocajarro', 'Puño Bala', 'Triturar', 'Velocidad Extrema']
      });
      saveState(true);
      renderDetailPanel();
      showToast('Pokémon añadido al equipo');
    }

    function removeTeamMember(memberIdx) {
      const ctx = getCurrentTeamMutable();
      if (!ctx || !ctx.team.members) return;
      if (ctx.team.members.length <= 1) {
        showToast('El equipo debe tener al menos 1 Pokémon');
        return;
      }
      ctx.team.members.splice(memberIdx, 1);
      saveState(true);
      renderDetailPanel();
      showToast('Pokémon quitado del equipo');
    }

    // Etapas de la ruta que corresponden a la región abierta (si no hay coincidencia, devuelve todas)
    function getRouteStagesForCurrentRegion(stages) {
      const list = Array.isArray(stages) ? stages : getRouteStagesList();
      const regionName = (REGIONS.find(r => r.id === state.region) || {}).name || '';
      const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
      const matches = list.filter(st => norm(st).includes(norm(regionName)));
      return regionName && matches.length > 0 ? matches : list;
    }

    function getRouteStagesList() {
      const guide = getActiveGuide();
      const raw = (guide?.routeText || '').split(/->|→/).map(s => s.replace(/\(casa\)/gi, '').trim()).filter(Boolean);
      return raw.length > 0 ? raw : ['Teselia', 'Sinnoh', 'Hoenn', 'Johto', 'Kanto'];
    }

    function updateVariantMeta(variantId, field, value) {
      const pk = ensureSelectedPokemon();
      if (!pk) return;
      const v = pk.variants.find(item => item.id === variantId);
      if (!v) return;
      v[field] = value;
      saveState(true);
    }

    function updateVariantTeam(variantId, teamNumber) {
      const pk = ensureSelectedPokemon();
      if (!pk) return;
      const v = pk.variants.find(item => item.id === variantId);
      if (!v) return;
      v.teamNumber = Number(teamNumber) || 1;
      saveState(true);
      renderDetailPanel();
    }

    function updateVariantSteps(variantId, rawText) {
      const pk = ensureSelectedPokemon();
      if (!pk) return;
      const v = pk.variants.find(item => item.id === variantId);
      if (!v) return;
      const blocks = String(rawText ?? '')
        .split(/\n\s*\n/)
        .map(b => b.trim())
        .filter(Boolean);
      v.steps = blocks.length > 0 ? blocks : (rawText.trim() ? [rawText.trim()] : []);
      saveState(true);
    }

    function cloneVariant(variantId) {
      const pk = ensureSelectedPokemon();
      if (!pk) return;
      const idx = pk.variants.findIndex(v => v.id === variantId);
      if (idx < 0) return;
      const copy = cloneObj(pk.variants[idx]);
      copy.id = uid('var');
      copy.title = `${copy.title || `Variante ${idx + 1}`} (Copia)`;
      pk.variants.splice(idx + 1, 0, copy);
      state.openVariantIds.add(copy.id);
      saveState(true);
      renderDetailPanel();
      showToast('Variante clonada');
    }

    function deleteVariant(variantId) {
      const pk = ensureSelectedPokemon();
      if (!pk || !Array.isArray(pk.variants)) return;
      pk.variants = pk.variants.filter(v => v.id !== variantId);
      state.openVariantIds.delete(variantId);
      if (state.teamsOpenForVariantId === variantId) {
        state.teamsPanelVisible = false;
        state.teamsOpenForVariantId = null;
      }
      saveState(true);
      renderDetailPanel();
      showToast(pk.variants.length === 0 ? 'Todas las variantes eliminadas' : 'Variante eliminada');
    }

    window.selectLeader = selectLeader;
    window.selectLeaderAndTeam = selectLeaderAndTeam;
    window.selectPokemon = selectPokemon;
    window.toggleVariantAccordion = toggleVariantAccordion;
    window.openTeamsModal = openTeamsModal;
    window.openSpecificTeamModal = openSpecificTeamModal;
    window.hideEmbeddedTeamPanel = hideEmbeddedTeamPanel;
    window.assignTeamToSelectedRoute = assignTeamToSelectedRoute;
    window.clearTeamsPokemonFilter = clearTeamsPokemonFilter;
    window.switchEmbeddedTeamNumber = switchEmbeddedTeamNumber;
    window.addTeamToActiveLeader = addTeamToActiveLeader;
    window.openPresetTeamPicker = openPresetTeamPicker;
    window.deleteActiveTeam = deleteActiveTeam;
    window.deleteSpecificTeamNumber = deleteSpecificTeamNumber;
    window.renameActiveTeamNumber = renameActiveTeamNumber;
    window.updateActiveTeamWarnings = updateActiveTeamWarnings;
    window.updateTeamMemberField = updateTeamMemberField;
    window.addTeamMemberToActive = addTeamMemberToActive;
    window.removeTeamMember = removeTeamMember;
    window.updateVariantMeta = updateVariantMeta;
    window.updateVariantTeam = updateVariantTeam;
    window.updateVariantSteps = updateVariantSteps;
    window.cloneVariant = cloneVariant;
    window.deleteVariant = deleteVariant;
    window.addInteractiveBlock = addInteractiveBlock;
    window.deleteInteractiveWidget = deleteInteractiveWidget;
    window.updateInteractiveWidgetTitle = updateInteractiveWidgetTitle;
    window.updateCollapsibleWidgetContent = updateCollapsibleWidgetContent;
    window.addInteractiveWidgetItem = addInteractiveWidgetItem;
    window.addNestedAccordionChild = addNestedAccordionChild;
    window.deleteInteractiveWidgetItem = deleteInteractiveWidgetItem;
    window.updateInteractiveWidgetItem = updateInteractiveWidgetItem;
    window.toggleAccordionWidgetItem = toggleAccordionWidgetItem;
    window.toggleCollapsibleWidget = toggleCollapsibleWidget;
    window.selectDropdownWidgetOption = selectDropdownWidgetOption;
    window.addTeamToAccordionNode = addTeamToAccordionNode;
    window.removeTeamFromAccordionNode = removeTeamFromAccordionNode;

    function bindEvents() {
      const onEl = (id, eventName, handler) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener(eventName, handler);
      };

      document.querySelectorAll('[data-region]').forEach(btn => {
        btn.addEventListener('click', () => selectRegion(btn.dataset.region));
      });

      onEl('guideSelector', 'change', (e) => {
        appData.activeGuideId = e.target.value;
        const leaders = getRegionLeaders(state.region);
        state.leaderId = leaders[0]?.id || null;
        state.selectedPokemonId = leaders[0]?.pokemon?.[0]?.id || null;
        state.teamsPanelVisible = false;
        state.teamsOpenForVariantId = null;
        saveState(false);
        renderAll();
        showToast('Guía cambiada');
      });

      onEl('btnCloneGuide', 'click', () => {
        const current = getActiveGuide();
        state.guideModalMode = 'clone';
        document.getElementById('guideModalTitle').textContent = 'Clonar Guía';
        document.getElementById('inputGuideModalName').value = `${current.name} (Copia)`;
        document.getElementById('inputGuideModalDesc').value = current.description || '';
        document.getElementById('modalGuideAction').classList.remove('hidden');
      });

      onEl('btnNewGuide', 'click', () => {
        state.guideModalMode = 'new';
        document.getElementById('guideModalTitle').textContent = 'Nueva Guía';
        document.getElementById('inputGuideModalName').value = `Guía Personalizada ${appData.guides.length + 1}`;
        document.getElementById('inputGuideModalDesc').value = 'Guía creada desde cero';
        document.getElementById('modalGuideAction').classList.remove('hidden');
      });

      onEl('btnCloseGuideModal', 'click', () => {
        document.getElementById('modalGuideAction').classList.add('hidden');
      });
      onEl('btnCancelGuideModal', 'click', () => {
        document.getElementById('modalGuideAction').classList.add('hidden');
      });

      onEl('btnConfirmGuideModal', 'click', () => {
        const nameVal = document.getElementById('inputGuideModalName').value.trim() || 'Guía sin nombre';
        const descVal = document.getElementById('inputGuideModalDesc').value.trim();
        const base = state.guideModalMode === 'clone' ? cloneObj(getActiveGuide()) : createDefaultGuide();
        base.id = uid('guia');
        base.name = nameVal;
        base.description = descVal;
        appData.guides.push(base);
        appData.activeGuideId = base.id;
        state.teamsPanelVisible = false;
        state.teamsOpenForVariantId = null;
        document.getElementById('modalGuideAction').classList.add('hidden');
        saveState(true);
        renderAll();
        showToast(state.guideModalMode === 'clone' ? 'Guía clonada' : 'Nueva guía creada');
      });

      onEl('btnToggleEdit', 'click', () => {
        state.editMode = !state.editMode;
        renderAll();
        showToast(state.editMode ? 'Modo Edición activado' : 'Modo Edición desactivado');
      });

      onEl('btnRecommendationsToggle', 'click', () => {
        state.recommendationsOpen = !state.recommendationsOpen;
        renderTipsAccordion();
      });

      // Edición directa de textos fijos (elementos con data-ui) en Modo Edición
      document.addEventListener('click', (e) => {
        if (state.editMode && e.target.closest && e.target.closest('[data-ui]')) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);
      document.addEventListener('input', (e) => {
        const el = e.target.closest ? e.target.closest('[data-ui]') : null;
        if (!el || !state.editMode) return;
        const g = getActiveGuide();
        if (!g) return;
        if (!g.uiTexts || typeof g.uiTexts !== 'object') g.uiTexts = {};
        g.uiTexts[el.dataset.ui] = el.textContent;
        saveState(true);
      });
      document.addEventListener('focusout', (e) => {
        const el = e.target.closest ? e.target.closest('[data-ui]') : null;
        if (!el || !state.editMode) return;
        const g = getActiveGuide();
        if (!g) return;
        if (!el.textContent.trim()) {
          if (g.uiTexts) delete g.uiTexts[el.dataset.ui];
          el.textContent = el.dataset.uiDefault || '';
          saveState(true);
        }
      });
      document.addEventListener('keydown', (e) => {
        const el = e.target.closest ? e.target.closest('[data-ui]') : null;
        if (!el || !state.editMode) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          el.blur();
        } else if (e.key === ' ') {
          e.preventDefault();
          document.execCommand('insertText', false, ' ');
        }
      });
      document.addEventListener('paste', (e) => {
        const el = e.target.closest ? e.target.closest('[data-ui]') : null;
        if (!el || !state.editMode) return;
        e.preventDefault();
        const txt = (e.clipboardData || window.clipboardData).getData('text').replace(/\s+/g, ' ');
        document.execCommand('insertText', false, txt);
      });

      onEl('inputPageTitle', 'input', (e) => {
        const g = getActiveGuide();
        if (!g) return;
        g.pageTitle = e.target.value;
        document.getElementById('mainPageTitle').textContent = g.pageTitle || 'FARMEO DE LIGAS POKEMMO';
        saveState(true);
      });

      onEl('inputRouteText', 'input', (e) => {
        const g = getActiveGuide();
        if (!g) return;
        g.routeText = e.target.value;
        renderHeaderAndRoute();
        saveState(true);
      });

      onEl('inputRecommendationsLines', 'input', (e) => {
        const g = getActiveGuide();
        if (!g) return;
        g.recommendations = e.target.value.split('\n').map(s => s.trim()).filter(Boolean);
        saveState(true);
        renderTipsAccordion();
      });

      onEl('btnToggleLeaderNotes', 'click', () => {
        state.leaderNotesOpen = !state.leaderNotesOpen;
        renderDetailPanel();
      });

      onEl('inputLeaderName', 'input', (e) => {
        const leader = getActiveLeader();
        if (!leader) return;
        leader.name = e.target.value;
        saveState(true);
        renderLeadersGrid();
        renderDetailPanel();
        renderFooterNav();
      });

      onEl('inputLeaderCode', 'input', (e) => {
        const leader = getActiveLeader();
        if (!leader) return;
        leader.code = e.target.value.toUpperCase();
        saveState(true);
        renderLeadersGrid();
      });

      onEl('inputLeaderNotes', 'input', (e) => {
        const leader = getActiveLeader();
        if (!leader) return;
        leader.notes = e.target.value;
        document.getElementById('leaderNotesText').textContent = leader.notes;
        saveState(true);
      });

      onEl('inputPokemonName', 'input', (e) => {
        const pk = ensureSelectedPokemon();
        if (!pk) return;
        pk.name = e.target.value;
        pk.slug = slugifyPokemon(pk.name);
        saveState(true);
        renderDetailPanel();
      });

      onEl('inputPokemonTag', 'input', (e) => {
        const pk = ensureSelectedPokemon();
        if (!pk) return;
        pk.tag = e.target.value;
        saveState(true);
        renderDetailPanel();
      });

      onEl('btnExpandAllVariants', 'click', () => {
        const pk = ensureSelectedPokemon();
        if (!pk) return;
        pk.variants.forEach(v => state.openVariantIds.add(v.id));
        renderDetailPanel();
      });

      onEl('btnCollapseAllVariants', 'click', () => {
        const pk = ensureSelectedPokemon();
        if (!pk) return;
        pk.variants.forEach(v => state.openVariantIds.delete(v.id));
        state.teamsPanelVisible = false;
        state.teamsOpenForVariantId = null;
        renderDetailPanel();
      });

      onEl('btnAddVariant', 'click', () => {
        const pk = ensureSelectedPokemon();
        if (!pk) return;
        const nextNum = pk.variants.length + 1;
        const newVar = {
          id: uid('var'),
          title: `Variante ${nextNum} — Nueva Estrategia`,
          itemOrRole: '',
          teamNumber: 1,
          steps: ['Escribe aquí los pasos para esta variante.']
        };
        pk.variants.push(newVar);
        state.openVariantIds.add(newVar.id);
        saveState(true);
        renderDetailPanel();
        showToast('Variante añadida');
      });

      onEl('btnDeleteCurrentTeam', 'click', () => {
        deleteActiveTeam();
      });

      onEl('btnAddTeamToLeader', 'click', () => {
        addTeamToActiveLeader(false);
      });

      // Restaura SOLO los equipos del líder actual con los equipos base del código (no toca textos, variantes ni accordions)
      let restoreTeamsTimer = null;
      onEl('btnRestoreLeaderTeams', 'click', () => {
        const btn = document.getElementById('btnRestoreLeaderTeams');
        const leader = getActiveLeader();
        if (!leader || !btn) return;
        const id = leader.id || '';
        const pack = TESELIA_TEAMS_DATA[id] || (id === 'cintia' ? SINNOH_TEAMS_DATA.cynthia : null) ||
          SINNOH_TEAMS_DATA[id] || HOENN_TEAMS_DATA[id] || JOHTO_TEAMS_DATA[id] || KANTO_TEAMS_DATA[id] ||
          KANTO_TEAMS_DATA[id.replace(/_k$/, '')];
        if (!pack?.teams) {
          showToast('Este líder no tiene equipos base para restaurar');
          return;
        }
        if (btn.dataset.armed !== '1') {
          btn.dataset.armed = '1';
          btn.dataset.label = btn.textContent;
          btn.textContent = `¿Seguro? Reemplaza los equipos de ${leader.name}. Pulsa otra vez`;
          clearTimeout(restoreTeamsTimer);
          restoreTeamsTimer = setTimeout(() => {
            btn.dataset.armed = '0';
            btn.textContent = btn.dataset.label || 'Restaurar equipos base del líder';
          }, 5000);
          return;
        }
        clearTimeout(restoreTeamsTimer);
        btn.dataset.armed = '0';
        btn.textContent = btn.dataset.label || 'Restaurar equipos base del líder';
        leader.teams = cloneObj(pack.teams);
        const addedPk = syncLeaderPokemonWithTeams(leader);
        state.activeTeamNumber = Number(leader.teams[0]?.number || 1);
        saveState(true);
        renderAll();
        showToast(`Equipos base de ${leader.name} restaurados (${leader.teams.length})${addedPk ? ` y ${addedPk} Pokémon/variantes añadidos` : ''}`);
      });

      onEl('btnCloneCurrentLeader', 'click', () => {
        const leaders = getRegionLeaders(state.region);
        const active = getActiveLeader();
        if (!active) return;
        const copy = cloneObj(active);
        copy.id = uid(`leader_${state.region}`);
        copy.name = `${active.name} (Copia)`;
        leaders.push(copy);
        state.leaderId = copy.id;
        state.selectedPokemonId = copy.pokemon?.[0]?.id || null;
        saveState(true);
        renderAll();
        showToast('Líder clonado');
      });

      onEl('btnAddLeader', 'click', () => {
        const leaders = getRegionLeaders(state.region);
        const num = leaders.length + 1;
        const created = buildLeader(
          uid(`leader_${state.region}`),
          `Nuevo Líder ${num}`,
          `L${num}`,
          ['Absol', 'Lucario', 'Garchomp']
        );
        leaders.push(created);
        state.leaderId = created.id;
        state.selectedPokemonId = created.pokemon?.[0]?.id || null;
        saveState(true);
        renderAll();
        showToast('Nuevo líder añadido');
      });

      onEl('btnClonePokemon', 'click', () => {
        const leader = getActiveLeader();
        const pk = ensureSelectedPokemon();
        if (!leader || !pk) return;
        const copy = cloneObj(pk);
        copy.id = uid('pkmn');
        copy.name = `${pk.name} (Copia)`;
        copy.variants = (copy.variants || []).map(v => ({ ...v, id: uid('var') }));
        leader.pokemon.push(copy);
        state.selectedPokemonId = copy.id;
        saveState(true);
        renderDetailPanel();
        showToast('Pokémon clonado');
      });

      onEl('btnAddPokemon', 'click', () => {
        const leader = getActiveLeader();
        if (!leader) return;
        const newPk = {
          id: uid('pkmn'),
          name: 'Nuevo Pokémon',
          slug: 'absol',
          tag: 'Nuevo',
          variants: [
            {
              id: uid('var'),
              title: 'Variante 1 — Estrategia Principal',
              itemOrRole: '',
              teamNumber: 1,
              steps: ['Escribe aquí la estrategia para este Pokémon.']
            }
          ],
          widgets: []
        };
        leader.pokemon.push(newPk);
        state.selectedPokemonId = newPk.id;
        saveState(true);
        renderDetailPanel();
        showToast('Pokémon añadido');
      });

      onEl('btnDeletePokemon', 'click', () => {
        const leader = getActiveLeader();
        const pk = ensureSelectedPokemon();
        if (!leader || !pk) return;
        if (leader.pokemon.length <= 1) {
          showToast('Debe quedar al menos un Pokémon');
          return;
        }
        leader.pokemon = leader.pokemon.filter(p => p.id !== pk.id);
        state.selectedPokemonId = leader.pokemon[0]?.id || null;
        saveState(true);
        renderDetailPanel();
        showToast('Pokémon eliminado');
      });

      onEl('btnClosePresetTeamModal', 'click', () => {
        document.getElementById('modalPresetTeam').classList.add('hidden');
      });
      onEl('btnCancelPresetTeamModal', 'click', () => {
        document.getElementById('modalPresetTeam').classList.add('hidden');
      });
      onEl('presetRegionSelect', 'change', (e) => {
        populatePresetTeamSelectors(e.target.value, null, null);
      });
      onEl('presetLeaderSelect', 'change', (e) => {
        const regVal = document.getElementById('presetRegionSelect').value;
        populatePresetTeamSelectors(regVal, e.target.value, null);
      });
      onEl('presetTeamNumberSelect', 'change', () => {
        renderPresetTeamPreview();
      });
      onEl('btnConfirmPresetTeamModal', 'click', () => {
        const { chosenTeam } = getSelectedPresetTeamFromModal();
        if (!chosenTeam) return;
        document.getElementById('modalPresetTeam').classList.add('hidden');
        addTeamToActiveLeader(false, chosenTeam);
      });

      onEl('btnManageTeamsPanel', 'click', () => {
        const ctx = getCurrentTeamMutable();
        state.activeTeamNumber = ctx?.team?.number || 1;
        state.teamsPanelVisible = true;
        renderDetailPanel();
        showToast(`Gestionando equipos de ${ctx?.leader?.name || 'líder'}`);
      });

      onEl('btnResetGuideDefaults', 'click', () => {
        const idx = appData.guides.findIndex(g => g.id === appData.activeGuideId);
        const fresh = createDefaultGuide();
        fresh.id = appData.activeGuideId;
        if (idx >= 0) appData.guides[idx] = fresh;
        state.openVariantIds.clear();
        state.teamsPanelVisible = false;
        state.teamsOpenForVariantId = null;
        const leaders = getRegionLeaders(state.region);
        state.leaderId = leaders[0]?.id || null;
        state.selectedPokemonId = leaders[0]?.pokemon?.[0]?.id || null;
        saveState(true);
        renderAll();
        showToast('Guía restaurada a valores base');
      });

      onEl('btnPrevLeader', 'click', () => {
        const leaders = getRegionLeaders(state.region);
        const active = getActiveLeader();
        if (!active || leaders.length === 0) return;
        const idx = leaders.findIndex(l => l.id === active.id);
        const prev = leaders[(idx - 1 + leaders.length) % leaders.length];
        selectLeader(prev.id);
      });

      onEl('btnNextLeader', 'click', () => {
        const leaders = getRegionLeaders(state.region);
        const active = getActiveLeader();
        if (!active || leaders.length === 0) return;
        const idx = leaders.findIndex(l => l.id === active.id);
        const next = leaders[(idx + 1) % leaders.length];
        selectLeader(next.id);
      });

      onEl('btnOpenJson', 'click', () => {
        document.getElementById('jsonTextarea').value = JSON.stringify(getActiveGuide(), null, 2);
        document.getElementById('modalJson').classList.remove('hidden');
      });
      onEl('btnCloseJsonModal', 'click', () => {
        document.getElementById('modalJson').classList.add('hidden');
      });
      onEl('btnCopyJson', 'click', () => {
        const ta = document.getElementById('jsonTextarea');
        ta.select();
        document.execCommand('copy');
        showToast('JSON copiado al portapapeles');
      });
      onEl('btnDownloadJson', 'click', () => {
        const g = getActiveGuide();
        const blob = new Blob([JSON.stringify(g, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${(g.name || 'guia_pokemmo').toLowerCase().replace(/[^a-z0-9]+/g, '_')}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Archivo JSON descargado');
      });
      onEl('btnApplyJson', 'click', () => {
        try {
          const parsed = JSON.parse(document.getElementById('jsonTextarea').value);
          const imported = normalizeGuide(parsed);
          imported.id = getActiveGuide().id;
          const idx = appData.guides.findIndex(g => g.id === imported.id);
          if (idx >= 0) appData.guides[idx] = imported;
          document.getElementById('modalJson').classList.add('hidden');
          saveState(true);
          renderAll();
          showToast('JSON importado correctamente');
        } catch (_) {
          showToast('JSON inválido: revisa la sintaxis');
        }
      });
    }

    window.addEventListener('DOMContentLoaded', () => {
      bindEvents();
      if (typeof bindEditorExtras === 'function') bindEditorExtras();
      renderAll();
    });
