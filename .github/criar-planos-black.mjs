// Promoção Black (06/12/2026): cria no Mercado Pago da Tainara dois planos de R$ 69,90 por mês,
// "Mastigô Black" (com os mesmos 7 dias grátis do plano original) e "Mastigô Black (sem teste)" (cobra na hora,
// para quem já usou o teste). O preço de R$ 69,90 vale por 12 meses (Termos de Uso); depois volta a R$ 89,90.
// Se os planos já existirem, só mostra os links. O token vem do segredo MP_ACCESS_TOKEN e nunca é impresso.
const TOKEN = process.env.MP_ACCESS_TOKEN;
if (!TOKEN) { console.error('Falta o segredo MP_ACCESS_TOKEN.'); process.exit(1); }
const H = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
const get = async c => { const r = await fetch('https://api.mercadopago.com' + c, { headers: H }); if (!r.ok) throw new Error(`GET ${c.split('?')[0]}: ${r.status}`); return r.json(); };
const ativos = ((await get('/preapproval_plan/search?limit=100')).results || []).filter(p => p.status === 'active');
const original = ativos.find(p => p.external_reference === 'MASTIGO-MENSAL');
if (!original) { console.error('Plano original MASTIGO-MENSAL não encontrado; nada foi criado.'); process.exit(1); }
const ar = original.auto_recurring || {};
async function garantir(ref, reason, comTeste) {
  let p = ativos.find(x => x.external_reference === ref);
  if (p) { console.log(`${ref} já existia.`); return p; }
  const corpo = {
    reason, external_reference: ref,
    auto_recurring: { frequency: ar.frequency || 1, frequency_type: ar.frequency_type || 'months', transaction_amount: 69.9, currency_id: ar.currency_id || 'BRL',
      ...(comTeste && ar.free_trial ? { free_trial: ar.free_trial } : {}) },
    back_url: original.back_url || 'https://xn--mastig-nxa.com/sistema.html?assinatura=ok'
  };
  if (original.payment_methods_allowed) corpo.payment_methods_allowed = original.payment_methods_allowed;
  const r = await fetch('https://api.mercadopago.com/preapproval_plan', { method: 'POST', headers: H, body: JSON.stringify(corpo) });
  const j = await r.json();
  if (!r.ok) { console.error(`Mercado Pago recusou ${ref} (${r.status}): ${JSON.stringify(j).slice(0, 300)}`); process.exit(1); }
  console.log(`${ref} criado.`); return j;
}
const black = await garantir('MASTIGO-BLACK', 'Mastigô Black: R$ 69,90 por mês nos 12 primeiros meses', true);
const blackSem = await garantir('MASTIGO-BLACK-SEM-TESTE', 'Mastigô Black (sem teste): R$ 69,90 por mês nos 12 primeiros meses', false);
for (const p of [black, blackSem]) console.log(`${p.external_reference} · R$ ${p.auto_recurring?.transaction_amount} · teste ${JSON.stringify(p.auto_recurring?.free_trial || null)} · retorno ${p.back_url}`);
console.log(`LINK_BLACK=${black.init_point}`);
console.log(`LINK_BLACK_SEM_TESTE=${blackSem.init_point}`);
