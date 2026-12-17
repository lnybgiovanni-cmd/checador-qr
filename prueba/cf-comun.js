/* ChecaFlow · funciones compartidas por el portal del trabajador y el panel:
   CURP, cálculo del día, y exportación del registro en JSON, CSV y PDF. */
(function (g) {
  "use strict";
  // ---------- CURP ----------
  const ESTADOS = [['AS','Aguascalientes'],['BC','Baja California'],['BS','Baja California Sur'],['CC','Campeche'],['CS','Chiapas'],['CH','Chihuahua'],['DF','Ciudad de México'],['CL','Coahuila'],['CM','Colima'],['DG','Durango'],['MC','Estado de México'],['GT','Guanajuato'],['GR','Guerrero'],['HG','Hidalgo'],['JC','Jalisco'],['MN','Michoacán'],['MS','Morelos'],['NT','Nayarit'],['NL','Nuevo León'],['OC','Oaxaca'],['PL','Puebla'],['QT','Querétaro'],['QR','Quintana Roo'],['SP','San Luis Potosí'],['SL','Sinaloa'],['SR','Sonora'],['TC','Tabasco'],['TS','Tamaulipas'],['TL','Tlaxcala'],['VZ','Veracruz'],['YN','Yucatán'],['ZS','Zacatecas'],['NE','Nací en el extranjero']];
  const FEAS = new Set('BACA BAKA BUEI BUEY CACA CACO CAGA CAGO CAKA CAKO COGE COGI COJA COJE COJI COJO COLA CULO FALO FETO GETA GUEI GUEY JETA JOTO KACA KACO KAGA KAGO KAKA KAKO KOGE KOGI KOJA KOJE KOJI KOJO KOLA KULO LILO LOCA LOCO LOKA LOKO MAME MAMO MEAR MEAS MEON MIAR MION MOCO MOKO MULA MULO NACA NACO PEDA PEDO PENE PIPI PITO POPO PUTA PUTO QULO RATA ROBA ROBE ROBO RUIN SENO TETA VACA VAGA VAGO VAKA VUEI VUEY WUEI WUEY'.split(' '));
  const PART = new Set('DA DAS DE DEL DER DI DIE DD EL LA LOS LAS LE LES MAC MC VAN VON Y'.split(' '));
  const ABC = '0123456789ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
  const limpia = t => String(t || '').toUpperCase().replace(/Ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'Ñ').replace(/[^A-ZÑ\s\/\-.']/g, '').trim();
  function palabra(t, esNombre) {
    let w = limpia(t).split(/\s+/).filter(Boolean);
    const sin = w.filter(x => !PART.has(x)); if (sin.length) w = sin;
    if (esNombre && w.length > 1 && /^(MARIA|MA\.?|M\.?|JOSE|J\.?)$/.test(w[0])) w = w.slice(1);
    return (w[0] || '').replace(/[\/\-.']/g, 'X').replace(/Ñ/g, 'X');
  }
  const vocal = w => (w.slice(1).match(/[AEIOU]/) || ['X'])[0];
  const conson = w => (w.slice(1).match(/[B-DF-HJ-NP-TV-Z]/) || ['X'])[0];
  function digito(c17) { let s = 0; for (let i = 0; i < 17; i++) s += ABC.indexOf(c17[i]) * (18 - i); return String((10 - s % 10) % 10); }
  function curpCalcular({ nombres, ap1, ap2, nac, sexo, estado }) {
    const a = palabra(ap1), b = palabra(ap2), n = palabra(nombres, true);
    if (!a || !n || !/^\d{4}-\d{2}-\d{2}$/.test(nac || '') || !/^[HMX]$/.test(sexo || '') || !ESTADOS.some(e => e[0] === estado)) return null;
    let ini = a[0] + vocal(a) + (b[0] || 'X') + n[0];
    if (FEAS.has(ini)) ini = ini[0] + 'X' + ini.slice(2);
    const c = ini + nac.slice(2, 4) + nac.slice(5, 7) + nac.slice(8, 10) + sexo + estado + conson(a) + (b ? conson(b) : 'X') + conson(n) + (+nac.slice(0, 4) >= 2000 ? 'A' : '0');
    return c + digito(c);
  }
  const RE = new RegExp('^[A-Z][AEIOUX][A-Z]{2}\\d{6}[HMX](' + ESTADOS.map(e => e[0]).join('|') + ')[B-DF-HJ-NP-TV-Z]{3}[0-9A-Z]\\d$');
  function curpValida(c) {
    if (!RE.test(c)) return false;
    const y = (/\d/.test(c[16]) ? 1900 : 2000) + +c.slice(4, 6), m = +c.slice(6, 8), d = +c.slice(8, 10), f = new Date(y, m - 1, d);
    return f.getMonth() === m - 1 && f.getDate() === d && f <= new Date() && digito(c.slice(0, 17)) === c[17];
  }

  // ---------- fechas ----------
  const pad = n => String(n).padStart(2, '0');
  const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toMin = t => { if (!t || typeof t !== 'string' || !t.includes(':')) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const hm = m => (m == null || isNaN(m)) ? '' : `${Math.floor(m / 60)}:${pad(Math.round(m % 60))}`;
  const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  // quincenas como en el panel: 1–14 y 15–último día
  function quincena(k) { const d = parseKey(k), y = d.getFullYear(), m = d.getMonth(), h = d.getDate() > 14; return { ini: keyOf(new Date(y, m, h ? 15 : 1)), fin: keyOf(h ? new Date(y, m + 1, 0) : new Date(y, m, 14)) }; }
  function quincenas(hoy, alta, max) { const r = []; let q = quincena(hoy); while (r.length < (max || 24) && q.fin >= (alta || hoy)) { r.push(q); const d = parseKey(q.ini); d.setDate(d.getDate() - 1); q = quincena(keyOf(d)); } return r; }
  const etiqueta = q => { const a = parseKey(q.ini), b = parseKey(q.fin); return `${a.getDate()} al ${b.getDate()} de ${MESES[b.getMonth()]} ${b.getFullYear()}`; };
  function claves(ini, fin) { const r = []; for (let d = parseKey(ini); keyOf(d) <= fin; d.setDate(d.getDate() + 1)) r.push(keyOf(d)); return r; }

  // ---------- cálculo de un día (única fuente: panel y portal del trabajador) ----------
  function dayInfo(m, k, rec, aj, today, tolerancia, periodos) {
    const wd = parseKey(k).getDay();
    const pers = (periodos || []).filter(p => p.desde <= k && k <= p.hasta && (!p.maestros || p.maestros.includes(m.id)));
    const general = pers.find(p => !p.maestros), personal = pers.find(p => p.maestros);
    const inhabil = !!general;
    const laborable = (m.dias || [1,2,3,4,5]).includes(wd) && !inhabil;
    const prog = (aj && aj.prog_e) || (rec && rec.prog_e) || m.entrada || '';
    const progS = (aj && aj.prog_s) || (rec && rec.prog_s) || m.salida || '';
    const eOrig = (rec && rec.e) || '', sOrig = (rec && rec.s) || '';
    const e = aj ? (aj.e || '') : eOrig;
    const s = aj ? (aj.s || '') : sOrig;
    const j = !!(aj && aj.justificado) || !!personal;
    const notaP = (general || personal) ? (general || personal).motivo : '';
    const info = { k, prog, progS, e, s, eOrig, sOrig, j, ajustado: !!aj, nota: [(aj && aj.motivo) || '', notaP].filter(Boolean).join(' · '), ajTs: aj && aj.actualizado, ajPor: aj && aj.por, inhabil, justificada: false,
      laborable, cuenta: false, estado: '', cls: 'p-mute', retardo: 0, trabajado: null, extra: 0,
      sinSalida: false, anticipada: false, falta: false, asistencia: false, fuera: false };
    if (k > today) { info.estado = 'Pendiente'; info.fuera = true; return info; }
    if (k < m.alta && !e) { info.estado = 'Antes del alta'; info.fuera = true; return info; }
    if (m.baja && k > m.baja) { info.estado = 'Baja'; info.fuera = true; return info; }
    if (!e) {
      if (inhabil) { info.estado = general.motivo || 'Día inhábil'; info.cls = 'p-info'; return info; }
      if (!laborable) { info.estado = 'Descanso'; return info; }
      info.cuenta = true;
      if (j) { info.estado = (aj && aj.justificado) ? 'Justificada' : `Justificada · ${personal.motivo}`; info.cls = 'p-info'; info.justificada = true; return info; }
      if (k === today) { info.estado = 'Sin registro aún'; info.cuenta = false; return info; }
      info.estado = 'Falta'; info.cls = 'p-bad'; info.falta = true; return info;
    }
    info.cuenta = laborable; info.asistencia = true;
    const diff = (toMin(e) ?? 0) - (toMin(prog) ?? toMin(e) ?? 0);
    if (prog && diff > tolerancia) {
      info.retardo = diff;
      if (j) { info.estado = 'Retardo justificado'; info.cls = 'p-info'; info.justificada = true; }
      else { info.estado = `Retardo ${diff} min`; info.cls = 'p-warn'; }
    } else { info.estado = 'A tiempo'; info.cls = 'p-ok'; }
    if (s) {
      info.trabajado = toMin(s) - toMin(e);
      if (progS && toMin(s) < toMin(progS)) info.anticipada = true;
      const jornada = (prog && progS) ? toMin(progS) - toMin(prog) : null;
      if (jornada != null && info.trabajado > jornada) info.extra = info.trabajado - jornada;
      if (!laborable) info.extra = Math.max(0, info.trabajado);
    } else if (k < today) info.sinSalida = true;
    if (!laborable) info.estado = (inhabil ? (general.motivo || 'Inhábil') + ' · ' : 'Día extra · ') + info.estado;
    return info;
  }

  // ---------- registro de jornada con los datos de la disposición Cuarta ----------
  // descanso vigente ese día (cada asignación rige desde su fecha)
  function descansoDe(lista, id, k) { let v = null; for (const x of lista || []) if (x.maestro_id === id && x.desde <= k && (!v || x.desde > v.desde)) v = x; return v && v.minutos > 0 ? v : null; }
  const txtDesc = d => d ? `${d.minutos} min${d.inicio ? ' desde las ' + d.inicio : ''}` : '';
  // entrada: { empresa, patron, maestro, curp, dias:[dayInfo], sup:{fecha:[{hora,por,motivo}]} }
  function jornadaDe(d, sup, desc0) {
    const inc = [];
    if (d.falta) inc.push('Falta'); if (d.justificada && !d.e) inc.push('Inasistencia justificada'); if (d.retardo) inc.push(`Retardo ${d.retardo} min${d.j ? ' (justificado)' : ''}`);
    if (d.sinSalida) inc.push('Sin registro de salida'); if (d.anticipada) inc.push('Salida anticipada');
    if (d.nota) inc.push(d.nota);
    const desc = d.inhabil ? (d.estado || 'Día inhábil').split(' · ')[0] : !d.laborable ? 'Día de descanso' : '';
    const sx = (sup || []);
    const origen = d.ajustado ? 'registro alternativo: captura o corrección del encargado' : sx.length ? 'registro alternativo: por supervisor' : d.e ? 'automático' : '';
    const ord = d.trabajado == null ? null : Math.max(0, d.trabajado - (d.extra || 0));
    return { fecha: d.k, inicio: d.e || null, fin: d.s || null, horas_ordinarias: ord == null ? null : hm(ord), horas_extraordinarias: d.trabajado == null ? null : hm(d.extra || 0),
      minutos_ordinarios: ord, minutos_extraordinarios: d.trabajado == null ? null : (d.extra || 0),
      incidencias: inc, periodo_de_descanso: d.e && desc0 ? { minutos: desc0.minutos, inicio: desc0.inicio || null, origen: 'asignado por el encargado' } : null, dia_de_descanso: desc || null, origen: origen || null,
      registro_original: d.ajustado ? { inicio: d.eOrig || null, fin: d.sOrig || null } : null,
      modificacion: d.ajustado ? { autor: d.ajPor || null, fecha_hora: d.ajTs || null, motivo: d.nota || null } : null,
      supervisor: sx.length ? sx.map(x => ({ hora: x.hora, autor: x.por || null, motivo: x.motivo || null })) : null };
  }
  function persona(p) {
    const js = p.dias.map(d => jornadaDe(d, (p.sup || {})[d.k], descansoDe(p.descansos, p.maestro.id, d.k)));
    const sum = f => js.reduce((a, j) => a + (j[f] || 0), 0);
    return { empleador: { nombre_o_razon_social: p.patron.razon_social || p.patron.nombre || p.empresa, rfc: p.patron.rfc || null, registro_patronal: p.patron.registro_patronal || null, domicilio: p.patron.domicilio || null },
      trabajador: { nombre: p.maestro.nombre, curp: p.curp || null, puesto: p.maestro.puesto || null, numero_empleado: p.maestro.num_empleado || null },
      jornadas: js, totales: { horas_ordinarias: hm(sum('minutos_ordinarios')) || '0:00', horas_extraordinarias: hm(sum('minutos_extraordinarios')) || '0:00' } };
  }
  const aJSON = (ps, per, ahora) => JSON.stringify({ documento: 'Registro electrónico de la jornada laboral', fundamento: 'Art. 132, fracción XXXIV, LFT; disposiciones de carácter general de la STPS, DOF 16/12/2026',
    periodo: { desde: per.ini, hasta: per.fin }, generado: ahora, zona_horaria: 'America/Mexico_City', sistema: 'ChecaFlow', registros: ps.map(persona) }, null, 2);
  const COLS = ['Empleador', 'RFC', 'Registro patronal', 'Trabajador', 'CURP', 'Puesto', 'Fecha', 'Inicio de jornada', 'Fin de jornada', 'Horas ordinarias', 'Horas extraordinarias', 'Descanso en la jornada', 'Incidencias', 'Día de descanso o inhábil', 'Origen del registro', 'Inicio original', 'Fin original', 'Modificó', 'Fecha de modificación', 'Motivo'];
  function aCSV(ps) {
    // las celdas que empiezan con = + - @ se neutralizan para que Excel no las tome como fórmula
    const q = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const f = [COLS];
    for (const p of ps.map(persona)) for (const j of p.jornadas) {
      const m = j.modificacion, s0 = j.supervisor, o = j.registro_original || {};
      f.push([p.empleador.nombre_o_razon_social, p.empleador.rfc, p.empleador.registro_patronal, p.trabajador.nombre, p.trabajador.curp, p.trabajador.puesto, j.fecha, j.inicio, j.fin, j.horas_ordinarias, j.horas_extraordinarias, txtDesc(j.periodo_de_descanso),
        j.incidencias.join('; '), j.dia_de_descanso, j.origen, o.inicio, o.fin, m ? m.autor : s0 ? s0.map(x => x.autor).join('; ') : '', m ? m.fecha_hora : '', m ? m.motivo : s0 ? s0.map(x => x.motivo).join('; ') : '']);
    }
    return '\ufeff' + f.map(r => r.map(q).join(',')).join('\r\n') + '\r\n';
  }

  // ---------- PDF (sin librerías externas; Helvetica, carta) ----------
  const W1252 = { '–': 150, '—': 151, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '…': 133, '€': 128 };
  const bytes = t => { const r = []; for (const c of String(t)) { const n = c.charCodeAt(0); r.push(W1252[c] || (n < 256 ? n : 63)); } return r; };
  const AN = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const ancho = (t, s, neg) => { let w = 0; for (const c of String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '')) { const n = c.charCodeAt(0) - 32; w += (AN[n] ?? 556); } return w * s / 1000 * (neg ? 1.07 : 1); };
  function partir(t, w, s, neg) {
    const out = []; let l = '';
    for (let x of String(t ?? '').split(/\s+/).filter(Boolean)) {
      while (ancho(x, s, neg) > w) { let n = x.length; while (n > 1 && ancho(x.slice(0, n), s, neg) > w) n--; if (l) { out.push(l); l = ''; } out.push(x.slice(0, n)); x = x.slice(n); }
      const c = l ? l + ' ' + x : x; if (ancho(c, s, neg) <= w) l = c; else { out.push(l); l = x; }
    }
    if (l) out.push(l); return out.length ? out : [''];
  }
  function aPDF(ps, per, ahora, empresa) {
    const W = 612, H = 792, M = 40, pags = []; let o, y;
    const tx = (x, yy, t, s, neg, gris) => o.push(`${gris ? '0.4 g' : '0 g'} BT /F${neg ? 2 : 1} ${s} Tf ${x.toFixed(1)} ${yy.toFixed(1)} Td <${bytes(t).map(b => b.toString(16).padStart(2, '0')).join('')}> Tj ET`);
    const linea = (x1, y1, x2, y2, g) => o.push(`${g} G 0.6 w ${x1} ${y1.toFixed(1)} m ${x2} ${y2.toFixed(1)} l S`);
    const cols = [['Fecha', 62], ['Inicio', 38], ['Fin', 38], ['Ordin.', 38], ['Extra', 36], ['Descanso', 66], ['Incidencias', 130], ['Origen del registro', 124]];
    const cab = () => { o.push(`0.93 g ${M} ${(y - 5).toFixed(1)} ${W - 2 * M} 16 re f`); let x = M + 3; for (const [t, w] of cols) { tx(x, y, t, 8, true); x += w; } y -= 18; };
    for (const raw of ps) {
      const p = persona(raw); let pag = 0;
      const nueva = () => {
        o = []; pags.push({ o, quien: p.trabajador.nombre }); pag++; y = H - 50;
        for (const l of partir(empresa || p.empleador.nombre_o_razon_social, W - 2 * M, 13, true)) { tx(M, y, l, 13, true); y -= 16; }
        tx(M, y, 'Registro electrónico de la jornada laboral' + (pag > 1 ? ' (continúa)' : ''), 10.5, true); y -= 13;
        tx(M, y, `Periodo: ${etiqueta(per)}`, 9.5); y -= 16;
        if (pag === 1) {
          for (const [a, b] of [['Empleador', [p.empleador.nombre_o_razon_social, 'RFC: ' + (p.empleador.rfc || 'sin capturar'), 'Reg. patronal: ' + (p.empleador.registro_patronal || 'sin capturar')].join('  ·  ')],
            ['Trabajador', [p.trabajador.nombre, 'CURP: ' + (p.trabajador.curp || 'pendiente'), 'Puesto: ' + (p.trabajador.puesto || 'sin capturar')].join('  ·  ')]]) {
            tx(M, y, a + ':', 9, true); for (const l of partir(b, W - 2 * M - 62, 9)) { tx(M + 62, y, l, 9); y -= 12; } y -= 2;
          }
          y -= 8;
        }
        cab();
      };
      nueva();
      for (const j of p.jornadas) {
        const d = parseKey(j.fecha);
        const m = j.modificacion, s0 = j.supervisor;
        const orig = !j.origen ? '' : j.origen === 'automático' ? 'Automático' : m ? `Corrección de ${m.autor || 'encargado'}. Original: ${j.registro_original.inicio || '—'} a ${j.registro_original.fin || '—'}` : `Por supervisor: ${s0.map(x => `${x.hora} ${x.autor || ''}`).join(', ')}`;
        const c = [`${DIAS[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`, j.inicio || '—', j.fin || '—', j.horas_ordinarias || '—', j.horas_extraordinarias || '—', txtDesc(j.periodo_de_descanso) || '—', [j.dia_de_descanso, ...j.incidencias].filter((v, i, a) => v && a.indexOf(v) === i).join('; '), orig];
        const ls = c.map((t, i) => partir(t, cols[i][1] - 6, 8)); const n = Math.max(...ls.map(l => l.length)), alto = n * 10 + 5;
        if (y - alto < 70) nueva();
        let x = M + 3; ls.forEach((l, i) => { l.forEach((t, q) => tx(x, y - q * 10, t, 8)); x += cols[i][1]; });
        y -= alto; linea(M, y + 9.5, W - M, y + 9.5, 0.85);
      }
      if (y < 190) nueva();
      y -= 8; tx(M, y, `Total de horas ordinarias: ${p.totales.horas_ordinarias}     Total de horas extraordinarias: ${p.totales.horas_extraordinarias}`, 9.5, true); y -= 16;
      for (const l of partir('Si algún dato no coincide, la persona trabajadora puede pedir su aclaración o corrección dentro de los 15 días siguientes a la fecha del registro.', W - 2 * M, 8)) { tx(M, y, l, 8, false, true); y -= 10; }
      y -= 46; linea(M + 10, y, M + 230, y, 0); linea(W - M - 230, y, W - M - 10, y, 0); y -= 11;
      tx(M + 10, y, 'Firma de la persona trabajadora', 8); tx(W - M - 230, y, 'Firma del empleador o representante', 8);
    }
    const ob = []; const add = s => ob.push(s);
    add('<< /Type /Catalog /Pages 2 0 R >>'); add(`<< /Type /Pages /Count ${pags.length} /Kids [${pags.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}] >>`);
    for (const f of ['Helvetica', 'Helvetica-Bold']) add(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`);
    pags.forEach((p, i) => {
      o = p.o; tx(M, 34, `Generado por ChecaFlow el ${ahora} (hora del centro de México)`, 7.5, false, true); const t = `Página ${i + 1} de ${pags.length}`; tx(W - M - ancho(t, 7.5), 34, t, 7.5, false, true);
      const s = o.join('\n');
      add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`);
      add(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
    });
    let s = '%PDF-1.4\n'; const pos = []; ob.forEach((x, i) => { pos.push(s.length); s += `${i + 1} 0 obj\n${x}\nendobj\n`; });
    const xr = s.length; s += `xref\n0 ${ob.length + 1}\n0000000000 65535 f \n` + pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${ob.length + 1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
    return new Blob([s], { type: 'application/pdf' });   // solo ASCII: los textos van en hexadecimal
  }
  const api = { ESTADOS, curpCalcular, curpValida, dayInfo, quincena, quincenas, etiqueta, claves, persona, descansoDe, txtDesc, aJSON, aCSV, aPDF, hm, parseKey, DIAS };
  if (typeof module !== 'undefined') module.exports = api; else g.CF = api;
})(this);
