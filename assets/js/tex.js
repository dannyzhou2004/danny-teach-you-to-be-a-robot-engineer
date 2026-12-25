/* TeX 子集 → 原生 MathML（零依赖）。正文里用 \( … \) 行内公式、\[ … \] 独立公式。
   不认识的命令会记进 TEX.errors，tools/validate.mjs 会把它们报出来。 */
(function (root) {
  const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ϵ', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', varrho: 'ϱ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'ϕ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω' };
  const GREEKU = { Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω' };
  const ID = { infty: '∞', partial: '∂', nabla: '∇', ell: 'ℓ', emptyset: '∅', varnothing: '∅', hbar: 'ℏ', Re: 'ℜ', Im: 'ℑ', top: '⊤', bot: '⊥', ldots: '…', dots: '…', cdots: '⋯', vdots: '⋮', ddots: '⋱', forall: '∀', exists: '∃', nexists: '∄', angle: '∠', degree: '°', circ: '∘', prime: '′', checkmark: '✓', square: '□', blacksquare: '■', star: '⋆', bullet: '∙', aleph: 'ℵ' };
  const OP = { cdot: '⋅', times: '×', div: '÷', pm: '±', mp: '∓', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠', approx: '≈', equiv: '≡', sim: '∼', simeq: '≃', cong: '≅', propto: '∝', ll: '≪', gg: '≫', in: '∈', notin: '∉', ni: '∋', subset: '⊂', subseteq: '⊆', supset: '⊃', supseteq: '⊇', cup: '∪', cap: '∩', setminus: '∖', land: '∧', wedge: '∧', lor: '∨', vee: '∨', lnot: '¬', neg: '¬', oplus: '⊕', ominus: '⊖', otimes: '⊗', odot: '⊙', ast: '∗', to: '→', rightarrow: '→', leftarrow: '←', gets: '←', leftrightarrow: '↔', Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔', iff: '⟺', implies: '⟹', longrightarrow: '⟶', Longrightarrow: '⟹', Longleftrightarrow: '⟺', longleftrightarrow: '⟷', Longleftarrow: '⟸', longleftarrow: '⟵', longmapsto: '⟼', lt: '<', gt: '>', mapsto: '↦', uparrow: '↑', downarrow: '↓', mid: '∣', nmid: '∤', parallel: '∥', perp: '⟂', models: '⊨', vDash: '⊨', nvDash: '⊭', vdash: '⊢', colon: ':', coloneqq: '≔', triangleq: '≜', doteq: '≐', succ: '≻', prec: '≺', succeq: '⪰', preceq: '⪯', succsim: '≿', precsim: '≾', bowtie: '⋈', therefore: '∴', because: '∵', dagger: '†', rightleftharpoons: '⇌', hookrightarrow: '↪', searrow: '↘', nearrow: '↗', amalg: '⨿' };
  const FN = ['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'log', 'ln', 'lg', 'exp', 'det', 'dim', 'ker', 'rank', 'tr', 'diag', 'deg', 'gcd', 'Pr', 'arg', 'sgn', 'sign', 'atan'];
  const LIMFN = { max: 'max', min: 'min', lim: 'lim', sup: 'sup', inf: 'inf', argmax: 'arg max', argmin: 'arg min', limsup: 'lim sup', liminf: 'lim inf' };
  const BIG = { sum: '∑', prod: '∏', coprod: '∐', bigcup: '⋃', bigcap: '⋂', bigvee: '⋁', bigwedge: '⋀', bigoplus: '⨁', bigotimes: '⨂' };
  const INT = { int: '∫', iint: '∬', iiint: '∭', oint: '∮' };
  const ACC = { hat: '^', dot: '˙', ddot: '¨', dddot: '⃛', bar: '¯', tilde: '~', vec: '→', check: 'ˇ', breve: '˘', acute: '´', grave: '`', mathring: '˚' };
  const WACC = { widehat: '^', widetilde: '~', overline: '‾', overrightarrow: '→', overleftarrow: '←' };
  const SP = { ',': .1667, ':': .2222, '>': .2222, ';': .2778, '!': -.1667, ' ': .25, quad: 1, qquad: 2, enspace: .5, thinspace: .1667, medspace: .2222, thickspace: .2778 };
  const DELIM = { '(': '(', ')': ')', '[': '[', ']': ']', '|': '|', '\\|': '‖', '\\{': '{', '\\}': '}', '\\lbrace': '{', '\\rbrace': '}', '\\langle': '⟨', '\\rangle': '⟩', '\\lfloor': '⌊', '\\rfloor': '⌋', '\\lceil': '⌈', '\\rceil': '⌉', '\\lvert': '|', '\\rvert': '|', '\\vert': '|', '\\lVert': '‖', '\\rVert': '‖', '\\Vert': '‖', '\\lbrack': '[', '\\rbrack': ']', '.': '', '/': '/', '<': '⟨', '>': '⟩' };
  const COL = { red: '#d92d43', blue: '#1f5fe0', green: '#0f9f6e', orange: '#d97706', purple: '#7b3fc4', teal: '#0e8a9c', gray: '#8a8178', gold: '#b7791f' };
  const errors = [];
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  /* 数学字母：Chrome 只支持 mathvariant=normal，所以粗体 / 双线 / 花体直接换成 Unicode 数学字母 */
  const SCRX = { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' };
  const BBX = { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' };
  const FRX = { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' };
  function alpha(ch, kind) {
    const c = ch.codePointAt(0), U = c >= 65 && c <= 90, L = c >= 97 && c <= 122, D = c >= 48 && c <= 57, S = n => String.fromCodePoint(n);
    if (kind === 'bf') { if (U) return S(0x1D400 + c - 65); if (L) return S(0x1D41A + c - 97); if (D) return S(0x1D7CE + c - 48); const g = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡϴΣΤΥΦΧΨΩ'.indexOf(ch); if (g >= 0) return S(0x1D6A8 + g); const h = 'αβγδεζηθικλμνξοπρςστυφχψω'.indexOf(ch); if (h >= 0) return S(0x1D6C2 + h); if (ch === 'ϵ') return S(0x1D6DC); if (ch === 'ϕ') return S(0x1D6DF); if (ch === '∇') return S(0x1D6C1); return ch; }
    if (kind === 'bi') { if (U) return S(0x1D468 + c - 65); if (L) return S(0x1D482 + c - 97); const h = 'αβγδεζηθικλμνξοπρςστυφχψω'.indexOf(ch); if (h >= 0) return S(0x1D736 + h); const g = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡϴΣΤΥΦΧΨΩ'.indexOf(ch); if (g >= 0) return S(0x1D71C + g); if (ch === 'ϵ') return S(0x1D750); if (ch === 'ϕ') return S(0x1D753); return alpha(ch, 'bf'); }
    if (kind === 'bb') { if (BBX[ch]) return BBX[ch]; if (U) return S(0x1D538 + c - 65); if (L) return S(0x1D552 + c - 97); if (D) return S(0x1D7D8 + c - 48); return ch; }
    if (kind === 'cal') { if (SCRX[ch]) return SCRX[ch]; if (U) return S(0x1D49C + c - 65); if (L) return S(0x1D4B6 + c - 97); return ch; }
    if (kind === 'fr') { if (FRX[ch]) return FRX[ch]; if (U) return S(0x1D504 + c - 65); if (L) return S(0x1D51E + c - 97); return ch; }
    if (kind === 'sf') { if (U) return S(0x1D5A0 + c - 65); if (L) return S(0x1D5BA + c - 97); return ch; }
    if (kind === 'tt') { if (U) return S(0x1D670 + c - 65); if (L) return S(0x1D68A + c - 97); return ch; }
    return ch;
  }
  const VAR = { mathbf: 'bf', bf: 'bf', boldsymbol: 'bi', bm: 'bi', mathbb: 'bb', mathcal: 'cal', mathscr: 'cal', mathfrak: 'fr', mathsf: 'sf', mathtt: 'tt' };

  function tokenize(s) {
    const t = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') { const m = /^\\([a-zA-Z]+\*?|.)/.exec(s.slice(i)); if (!m) { i++; continue; } t.push(m[0]); i += m[0].length; if (/^\\(text|mbox|textbf|textit|textrm|operatorname|begin|end|color|textcolor|tag)\*?$/.test(m[0])) { while (s[i] === ' ') i++; if (s[i] === '{') { let d = 0, j = i; do { if (s[j] === '{' && s[j - 1] !== '\\') d++; if (s[j] === '}' && s[j - 1] !== '\\') d--; j++; } while (d && j < s.length); t.push({ raw: s.slice(i + 1, j - 1) }); i = j; } } }
      else if (/\s/.test(c)) { i++; }
      else if (/[0-9]/.test(c)) { const m = /^[0-9]+(?:[.,][0-9]+)*/.exec(s.slice(i)); t.push({ num: m[0] }); i += m[0].length; }
      else if (c === '%') { while (i < s.length && s[i] !== '\n') i++; }
      else { const cp = String.fromCodePoint(s.codePointAt(i)); t.push(cp); i += cp.length; }
    }
    return t;
  }
  function parse(src, display) {
    const T = tokenize(src); let p = 0;
    const fail = m => { errors.push(m + '  ← ' + src.slice(0, 80)); };
    const peek = () => T[p], next = () => T[p++];
    const row = a => a.length === 1 ? a[0] : '<mrow>' + a.join('') + '</mrow>';
    const mo = (s, a) => `<mo${a || ''}>${esc(s)}</mo>`, mi = (s, a) => `<mi${a || ''}>${esc(s)}</mi>`;
    function arg() { const t = peek(); if (t === '{') { next(); const r = row(seq(['}'])); if (peek() === '}') next(); else fail('缺少 }'); return r; } if (t == null) { fail('缺少参数'); return '<mrow></mrow>'; } if (t.num && t.num.length > 1) { T[p] = { num: t.num.slice(1) }; return `<mn>${t.num[0]}</mn>`; } return atom(); }
    function argRaw() { if (peek() === '{') { next(); const out = []; let d = 1; while (p < T.length) { const t = next(); if (t === '{') d++; if (t === '}' && !--d) break; out.push(t); } return out; } return [next()]; }
    function delim() { const t = next(); const k = typeof t === 'string' ? t : ''; if (!(k in DELIM)) { fail('不认识的定界符 ' + k); return ''; } return DELIM[k]; }
    function seq(stop) {
      const out = [];
      while (p < T.length) {
        const t = peek(); if (typeof t === 'string' && stop.includes(t)) break;
        if (t === '}') { fail('多余的 }'); next(); continue; }
        if (t === '^' || t === '_') { out.push(scripts('<mrow></mrow>', 0)); continue; }
        const lim = { v: 0 }; const a = atom(lim); if (a === '') continue;
        out.push(scripts(a, lim.v));
        if (lim.fn) { const n = peek(); if (n != null && !['(', ')', '\\left', '\\right', '}', ']', ',', '.', '&', '\\\\', '=', '+', '-', '\\,', '\\bigl', '\\big', '\\Big', '['].includes(n)) out.push('<mspace width="0.1667em"/>'); }
      }
      return out;
    }
    function scripts(base, lim) {
      let sub = null, sup = null, pr = '';
      for (; ;) {
        const t = peek();
        if (t === "'") { next(); pr += '′'; } else if (t === '_') { next(); if (sub) fail('重复下标'); sub = arg(); } else if (t === '^') { next(); if (sup) fail('重复上标'); sup = arg(); } else if (t === '\\limits') { next(); lim = 2; } else if (t === '\\nolimits') { next(); lim = 0; } else break;
      }
      if (pr) sup = sup ? '<mrow>' + mo(pr, ' lspace="0" rspace="0"') + sup + '</mrow>' : mo(pr, ' lspace="0" rspace="0"');
      if (!sub && !sup) return base;
      const L = lim === 2 || (lim === 1 && display), a = L ? ['munder', 'mover', 'munderover'] : ['msub', 'msup', 'msubsup'];
      if (sub && sup) return `<${a[2]}>${base}${sub}${sup}</${a[2]}>`;
      return sub ? `<${a[0]}>${base}${sub}</${a[0]}>` : `<${a[1]}>${base}${sup}</${a[1]}>`;
    }
    function rows(end) {
      const R = [[]];
      for (; ;) {
        R[R.length - 1].push(row(seq(['&', '\\\\', '\\cr', '\\end'])));
        const t = next();
        if (t === '&') continue;
        if (t === '\\\\' || t === '\\cr') { if (peek() === '[') { while (p < T.length && next() !== ']'); } R.push([]); continue; }
        if (t === '\\end') { const n = next(); if (!n || n.raw !== end) fail('\\end 不匹配：' + end); break; }
        fail('环境没有结束：' + end); break;
      }
      const l = R[R.length - 1]; if (l.length === 1 && l[0] === '<mrow></mrow>') R.pop();
      return R;
    }
    function env(name) {
      let cols = null;
      if (name === 'array') { cols = argRaw().filter(x => /^[lcr]$/.test(x)); }
      const R = rows(name), tb = (al, extra) => `<mtable${extra || ''}>` + R.map(r => '<mtr>' + r.map((c, i) => `<mtd${al ? ` style="text-align:${al(i)}"` : ''}>${c}</mtd>`).join('') + '</mtr>').join('') + '</mtable>';
      const wrap = (l, r, b) => '<mrow>' + (l ? mo(l, ' stretchy="true" fence="true" form="prefix"') : '') + b + (r ? mo(r, ' stretchy="true" fence="true" form="postfix"') : '') + '</mrow>';
      const base = name.replace('*', ''), cls = ' class="tmat"';
      switch (base) {
        case 'matrix': case 'smallmatrix': return tb(null, cls);
        case 'pmatrix': return wrap('(', ')', tb(null, cls));
        case 'bmatrix': return wrap('[', ']', tb(null, cls));
        case 'Bmatrix': return wrap('{', '}', tb(null, cls));
        case 'vmatrix': return wrap('|', '|', tb(null, cls));
        case 'Vmatrix': return wrap('‖', '‖', tb(null, cls));
        case 'cases': return wrap('{', '', tb(() => 'left', ' class="tcases"'));
        case 'array': return tb(i => ({ l: 'left', c: 'center', r: 'right' })[cols[i] || 'c'], cls);
        case 'aligned': case 'align': case 'split': case 'alignedat': return tb(i => i % 2 ? 'left' : 'right', ' class="talign" displaystyle="true"');
        case 'gathered': case 'gather': return tb(null, ' displaystyle="true"');
      }
      fail('不支持的环境 ' + name); return tb();
    }
    function styled(toks, kind) { /* 对一段记号套数学字母 */
      const save = [T.slice(), p]; const out = toks.map(t => {
        if (typeof t === 'string' && t[0] !== '\\') return /[\p{L}∇]/u.test(t) ? mi(alpha(t, kind), ' mathvariant="normal"') : mo(t);
        if (t && t.num) return '<mn>' + [...t.num].map(c => alpha(c, kind)).join('') + '</mn>';
        if (typeof t === 'string') { const n = t.slice(1), g = GREEK[n] || GREEKU[n] || ID[n]; if (g) return mi(alpha(g, kind), ' mathvariant="normal"'); if (n in SP) return `<mspace width="${SP[n]}em"/>`; if (OP[n]) return mo(OP[n]); fail('粗体里不支持 ' + t); return ''; }
        return '';
      }); void save; return row(out);
    }
    function atom(L) {
      const t = next(); L = L || {};
      if (typeof t === 'object') { if (t.num) return `<mn>${t.num}</mn>`; return `<mtext>${esc(t.raw)}</mtext>`; }
      if (t === '{') { const r = row(seq(['}'])); if (peek() === '}') next(); else fail('缺少 }'); return r.startsWith('<mrow') ? r : '<mrow>' + r + '</mrow>'; }
      if (t[0] !== '\\') {
        if (/[A-Za-z\u0370-\u03ff]/.test(t)) return mi(t);
        if (/[\u2E80-\u9fff\uff00-\uffef\u3000-\u303f]/.test(t)) { let s = t; while (typeof peek() === 'string' && /^[\u2E80-\u9fff\uff00-\uffef\u3000-\u303f]$/.test(peek())) s += next(); return `<mtext>${esc(s)}</mtext>`; }
        if (t === '-') return mo('−'); if (t === '*') return mo('∗');
        if (t === '~') return '<mspace width="0.25em"/>';
        if (t === '&') { fail('多余的 &'); return ''; }
        if ('()[]|'.includes(t)) return mo(t, ' stretchy="false"' + (t === '|' ? ' lspace="0.05em" rspace="0.05em"' : ''));
        if (t === ',' || t === ';') return mo(t, ' separator="true" lspace="0" rspace="0.2em"');
        if (t === '.') return mo('.', ' lspace="0" rspace="0"');
        return mo(t);
      }
      const n = t.slice(1);
      if (GREEK[n]) return mi(GREEK[n]); if (GREEKU[n]) return mi(GREEKU[n], ' mathvariant="normal"');
      if (ID[n]) return mi(ID[n], ' mathvariant="normal"');
      if (OP[n]) return mo(OP[n]);
      if (n === 'arg' && (peek() === '\\max' || peek() === '\\min')) { const m = next().slice(1); L.v = 1; L.fn = 1; return mi('arg ' + m, ' mathvariant="normal"'); }
      if (LIMFN[n]) { L.v = 1; L.fn = 1; return mi(LIMFN[n], ' mathvariant="normal"'); }
      if (FN.includes(n)) { L.fn = 1; return mi(n, ' mathvariant="normal"'); }
      if (BIG[n]) { L.v = 1; return mo(BIG[n], ' largeop="true" movablelimits="false"'); }
      if (INT[n]) return mo(INT[n], ' largeop="true"');
      if (n in SP) return `<mspace width="${SP[n]}em"/>`;
      if (ACC[n]) return `<mover accent="true">${arg()}${mo(ACC[n], ' stretchy="false"')}</mover>`;
      if (WACC[n]) return `<mover accent="true">${arg()}${mo(WACC[n], ' stretchy="true"')}</mover>`;
      if (n === 'underline') return `<munder accentunder="true">${arg()}${mo('_', ' stretchy="true"')}</munder>`;
      if (VAR[n]) return styled(argRaw(), VAR[n]);
      if (n === 'mathrm' || n === 'mathit' || n === 'rm') { const r = argRaw(); return row(r.map(x => typeof x === 'string' && x[0] !== '\\' ? x : x.num || (GREEK[x.slice(1)] || GREEKU[x.slice(1)] || (x.slice(1) in SP ? ' ' : (fail('mathrm 里不支持 ' + x), '')))).join('').split(' ').map(s => { const p = s.match(/^([^^]+)\^\{?(-?\d+)\}?$/), u = t => mi(t, ' mathvariant="normal"'); return p ? `<msup>${u(p[1])}<mn>${p[2].replace('-', '−')}</mn></msup>` : u(s); })); }
      switch (n) {
        case 'frac': case 'dfrac': case 'tfrac': case 'cfrac': { const a = arg(), b = arg(); return n === 'dfrac' ? `<mstyle displaystyle="true"><mfrac>${a}${b}</mfrac></mstyle>` : `<mfrac>${a}${b}</mfrac>`; }
        case 'binom': { const a = arg(), b = arg(); return `<mrow>${mo('(', ' stretchy="true"')}<mfrac linethickness="0">${a}${b}</mfrac>${mo(')', ' stretchy="true"')}</mrow>`; }
        case 'sqrt': { if (peek() === '[') { next(); const k = row(seq([']'])); next(); return `<mroot>${arg()}${k}</mroot>`; } return `<msqrt>${arg()}</msqrt>`; }
        case 'text': case 'mbox': case 'textrm': case 'textit': return `<mtext>${esc(next().raw).replace(/^ | $/g, '\u00a0')}</mtext>`;
        case 'textbf': return `<mtext style="font-weight:800">${esc(next().raw)}</mtext>`;
        case 'operatorname': case 'operatorname*': L.fn = 1; if (n.endsWith('*')) L.v = 1; return mi(next().raw.replace(/\\[,;: ]/g, ' '), ' mathvariant="normal"');
        case 'begin': return env(next().raw);
        case 'left': { const l = delim(), parts = []; let cur = seq(['\\right', '\\middle']); parts.push(...cur); while (peek() === '\\middle') { next(); parts.push(mo(delim(), ' stretchy="true"')); parts.push(...seq(['\\right', '\\middle'])); } if (peek() !== '\\right') { fail('\\left 没有 \\right'); return row(parts); } next(); const r = delim(); return '<mrow>' + (l ? mo(l, ' stretchy="true" fence="true" form="prefix"') : '') + parts.join('') + (r ? mo(r, ' stretchy="true" fence="true" form="postfix"') : '') + '</mrow>'; }
        case 'big': case 'Big': case 'bigg': case 'Bigg': case 'bigl': case 'bigr': case 'Bigl': case 'Bigr': case 'biggl': case 'biggr': case 'bigm': case 'Bigm': { const s = /^Bigg/.test(n) ? 3 : /^bigg/.test(n) ? 2.4 : /^Big/.test(n) ? 1.8 : 1.3; return mo(delim(), ` stretchy="true" symmetric="true" minsize="${s}em" maxsize="${s}em"`); }
        case 'underbrace': return under('munder', '⏟'); case 'overbrace': return under('mover', '⏞');
        case 'underset': { const a = arg(), b = arg(); return `<munder>${b}${a}</munder>`; }
        case 'overset': case 'stackrel': { const a = arg(), b = arg(); return `<mover>${b}${a}</mover>`; }
        case 'xrightarrow': { let u = ''; if (peek() === '[') { next(); u = row(seq([']'])); next(); } const a = arg(), ar = mo('→', ' stretchy="true"'), pad = x => `<mpadded lspace="0.4em" width="+0.8em">${x}</mpadded>`; return u ? `<munderover>${ar}${pad(u)}${pad(a)}</munderover>` : `<mover>${ar}${pad(a)}</mover>`; }
        case 'boxed': return `<mrow style="border:1.5px solid currentColor;border-radius:4px;padding:.2em .35em">${arg()}</mrow>`;
        case 'textcolor': case 'color': { const c = next().raw; return `<mstyle mathcolor="${COL[c] || esc(c)}">${n === 'color' ? row(seq(['}', '&', '\\\\', '\\end', '\\right'])) : arg()}</mstyle>`; }
        case 'displaystyle': return `<mstyle displaystyle="true">${row(seq(['}', '&', '\\\\', '\\end', '\\right']))}</mstyle>`;
        case 'textstyle': case 'nonumber': case 'notag': case 'hline': case 'scriptstyle': case 'limits': case 'nolimits': return '';
        case 'tag': next(); return '';
        case 'phantom': return `<mphantom>${arg()}</mphantom>`;
        case 'not': { const a = next(), m = { '=': '≠', '\\in': '∉', '\\models': '⊭', '\\equiv': '≢', '\\subset': '⊄' }; if (!m[a]) fail('\\not ' + a); return mo(m[a] || '?'); }
        case 'pmod': return `<mrow>${mo('(', ' stretchy="false"')}<mi mathvariant="normal">mod</mi><mspace width="0.2em"/>${arg()}${mo(')', ' stretchy="false"')}</mrow>`;
        case '%': case '#': case '$': case '_': case '&': return mo(n);
        case '-': case '/': return '';
      }
      if (t in DELIM) return mo(DELIM[t], ' stretchy="false"');
      fail('不认识的命令 ' + t); return `<mtext style="color:red">${esc(t)}</mtext>`;
      function under(tag, ch) { const a = arg(); let lab = ''; const want = tag === 'munder' ? '_' : '^'; if (peek() === want) { next(); lab = arg(); } const b = `<${tag}>${a}${mo(ch, ' stretchy="true"')}</${tag}>`; return lab ? `<${tag}>${b}${lab}</${tag}>` : b; }
    }
    const out = seq([]).join('');
    return `<math${display ? ' display="block"' : ''}><mrow>${out}</mrow></math>`;
  }
  const cache = new Map();
  function render(src, display) { const k = (display ? 'D' : 'I') + src; let v = cache.get(k); if (!v) { v = parse(src, display); cache.set(k, v); } return v; }
  /* 把一段带 \( \) \[ \] 的 HTML 文本换成 MathML */
  function html(s) {
    if (s == null) return ''; s = String(s);
    const opens = (s.match(/\\\(/g) || []).length, closes = (s.match(/\\\)/g) || []).length, o2 = (s.match(/\\\[/g) || []).length, c2 = (s.match(/(^|[^\\])\\\]/g) || []).length;
    if (opens !== closes) errors.push('\\( 和 \\) 数量不等  ← ' + s.slice(0, 80)); if (o2 !== c2) errors.push('\\[ 和 \\] 数量不等  ← ' + s.slice(0, 80));
    return s.replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => `<div class="eq">${render(unesc(m), true)}</div>`).replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => render(unesc(m), false));
  }
  const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  root.TEX = { render, html, errors, esc };
})(typeof window !== 'undefined' ? window : globalThis);
