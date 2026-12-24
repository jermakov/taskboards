/* Таски-Доски · 3-way merge (base = last synced copy, L = this device, R = cloud now).
   Every board, task, item and checklist entry is merged by id; a field changed on one side only wins,
   a field changed on both sides goes to this device. Deletes survive unless the other side edited the thing.
   Order inside a list follows the side that reordered it. Pure function: no DOM, no globals. */
(function (root) {
  const J = (x) => JSON.stringify(x === undefined ? null : x);
  const eq = (a, b) => J(a) === J(b);

  // merge plain fields (everything except the listed child collections)
  function fields(b, l, r, skip) {
    const out = {}, keys = new Set([...Object.keys(l || {}), ...Object.keys(r || {}), ...Object.keys(b || {})]);
    for (const k of keys) {
      if (skip.includes(k)) continue;
      const bv = b ? b[k] : undefined, lv = l ? l[k] : undefined, rv = r ? r[k] : undefined;
      const v = !eq(lv, bv) ? lv : rv;
      if (v !== undefined) out[k] = v;
    }
    return out;
  }

  // ordered id list: take the side whose order changed vs base, then slot in ids only the other side has
  function order(bIds, lIds, rIds, keep) {
    const lMoved = !eq(lIds.filter((x) => bIds.includes(x)), bIds.filter((x) => lIds.includes(x)));
    const [main, other] = lMoved ? [lIds, rIds] : [rIds, lIds];
    const seq = main.filter((id) => keep.has(id));
    other.forEach((id, i) => {
      if (!keep.has(id) || seq.includes(id)) return;
      if (i === other.length - 1) { seq.push(id); return; } // added at the end there → end here too
      let j = i - 1; while (j >= 0 && !seq.includes(other[j])) j--;
      seq.splice(j < 0 ? 0 : seq.indexOf(other[j]) + 1, 0, id);
    });
    for (const id of keep) if (!seq.includes(id)) seq.push(id);
    return seq;
  }

  // collection of {id,...} that may also move between parents (tasks between boards)
  // maps: id -> {o: object, p: parentId}
  function entities(B, L, R, child) {
    const ids = new Set([...L.keys(), ...R.keys(), ...B.keys()]), out = new Map();
    for (const id of ids) {
      const b = B.get(id), l = L.get(id), r = R.get(id);
      const lCh = !eq(l, b), rCh = !eq(r, b);
      let v;
      if (!lCh) v = r; else if (!rCh) v = l;
      else if (!l) v = r;            // deleted here, edited there → keep their edit
      else if (!r) v = l;            // edited here, deleted there → keep my edit
      else {                          // both edited → field by field, my side wins on the same field
        const o = fields(b && b.o, l.o, r.o, child ? [child] : []);
        if (child) o[child] = list(b && b.o[child], l.o[child], r.o[child]);
        v = { o, p: !eq(l.p, b && b.p) ? l.p : r.p };
      }
      if (v) out.set(id, v);
    }
    return out;
  }
  const idx = (arr, p) => new Map((arr || []).filter((x) => x && x.id != null).map((x) => [x.id, { o: x, p }]));

  // simple list without parents (checklist entries)
  function list(b, l, r) {
    if (!Array.isArray(l) && !Array.isArray(r)) return l === undefined ? r : l;
    const B = idx(b), L = idx(l), R = idx(r), M = entities(B, L, R, null);
    const ids = order((b || []).map((x) => x.id), (l || []).map((x) => x.id), (r || []).map((x) => x.id), new Set(M.keys()));
    return ids.map((id) => M.get(id).o);
  }

  function collect(st, key) {
    const m = new Map(), ord = {};
    for (const bd of (st && st.boards) || []) {
      ord[bd.id] = [];
      for (const x of Array.isArray(bd[key]) ? bd[key] : []) { if (x && x.id != null) { m.set(x.id, { o: x, p: bd.id }); ord[bd.id].push(x.id); } }
    }
    return { m, ord };
  }

  function merge(base, local, remote) {
    if (!remote || !Array.isArray(remote.boards)) return local;
    if (!local || !Array.isArray(local.boards)) return remote;
    base = base && Array.isArray(base.boards) ? base : { boards: [] };
    const top = fields(base, local, remote, ['boards', 'v']);
    // boards themselves
    const bB = idx(base.boards), bL = idx(local.boards), bR = idx(remote.boards);
    const strip = (m) => new Map([...m].map(([k, v]) => [k, { o: Object.fromEntries(Object.entries(v.o).filter(([f]) => f !== 'tasks' && f !== 'items')), p: null }]));
    const boards = entities(strip(bB), strip(bL), strip(bR), null);
    const kids = {};
    for (const key of ['tasks', 'items']) {
      const cb = collect(base, key), cl = collect(local, key), cr = collect(remote, key);
      kids[key] = { all: entities(cb.m, cl.m, cr.m, key === 'tasks' ? 'checklist' : null), cb, cl, cr };
    }
    // a board deleted on one side but with new or moved content from the other side stays
    for (const key of ['tasks', 'items']) for (const [, v] of kids[key].all) if (!boards.has(v.p)) {
      const src = bL.get(v.p) || bR.get(v.p);
      if (src) boards.set(v.p, { o: Object.fromEntries(Object.entries(src.o).filter(([f]) => f !== 'tasks' && f !== 'items')), p: null });
    }
    const bIds = order(base.boards.map((x) => x.id), local.boards.map((x) => x.id), remote.boards.map((x) => x.id), new Set(boards.keys()));
    const out = { ...top, boards: [] };
    for (const id of bIds) {
      const bd = { ...boards.get(id).o };
      const had = (st) => (st.boards || []).find((x) => x.id === id);
      for (const key of ['tasks', 'items']) {
        const K = kids[key], keep = new Set([...K.all].filter(([, v]) => v.p === id).map(([k]) => k));
        const any = [base, local, remote].some((st) => { const x = had(st); return x && Array.isArray(x[key]); });
        if (!any && !keep.size) continue;
        const seq = order(K.cb.ord[id] || [], K.cl.ord[id] || [], K.cr.ord[id] || [], keep);
        bd[key] = seq.map((t) => K.all.get(t).o);
      }
      out.boards.push(bd);
    }
    out.v = Math.max(local.v || 0, remote.v || 0);
    return out;
  }
  root.tbMerge = merge;
  if (typeof module !== 'undefined') module.exports = merge;
})(typeof window !== 'undefined' ? window : globalThis);
