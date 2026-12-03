// Configuração da página de entrada e da assinatura do Mastigô.
// Cobrança: plano "Mastigô mensal" no Mercado Pago da conta da Tainara (Planos de assinatura), ajustado
// em 18/11/2026: R$ 89,90 por mês, 7 dias de teste grátis, cobrança no dia da adesão, sem prazo final,
// código MASTIGO-MENSAL, retorno para https://xn--mastig-nxa.com/sistema.html?assinatura=ok.
// (O link antigo, mpago.la/1s5q8EA, era de um plano em outra conta e foi substituído.)
// O cartão é digitado só no Mercado Pago. Se apagar o link, o teste volta a começar sem pedir cartão.
export const SITE = {
  checkoutUrl: 'https://mpago.la/1S5ZiAy',
  // Plano sem teste grátis (código MASTIGO-MENSAL-SEM-TESTE) para quem volta depois de cancelar ou de ter o
  // cartão recusado: o teste de 7 dias é só na primeira assinatura; aqui a cobrança é feita na hora.
  // Criado em 03/12/2026 pela integração (Actions › "Criar plano sem teste").
  checkoutSemTesteUrl: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=a0986ce7b5de4476b28313f7fda3d3b1',
  // Onde a assinante troca o cartão da assinatura que já existe (sem novo teste)
  trocarCartaoUrl: 'https://www.mercadopago.com.br/subscriptions',
  preco: 89.90,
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
