    const STORAGE_KEY = 'pokemmo_ligas_guia_v1';

    const REGIONS = [
      { id: 'teselia', name: 'Teselia' },
      { id: 'sinnoh', name: 'Sinnoh' },
      { id: 'hoenn', name: 'Hoenn' },
      { id: 'johto', name: 'Johto' },
      { id: 'kanto', name: 'Kanto' }
    ];

    const DEFAULT_RECOMMENDATIONS = [
      'EQUIPO NECESARIO: 👉 Hacer Click Aquí 👉',
      'Aqui Farmeo en Stream 👉 https://www.twitch.tv/parzivalmmo',
      'Completa cada Liga 5 veces antes.',
      'Link De Reportes 👉 https://discord.com/invite/pKPxjAFNmA',
      'Recuerda Que Otra Vez Sirve Para Bostearte 2 Veces Cuando se acaba usalo otra vez,si te hace falta bostearte mas.',
      'Desactivar EXP Share/Reamplificador.',
      'Compra 20 Ataque x , Velocidad x ,Especial x , Precisión x Y 5 Defensa X y Defensa Especial X .',
      'Recuerda que el primer numero es maquinacion o especial x.',
      'Y el segundo numero es Velocidad',
      'Utilizar "Otra Vez" con Gengar salvo indicación.',
      'Reportar errores en Discord.'
    ];

    const TYPE_STYLES = {
      'Normal': 'bg-stone-500 text-white',
      'Fuego': 'bg-orange-600 text-white',
      'Agua': 'bg-sky-600 text-white',
      'Eléctrico': 'bg-amber-400 text-slate-950',
      'Planta': 'bg-emerald-600 text-white',
      'Hielo': 'bg-cyan-500 text-slate-950',
      'Lucha': 'bg-rose-700 text-white',
      'Veneno': 'bg-purple-700 text-white',
      'Tierra': 'bg-amber-700 text-white',
      'Volador': 'bg-indigo-500 text-white',
      'Psíquico': 'bg-pink-600 text-white',
      'Bicho': 'bg-lime-600 text-slate-950',
      'Roca': 'bg-yellow-700 text-white',
      'Fantasma': 'bg-violet-800 text-white',
      'Dragón': 'bg-blue-700 text-white',
      'Siniestro': 'bg-zinc-800 text-slate-100 border border-zinc-600',
      'Acero': 'bg-slate-500 text-slate-950',
      'Hada': 'bg-fuchsia-500 text-white'
    };

