'use strict';

// Lógica compartida entre la app de la persona y la app de coach: fechas, fases, RIR y progresión.
(function () {
  const { ROUTINES, PHASES } = window.DATA;
  const DOW = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const DOW_LONG = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => ymd(new Date());
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
  const dowIdx = s => (parse(s).getDay() + 6) % 7;
  const mondayOf = s => addDays(s, -dowIdx(s));
  const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const fmtDay = s => { const d = parse(s); return `${DOW_LONG[dowIdx(s)]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
  const fmtShort = s => { const d = parse(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
  const nf = (n, max = 1) => Number(n).toLocaleString('es-CL', { maximumFractionDigits: max });
  const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const avg = arr => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);

  // Semana del plan a partir del lunes de inicio. Las fases con "weeks" (en el orden del plan) van una tras otra;
  // después viene la mantención. Antes de la fecha de inicio la fase es "pre".
  const PHASE_SEQ = Object.keys(PHASES).filter(k => PHASES[k].weeks);
  const totalWeeks = PHASE_SEQ.reduce((n, k) => n + PHASES[k].weeks, 0);
  function blockFor(startDate, date) {
    const days = daysBetween(startDate, date);
    const week = Math.floor(days / 7) + 1;
    if (days < 0) return { week, phase: 'pre', weekIn: null, weeksTotal: null, info: PHASES.pre };
    let from = 0;
    for (const k of PHASE_SEQ) {
      const len = PHASES[k].weeks;
      if (week <= from + len) return { week, phase: k, weekIn: week - from, weeksTotal: len, info: PHASES[k] };
      from += len;
    }
    return { week, phase: 'maint', weekIn: week - from, weeksTotal: null, info: PHASES.maint };
  }
  const weekStart = (startDate, week) => addDays(startDate, (week - 1) * 7);

  // RIR del coach: "2-1" = primera serie RIR 2 y el resto RIR 1; "1" o "0" = todas iguales.
  // Sin indicación: semanas 1–2 todo a RIR 2, después 2-1. Nunca se usa RIR 3.
  const RIR_SCHEMES = ['2-1', '2', '1-0', '1', '0'];
  function parseRir(scheme) {
    const parts = String(scheme || '').split('-').map(s => s.trim()).filter(Boolean).map(Number);
    return parts.length && parts.every(n => Number.isInteger(n) && n >= 0 && n <= 5) ? parts : null;
  }
  const defaultScheme = week => (week <= 2 ? '2' : '2-1');
  function rirForSet(scheme, week, i) {
    const parts = parseRir(scheme) || parseRir(defaultScheme(week));
    return parts[Math.min(i, parts.length - 1)];
  }
  const rirList = (scheme, week, n) => Array.from({ length: n }, (_, i) => rirForSet(scheme, week, i));

  function resolveEx(ex, alt) {
    if (alt && ex.shoulder) {
      return Object.assign({}, ex, ex.shoulder, { id: ex.id, alt: true, histKey: (ex.shoulder.history || ex.history || ex.id) + ':alt' });
    }
    return Object.assign({}, ex, { alt: false, histKey: ex.history || ex.id });
  }
  const isBodyweight = rx => !rx.inc;
  const findExercise = id => {
    for (const r of Object.values(ROUTINES)) {
      const ex = r.exercises.find(e => e.id === id);
      if (ex) return { routine: r, ex };
    }
    return null;
  };

  const setText = (rx, s) => {
    if (rx.type === 'time') return `${s.reps} s`;
    const kg = num(s.kg);
    return kg ? `${nf(kg, 2)} kg × ${s.reps}` : `${s.reps} reps`;
  };
  const setsText = (rx, sets) => {
    if (!sets.length) return '—';
    const kgs = sets.map(s => num(s.kg) || 0);
    if (rx.type !== 'time' && kgs.every(k => k === kgs[0]) && kgs[0]) return `${nf(kgs[0], 2)} kg × ${sets.map(s => s.reps).join(' · ')}`;
    return sets.map(s => setText(rx, s)).join(' · ');
  };

  // Última vez que se hizo ese ejercicio (o su variante), antes de un momento dado.
  function lastPerfIn(sessions, histKey, before) {
    const list = sessions.filter(s => before == null || s.finishedAt < before).sort((a, b) => a.finishedAt - b.finishedAt);
    for (let i = list.length - 1; i >= 0; i--) {
      for (const e of Object.values(list[i].ex)) {
        if (e.histKey === histKey && e.sets.length) return { date: list[i].date, week: list[i].week, sets: e.sets };
      }
    }
    return null;
  }

  // Doble progresión: si todas las series llegaron al tope del rango, se sube el mínimo.
  function autoSuggest(rx, last, rir) {
    if (rx.type === 'time') {
      return last ? { text: 'Hoy: intenta sumar 5–10 segundos.' } : { text: 'Mantener la posición el máximo tiempo con buena técnica.' };
    }
    const range = `${rx.reps[0]}–${rx.reps[1]}`;
    if (!last) {
      return { text: isBodyweight(rx) ? `Primera vez: apunta a ${range} repeticiones con buena técnica.` : `Primera vez: elige un peso con el que llegues a ${range} repeticiones dejando ${rir} en reserva.` };
    }
    const top = rx.reps[1];
    const allTop = last.sets.length >= rx.sets && last.sets.every(s => (num(s.reps) || 0) >= top);
    const kg = num(last.sets[0].kg) || 0;
    if (!kg || isBodyweight(rx)) {
      return { text: allTop ? `Llegaste a ${top}. Hoy hazlo más lento y controlado.` : 'Hoy: sumar 1 repetición en cada serie.' };
    }
    if (allTop) {
      const nk = Math.round((kg + rx.inc) * 100) / 100;
      return { kg: nk, up: true, text: `Hoy: subir a ${nf(nk, 2)} kg${rx.incLabel ? ' ' + rx.incLabel : ''} y volver a ${rx.reps[0]} reps.` };
    }
    return { kg, text: `Hoy: repetir ${nf(kg, 2)} kg e intentar sumar repeticiones.` };
  }

  // Indicación del coach para un ejercicio: { kgs: [kg por serie], kg: kg de la serie 1, sets, rir, note }.
  const presSets = (p, rx) => (p && Number(p.sets) > 0 ? Number(p.sets) : rx.sets);
  function presKgAt(p, i) {
    if (!p) return null;
    const v = p.kgs && p.kgs[i] !== undefined && p.kgs[i] !== null && p.kgs[i] !== '' ? p.kgs[i] : p.kg;
    return v === null || v === undefined || v === '' ? null : Number(v);
  }
  const hasKg = p => !!p && (presKgAt(p, 0) !== null || (p.kgs || []).some(v => v !== null && v !== '' && v !== undefined));

  // Progresión lineal (el mismo peso en todas las series), desde el peso de la serie 1 del último registro:
  // todas las series al tope del rango → sube; promedio de reps bajo el mínimo → baja; si no, se mantiene.
  function progressFrom(rx, last, inc, sets) {
    if (rx.type === 'time' || !rx.inc || !last || !last.sets.length) return null;
    const kg = num(last.sets[0].kg);
    if (!kg) return null;
    const reps = last.sets.map(x => num(x.reps) || 0);
    const allTop = last.sets.length >= Math.min(sets || rx.sets, rx.sets) && reps.every(r => r >= rx.reps[1]);
    const step = allTop ? 1 : (avg(reps) < rx.reps[0] ? -1 : 0);
    const next = Math.max(0, Math.round((kg + step * inc) * 100) / 100);
    return { kgs: Array(sets || rx.sets).fill(next), action: step > 0 ? 'up' : (step < 0 ? 'down' : 'keep') };
  }

  // Diferencia de una serie con la misma serie de la vez anterior: "+1 rep", "+2,5 kg −2 reps".
  function setDelta(cur, prev) {
    if (!prev) return '';
    const dk = Math.round(((num(cur.kg) || 0) - (num(prev.kg) || 0)) * 100) / 100;
    const dr = (num(cur.reps) || 0) - (num(prev.reps) || 0);
    const parts = [];
    if (dk) parts.push(`${dk > 0 ? '+' : '−'}${nf(Math.abs(dk), 2)} kg`);
    if (dr) parts.push(`${dr > 0 ? '+' : '−'}${Math.abs(dr)} rep${Math.abs(dr) === 1 ? '' : 's'}`);
    return parts.join(' ');
  }

  // Comidas del día: plan de la fase, cambios de alimento y extras. day = registro de comida del día.
  const r1 = n => Math.round(n * 10) / 10;
  const fmtM = n => String(n >= 10 ? Math.round(n) : r1(n)).replace('.', ',');
  // day.qty[id] = porciones del plan (1,5 = una vez y media lo indicado). Los extras sin gramos son agregados rápidos.
  function mealsForDay(cut, day) {
    const swaps = (day && day.swaps) || {};
    const extra = (day && day.extra) || [];
    const qty = (day && day.qty) || {};
    // Comidas con opciones (m.options = [{ id, label, foods }]): day.opt[id de la comida] dice cuál eligió; por defecto, la primera.
    const optSel = (day && day.opt) || {};
    return window.DATA.MEALS.map(m => {
      const chosen = m.options ? (m.options.find(o => o.id === optSel[m.id]) || m.options[0]) : null;
      return {
      id: m.id, name: m.name,
      options: m.options ? m.options.map(o => ({ id: o.id, label: o.label })) : null, opt: chosen ? chosen.id : null,
      foods: (chosen ? chosen.foods : m.foods).map(f => {
        let base = f;
        if (cut && f.cut !== undefined) {
          if (f.cut === null) return null;
          base = Object.assign({}, f, f.cut, { cutPortion: true });
        }
        const sw = swaps[f.id];
        const k = Number(qty[f.id]);
        if (!sw && k > 0 && k !== 1 && !base.free) {
          return Object.assign({}, base, { qty: `${fmtM(k)} × ${base.qty}`, kcal: Math.round(base.kcal * k), p: r1(base.p * k), g: r1((base.g || 0) * k), c: r1((base.c || 0) * k), factor: k, plan: base });
        }
        if (!sw) return base;
        return Object.assign({}, base, { name: sw.n, qty: `${fmtM(sw.grams)} g`, kcal: sw.kcal, p: sw.p, g: sw.g, c: sw.c, estimate: false, free: false, fixed: false, swappedFrom: base.name, plan: base });
      }).filter(Boolean).concat(extra.filter(x => x.meal === m.id).map(x => ({ id: x.id, name: x.n, qty: x.grams ? `${fmtM(x.grams)} g` : 'Agregado rápido', kcal: x.kcal, p: x.p, g: x.g, c: x.c, extra: true, quick: !x.grams })))
      };
    });
  }
  function dayIntake(cut, day) {
    const on = (day && day.on) || [];
    const t = { kcal: 0, p: 0, g: 0, c: 0, eaten: 0, planned: 0, swaps: Object.keys((day && day.swaps) || {}).length, extras: ((day && day.extra) || []).length, water: (day && day.water) || 0 };
    mealsForDay(cut, day).forEach(m => m.foods.forEach(f => {
      if (!f.extra && !f.free) t.planned += 1;
      if (f.extra || on.includes(f.id)) { t.kcal += f.kcal; t.p += f.p; t.g += f.g || 0; t.c += f.c || 0; if (!f.extra && !f.free) t.eaten += 1; }
    }));
    ['p', 'g', 'c'].forEach(k => { t[k] = Math.round(t[k]); });
    return t;
  }
  // Metas de la fase con las calorías que definió el coach.
  function targetsFor(settings, phase) {
    const info = PHASES[phase] || PHASES.maint;
    const kcal = Number(((settings && settings.kcal) || {})[info.kcalKey]) || window.DATA.kcal.defaults[info.kcalKey] || 1800;
    const { p, g } = info.macros;
    return { kcal, p, g, c: Math.max(0, Math.round((kcal - p * 4 - g * 9) / 4)), steps: info.steps || 8000 };
  }

  // Calendario de la semana (0 = lunes) → rutina. flexValue: opción elegida para la rutina movible del plan.
  function scheduleFor(flexValue) {
    const sch = window.DATA.schedule;
    const map = Object.assign({}, sch.fixed);
    const fx = sch.flex;
    if (fx) {
      const opt = fx.options.find(o => o.id === flexValue) || fx.options.find(o => o.id === fx.defaultId) || fx.options[0];
      map[opt.day] = fx.routine;
    }
    return map;
  }

  // Controles de ajustes que dependen del plan (los usan la app de la persona y la de coach).
  function flexDayHtml(current) {
    const fx = window.DATA.schedule.flex;
    if (!fx) return '';
    const cur = fx.options.some(o => o.id === current) ? current : fx.defaultId;
    return `<div class="q"><span class="ql">${esc(fx.label)}</span><div class="seg">${fx.options.map(o =>
      `<button type="button" class="${cur === o.id ? 'on' : ''}" data-a="upper-day" data-v="${esc(o.id)}">${esc(o.label)}</button>`).join('')}</div></div>`;
  }
  function kcalFieldsHtml(kcal) {
    const field = f => `<div class="q"><label for="c-kcal-${esc(f.key)}">${esc(f.label)}</label><div class="inp-u"><input class="inp" id="c-kcal-${esc(f.key)}" inputmode="numeric" value="${esc(kcal[f.key])}" data-kcal="${esc(f.key)}"><span class="u">kcal</span></div></div>`;
    const fields = window.DATA.kcal.fields;
    const rows = [];
    for (let i = 0; i < fields.length; i += 2) rows.push(`<div class="two">${fields.slice(i, i + 2).map(field).join('')}</div>`);
    return rows.join('');
  }
  const hasVariants = () => Object.values(ROUTINES).some(r => r.exercises.some(ex => ex.shoulder));

  // Deslizar hacia abajo desde el tope de la pantalla para actualizar. Las apps instaladas en iPhone no lo traen.
  function pullToRefresh(onRefresh) {
    const el = document.createElement('div');
    el.className = 'ptr';
    el.hidden = true;
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
    const READY = 70;
    let y0 = null, dist = 0, busy = false;
    const reset = () => { el.style.transform = ''; el.classList.remove('ready'); el.hidden = true; dist = 0; };
    document.addEventListener('touchstart', e => {
      const ok = !busy && window.scrollY <= 0 && e.touches.length === 1 && !document.querySelector('.sheet-wrap');
      y0 = ok ? e.touches[0].clientY : null;
    }, { passive: true });
    document.addEventListener('touchmove', e => {
      if (y0 === null) return;
      const dy = e.touches[0].clientY - y0;
      if (dy <= 0 || window.scrollY > 0) { reset(); return; }
      dist = Math.min(110, dy * 0.55);
      el.hidden = false;
      el.style.transform = `translate(-50%, ${dist}px)`;
      el.classList.toggle('ready', dist >= READY);
      el.textContent = dist >= READY ? 'Suelta para actualizar' : 'Desliza para actualizar';
    }, { passive: true });
    document.addEventListener('touchend', async () => {
      if (y0 === null) return;
      y0 = null;
      if (dist < READY) { reset(); return; }
      busy = true;
      el.textContent = 'Actualizando…';
      try { await onRefresh(); } finally { busy = false; reset(); }
    });
  }

  // Datos que faltan en el check-in de un día. Todos son obligatorios, entrene o no ese día.
  // Desde CI_V2_FROM se suman estrés, «algo fuera de lo común» y qué entrenamiento hizo (si no registró una sesión ese día).
  const CI_V2_FROM = '2026-11-17';
  const ESTRES = { alto: 'Alto', promedio: 'Promedio', bajo: 'Bajo' };
  function checkinMissing(c, date, trained) {
    const pain = window.DATA.pain;
    const has = v => v !== undefined && v !== null && String(v).trim() !== '';
    const x = c || {};
    const miss = [];
    if (!has(x.pasos)) miss.push('pasos');
    if (!has(x.sleepH)) miss.push('horas de sueño');
    if (!has(x.sleepQ)) miss.push('calidad del sueño');
    if (!has(x.adh)) miss.push('cumplimiento de la dieta');
    if (!x.noPeso && !has(x.peso)) miss.push('peso (o «no me pesé»)');
    if (pain && !has(x.hombro)) miss.push('dolor de ' + pain.label);
    if (!has(x.energy)) miss.push('energía');
    if (date && date >= CI_V2_FROM) {
      if (!has(x.fuera)) miss.push('algo fuera de lo común');
      if (!has(x.estres)) miss.push('estrés');
      if (!trained && !has(x.entreno)) miss.push('qué entrenamiento');
    }
    return miss;
  }

  window.CORE = {
    DOW, DOW_LONG, MONTHS, pad, ymd, parse, today, addDays, dowIdx, mondayOf, daysBetween, fmtDay, fmtShort, nf, num, esc, avg,
    blockFor, totalWeeks, weekStart, RIR_SCHEMES, parseRir, defaultScheme, rirForSet, rirList,
    resolveEx, isBodyweight, flexDayHtml, kcalFieldsHtml, hasVariants, findExercise, setText, setsText, lastPerfIn, autoSuggest, scheduleFor, pullToRefresh,
    presSets, presKgAt, hasKg, progressFrom, checkinMissing, CI_V2_FROM, ESTRES, setDelta, mealsForDay, dayIntake, targetsFor, fmtM
  };
})();
