    function formatSlugLabel(slug) {
      return String(slug || '')
        .replace(/_\d+$/, '')
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    }

    function buildLeaderFromPack(id, name, code, pack, notes = '') {
      const teams = pack?.teams ? cloneObj(pack.teams) : cloneObj(TESELIA_TEAMS_DATA.anis.teams);
      const specific = Array.isArray(pack?.specific) ? [...pack.specific] : [];
      const leadEntries = Object.entries(pack?.leads || {});

      const pokemon = leadEntries.map(([leadKey, teamNums], idx) => {
        const cleanSlug = slugifyPokemon(leadKey);
        const pkName = formatSlugLabel(leadKey);
        const nums = Array.isArray(teamNums) && teamNums.length > 0 ? teamNums : [1];
        const isSpecific = specific.some(sp => slugifyPokemon(sp) === cleanSlug);

        const variants = nums.map((tNum, vIdx) => {
          const teamObj = teams.find(t => Number(t.number) === Number(tNum));
          const leadMember = (teamObj?.members || []).find(m => slugifyPokemon(m.name, m.slug) === cleanSlug);
          const warnText = (teamObj?.warnings || []).map(w => String(w || '').trim()).filter(Boolean).join(' • ');
          const extraBits = [
            leadMember?.nature ? `Naturaleza: ${leadMember.nature}` : '',
            leadMember?.item?.name ? `Objeto: ${leadMember.item.name}` : '',
            leadMember?.note ? leadMember.note : '',
            warnText ? `Avisos: ${warnText}` : ''
          ].filter(Boolean);

          return {
            id: `${id}_${cleanSlug}_t${tNum}_${vIdx}`,
            title: `Variante ${vIdx + 1} — Equipo ${tNum}`,
            itemOrRole: isSpecific ? 'Específico' : (leadMember?.item?.name || ''),
            teamNumber: Number(tNum),
            steps: [
              `Frente a ${pkName} (Equipo ${tNum}): revisa su set y adapta el turno de apertura según el ritmo del combate.`,
              extraBits.length > 0 ? extraBits.join(' | ') : `Usa el Equipo ${tNum} asignado a esta variante.`
            ]
          };
        });

        return {
          id: `${id}_${cleanSlug}_${idx}`,
          name: pkName,
          slug: cleanSlug,
          tag: isSpecific ? 'Específico' : (nums.length > 1 ? `Equipos ${nums.join(', ')}` : `Equipo ${nums[0]}`),
          variants
        };
      });

      return {
        id,
        name,
        code: (code || name.slice(0, 2)).toUpperCase(),
        notes: notes || `Estrategias y equipos completos para ${name}.`,
        teams,
        specific,
        pokemon
      };
    }

    function uid(prefix = 'id') {
      return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
    }

    function slugifyPokemon(name, explicitSlug = '') {
      const base = (explicitSlug || name || '').toString().toLowerCase().trim();
      const cleaned = base
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/rotom[-_\s]*(lavado|agua|wash)/i, 'rotom')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      return cleaned || 'pokemon';
    }

    // Id de sprite de Pokémon Showdown (minúsculas; las formas llevan guion: rotom-wash)
    function getShowdownSpriteId(name, explicitSlug = '') {
      const norm = (v) => String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
      const rawName = norm(name);
      const rawSlug = norm(explicitSlug);
      const ROTOM = { calor: 'heat', fuego: 'heat', heat: 'heat', lavado: 'wash', agua: 'wash', wash: 'wash',
        frio: 'frost', hielo: 'frost', frost: 'frost', ventilador: 'fan', aire: 'fan', fan: 'fan',
        corte: 'mow', cortacesped: 'mow', cesped: 'mow', mow: 'mow' };
      for (const txt of [rawName, rawSlug]) {
        const m = txt.match(/^rotom[\s_-]+([a-z]+)/);
        if (m && ROTOM[m[1]]) return 'rotom-' + ROTOM[m[1]];
      }
      let s = rawSlug || rawName;
      s = s.replace(/_\d+$/, '').replace(/[\s_.']+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
      const NO_HYPHEN = ['mr-mime', 'mime-jr', 'mr-rime', 'ho-oh', 'porygon-z', 'porygon2', 'nidoran-f', 'nidoran-m', 'kommo-o', 'hakamo-o', 'jangmo-o', 'type-null'];
      for (const b of NO_HYPHEN) { if (s === b) return b.replace(/-/g, ''); }
      return s || 'unown';
    }

    function getPokemonSpriteCandidates(name, explicitSlug = '') {
      const slug = slugifyPokemon(name, explicitSlug);
      const rootSlug = slug.replace(/_\d+$/, '');
      const dexNum = POKEDEX_NUMBERS[slug] || POKEDEX_NUMBERS[rootSlug];
      const psId = getShowdownSpriteId(name, explicitSlug);
      const psBase = psId.split('-')[0];
      const list = [
        `https://play.pokemonshowdown.com/sprites/gen5/${psId}.png`,
        ...(psBase !== psId ? [`https://play.pokemonshowdown.com/sprites/gen5/${psBase}.png`] : []),
        `images/pokemon/${slug}.png`,
        `images/pokemon/${slug}.gif`
      ];
      if (rootSlug !== slug) {
        list.push(`images/pokemon/${rootSlug}.png`);
      }
      if (dexNum) {
        list.push(`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${dexNum}.png`);
      }
      return [...new Set(list)];
    }

    // Entrenadores de Pokémon Showdown: https://play.pokemonshowdown.com/sprites/trainers/<id>.png
    const LEADER_SHOWDOWN_IDS = {
      anis: ['shauntal', 'shauntal-gen5'], aza: ['grimsley', 'grimsley-gen5'], catleya: ['caitlin', 'caitlin-gen5'],
      lotto: ['marshal', 'marshal-gen5'], mirto: ['alder', 'alder-gen5'],
      alecran: ['aaron', 'aaron-gen4'], gaia: ['bertha', 'bertha-gen4'], fausto: ['flint', 'flint-gen4'],
      delos: ['lucian', 'lucian-gen4'], cintia: ['cynthia', 'cynthia-gen4'],
      sixto: ['sidney', 'sidney-gen3'], fatima: ['phoebe', 'phoebe-gen3'], nivea: ['glacia', 'glacia-gen3'],
      dracon: ['drake', 'drake-gen3'], plubio: ['wallace', 'wallace-gen3'],
      will: ['will', 'will-gen2', 'will-gen4'], koga: ['koga', 'koga-gen2', 'koga-gen4'],
      bruno: ['bruno', 'bruno-gen2', 'bruno-gen1'], karen: ['karen', 'karen-gen2', 'karen-gen4'],
      lance: ['lance', 'lance-gen2', 'lance-gen1'],
      lorelei: ['lorelei', 'lorelei-gen1', 'lorelei-gen3'], bruno_k: ['bruno', 'bruno-gen1', 'bruno-gen2'],
      agatha: ['agatha', 'agatha-gen1', 'agatha-gen3'], lance_k: ['lance', 'lance-gen1', 'lance-gen2'],
      azul: ['blue', 'blue-gen1', 'blue-gen3']
    };

    function getLeaderImageCandidates(leader) {
      const list = [];
      if (leader && typeof leader.img === 'string' && leader.img.trim()) list.push(leader.img.trim());
      const ids = LEADER_SHOWDOWN_IDS[leader?.id] || [];
      ids.forEach(id => list.push(`https://play.pokemonshowdown.com/sprites/trainers/${id}.png`));
      return list;
    }

    // Si ninguna imagen del líder carga, se muestra el código (p. ej. "AN") como antes
    window.handleLeaderImgError = function (imgEl) {
      try {
        const candidates = JSON.parse(imgEl.dataset.candidates || '[]');
        const idx = Number(imgEl.dataset.candidateIdx || '0') + 1;
        if (idx < candidates.length) {
          imgEl.dataset.candidateIdx = String(idx);
          imgEl.src = candidates[idx];
        } else if (imgEl.parentElement) {
          imgEl.parentElement.textContent = imgEl.dataset.code || '';
          imgEl.remove();
        }
      } catch (_) { /* sin imagen */ }
    };

    function buildFallbackSvgDataUrl(label = 'PK') {
      const clean = (label || 'PK').slice(0, 2).toUpperCase().replace(/[^A-Z0-9]/g, '');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0d151b"/><circle cx="32" cy="32" r="22" fill="none" stroke="#21ff00" stroke-width="2.5" stroke-opacity="0.65"/><text x="32" y="38" text-anchor="middle" fill="#21ff00" font-family="Inter,sans-serif" font-size="16" font-weight="800">${clean || 'PK'}</text></svg>`;
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    }

    window.handleSpriteError = function (imgEl) {
      try {
        const candidates = JSON.parse(imgEl.dataset.candidates || '[]');
        const idx = Number(imgEl.dataset.candidateIdx || '0') + 1;
        if (idx < candidates.length) {
          imgEl.dataset.candidateIdx = String(idx);
          imgEl.src = candidates[idx];
        } else if (!imgEl.dataset.fallbackApplied) {
          imgEl.dataset.fallbackApplied = '1';
          imgEl.src = buildFallbackSvgDataUrl(imgEl.dataset.label || 'PK');
        }
      } catch (_) {
        imgEl.src = buildFallbackSvgDataUrl('PK');
      }
    };

    function renderPokemonSprite(name, explicitSlug = '', sizeClass = 'w-9 h-9') {
      const candidates = getPokemonSpriteCandidates(name, explicitSlug);
      const firstSrc = candidates[0] || buildFallbackSvgDataUrl(name);
      const safeCandidates = JSON.stringify(candidates).replace(/"/g, '&quot;');
      return `<img src="${firstSrc}" alt="${esc(name)}" data-candidates="${safeCandidates}" data-candidate-idx="0" data-label="${esc(name)}" onerror="handleSpriteError(this)" class="${sizeClass} object-contain select-none pointer-events-none" loading="lazy" />`;
    }

    function cloneObj(obj) {
      return JSON.parse(JSON.stringify(obj));
    }

    function buildLeader(id, name, code, pokemonNames, teamPack = null, notes = '') {
      const teams = teamPack?.teams ? cloneObj(teamPack.teams) : cloneObj(TESELIA_TEAMS_DATA.anis.teams);
      const specific = Array.isArray(teamPack?.specific) ? [...teamPack.specific] : [];
      return {
        id,
        name,
        code: (code || name.slice(0, 2)).toUpperCase(),
        notes: notes || `Estrategias y variantes de combate frente a ${name}.`,
        teams,
        specific,
        pokemon: pokemonNames.map((pkName, idx) => {
          const slug = slugifyPokemon(pkName);
          const defaultTeamNum = teams[idx % teams.length]?.number || 1;
          return {
            id: `${id}_${slug}_${idx}`,
            name: pkName,
            slug,
            tag: idx === 0 ? 'Lead / Turno 1' : '',
            variants: [
              {
                id: `${id}_${slug}_v1`,
                title: `Variante 1 — Estrategia Principal`,
                itemOrRole: idx === 0 ? 'Lead / Turno 1' : '',
                teamNumber: defaultTeamNum,
                steps: [
                  `Frente a ${pkName}: analiza velocidad, objeto elegido o movimientos de cobertura antes de atacar.`,
                  `Anota aquí el movimiento principal o cambio seguro para completar el combate sin perder ritmo.`
                ]
              },
              {
                id: `${id}_${slug}_v2`,
                title: `Variante 2 — Alternativa / Cobertura`,
                itemOrRole: 'Cobertura',
                teamNumber: teams[(idx + 1) % teams.length]?.number || defaultTeamNum,
                steps: [
                  `Plan alternativo contra ${pkName} si cambia de objetivo o fuerza un cambio de equipo.`
                ]
              }
            ]
          };
        })
      };
    }

    // ---- Sincronizar la lista de Pokémon de un líder con los Pokémon que hay en sus equipos ----
    function canonSpecies(value) {
      const s = String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').replace(/_\d+$/, '');
      const m = s.match(/^rotom_([a-z]+)/);
      const FORMS = { fuego: 'heat', calor: 'heat', heat: 'heat', agua: 'wash', lavado: 'wash', wash: 'wash',
        hielo: 'frost', frio: 'frost', frost: 'frost', ventilador: 'fan', aire: 'fan', fan: 'fan',
        corte: 'mow', cesped: 'mow', cortacesped: 'mow', mow: 'mow' };
      if (m && FORMS[m[1]]) return 'rotom_' + FORMS[m[1]];
      return s;
    }

    // Agrega los Pokémon (y variantes) que están en los equipos pero faltan en la lista. No borra nada.
    function syncLeaderPokemonWithTeams(leader) {
      if (!leader || !Array.isArray(leader.teams)) return 0;
      if (!Array.isArray(leader.pokemon)) leader.pokemon = [];
      const bySpecies = new Map();
      leader.teams.forEach(t => (t.members || []).forEach(m => {
        const c = canonSpecies(m.name);
        if (!c) return;
        if (!bySpecies.has(c)) bySpecies.set(c, { member: m, nums: new Set() });
        bySpecies.get(c).nums.add(Number(t.number));
      }));
      const byName = (a, b) => String(a.name).localeCompare(String(b.name), 'es');
      const wasSorted = leader.pokemon.every((p, i, arr) => i === 0 || byName(arr[i - 1], p) <= 0);
      let added = 0;
      const rnd = () => Math.random().toString(36).slice(2, 6);

      bySpecies.forEach((info, c) => {
        const nums = [...info.nums].sort((a, b) => a - b);
        const mkVariant = (tNum, vIdx, pkName, slug) => {
          const teamObj = leader.teams.find(t => Number(t.number) === Number(tNum));
          const mem = (teamObj?.members || []).find(m => canonSpecies(m.name) === c);
          const warnText = (teamObj?.warnings || []).map(w => String(w || '').trim()).filter(Boolean).join(' • ');
          const extraBits = [
            mem?.nature ? `Naturaleza: ${mem.nature}` : '',
            mem?.item?.name ? `Objeto: ${mem.item.name}` : '',
            mem?.note ? mem.note : '',
            warnText ? `Avisos: ${warnText}` : ''
          ].filter(Boolean);
          return {
            id: `${leader.id}_${slug}_t${tNum}_${vIdx}_${rnd()}`,
            title: `Variante ${vIdx + 1} — Equipo ${tNum}`,
            itemOrRole: mem?.item?.name || '',
            teamNumber: Number(tNum),
            steps: [
              `Frente a ${pkName} (Equipo ${tNum}): revisa su set y adapta el turno de apertura según el ritmo del combate.`,
              extraBits.length > 0 ? extraBits.join(' | ') : `Usa el Equipo ${tNum} asignado a esta variante.`
            ]
          };
        };
        const entry = leader.pokemon.find(p => canonSpecies(p.name) === c || canonSpecies(p.slug) === c);
        if (!entry) {
          const pkName = info.member.name;
          const slug = slugifyPokemon(pkName, info.member.slug);
          leader.pokemon.push({
            id: `${leader.id}_${slug}_${leader.pokemon.length}_${rnd()}`,
            name: pkName,
            slug,
            tag: nums.length > 1 ? `Equipos ${nums.join(', ')}` : `Equipo ${nums[0]}`,
            variants: nums.map((n, i) => mkVariant(n, i, pkName, slug))
          });
          added++;
        } else {
          entry.variants = Array.isArray(entry.variants) ? entry.variants : [];
          nums.forEach(n => {
            if (!entry.variants.some(v => Number(v.teamNumber) === n)) {
              entry.variants.push(mkVariant(n, entry.variants.length, entry.name, entry.slug || slugifyPokemon(entry.name)));
              added++;
            }
          });
        }
      });
      if (wasSorted) leader.pokemon.sort(byName);
      return added;
    }

    // Las guías nuevas ya salen con todos los Pokémon de los equipos
    function createDefaultGuide() {
      const g = createDefaultGuideRaw();
      Object.values(g.regions || {}).forEach(list => (list || []).forEach(syncLeaderPokemonWithTeams));
      return g;
    }

    function createDefaultGuideRaw() {
      const teseliaLeaders = [
        buildLeader('anis', 'Anís', 'AN', [
          'Absol', 'Banette', 'Bisharp', 'Bronzong', 'Chandelure', 'Dragonite', 'Drifblim', 'Eelektross',
          'Froslass', 'Gengar', 'Golurk', 'Hydreigon', 'Jolteon', 'Liepard', 'Lucario', 'Luxray',
          'Milotic', 'Mismagius', 'Purugly', 'Rotom Agua', 'Toxicroak', 'Umbreon'
        ], TESELIA_TEAMS_DATA.anis, 'Líder de Teselia: vigila movimientos de prioridad, Fuego Fatuo y cambios con Pañuelo Elegido.'),
        buildLeader('aza', 'Aza', 'AZ', [
          'Absol', 'Bisharp', 'Chandelure', 'Crobat', 'Espeon', 'Garchomp', 'Gyarados', 'Haxorus',
          'Honchkrow', 'Houndoom', 'Kingdra', 'Krookodile', 'Liepard', 'Luxray', 'Mismagius', 'Roserade',
          'Salamence', 'Samurott', 'Scrafty', 'Serperior', 'Sharpedo', 'Spiritomb', 'Staraptor', 'Tyranitar'
        ], TESELIA_TEAMS_DATA.aza, 'Líder de Teselia: atención a golpes de prioridad, trampas y usuarios de Autoestima / Pañuelo Elegido.'),
        buildLeader('catleya', 'Catleya', 'CA', [
          'Absol', 'Alakazam', 'Altaria', 'Blissey', 'Bronzong', 'Cinccino', 'Emolga', 'Empoleon',
          'Entei', 'Gothitelle', 'Houndoom', 'Jolteon', 'Leafeon', 'Metagross', 'Mienshao', 'Milotic',
          'Musharna', 'Nidoqueen', 'Raichu', 'Reuniclus', 'Serperior', 'Sigilyph', 'Slowking', 'Snorlax',
          'Staraptor', 'Togekiss', 'Umbreon', 'Vaporeon'
        ], TESELIA_TEAMS_DATA.catleya, 'Líder de Teselia: controla muros especiales, Casco Dentado y configuraciones ofensivas.'),
        buildLeader('lotto', 'Lotto', 'LO', [
          'Aggron', 'Breloom', 'Carracosta', 'Conkeldurr', 'Crawdaunt', 'Dusknoir', 'Electivire', 'Gliscor',
          'Golurk', 'Gyarados', 'Haxorus', 'Krookodile', 'Lucario', 'Luxray', 'Machamp', 'Magnezone',
          'Medicham', 'Metagross', 'Mienshao', 'Salamence', 'Sawk', 'Seismitoad', 'Skarmory', 'Throh',
          'Toxicroak', 'Tyranitar'
        ], TESELIA_TEAMS_DATA.lotto, 'Líder de Teselia: alto poder físico, movimientos de prioridad y cobertura de Lucha/Tierra/Acero.'),
        buildLeader('mirto', 'Mirto', 'MI', [
          'Archeops', 'Bouffalant', 'Braviary', 'Chandelure', 'Conkeldurr', 'Dragonite', 'Druddigon', 'Escavalier',
          'Excadrill', 'Feraligatr', 'Floatzel', 'Gigalith', 'Krookodile', 'Latias', 'Latios', 'Lucario',
          'Manectric', 'Reuniclus', 'Samurott', 'Sandslash', 'Seismitoad', 'Vanilluxe', 'Vaporeon', 'Volcarona'
        ], TESELIA_TEAMS_DATA.mirto, 'Líder de Teselia: cuidado con Danza Aleteo, clima, Banda Aguante y cambios rápidos.')
      ];

      const sinnohLeaders = [
        buildLeaderFromPack('alecran', 'Alecran', 'AL', SINNOH_TEAMS_DATA.alecran, 'Alto Mando de Sinnoh (Alecran): 8 equipos cargados con leads y específicos.'),
        buildLeaderFromPack('gaia', 'Gaia', 'GA', SINNOH_TEAMS_DATA.gaia, 'Alto Mando de Sinnoh (Gaia): 8 equipos cargados con leads y específicos.'),
        buildLeaderFromPack('fausto', 'Fausto', 'FA', SINNOH_TEAMS_DATA.fausto, 'Alto Mando de Sinnoh (Fausto): 8 equipos cargados con leads y variantes de fuego/cobertura.'),
        buildLeaderFromPack('delos', 'Delos', 'DE', SINNOH_TEAMS_DATA.delos, 'Alto Mando de Sinnoh (Delos): 8 equipos cargados con leads y específicos.'),
        buildLeaderFromPack('cintia', 'Cintia', 'CI', SINNOH_TEAMS_DATA.cynthia, 'Campeona de Sinnoh (Cintia): 8 equipos cargados con leads y específicos.')
      ];

      const hoennLeaders = [
        buildLeaderFromPack('sixto', 'Sixto', 'SX', HOENN_TEAMS_DATA.sixto, 'Alto Mando de Hoenn (Sixto): 8 equipos cargados con leads y específicos.'),
        buildLeaderFromPack('fatima', 'Fátima', 'FT', HOENN_TEAMS_DATA.fatima || HOENN_TEAMS_DATA.sixto, 'Alto Mando de Hoenn (Fátima): equipos y leads listos para editar.'),
        buildLeaderFromPack('nivea', 'Nívea', 'NV', HOENN_TEAMS_DATA.nivea || HOENN_TEAMS_DATA.sixto, 'Alto Mando de Hoenn (Nívea): equipos y leads listos para editar.'),
        buildLeaderFromPack('dracon', 'Dracón', 'DR', HOENN_TEAMS_DATA.dracon || HOENN_TEAMS_DATA.sixto, 'Alto Mando de Hoenn (Dracón): equipos y leads listos para editar.'),
        buildLeaderFromPack('plubio', 'Plubio', 'PL', HOENN_TEAMS_DATA.plubio || HOENN_TEAMS_DATA.sixto, 'Campeón de Hoenn (Plubio): equipos y leads listos para editar.')
      ];

      const johtoLeaders = [
        buildLeaderFromPack('will', 'Will', 'WI', JOHTO_TEAMS_DATA.will, 'Alto Mando de Johto (Will): equipos y leads cargados.'),
        buildLeaderFromPack('koga', 'Koga', 'KO', JOHTO_TEAMS_DATA.koga, 'Alto Mando de Johto (Koga): 8 equipos cargados con leads y específicos.'),
        buildLeaderFromPack('bruno', 'Bruno', 'BR', JOHTO_TEAMS_DATA.bruno, 'Alto Mando de Johto (Bruno): 8 equipos cargados con leads y variantes.'),
        buildLeaderFromPack('karen', 'Karen', 'KA', JOHTO_TEAMS_DATA.karen, 'Alto Mando de Johto (Karen): 8 equipos cargados con leads y variantes.'),
        buildLeaderFromPack('lance', 'Lance', 'LA', JOHTO_TEAMS_DATA.lance, 'Campeón de Johto (Lance): 8 equipos cargados con leads y variantes.')
      ];

      const kantoLeaders = [
        buildLeaderFromPack('lorelei', 'Lorelei', 'LO', KANTO_TEAMS_DATA.lorelei || KANTO_TEAMS_DATA.agatha, 'Alto Mando de Kanto (Lorelei): equipos y leads listos para editar.'),
        buildLeaderFromPack('bruno_k', 'Bruno', 'BR', KANTO_TEAMS_DATA.bruno || KANTO_TEAMS_DATA.agatha, 'Alto Mando de Kanto (Bruno): equipos y leads listos para editar.'),
        buildLeaderFromPack('agatha', 'Agatha', 'AG', KANTO_TEAMS_DATA.agatha, 'Alto Mando de Kanto (Agatha): leads y equipo 1 cargados.'),
        buildLeaderFromPack('lance_k', 'Lance', 'LA', KANTO_TEAMS_DATA.lance || KANTO_TEAMS_DATA.agatha, 'Alto Mando de Kanto (Lance): equipos y leads listos para editar.'),
        buildLeaderFromPack('azul', 'Azul', 'AZ', KANTO_TEAMS_DATA.azul || KANTO_TEAMS_DATA.agatha, 'Campeón de Kanto (Azul): equipos y leads listos para editar.')
      ];

      return {
        id: 'guia_principal',
        name: 'Farmeo de Ligas PokeMMO (Principal)',
        description: 'Guía base editable con las 5 regiones, variantes desplegables y equipos asignables por ruta.',
        pageTitle: 'FARMEO DE LIGAS POKEMMO',
        routeText: 'Teselia -> Sinnoh (casa) -> Hoenn (casa) -> Johto -> Kanto (casa)',
        recommendations: [...DEFAULT_RECOMMENDATIONS],
        uiTexts: {},
        routeAssignments: {},
        regions: {
          teselia: teseliaLeaders,
          sinnoh: sinnohLeaders,
          hoenn: hoennLeaders,
          johto: johtoLeaders,
          kanto: kantoLeaders
        }
      };
    }

    function normalizeGuide(rawGuide) {
      const fallback = createDefaultGuide();
      if (!rawGuide || typeof rawGuide !== 'object') return fallback;

      const normalizedRegions = {};
      for (const reg of REGIONS) {
        const list = Array.isArray(rawGuide.regions?.[reg.id]) && rawGuide.regions[reg.id].length > 0
          ? rawGuide.regions[reg.id]
          : fallback.regions[reg.id];

        normalizedRegions[reg.id] = list.map((leader, lIdx) => {
          const baseLeader = fallback.regions[reg.id].find(b => b.id === leader?.id) || fallback.regions[reg.id][lIdx] || fallback.regions[reg.id][0];
          const pkList = Array.isArray(leader?.pokemon) && leader.pokemon.length > 0
            ? leader.pokemon
            : baseLeader.pokemon;

          const resolvedTeams = Array.isArray(leader?.teams) && leader.teams.length > 0
            ? cloneObj(leader.teams)
            : cloneObj(baseLeader.teams || []);
          resolvedTeams.sort((a, b) => Number(a.number) - Number(b.number));

          return {
            id: leader.id || uid(`leader_${reg.id}`),
            name: leader.name || baseLeader.name,
            code: (leader.code || baseLeader.code || leader.name?.slice(0, 2) || 'PK').toUpperCase(),
            notes: typeof leader.notes === 'string' ? leader.notes : (baseLeader.notes || ''),
            teams: resolvedTeams,
            specific: Array.isArray(leader.specific) ? [...leader.specific] : [...(baseLeader.specific || [])],
            pokemon: pkList.map((pk, pIdx) => {
              const slug = slugifyPokemon(pk.name, pk.slug);
              const variants = Array.isArray(pk.variants)
                ? pk.variants.map((v, vIdx) => ({
                    id: v.id || uid('var'),
                    title: v.title || `Variante ${vIdx + 1}`,
                    itemOrRole: v.itemOrRole || '',
                    teamNumber: Number(v.teamNumber) || 1,
                    steps: Array.isArray(v.steps) ? v.steps.map(s => String(s ?? '')) : []
                  }))
                : [];

              return {
                id: pk.id || uid('pkmn'),
                name: pk.name || 'Pokémon',
                slug,
                tag: pk.tag || '',
                variants,
                widgets: Array.isArray(pk.widgets) ? cloneObj(pk.widgets) : []
              };
            })
          };
        });
      }

      // Orden fijo de los líderes de Sinnoh (los líderes que agregues tú quedan al final)
      const SINNOH_ORDER = ['alecran', 'gaia', 'fausto', 'delos', 'cintia'];
      if (Array.isArray(normalizedRegions.sinnoh)) {
        const rank = (l) => { const i = SINNOH_ORDER.indexOf(l.id); return i === -1 ? SINNOH_ORDER.length : i; };
        normalizedRegions.sinnoh = normalizedRegions.sinnoh
          .map((l, i) => ({ l, i }))
          .sort((a, b) => rank(a.l) - rank(b.l) || a.i - b.i)
          .map(x => x.l);
      }

      // Una sola vez por guía guardada: agrega los Pokémon que están en los equipos y faltaban en la lista
      if (rawGuide.pokemonSyncV !== 1) {
        Object.values(normalizedRegions).forEach(list => (list || []).forEach(syncLeaderPokemonWithTeams));
      }

      return {
        id: rawGuide.id || uid('guia'),
        pokemonSyncV: 1,
        name: rawGuide.name || 'Guía sin título',
        description: rawGuide.description || '',
        pageTitle: rawGuide.pageTitle || 'FARMEO DE LIGAS POKEMMO',
        routeText: rawGuide.routeText || fallback.routeText,
        recommendations: Array.isArray(rawGuide.recommendations) && rawGuide.recommendations.length > 0
          ? rawGuide.recommendations.map(r => String(r ?? ''))
          : [...DEFAULT_RECOMMENDATIONS],
        uiTexts: rawGuide.uiTexts && typeof rawGuide.uiTexts === 'object' ? cloneObj(rawGuide.uiTexts) : {},
        routeAssignments: rawGuide.routeAssignments && typeof rawGuide.routeAssignments === 'object'
          ? cloneObj(rawGuide.routeAssignments)
          : {},
        regions: normalizedRegions
      };
    }

    function getRegionTeamFallback(leader) {
      const id = leader?.id || '';
      if (TESELIA_TEAMS_DATA[id]?.teams) return cloneObj(TESELIA_TEAMS_DATA[id].teams);
      if (id === 'cintia' && SINNOH_TEAMS_DATA.cynthia?.teams) return cloneObj(SINNOH_TEAMS_DATA.cynthia.teams);
      if (SINNOH_TEAMS_DATA[id]?.teams) return cloneObj(SINNOH_TEAMS_DATA[id].teams);
      if (HOENN_TEAMS_DATA[id]?.teams) return cloneObj(HOENN_TEAMS_DATA[id].teams);
      if (JOHTO_TEAMS_DATA[id]?.teams) return cloneObj(JOHTO_TEAMS_DATA[id].teams);
      if (KANTO_TEAMS_DATA[id]?.teams) return cloneObj(KANTO_TEAMS_DATA[id].teams);
      if (KANTO_TEAMS_DATA[id.replace(/_k$/, '')]?.teams) return cloneObj(KANTO_TEAMS_DATA[id.replace(/_k$/, '')].teams);
      const regList = getRegionLeaders(state.region);
      const firstWithTeams = regList.find(l => Array.isArray(l.teams) && l.teams.length > 0);
      if (firstWithTeams) return cloneObj(firstWithTeams.teams);
      return cloneObj(TESELIA_TEAMS_DATA.anis.teams);
    }

    function createInitialAppData() {
      const mainGuide = createDefaultGuide();
      return {
        activeGuideId: mainGuide.id,
        guides: [mainGuide]
      };
    }

    function loadAppData() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return createInitialAppData();
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed.guides) || parsed.guides.length === 0) {
          return createInitialAppData();
        }
        const guides = parsed.guides.map(normalizeGuide);
        const activeGuideId = guides.some(g => g.id === parsed.activeGuideId)
          ? parsed.activeGuideId
          : guides[0].id;
        return { activeGuideId, guides };
      } catch (_) {
        return createInitialAppData();
      }
    }

