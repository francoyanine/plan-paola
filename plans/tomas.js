'use strict';

// Plan de Tomás: rutina de 4 días (Upper A, Lower, Upper B, Full Body) y minuta de 5 comidas con meta de 2.800 kcal.
// Para cambiar el plan se edita este archivo y se vuelve a publicar.
// Cada persona tiene su archivo en plans/ y se activa con plan = '<id>' en su ficha (ver data.js).
// rest: segundos de descanso [mín, máx]. inc: kg que se suben al progresar. type: 'reps' | 'time' (segundos).
// history: comparte el historial con otro ejercicio igual de otra rutina (así la app sugiere el peso con lo último que hizo).

(function () {
  const REST_COMP = [180, 300];
  const REST_ISO = [120, 240];
  const REST_CORE = [60, 120];

  const ROUTINES = {
    UA: {
      id: 'UA', name: 'Upper A', kind: 'upper', day: 'Lunes', minutes: 70,
      exercises: [
        { id: 'ua1', name: 'Press plano en Smith', sets: 2, reps: [8, 10], rest: REST_COMP, inc: 2.5, approach: 3, group: 'Pecho' },
        { id: 'ua2', name: 'Press inclinado bajo con mancuernas', sets: 2, reps: [8, 10], rest: REST_COMP, inc: 2, incLabel: 'por mancuerna', group: 'Pecho', history: 'mancuernas-inclinado' },
        { id: 'ua3', name: 'Remo con pecho apoyado con mancuernas', sets: 3, reps: [10, 12], rest: REST_COMP, inc: 2, incLabel: 'por mancuerna', approach: 1, group: 'Espalda' },
        { id: 'ua4', name: 'Curl de bíceps «stand away» en polea', sets: 3, reps: [10, 12], rest: REST_ISO, inc: 2.5, group: 'Bíceps',
          note: 'De pie, alejado de la polea, con el brazo atrás del cuerpo para estirar el bíceps abajo.' },
        { id: 'ua5', name: 'Extensión de tríceps cruzada unilateral con cuff', sets: 3, reps: [10, 12], rest: REST_ISO, inc: 2.5, perSide: true, group: 'Tríceps' },
        { id: 'ua6', name: 'Vuelo lateral acostado con cables con cuffs', sets: 3, reps: [10, 12], rest: REST_ISO, inc: 2.5, group: 'Hombro' }
      ]
    },
    LO: {
      id: 'LO', name: 'Lower', kind: 'lower', day: 'Martes', minutes: 70,
      exercises: [
        { id: 'lo1', name: 'Crunch en polea', sets: 2, reps: [10, 12], rest: REST_CORE, inc: 2.5, superset: 'lo1b', group: 'Abdomen',
          note: 'Enrollar la columna llevando las costillas a la pelvis. Sin descanso, pasar a la plancha lateral.' },
        { id: 'lo1b', name: 'Plancha lateral', sets: 2, type: 'time', rest: REST_ISO, inc: 0, perSide: true, supersetOf: 'lo1', group: 'Abdomen' },
        { id: 'lo2', name: 'Vuelo lateral unilateral en polea con cuff', sets: 3, reps: [10, 12], rest: REST_ISO, inc: 2.5, perSide: true, group: 'Hombro' },
        { id: 'lo3', name: 'Leg curl sentado', sets: 2, reps: [10, 12], rest: REST_ISO, inc: 2.5, group: 'Isquiotibiales' },
        { id: 'lo4', name: 'Sentadilla high bar en Smith', sets: 2, reps: [8, 10], rest: REST_COMP, inc: 2.5, approach: 3, group: 'Cuádriceps y glúteo' },
        { id: 'lo5', name: 'Prensa unilateral', sets: 2, reps: [10, 12], rest: REST_COMP, inc: 5, perSide: true, group: 'Cuádriceps' },
        { id: 'lo6', name: 'Calf raise en prensa', sets: 3, reps: [10, 12], rest: REST_ISO, inc: 5, group: 'Pantorrillas' }
      ]
    },
    UB: {
      id: 'UB', name: 'Upper B', kind: 'upper', day: 'Jueves', minutes: 70,
      exercises: [
        { id: 'ub1', name: 'Elevación de piernas (leg raises)', sets: 2, reps: [10, 15], rest: REST_CORE, superset: 'ub1b', group: 'Abdomen',
          note: 'Sin descanso, pasar a la plancha.' },
        { id: 'ub1b', name: 'Plancha', sets: 2, type: 'time', rest: REST_ISO, inc: 0, supersetOf: 'ub1', group: 'Abdomen' },
        { id: 'ub2', name: 'Jalón al pecho bilateral, agarre prono', sets: 2, reps: [8, 10], rest: REST_COMP, inc: 2.5, approach: 2, group: 'Espalda' },
        { id: 'ub3', name: 'Press inclinado bajo en Smith', sets: 2, reps: [8, 10], rest: REST_COMP, inc: 2.5, approach: 3, group: 'Pecho' },
        { id: 'ub4', name: 'Remo dorsal unilateral en polea, en banco', sets: 2, reps: [10, 12], rest: REST_COMP, inc: 2.5, perSide: true, group: 'Espalda' },
        { id: 'ub5', name: 'Curl de bíceps predicador unilateral', sets: 3, reps: [10, 12], rest: REST_ISO, inc: 2.5, perSide: true, group: 'Bíceps' },
        { id: 'ub6', name: 'Extensión de tríceps sobre la cabeza con cuff', sets: 3, reps: [10, 12], rest: REST_ISO, inc: 2.5, group: 'Tríceps' }
      ]
    },
    FB: {
      id: 'FB', name: 'Full Body', kind: 'lower', day: 'Viernes', minutes: 75,
      exercises: [
        { id: 'fb1', name: 'Peso muerto rumano (RDL)', sets: 2, reps: [8, 10], rest: REST_COMP, inc: 2.5, approach: 3, group: 'Isquiotibiales y glúteo' },
        { id: 'fb2', name: 'Prensa', sets: 2, reps: [8, 10], rest: REST_COMP, inc: 5, approach: 2, group: 'Cuádriceps' },
        { id: 'fb3', name: 'Press inclinado bajo con mancuernas', sets: 2, reps: [8, 10], rest: REST_COMP, inc: 2, incLabel: 'por mancuerna', approach: 2, group: 'Pecho', history: 'mancuernas-inclinado' },
        { id: 'fb4', name: 'Jalón dorsal unilateral', sets: 3, reps: [10, 12], rest: REST_COMP, inc: 2.5, perSide: true, group: 'Espalda' },
        { id: 'fb5', name: 'Extensión de tríceps con doble cuerda', sets: 3, reps: [10, 12], rest: REST_ISO, inc: 2.5, group: 'Tríceps' },
        { id: 'fb6', name: 'Curl de bíceps unilateral con mancuerna', sets: 3, reps: [10, 12], rest: REST_ISO, inc: 2, perSide: true, group: 'Bíceps' },
        { id: 'fb7', name: 'Vuelo posterior en máquina o en polea', sets: 3, reps: [12, 15], rest: REST_ISO, inc: 2.5, group: 'Hombro posterior' }
      ]
    }
  };

  const ROUTINE_ORDER = ['UA', 'LO', 'UB', 'FB'];

  // Macros. Si el coach cambia las calorías, los carbohidratos se recalculan (proteína y grasa quedan fijas).
  const PHASES = {
    pre: { name: 'Antes de empezar', short: 'Pre', macros: { p: 195, g: 55 }, kcalKey: 'base', steps: 8000 },
    base: { name: 'Bloque 1', short: 'Bloque 1', weeks: 12, macros: { p: 195, g: 55 }, kcalKey: 'base', steps: 8000 },
    maint: { name: 'Mantención', short: 'Mantención', macros: { p: 195, g: 55 }, kcalKey: 'base', steps: 8000 }
  };

  // Día tipo. Valores por porción: kcal, p (proteína), g (grasa), c (carbohidratos disponibles), calculados con foods.js.
  // cat = grupo para calcular equivalencias. alts = reemplazos sugeridos, por nombre en foods.js. free = no se cuenta.
  // options = la comida tiene dos alternativas; Tomás elige cuál hizo ese día.
  const PAN_ALTS = ['Hallulla', 'Pan amasado', 'Pan de molde integral', 'Pan pita', 'Tortilla de harina (wrap)', 'Galletas de arroz', 'Avena'];
  const PROTEINA_ALTS = ['Atún en agua, drenado', 'Pechuga de pollo, cocida', 'Pechuga de pollo, cruda', 'Carne molida 5 % grasa, cruda', 'Filete de vacuno, crudo',
    'Pescado blanco (merluza, reineta), crudo', 'Huevo entero', 'Lomo de cerdo, crudo'];
  const MARRAQUETA = { name: 'Marraqueta', qty: '100 g (1 marraqueta)', kcal: 267, p: 9, g: 1, c: 55, cat: 'carbo', alts: PAN_ALTS };
  const PAVO = { name: 'Jamón de pavo', qty: '50 g (≈2–3 láminas)', kcal: 67, p: 10, g: 3, c: 0, cat: 'proteina', alts: ['Jamón de cerdo', 'Huevo entero', 'Queso cottage', 'Atún en agua, drenado', 'Pechuga de pollo, cocida'] };
  const LECHE = { name: 'Leche descremada', qty: '200 ml', kcal: 68, p: 7, g: 0, c: 10, cat: 'lacteo', alts: ['Leche semidescremada', 'Leche Protein+ sabor (Soprole)', 'Yogur natural descremado', 'Yogur Protein+ (Soprole)'] };

  const FRUTA = { name: 'Fruta', qty: '1 porción de 75 kcal (1 plátano chico, 1 manzana o 2 mandarinas)', kcal: 75, p: 1, g: 0, c: 18, cat: 'fruta',
    alts: ['Plátano', 'Manzana', 'Naranja', 'Mandarina', 'Pera', 'Kiwi', 'Uvas', 'Frutillas'] };
  // 100 kcal de vegetales al día, repartidas entre almuerzo y cena (≈200 g de verduras en cada una). Se cuentan.
  const VEGETALES = { name: 'Vegetales (ensalada o cocidos)', qty: '50 kcal (≈200 g: 2 tazas de ensalada o 1 taza de verduras cocidas)', kcal: 50, p: 3, g: 0, c: 8, cat: 'verdura',
    alts: ['Brócoli', 'Zanahoria', 'Tomate', 'Zapallo italiano', 'Lechuga', 'Repollo', 'Pepino', 'Espinaca'] };

  const MEALS = [
    {
      id: 'm1', name: 'Desayuno', foods: [
        { id: 'd1', name: 'Huevos enteros', qty: '4 unidades (200 g)', kcal: 286, p: 25, g: 19, c: 1, cat: 'proteina', alts: ['Clara de huevo', 'Jamón de pavo', 'Queso cottage', 'Atún en agua, drenado'] },
        Object.assign({ id: 'd2' }, LECHE),
        Object.assign({ id: 'd3' }, MARRAQUETA),
        { id: 'd4', name: 'Té o café sin azúcar', qty: 'a gusto', kcal: 0, p: 0, g: 0, c: 0, free: true }
      ]
    },
    {
      id: 'm5', name: 'Colación de la mañana', foods: [
        Object.assign({ id: 'k1' }, MARRAQUETA),
        Object.assign({ id: 'k2' }, PAVO),
        { id: 'k3', name: 'Queso gauda o mantecoso', qty: '20 g (1 lámina)', kcal: 71, p: 5, g: 5, c: 0, cat: 'lacteo', alts: ['Queso chanco', 'Queso mozzarella light', 'Quesillo', 'Queso cottage'] }
      ]
    },
    {
      id: 'm2', name: 'Almuerzo', foods: [
        { id: 'a1', name: 'Arroz (peso crudo)', qty: '80 g crudo (≈240 g cocido)', kcal: 292, p: 6, g: 1, c: 63, cat: 'carbo',
          alts: ['Fideos, crudos', 'Fideos, cocidos', 'Papa, cocida', 'Arroz blanco, cocido', 'Quínoa, cruda', 'Lentejas, crudas', 'Garbanzos, cocidos', 'Arroz integral, crudo'] },
        { id: 'a2', name: 'Pechuga de pollo (peso cocido)', qty: '120 g cocida', kcal: 198, p: 37, g: 4, c: 0, cat: 'proteina', alts: PROTEINA_ALTS.filter(n => n !== 'Pechuga de pollo, cocida') },
        Object.assign({ id: 'a3' }, VEGETALES),
        Object.assign({ id: 'a4' }, FRUTA)
      ]
    },
    {
      id: 'm4', name: 'Once', options: [
        { id: 'a', label: 'Marraqueta y pavo', foods: [
          Object.assign({ id: 't1' }, MARRAQUETA),
          Object.assign({ id: 't2' }, PAVO),
          Object.assign({ id: 't3' }, LECHE)
        ] },
        { id: 'b', label: 'Yogur, avena y fruta', foods: [
          { id: 'tb1', name: 'Yogur Protein+ (Soprole)', qty: '2 potes (310 g)', kcal: 211, p: 20, g: 6, c: 20, cat: 'lacteo', alts: ['Yogur griego natural descremado', 'Leche Protein+ sabor (Soprole)', 'Queso cottage'] },
          { id: 'tb2', name: 'Avena', qty: '30 g (3 cucharadas)', kcal: 114, p: 4, g: 2, c: 17, cat: 'carbo', alts: ['Granola', 'Cereal corn flakes', 'Galletas de arroz', 'Marraqueta'] },
          Object.assign({ id: 'tb3' }, FRUTA),
          Object.assign({ id: 'tb4' }, LECHE)
        ] }
      ]
    },
    {
      id: 'm3', name: 'Cena', foods: [
        { id: 'o1', name: 'Carne magra (posta negra o rosada, peso crudo)', qty: '150 g cruda · o 1 lata de atún en agua (toca «Equivalencias»)', kcal: 192, p: 34, g: 5, c: 0, cat: 'proteina',
          alts: ['Atún en agua, drenado'].concat(PROTEINA_ALTS.filter(n => n !== 'Atún en agua, drenado')) },
        Object.assign({ id: 'o2' }, MARRAQUETA),
        Object.assign({ id: 'o3' }, LECHE),
        { id: 'o4', name: 'Palta', qty: '50 g', kcal: 80, p: 1, g: 7, c: 1, cat: 'grasa', alts: ['Aceite de oliva', 'Nueces', 'Almendras', 'Maní tostado', 'Mantequilla de maní'] },
        Object.assign({ id: 'o5' }, VEGETALES)
      ]
    }
  ];

  const NUTRITION_TIPS = [
    'Son 5 comidas. Pesa los alimentos las primeras semanas: el arroz y la carne se pesan crudos; la pechuga de pollo, cocida.',
    'En la once eliges una de las dos opciones con los botones de arriba de la comida: marraqueta con pavo, o 2 yogures Protein+ con avena y fruta.',
    'En la cena puedes cambiar la carne por 1 lata de atún en agua: toca «Equivalencias» y elige el atún.',
    'Si quieres cambiar un alimento, toca «Equivalencias» y la app te da los gramos equivalentes.',
    'Vegetales: 100 kcal al día, mitad en el almuerzo y mitad en la cena (≈200 g en cada una). Se cuentan: márcalos como el resto.',
    'Té, café y bebidas sin azúcar: libres.'
  ];

  // Página «Plan y reglas» (Más → Plan y reglas). k = calorías por fase, coach = nombre del coach.
  const guide = (k, coach, nf) => `<section class="card prose"><h2>Cada día</h2><ul>
        <li><b>Calorías:</b> ${nf(k.base, 0)} kcal diarias, con 195 g de proteína.</li>
        <li><b>Pasos:</b> la meta es de 8.000 pasos diarios.</li>
        <li><b>Pesarse:</b> todos los días, apenas te levantes y después de ir al baño, antes de comer o tomar líquidos.</li></ul></section>
      <section class="card prose"><h2>La semana</h2><ul>
        <li><b>Lunes:</b> Upper A · <b>Martes:</b> Lower · <b>Jueves:</b> Upper B · <b>Viernes:</b> Full Body.</li>
        <li>Si un día no puedes, hazlo al día siguiente; la app te muestra lo que va atrasado.</li></ul></section>
      <section class="card prose"><h2>Cómo se entrena</h2><ul>
        <li><b>RIR</b> son las repeticiones que quedan en reserva. RIR 1 = podrías hacer una más con buena técnica, pero no dos.</li>
        <li><b>Semanas 1–2:</b> todas las series a RIR 2. <b>Desde la semana 3:</b> la primera a RIR 2 y las demás a RIR 1, salvo que ${coach} indique otra cosa.</li>
        <li><b>Descansos:</b> 3–5 min en press, remos, jalones, sentadilla, prensa y peso muerto rumano. 2–4 min en el resto.</li>
        <li><b>Superseries:</b> el abdominal y la plancha van seguidos, sin descanso entre medio.</li>
        <li><b>Progresión:</b> cuando todas las series llegan al tope del rango, se sube el peso lo mínimo y se vuelve al número bajo. La app te lo sugiere en cada ejercicio.</li>
        <li><b>Calentamiento:</b> 5 min suaves y series de aproximación en el primer ejercicio de cada grupo.</li></ul></section>
      <section class="card prose"><h2>Cómo se ajusta</h2><ul>
        <li>Se mira el promedio de peso de la semana, no un día suelto. ${coach} ajusta las calorías según cómo vayas.</li></ul></section>`;

  // ---------- Configuración del plan ----------
  // Calendario: fixed = día de la semana (0 = lunes) → rutina.
  window.PLANS = window.PLANS || {};
  window.PLANS.tomas = {
    id: 'tomas', person: 'Tomás',
    ROUTINES, ROUTINE_ORDER, PHASES, MEALS, NUTRITION_TIPS,
    schedule: { fixed: { 0: 'UA', 1: 'LO', 3: 'UB', 4: 'FB' } },
    kcal: { defaults: { base: 2800 }, fields: [{ key: 'base', label: 'Calorías diarias' }] },
    pain: null,
    guide
  };
})();
