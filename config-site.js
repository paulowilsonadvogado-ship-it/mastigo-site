// Configuração da página de entrada e da assinatura do Mastigô.
// Cobrança: plano "Mastigô mensal" no Mercado Pago da conta da Tainara (Planos de assinatura), ajustado
// em 18/11/2026 (o plano normal fica em NORMAL abaixo): R$ 89,90 por mês, 7 dias de teste grátis, cobrança no dia da adesão, sem prazo final,
// código MASTIGO-MENSAL, retorno para https://xn--mastig-nxa.com/sistema.html?assinatura=ok.
// (O link antigo, mpago.la/1s5q8EA, era de um plano em outra conta e foi substituído.)
// O cartão é digitado só no Mercado Pago. Se apagar o link, o teste volta a começar sem pedir cartão.
// Promoção Black (decidida pelo responsável em 06/12/2026): R$ 69,90 por mês nas 12 primeiras mensalidades
// (a partir da 13ª, R$ 89,90, com aviso por e-mail 30 dias antes), para quem assinar até 07/12/2026 às 20h
// (Brasília). Planos MASTIGO-BLACK e MASTIGO-BLACK-SEM-TESTE no Mercado Pago (Actions › "Criar planos da
// promoção Black"). Fora do prazo, ou sem link, o site volta sozinho ao plano normal.
export const BLACK = {
  nome: 'Black Mastigô',
  ate: '2026-12-07T20:00:00-03:00',
  preco: 69.90,
  meses: 12,
  checkoutUrl: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=0aee757a135a4f648b043f11be2324a2',
  checkoutSemTesteUrl: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=64c5ece08e57493a8c1cb38c98c4d49e'
};
export const PROMO = BLACK.checkoutUrl && Date.now() < Date.parse(BLACK.ate) ? BLACK : null;
const NORMAL = {
  checkoutUrl: 'https://mpago.la/1S5ZiAy',
  // Plano sem teste grátis (código MASTIGO-MENSAL-SEM-TESTE) para quem volta depois de cancelar ou de ter o
  // cartão recusado: o teste de 7 dias é só na primeira assinatura; aqui a cobrança é feita na hora.
  // Criado em 03/12/2026 pela integração (Actions › "Criar plano sem teste").
  checkoutSemTesteUrl: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=a0986ce7b5de4476b28313f7fda3d3b1',
  preco: 89.90
};
export const SITE = {
  checkoutUrl: PROMO?.checkoutUrl || NORMAL.checkoutUrl,
  checkoutSemTesteUrl: PROMO?.checkoutSemTesteUrl || NORMAL.checkoutSemTesteUrl,
  // Onde a assinante troca o cartão da assinatura que já existe (sem novo teste)
  trocarCartaoUrl: 'https://www.mercadopago.com.br/subscriptions',
  preco: PROMO ? PROMO.preco : NORMAL.preco,
  precoNormal: NORMAL.preco,
  promo: PROMO,
  diasTeste: 7,
  // Dados do fornecedor: o Decreto 7.962/2013 (art. 2º) exige nome/razão social, CPF ou CNPJ,
  // endereço e contato em destaque no site de quem vende pela internet.
  empresa: {
    nome: 'TAINARA DA SILVA MARQUETTE NUTRICAO',
    documento: 'CNPJ 54.546.283/0001-09',
    endereco: 'Rua Coronel José Martins Cabral, 1525, Humaitá de Cima, Tubarão/SC, CEP 88708-210',
    email: 'tainaranutriinfantil@gmail.com',
    whatsapp: '48996429232'
  }
};
