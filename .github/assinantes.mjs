// Lê as assinaturas do plano "Mastigô mensal" (código MASTIGO-MENSAL) na API do Mercado Pago e grava
// assinantes.json. O arquivo é público (fica no site), então leva só um código embaralhado do e-mail
// (SHA-256 com sal, 20 caracteres) e a situação. Os registros do GitHub mostram só contagens.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const TOKEN = process.env.MP_ACCESS_TOKEN;
const SAL = 'mastigo-assinantes-v1';
const DIAS_TESTE = 7;
if (!TOKEN) { console.error('Falta o segredo MP_ACCESS_TOKEN (Settings › Secrets and variables › Actions).'); process.exit(1); }

// Quando o Mercado Pago pede para esperar (429, limite de consultas) ou fica fora do ar (5xx), tenta de novo
// até 4 vezes; se continuar, encerra sem erro e a próxima conferência tenta outra vez (sem e-mail de falha).
const espera = ms => new Promise(r => setTimeout(r, ms));
async function api(caminho) {
  let r;
  for (let t = 0; t < 5; t++) {
    r = await fetch('https://api.mercadopago.com' + caminho, { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (r.status !== 429 && r.status < 500) break;
    if (t === 4) { console.log(`Mercado Pago ocupado (${r.status}). A lista atual foi mantida; nova tentativa na próxima conferência.`); process.exit(0); }
    await espera(Number(r.headers.get('retry-after')) * 1000 || 5000 * 2 ** t);
  }
  if (r.status === 401 || r.status === 403) throw new Error('O Mercado Pago recusou o token (confira se é o Access Token de produção, APP_USR-).');
  if (!r.ok) throw new Error(`Mercado Pago respondeu ${r.status} em ${caminho.split('?')[0]}.`);
  return r.json();
}
// Nome normalizado (sem acento, minúsculo, espaços simples) para reconhecer quem volta com outro e-mail
export const normalNome = n => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
export const codigo = email => createHash('sha256').update(`${SAL}:${String(email).trim().toLowerCase()}`).digest('hex').slice(0, 20);

// Última cobrança tentada (authorized_payments), preenchida mais abaixo para cada assinatura
const TENT = {};
function ultima(a) {
  const t = (TENT[a.id] || []).filter(p => p.payment?.status);
  t.sort((x, y) => String(x.last_modified || x.debit_date || x.date_created).localeCompare(String(y.last_modified || y.debit_date || y.date_created)));
  const u = t[t.length - 1];
  return u ? { data: (u.last_modified || u.debit_date || u.date_created || '').slice(0, 10), status: u.payment.status, detalhe: u.payment.status_detail || '', pagamento: u.payment.id } : null;
}
const todasDoPagador = a => lista.filter(o => o.payer_id && o.payer_id === a.payer_id);
const aprovadas = a => (TENT[a.id] || []).filter(p => p.payment?.status === 'approved').length;
function situacao(a, agora = Date.now()) {
  const cobradas = Number(a?.summarized?.charged_quantity) || 0;
  if (a.status === 'cancelled') return cobradas ? 'cancelada' : 'cancelada-no-teste';
  if (a.status === 'paused') return 'pausada';
  if (a.status === 'authorized') {
    // O Mercado Pago conta a tentativa recusada em charged_quantity: a recusa vem antes de "pagante"
    if (ultima(a)?.status === 'rejected') return 'recusada';
    if (aprovadas(a) > 0 || Number(a?.summarized?.charged_amount) > 0) return 'pagante';
    if (idsSemTeste.has(a.preapproval_plan_id)) return 'cobranca-pendente';
    // Assinou de novo no plano com teste depois de já ter tido uma assinatura (mesmo pagador no Mercado Pago):
    // não ganha outro teste; o site bloqueia e oferece o plano sem teste, que cobra na hora.
    if (a.payer_id && todasDoPagador(a).some(o => o.id !== a.id && o.status !== 'pending' && String(o.date_created) < String(a.date_created))) return 'teste-repetido';
    const inicio = Date.parse(a.date_created || '') || agora;
    return agora - inicio > (DIAS_TESTE + 1) * 864e5 ? 'cobranca-pendente' : 'teste';
  }
  return 'pendente';
}
const PESO = { pagante: 6, teste: 5, 'cobranca-pendente': 4, recusada: 3.5, 'teste-repetido': 3.2, pausada: 3, pendente: 2, cancelada: 1, 'cancelada-no-teste': 1 };

const eu = await api('/users/me').catch(() => null);
if (eu) console.log(`Conta do token: ${eu.first_name || ''} ${String(eu.last_name || '').slice(0, 1)}. (${eu.site_id || ''}, ${eu.user_type || 'pessoa'})`);
const planos = [];
for (const st of ['']) { // uma consulta só: a busca já traz os planos em todas as situações
  const r = await api(`/preapproval_plan/search?limit=100${st ? '&status=' + st : ''}`);
  for (const p of r.results || []) if (!planos.some(x => x.id === p.id)) planos.push(p);
}
console.log(`Planos na conta: ${planos.length} · ${planos.map(p => `"${p.reason}" (${p.status}${p.external_reference ? ', ' + p.external_reference : ''})`).join(' | ') || 'nenhum'}`);
const plano = planos.find(p => p.external_reference === 'MASTIGO-MENSAL') || planos.find(p => /mastig/i.test(p.reason || ''));
const planoSemTeste = planos.find(p => p.external_reference === 'MASTIGO-MENSAL-SEM-TESTE');
// Todos os planos do Mastigô (mensal, sem teste e promoções como MASTIGO-BLACK); "sem teste" cobram na hora
const planosMastigo = planos.filter(p => /^MASTIGO-/.test(p.external_reference || ''));
const idsSemTeste = new Set(planosMastigo.filter(p => /SEM-TESTE$/.test(p.external_reference)).map(p => p.id));
const idsPlanos = new Set([plano?.id, ...planosMastigo.map(p => p.id)].filter(Boolean));
const todas = [];
for (let offset = 0; offset < 5000; offset += 100) {
  const pg = await api(`/preapproval/search?limit=100&offset=${offset}`);
  todas.push(...(pg.results || []));
  if ((pg.results || []).length < 100) break;
}
// Assinaturas do plano do Mastigô; se o plano não aparecer na busca, as que citam "Mastigô" no motivo
const lista = todas.filter(a => plano ? idsPlanos.has(a.preapproval_plan_id) : /mastig/i.test(a.reason || ''));
console.log(`Assinaturas na conta: ${todas.length} · do Mastigô: ${lista.length}${plano ? '' : ' (plano não encontrado pela busca)'}`);
if (!plano && !lista.length && !todas.length) console.log('Nenhuma assinatura ainda. Se o plano foi criado em outra conta do Mercado Pago, o token precisa ser dessa conta.');
// Tentativas de cobrança e e-mail do pagador (quando a assinatura não traz o e-mail, ele vem do pagamento).
// Registro sem nome, e-mail ou id: os registros do repositório público são públicos.
const EMAIL = {};
for (const [i, a] of lista.entries()) {
  try { TENT[a.id] = (await api(`/authorized_payments/search?preapproval_id=${a.id}&limit=10`)).results || []; } catch (e) { TENT[a.id] = []; console.log(`Tentativas não consultadas: ${String(e.message || e).slice(0, 120)}`); }
  EMAIL[a.id] = a.payer_email || '';
  const u = ultima(a);
  if (!EMAIL[a.id] && u?.pagamento) { try { EMAIL[a.id] = (await api(`/v1/payments/${u.pagamento}`))?.payer?.email || ''; } catch { /* sem e-mail */ } }
  const sm = a.summarized || {};
  console.log(`Assinatura ${i + 1}: ${a.status} · ${situacao(a)} · criada ${(a.date_created || '').slice(0, 10)} · próxima cobrança ${(a.next_payment_date || '—').slice(0, 16)} · cobradas ${sm.charged_quantity || 0} · última tentativa ${u ? `${u.data} ${u.status}${u.detalhe ? ' (' + u.detalhe + ')' : ''}` : 'nenhuma'} · e-mail ${a.payer_email ? 'na assinatura' : EMAIL[a.id] ? 'achado no pagamento' : 'não informado'} · nome ${a.payer_first_name ? 'informado' : 'não informado'}`);
}
const contas = {}; let semEmail = 0, recusadasSemEmail = 0, repetidasSemEmail = 0;
for (const a of lista) {
  const s = situacao(a);
  const email = EMAIL[a.id] || a.payer_email;
  if (!email) { if (s === 'recusada') recusadasSemEmail++; else if (s === 'teste-repetido') repetidasSemEmail++; else if (['teste', 'pagante', 'cobranca-pendente'].includes(s)) semEmail++; continue; }
  const k = codigo(email);
  const desde = s === 'recusada' ? ultima(a).data : (a.date_created || '').slice(0, 10);
  if (!contas[k] || PESO[s] > PESO[contas[k].s]) contas[k] = { s, desde };
}
// Quem já começou um teste (qualquer assinatura que não ficou só pendente): e-mail e nome embaralhados.
// No cadastro, o site compara e manda essa pessoa para o plano sem teste, que cobra na hora.
const jaTestaram = new Set();
for (const a of lista) {
  if (a.status === 'pending') continue;
  if (EMAIL[a.id]) jaTestaram.add(codigo(EMAIL[a.id]));
  const nome = normalNome(`${a.payer_first_name || ''} ${a.payer_last_name || ''}`);
  if (nome.includes(' ')) jaTestaram.add(codigo('nome:' + nome));
}
const novo = { sal: SAL, plano: !!plano, contas: Object.fromEntries(Object.entries(contas).sort()), semEmail, recusadasSemEmail, repetidasSemEmail, jaTestaram: [...jaTestaram].sort() };
const antigo = existsSync('assinantes.json') ? JSON.parse(readFileSync('assinantes.json', 'utf8')) : null;
const mudou = !antigo || JSON.stringify({ ...antigo, atualizadoEm: undefined }) !== JSON.stringify(novo);
if (mudou) writeFileSync('assinantes.json', JSON.stringify({ ...novo, atualizadoEm: new Date().toISOString() }, null, 1) + '\n');
const cont = {}; for (const a of lista) { const s = situacao(a); cont[s] = (cont[s] || 0) + 1; }
console.log(`Plano sem teste: ${planoSemTeste ? 'sim' : 'ainda não criado'}`);
console.log(`Assinaturas lidas: ${lista.length} · ${JSON.stringify(cont)} · sem e-mail (liberam): ${semEmail} · recusadas sem e-mail: ${recusadasSemEmail} · teste repetido sem e-mail: ${repetidasSemEmail} · arquivo ${mudou ? 'atualizado' : 'sem mudança'}.`);

// Relatório da aba "Vendas do Mastigô": grava no Supabase (tabela relatorio_vendas, que só a conta da dona lê).
// O navegador não pode consultar o Mercado Pago direto (o Mercado Pago bloqueia), por isso o relatório sai daqui.
const SUPA_URL = process.env.SUPABASE_URL || 'https://hvgqauqieonuzjwabmpu.supabase.co';
const SUPA_SECRET = process.env.SUPABASE_SECRET;
if (SUPA_SECRET) {
  const enxuta = a => ({
    status: a.status, date_created: a.date_created, next_payment_date: a.next_payment_date,
    payer_id: a.payer_id, payer_email: EMAIL[a.id] || a.payer_email, situacao: situacao(a), ultima_tentativa: ultima(a), payer_first_name: a.payer_first_name, payer_last_name: a.payer_last_name,
    summarized: { charged_quantity: a.summarized?.charged_quantity || 0, charged_amount: a.summarized?.charged_amount || 0 },
    auto_recurring: { start_date: a.auto_recurring?.start_date }
  });
  // Cadastros do site (contas criadas na página de entrada), inclusive de quem não concluiu a assinatura.
  // Só nome, e-mail, WhatsApp e datas; nada de pacientes. Nos registros aparece só a contagem.
  async function cadastrosDoSite() {
    const h = { apikey: SUPA_SECRET };
    const contas = [];
    for (let pagina = 1; pagina <= 50; pagina++) {
      const r = await fetch(`${SUPA_URL}/auth/v1/admin/users?page=${pagina}&per_page=200`, { headers: h });
      if (!r.ok) { console.log(`Supabase não listou as contas (${r.status}).`); return null; }
      const j = await r.json(); const us = Array.isArray(j) ? j : (j.users || []);
      contas.push(...us); if (us.length < 200) break;
    }
    const tabela = async q => { try { const r = await fetch(`${SUPA_URL}/rest/v1/${q}`, { headers: h }); return r.ok ? await r.json() : []; } catch { return []; } };
    const donos = new Set((await tabela('donos?select=user_id')).map(d => d.user_id));
    const cad = Object.fromEntries((await tabela('cadastros?select=user_id,nome,whatsapp')).map(c => [c.user_id, c]));
    const est = Object.fromEntries((await tabela('estados?select=user_id,atualizado_em,whatsapp:dados->__conta->>whatsapp,nome:dados->__conta->>nome')).map(e => [e.user_id, e]));
    return contas
      .filter(u => u.email && !/^dona-.*@xn--mastig-nxa\.com$/i.test(u.email) && !donos.has(u.id))
      .map(u => ({ user_id: u.id, email: u.email, nome: cad[u.id]?.nome || u.user_metadata?.nome || est[u.id]?.nome || '',
        whatsapp: cad[u.id]?.whatsapp || est[u.id]?.whatsapp || '', criado_em: u.created_at, ultimo_acesso: u.last_sign_in_at || null, salvo_em: est[u.id]?.atualizado_em || null }))
      .sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)));
  }
  const cadastros = await cadastrosDoSite().catch(e => { console.log(`Cadastros do site não lidos: ${e.message}`); return null; });
  if (cadastros) console.log(`Cadastros do site: ${cadastros.length}.`);
  const dados = { plano: plano?.reason || 'Mastigô mensal', em: new Date().toISOString(), lista: lista.map(enxuta), ...(cadastros ? { cadastros } : {}) };
  const r = await fetch(`${SUPA_URL}/rest/v1/relatorio_vendas?on_conflict=id`, {
    method: 'POST',
    headers: { apikey: SUPA_SECRET, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ id: 1, dados, atualizado_em: dados.em })
  });
  console.log(r.ok ? 'Relatório de vendas enviado ao Supabase.' : `Supabase recusou o relatório (${r.status}): ${(await r.text()).slice(0, 200)}`);
} else console.log('Sem o segredo SUPABASE_SECRET: o relatório da aba Vendas não foi enviado.');
