// Cria no Mercado Pago (conta da Tainara) o plano "Mastigô mensal (sem teste)": R$ 89,90 por mês, cobrado na
// hora da adesão, sem período grátis. É o plano de quem já usou o teste de 7 dias e assina de novo.
// Se o plano já existir, só mostra o link. O token vem do segredo MP_ACCESS_TOKEN e nunca é impresso.
const TOKEN = process.env.MP_ACCESS_TOKEN;
if (!TOKEN) { console.error('Falta o segredo MP_ACCESS_TOKEN.'); process.exit(1); }
const H = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
const get = async c => { const r = await fetch('https://api.mercadopago.com' + c, { headers: H }); if (!r.ok) throw new Error(`GET ${c.split('?')[0]}: ${r.status}`); return r.json(); };
const planos = (await get('/preapproval_plan/search?limit=100')).results || [];
const ativos = planos.filter(p => p.status === 'active');
const original = ativos.find(p => p.external_reference === 'MASTIGO-MENSAL');
let semTeste = ativos.find(p => p.external_reference === 'MASTIGO-MENSAL-SEM-TESTE') || ativos.find(p => /sem teste/i.test(p.reason || ''));
if (!original) { console.error('Plano original MASTIGO-MENSAL não encontrado; nada foi criado.'); process.exit(1); }
console.log(`Plano original: ${original.reason} · R$ ${original.auto_recurring?.transaction_amount} · teste: ${JSON.stringify(original.auto_recurring?.free_trial || null)}`);
if (!semTeste) {
  const ar = original.auto_recurring || {};
  const corpo = {
    reason: 'Mastigô mensal (sem teste)',
    external_reference: 'MASTIGO-MENSAL-SEM-TESTE',
    auto_recurring: { frequency: ar.frequency || 1, frequency_type: ar.frequency_type || 'months', transaction_amount: ar.transaction_amount || 89.9, currency_id: ar.currency_id || 'BRL' },
    back_url: original.back_url || 'https://xn--mastig-nxa.com/sistema.html?assinatura=ok'
  };
  if (original.payment_methods_allowed) corpo.payment_methods_allowed = original.payment_methods_allowed;
  const r = await fetch('https://api.mercadopago.com/preapproval_plan', { method: 'POST', headers: H, body: JSON.stringify(corpo) });
  const j = await r.json();
  if (!r.ok) { console.error(`Mercado Pago recusou a criação (${r.status}): ${JSON.stringify(j).slice(0, 300)}`); process.exit(1); }
  semTeste = j; console.log('Plano sem teste criado.');
} else console.log('Plano sem teste já existia.');
console.log(`Plano sem teste: ${semTeste.reason} · código ${semTeste.external_reference || '—'} · R$ ${semTeste.auto_recurring?.transaction_amount} · teste: ${JSON.stringify(semTeste.auto_recurring?.free_trial || null)} · retorno ${semTeste.back_url}`);
console.log(`LINK_SEM_TESTE=${semTeste.init_point}`);
