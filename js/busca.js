/* LeadSite V2 — regras puras da aba Buscar leads (testadas em tests/busca.test.mjs):
   cidade/UF a partir do endereço do Google, "fora da cidade", duplicados por id e telefone,
   alcance (cidade, estado ou Brasil, dividido em cidades) e a revisão antes de "Adicionar às Oportunidades". */
(function (raiz) {
  const sem = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');

  /* "R. X, 1126 - Brasília, Cascavel - PR, 85815-110, Brasil" → { cidade: 'Cascavel', uf: 'PR' } */
  function cidadeUF(endereco) {
    const partes = String(endereco || '').split(',').map((p) => p.trim());
    for (let i = partes.length - 1; i >= 0; i--) {
      const m = /^(.+?)\s*-\s*([A-Z]{2})$/.exec(partes[i]);
      if (m && UFS.includes(m[2]) && !/\d/.test(m[1])) return { cidade: m[1].trim(), uf: m[2] };
    }
    return { cidade: '', uf: '' };
  }
  /* cidade digitada ("Cascavel, PR", "cascavel pr", "Cascavel") */
  function cidadeDigitada(txt) {
    const t = String(txt || '').trim(), m = /^(.*?)[\s,/-]+([A-Za-z]{2})$/.exec(t);
    if (m && UFS.includes(m[2].toUpperCase())) return { cidade: m[1].trim(), uf: m[2].toUpperCase() };
    return { cidade: t, uf: '' };
  }
  function foraDaCidade(digitada, achada) {
    const d = cidadeDigitada(digitada);
    if (!achada?.cidade || !d.cidade) return false;
    if (sem(d.cidade) !== sem(achada.cidade)) return true;
    return !!(d.uf && achada.uf && d.uf !== achada.uf);
  }
  const ESTADOS = { AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins' };
  /* o que foi digitado em "Cidade / UF": uma cidade, um estado ou o Brasil. "São Paulo" e "Rio de Janeiro" sozinhos são a cidade */
  function alcance(txt) {
    const t = sem(txt);
    if (!t) return { tipo: 'vazio' };
    if (/^(brasil|brazil|br|todo o brasil|brasil inteiro|brasil todo)$/.test(t)) return { tipo: 'brasil' };
    if (UFS.includes(t.toUpperCase())) return { tipo: 'estado', uf: t.toUpperCase() };
    const m = /^(?:todo o )?estado d[eoa] (.+)$/.exec(t), nome = m ? m[1] : t;
    const uf = UFS.find((u) => sem(ESTADOS[u]) === nome);
    if (uf && (m || !['SP', 'RJ'].includes(uf))) return { tipo: 'estado', uf };
    return { tipo: 'cidade' };
  }
  /* fila de cidades de um estado ou do Brasil (uma consulta por cidade). Brasil: a maior de cada estado, depois a segunda de cada um… */
  function cidadesDe(alc, dados) {
    if (alc.tipo === 'estado') return (dados[alc.uf] || []).map((c) => `${c}, ${alc.uf}`);
    const out = [], max = Math.max(...Object.values(dados).map((v) => v.length));
    for (let i = 0; i < max; i++) for (const [uf, cs] of Object.entries(dados)) if (cs[i]) out.push(`${cs[i]}, ${uf}`);
    return out;
  }
  const telKey = (l) => { const d = String(l?.telDigits || l?.telefone || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''); return d.length >= 10 ? d.slice(0, 2) + d.slice(-8) : ''; };
  /* sem repetir: mesmo id do Google ou mesmo telefone (DDD + 8 últimos) */
  function semDuplicados(lista) {
    const ids = new Set(), tels = new Set(), out = [];
    for (const l of lista || []) {
      if (!l || !l.id || ids.has(l.id)) continue;
      const t = telKey(l); if (t && tels.has(t)) continue;
      ids.add(l.id); if (t) tels.add(t); out.push(l);
    }
    return out;
  }
  /* revisão antes de adicionar: rotulo(l) → nova | abordada | respondeu | cliente | nao_contatar | reservada | nao_confirmada | oportunidade */
  function revisao(selecionados, rotulo) {
    const r = { selecionados: 0, abordados: 0, clientes: 0, naoContatar: 0, naFila: 0, naoConfirmados: 0, jaEscolhidos: 0, semWhats: 0, novos: [] };
    for (const l of selecionados || []) {
      r.selecionados++;
      const k = rotulo(l);
      if (k === 'abordada' || k === 'respondeu') r.abordados++;
      else if (k === 'cliente') r.clientes++;
      else if (k === 'nao_contatar') r.naoContatar++;
      else if (k === 'reservada') r.naFila++;
      else if (k === 'nao_confirmada') r.naoConfirmados++;
      else if (k === 'oportunidade') r.jaEscolhidos++;
      else if (!l.wa && !l.mobile) r.semWhats++;
      else if (String(l.id).startsWith('demo_')) r.semWhats++;
      else r.novos.push(l);
    }
    return r;
  }
  raiz.Busca = { cidadeUF, cidadeDigitada, foraDaCidade, ESTADOS, alcance, cidadesDe, semDuplicados, telKey, revisao, UFS };
})(typeof window !== 'undefined' ? window : globalThis);
