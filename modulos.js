// Agrega os módulos de consultório de nutrição ao app principal.
import { createFinanceiro, financeiroInicial } from './financeiro.js?v=7d928d6';
import * as nuvem from './nuvem.js?v=7d928d6';
import { createAnamnese } from './anamnese.js?v=7d928d6';
import { createPlano } from './plano.js?v=7d928d6';
import { createPrescricao } from './prescricao.js?v=7d928d6';
import { createPortal } from './portal.js?v=7d928d6';
import { createBiblioteca } from './biblioteca.js?v=7d928d6';
import { createTrilha, trilhaDemo } from './trilha.js?v=7d928d6';
import { createVendas } from './vendas.js?v=7d928d6';
import { createCopia } from './copia.js?v=7d928d6';
import { perfilPadrao, lerImagem, uid } from './util-nutri.js?v=7d928d6';
import { SITE } from './config-site.js?v=7d928d6';
import { lerConta, salvarConta, situacao, diasRestantes, dataBR, moedaBR, verificarAssinatura, linkAssinatura } from './assinatura.js?v=7d928d6';
import { formatarTelefone } from './whatsapp.js?v=7d928d6';

export const paginasOcultas = { entrar: 'Área da família' };

export const paginasConsultorio = {
  anamnese: ['Anamnese', 'clipboard'],
  trilha: ['Trilha alimentar', 'spark'],
  plano: ['Plano alimentar', 'plate'],
  prescricao: ['Prescrição', 'pen'],
  familias: ['Portal da família', 'heart'],
  financeiro: ['Financeiro', 'money'],
  vendas: ['Vendas do Mastigô', 'chart']
};

// Exemplo fictício para a demonstração (criança p1)
function anamneseDemo() {
  const d = new Date(); d.setMonth(d.getMonth() - 53);
  return { sexo: 'M', nascimento: d.toLocaleDateString('sv-SE'), peso: '17', estatura: '104', zImc: '0.4', zEst: '-0.2', dataAvaliacao: new Date().toLocaleDateString('sv-SE'),
    queixa: 'Aceita poucos alimentos; recusa verduras e alimentos misturados. Come melhor com a família à mesa.', diagnosticos: ['TEA (autismo)', 'Constipação intestinal'], terapias: ['Fonoaudiologia', 'Terapia ocupacional / integração sensorial'],
    comportamento: ['telas', 'mistura', 'marca'], texturasAceitas: ['Crocantes secos (biscoito, chips)', 'Macios em pedaços'], texturasRecusadas: ['Mistos (sopa com pedaços, iogurte com fruta)', 'Fibrosos (carne, folhas)'],
    repertorio: ['banana', 'maca', 'arroz', 'feijao-carioca', 'batata', 'pao-frances', 'ovo', 'frango', 'iogurte-natural', 'queijo-minas', 'cenoura', 'mamao'], outrosAceitos: 'biscoito de polvilho, pão de queijo',
    triagem: { categorias: true, separado: false }, bristol: '2', evacuacoes: '3', sono: '10', evolucoes: [] };
}
function planoDemo() {
  const i = (food, g, medida = '') => ({ id: uid(), food, g, medida, subs: [] });
  return { atividade: 'pouco', vetMeta: '', dist: { cho: 55, ptn: 15, lip: 30 }, orientacoes: 'Refeições à mesa, com a família e sem telas\nOferecer água entre as refeições\nApresentar o alimento novo em um pratinho separado, sem insistir\nNão usar comida como prêmio ou castigo',
    alvos: [{ food: 'brocolis', etapa: 2 }, { food: 'morango', etapa: 0 }],
    refeicoes: [
      { id: uid(), nome: 'Café da manhã', horario: '07:30', texto: '', itens: [i('t53', 50, '1 unidade'), i('t461', 20, '1 fatia fina'), i('t182', 60, '1 unidade pequena')] },
      { id: uid(), nome: 'Lanche da manhã', horario: '09:30', texto: 'Pode ser servido na escola.', itens: [i('t226', 100, '1 fatia média'), i('t7', 10, '1 col. sopa')] },
      { id: uid(), nome: 'Almoço', horario: '12:00', texto: 'Servir os alimentos separados no prato, sem encostar.', itens: [i('t3', 100, '4 col. sopa'), i('t561', 80, '1 concha pequena'), i('t410', 50, '1 filé pequeno'), i('t109', 30, '3 rodelas'), i('t91', 60, '1 unidade pequena')] },
      { id: uid(), nome: 'Lanche da tarde', horario: '15:30', texto: '', itens: [i('t222', 100, '1 unidade pequena'), i('t448', 120, '1 pote')] },
      { id: uid(), nome: 'Jantar', horario: '19:00', texto: 'Brócolis em pratinho separado, só para conhecer.', itens: [i('t3', 100, '4 col. sopa'), i('t561', 80, '1 concha pequena'), i('t488', 50, '1 unidade'), i('t100', 20, '2 floretes')] }
    ] };
}

export function createModulos(ctx) {
  // Criança selecionada: uma só para o sistema todo (o app.js liga ao seletor das telas antigas)
  if (!ctx.sel) ctx.sel = { id: null };
  const financeiro = createFinanceiro(ctx), anamnese = createAnamnese(ctx), plano = createPlano(ctx), prescricao = createPrescricao(ctx, plano);
  const portal = createPortal(ctx, plano), biblioteca = createBiblioteca(ctx), trilha = createTrilha(ctx), vendas = createVendas(ctx), copia = createCopia(ctx);
  ctx.publicarFamilia = portal.publicar;
  ctx.abrirBiblioteca = aba => biblioteca.abrir(aba);
  const modulos = [portal, biblioteca, financeiro, anamnese, plano, prescricao, trilha, vendas, copia];
  const renderizadores = { financeiro: financeiro.page, anamnese: anamnese.page, trilha: trilha.page, plano: plano.page, prescricao: prescricao.page, familias: portal.page, vendas: vendas.page };

  function garantirEstado() {
    const s = ctx.state;
    if (!s.financeiro) s.financeiro = financeiroInicial();
    if (!s.perfil) s.perfil = perfilPadrao(s);
    if (!s.perfil.template) s.perfil.template = perfilPadrao(s).template;
    if (!s.anamneses) { s.anamneses = {}; if (s.patients.some(p => p.id === 'p1')) s.anamneses.p1 = anamneseDemo(); }
    if (!s.planos) { s.planos = {}; if (s.anamneses.p1) s.planos.p1 = planoDemo(); }
    if (!s.prescricoes) s.prescricoes = [];
    if (!s.trilhas) { s.trilhas = {}; if (s.patients.some(p => p.id === 'p1')) s.trilhas.p1 = trilhaDemo(); }
    if (!s.alimentosProprios) s.alimentosProprios = [];
    if (!s.acessos) s.acessos = {};
    if (!s.atualizacoes) s.atualizacoes = [];
    if (!s.modelosPlano) s.modelosPlano = [];
    if (!s.whatsapp) s.whatsapp = { perguntar: true, modo: 'manual' };
    if (s.perfil.clinica == null) s.perfil.clinica = s.clinic || '';
    if (!s.perfil.nome && s.professional) s.perfil.nome = s.professional;
  }

  // ===== Assinatura do profissional: teste grátis de 7 dias e depois mensal =====
  const DIA = 86400000;
  const ultimoDiaTeste = c => new Date(new Date(c.fimTeste).getTime() - DIA).toISOString();
  function seloAssinatura() {
    const c = lerConta(), st = situacao(c), e = ctx.esc;
    if (window.MASTIGO_ACESSO?.valido?.()) return `<button class="badge selo-ativa" data-page="vendas" title="Vendas do Mastigô"><span class="dot"></span>Acesso master</button>`;
    if (st === 'sem-conta') return `<a class="badge" href="./index.html#comecar" title="Começar o teste grátis de ${SITE.diasTeste} dias"><span class="dot"></span>Demonstração</a>`;
    if (st === 'aguardando-cartao') return `<a class="badge selo-pendente" href="${e(linkAssinatura(c))}"><span class="dot"></span>Cadastrar cartão</a>`;
    if (st === 'teste') { const d = diasRestantes(c); return `<button class="badge selo-teste" data-page="settings" title="Ver a assinatura"><span class="dot"></span>Teste grátis · ${d === 1 ? 'último dia' : `faltam ${d} dias`}</button>`; }
    return `<button class="badge selo-ativa" data-page="settings"><span class="dot"></span>Assinatura mensal</button>`;
  }
  function cartaoPlano() {
    const c = lerConta(), st = situacao(c), e = ctx.esc, preco = c?.promo === 'black' && c.precoPromo ? `${moedaBR(c.precoPromo)} (Black, ${c.mesesPromo || 12} meses)` : moedaBR(SITE.precoNormal || SITE.preco);
    if (st === 'sem-conta') return `<section class="card cartao-assinatura"><h2>Sua assinatura</h2><p>Você está usando a demonstração aberta. Para usar como sua, comece o teste grátis de ${SITE.diasTeste} dias: depois dele, ${preco} por mês, e você cancela quando quiser.</p><a class="button primary" href="./index.html#comecar">Começar o teste grátis</a></section>`;
    const linhas = [['Plano', `Mastigô · ${preco} por mês`], ['Titular', `${e(c.nome)} · ${e(c.email)}`],
      ['Teste grátis', `de ${dataBR(c.inicioTeste)} até ${dataBR(ultimoDiaTeste(c))}`],
      ['Primeira cobrança', st === 'assinatura' ? `feita em ${dataBR(c.fimTeste)}, depois todo mês` : `${dataBR(c.fimTeste)}, depois todo mês no mesmo dia`]];
    const situacaoTxt = { 'aguardando-cartao': 'Falta cadastrar o cartão no Mercado Pago para o teste começar.', teste: `Teste em andamento: ${diasRestantes(c) === 1 ? 'hoje é o último dia' : `faltam ${diasRestantes(c)} dias`}.`, assinatura: 'Assinatura ativa.' }[st];
    const cancelar = SITE.checkoutUrl
      ? `<p class="helper">Para trocar o cartão ou cancelar, entre no Mercado Pago (aplicativo ou site), menu <b>Assinaturas</b>. Cancelando até ${dataBR(ultimoDiaTeste(c))}, nada é cobrado.</p>`
      : `<p class="helper">Fase de lançamento: o cadastro do cartão ainda não está ativo, então nada será cobrado sem você antes cadastrar o cartão no Mercado Pago.</p>`;
    return `<section class="card cartao-assinatura"><h2>Sua assinatura</h2><p>${situacaoTxt}</p><dl class="assinatura-dados">${linhas.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${st === 'aguardando-cartao' ? `<a class="button primary" href="${e(linkAssinatura(c))}">Cadastrar o cartão no Mercado Pago</a>` : ''}${cancelar}</section>`;
  }
  // Pré-lançamento: quem entrou com o acesso master pode sair por aqui (ver acesso-guarda.js)
  function cartaoAcessoMaster() {
    if (!window.MASTIGO_ACESSO?.ativo || !window.MASTIGO_ACESSO.valido?.()) return '';
    return `<section class="card"><h2>Acesso master</h2><p>Você entrou com o login da dona do site. A senha é pedida a cada entrada: em cada aba nova e depois de 30 minutos sem uso.</p><button class="button" data-action="sair-master">Sair do acesso master</button></section>`;
  }
  // Salvamento na nuvem (nuvem.js): situação e ativação para quem ainda não tem senha
  function cartaoNuvem() {
    const s = nuvem.sessaoLocal(), c = lerConta(), e = ctx.esc;
    if (s) {
      const st = nuvem.status, hora = st.quando ? new Date(st.quando).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
      const linha = st.estado === 'erro' ? `<p class="nuvem-erro">Não foi possível salvar na nuvem agora (${e(st.erro)}). Seus dados estão guardados neste aparelho e sobem sozinhos quando a internet voltar.</p>`
        : `<p class="nuvem-ok" id="nuvem-status">${st.estado === 'salvando' ? 'Salvando na nuvem…' : `Tudo salvo na nuvem${hora ? ' · ' + hora : ''}.`}</p>`;
      return `<section class="card"><h2>Seus dados na nuvem</h2><p>Conta <b>${e(s.email || '')}</b>. Tudo o que você faz é salvo sozinho num servidor seguro em São Paulo, com uma cópia por dia dos últimos 30 dias. Entre com o mesmo e-mail e senha em qualquer computador ou celular.</p>${linha}<button class="button" data-action="nuvem-sair">Sair da conta neste aparelho</button></section>`;
    }
    if (window.MASTIGO_ACESSO?.valido?.() && !c) return '';
    return `<section class="card"><h2>Salve seus dados na nuvem</h2><p>Hoje seus dados estão só neste navegador. Crie uma senha para guardar tudo num servidor seguro e abrir de qualquer aparelho.</p>
<form id="nuvem-form" class="form-grid"><div class="field"><label for="nv-email">E-mail</label><input id="nv-email" name="email" type="email" required value="${e(c?.email || '')}" autocomplete="email"></div><div class="field"><label for="nv-senha">Senha (mínimo 8 caracteres)</label><input id="nv-senha" name="senha" type="password" minlength="8" required autocomplete="new-password"></div><p class="helper" id="nv-erro" role="alert"></p><div class="form-footer"><span>Já tem conta? Use a mesma senha.</span><button class="button primary" type="submit">Ativar a nuvem</button></div></form></section>`;
  }
  nuvem.aoMudarStatus(st => { const el = document.getElementById('nuvem-status'); if (el && st.estado !== 'erro') el.textContent = st.estado === 'salvando' ? 'Salvando na nuvem…' : `Tudo salvo na nuvem · ${new Date(st.quando || Date.now()).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}.`; });
  const cartaoAssinatura = () => cartaoNuvem() + '<section class="card" style="padding:0;overflow:hidden;border:0"><div data-instalar></div></section>' + cartaoPlano() + cartaoAcessoMaster();
  // Volta do cadastro (?assinatura=teste) ou do Mercado Pago (?assinatura=ok): ativa o teste,
  // preenche os dados profissionais com o cadastro e dá as boas-vindas. Sem servidor, a volta do
  // Mercado Pago não é verificada aqui; a cobrança e o cancelamento valem pelo que está no Mercado Pago.
  function aoIniciar() {
    const c = lerConta(); if (!c) return;
    // Confere a assinatura no Mercado Pago (lista publicada pela integração). A dona do site não é conferida.
    if (!window.MASTIGO_ACESSO?.valido?.() && !new URLSearchParams(location.search).get('assinatura')) {
      verificarAssinatura(c).then(d => { if (!d.acesso && !window.MASTIGO_ACESSO?.valido?.()) location.replace('./acesso.html?volta=sistema.html'); }).catch(() => {});
    }
    const p = ctx.state.perfil;
    if (!c.perfilAplicado) {
      if (!p.nome || p.nome === ctx.state.professional) p.nome = c.nome;
      if (!p.email) p.email = c.email;
      if (!p.telefone && c.whatsapp) p.telefone = formatarTelefone(c.whatsapp);
      if (!p.crn && c.crn) p.crn = c.crn;
      c.perfilAplicado = true; salvarConta(c); ctx.save();
    }
    const q = new URLSearchParams(location.search), volta = q.get('assinatura');
    if (!volta) return;
    if (volta === 'ok' && ['aguardando-cartao', 'bloqueada'].includes(c.status)) { c.status = 'teste'; c.cartaoEm = new Date().toISOString(); salvarConta(c); }
    q.delete('assinatura');
    history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash);
    ctx.render();
    if (situacao(c) !== 'teste') return;
    const nome = ctx.esc(c.nome.split(' ')[0]);
    ctx.modal(`Boas-vindas, ${nome}!`, `<p>Seu teste grátis vai até <b>${dataBR(ultimoDiaTeste(c))}</b>. ${SITE.checkoutUrl ? `A primeira cobrança de ${moedaBR(SITE.preco)} será em ${dataBR(c.fimTeste)}, e você pode cancelar antes no Mercado Pago.` : 'Nada será cobrado sem você cadastrar o cartão.'}</p>
<p>Comece cadastrando a primeira criança em <b>Pacientes</b>. Depois vêm a anamnese, a trilha alimentar, o plano, a prescrição e a Área da Família para os pais.</p>
<p>Seus dados profissionais (nome, e-mail, WhatsApp e CRN) já foram preenchidos em <b>Minha clínica</b>.</p>
<div class="form-footer"><span>${nuvem.sessaoLocal() ? 'Tudo salvo na nuvem, automaticamente' : 'Dados salvos neste navegador'}</span><button class="button primary" data-action="close">Começar a explorar</button></div>`);
  }

  // Cartões extras em "Minha clínica": dados profissionais (recibos, prescrições, prontuário)
  function cartoesConfiguracao() {
    const p = ctx.state.perfil, e = ctx.esc;
    const w = ctx.state.whatsapp;
    return `<form id="perfil-form" class="card"><h2>Clínica e dados profissionais</h2><p>Aparecem no menu, nos recibos, nas prescrições, no prontuário (Res. CFN 594/2017 e 304/2003) e nos avisos às famílias.</p>
<div class="field-grid"><div class="field"><label for="pf-clinica">Nome da clínica / consultório</label><input id="pf-clinica" name="clinica" maxlength="60" value="${e(p.clinica)}" required></div><div class="field"><label for="pf-nome">Nome completo da nutricionista</label><input id="pf-nome" name="nome" maxlength="90" value="${e(p.nome)}" required></div>
<div class="field"><label for="pf-crn">Nº do CRN</label><input id="pf-crn" name="crn" maxlength="20" value="${e(p.crn)}" placeholder="Ex.: 12041"></div>
<div class="field"><label for="pf-reg">Região do CRN</label><input id="pf-reg" name="regiaoCrn" maxlength="3" value="${e(p.regiaoCrn)}" placeholder="Ex.: 10"></div>
<div class="field"><label for="pf-doc">CPF ou CNPJ</label><input id="pf-doc" name="documento" maxlength="20" value="${e(p.documento)}"></div>
<div class="field"><label for="pf-tel">Telefone / WhatsApp</label><input id="pf-tel" name="telefone" maxlength="30" value="${e(p.telefone)}"></div>
<div class="field"><label for="pf-mail">E-mail</label><input id="pf-mail" name="email" type="email" maxlength="80" value="${e(p.email)}"></div>
<div class="field"><label for="pf-insta">Instagram</label><input id="pf-insta" name="instagram" maxlength="40" value="${e(p.instagram)}" placeholder="@seuperfil"></div>
<div class="field"><label for="pf-cid">Cidade/UF</label><input id="pf-cid" name="cidade" maxlength="60" value="${e(p.cidade)}" placeholder="Ex.: Tubarão/SC"></div></div>
<div class="field"><label for="pf-end">Endereço do consultório</label><input id="pf-end" name="endereco" maxlength="140" value="${e(p.endereco)}"></div>
<div class="field-grid"><div class="field"><label for="pf-logo">Logotipo (PNG ou JPG)</label><input id="pf-logo" type="file" accept="image/png,image/jpeg,image/webp"></div><div class="field">${p.logo ? `<img class="logo-preview" src="${p.logo}" alt="Logotipo atual"><button type="button" class="text-button" data-action="perfil-remover-logo">Remover logotipo</button>` : '<small>Sem logotipo cadastrado.</small>'}</div></div>
<div class="form-footer"><span>Salvo neste navegador</span><button class="button primary" type="submit">Salvar dados profissionais</button></div></form>
<form id="wa-config-form" class="card"><h2>📲 Aviso aos pais por WhatsApp</h2><p>Quando você envia algo para a Área da Família (prescrição, metas, recado, retorno do diário, consulta), o sistema oferece avisar o responsável pelo WhatsApp.</p>
<div class="wa-modos"><label class="wa-modo on"><input type="radio" name="modo" value="manual" checked><span><b>Manual — já funciona</b>O WhatsApp abre com a mensagem pronta e você só toca em enviar. Usa o seu próprio WhatsApp.</span></label>
<label class="wa-modo off"><input type="radio" name="modo" value="automatico" disabled><span><b>Automático — requer o servidor</b>O sistema envia sozinho pela API oficial do WhatsApp (WhatsApp Business da Meta, com modelo de mensagem aprovado). O código já está pronto em <code>server/whatsapp.mjs</code>; falta ativar o servidor e a conta.</span></label></div>
<label class="check"><input type="checkbox" name="perguntar" ${w.perguntar !== false ? 'checked' : ''}> Perguntar se quero avisar sempre que eu enviar algo para a família</label>
<div class="field"><label for="wa-linkp">Link da Área da Família enviado aos pais</label><input id="wa-linkp" name="linkPortal" maxlength="200" value="${e(p.linkPortal || '')}" placeholder="Deixe em branco para usar o endereço deste sistema"></div>
<p class="helper">Só envie para quem autorizou (a autorização fica registrada no acesso de cada família). A mensagem não leva dados de saúde nem o PIN.</p>
<div class="form-footer"><span>Salvo neste navegador</span><button class="button primary" type="submit">Salvar</button></div></form>`;
  }

  function aplicarPerfil(values) {
    const p = ctx.state.perfil;
    for (const k of ['clinica', 'nome', 'crn', 'regiaoCrn', 'documento', 'telefone', 'email', 'instagram', 'cidade', 'endereco']) p[k] = (values[k] || '').trim();
    if (p.clinica) ctx.state.clinic = p.clinica;
    if (p.nome) ctx.state.professional = p.nome;
  }
  // Salvamento automático dos formulários longos (anamnese, necessidades do plano, perfil): grava 0,6 s depois
  // da última digitação, sem redesenhar a tela. Antes, quem saía da página sem clicar em "Salvar" perdia tudo.
  let timerAuto = null, formAuto = null;
  function autosalvarAgora() {
    clearTimeout(timerAuto); timerAuto = null;
    const form = formAuto; formAuto = null;
    if (!form || !document.body.contains(form)) return;
    let ok = false;
    if (form.id === 'perfil-form') { aplicarPerfil(Object.fromEntries(new FormData(form))); ctx.save(); ok = true; }
    else ok = modulos.some(m => m.autosalvar?.(form));
    if (ok) { const el = form.querySelector('.autosalvo') || form.insertAdjacentHTML('beforeend', '<p class="autosalvo" role="status"></p>') || form.querySelector('.autosalvo'); el.textContent = 'Salvo automaticamente às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  }
  function agendarAutosalvar(e) {
    const form = e.closest?.('form');
    if (!form || !['an-form', 'pl-nec', 'perfil-form'].includes(form.id) || e.type === 'file') return;
    if (formAuto && formAuto !== form) autosalvarAgora();
    formAuto = form; clearTimeout(timerAuto); timerAuto = setTimeout(autosalvarAgora, 600);
  }
  // Ao trocar de página ou fechar a aba, grava o que estiver pendente
  addEventListener('hashchange', autosalvarAgora, true);
  addEventListener('pagehide', autosalvarAgora);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') autosalvarAgora(); });
  document.addEventListener('click', e => { if (formAuto && !formAuto.contains(e.target) && e.target.closest?.('a, button, [data-page]')) autosalvarAgora(); }, true);

  return {
    paginas: paginasConsultorio,
    renderizadores,
    garantirEstado,
    tela: pagina => portal.tela(pagina),
    cartoesConfiguracao,
    seloAssinatura,
    cartaoAssinatura,
    cartaoCopia: () => copia.cartao(),
    // Depois das boas-vindas e da conferência da assinatura, a cópia de segurança do dia
    aoIniciar: () => { aoIniciar(); copia.aoIniciar(); },
    evolucaoCard: pid => anamnese.evolucaoCard(pid),
    diarioFamilias: pid => portal.diarioFeed(pid),
    pendentesAviso: () => portal.pendentesAviso(),
    biblioteca,
    onWhatsApp: a => portal.onWhatsApp(a),
    // Consulta marcada na Agenda aparece no portal da família
    aoAgendar(a) {
      if (!ctx.state.acessos?.[a.patient]?.ativo) return;
      const d = new Date(a.date + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
      portal.publicar(a.patient, { tipo: 'consulta', titulo: 'Consulta agendada', texto: `${a.type} · ${d} às ${a.time}` });
    },
    onClick(el) {
      if (el.dataset.action === 'nuvem-sair') {
        ctx.modal('Sair da conta neste aparelho?', `<p>Seus dados continuam salvos na nuvem. Este aparelho deixa de salvar lá até você entrar de novo.</p><div class="form-footer"><span></span><button class="button primary" data-action="nuvem-sair-ok">Sair</button></div>`);
        return true;
      }
      if (el.dataset.action === 'nuvem-sair-ok') { nuvem.salvarJa().finally(() => { nuvem.sair(); location.replace('./acesso.html?volta=sistema.html'); }); return true; }
      if (el.dataset.action === 'sair-master') {
        window.MASTIGO_ACESSO?.sair?.();
        location.replace('./acesso.html?volta=sistema.html');
        return true;
      }
      if (el.dataset.action === 'perfil-remover-logo') { ctx.state.perfil.logo = ''; ctx.save(); ctx.render(); return true; }
      return modulos.some(m => m.onClick?.(el));
    },
    onInput(e) { agendarAutosalvar(e); return modulos.some(m => m.onInput?.(e)); },
    onChange(e) {
      if (e.id === 'pf-logo' && e.files?.[0]) {
        lerImagem(e.files[0], 600).then(img => { ctx.state.perfil.logo = img; ctx.save(); ctx.render(); ctx.toast('Logotipo salvo.'); }).catch(err => ctx.toast(err.message));
        return true;
      }
      agendarAutosalvar(e);
      return modulos.some(m => m.onChange?.(e));
    },
    onSubmit(form, values) {
      if (form.id === 'nuvem-form') {
        const erro = form.querySelector('#nv-erro'), btn = form.querySelector('button[type=submit]');
        btn.disabled = true; btn.textContent = 'Ativando…'; erro.textContent = '';
        (async () => {
          try {
            try { const r = await nuvem.cadastrar(values.email, values.senha, ctx.state.perfil?.nome || ''); if (r.confirmar) throw new Error('Enviamos um link para o seu e-mail: confirme e depois entre com o e-mail e a senha.'); }
            catch (e) { if (/Já existe uma conta/.test(e.message)) await nuvem.entrar(values.email, values.senha); else throw e; }
            const remoto = await nuvem.baixar();
            if (remoto?.dados && (remoto.dados.patients?.length || 0) > (ctx.state.patients?.length || 0)) { nuvem.aplicarNoAparelho(remoto.dados); location.reload(); return; }
            ctx.save(); await nuvem.salvarJa(); ctx.render(); ctx.toast('Nuvem ativada. Seus dados estão salvos.');
          } catch (e) { btn.disabled = false; btn.textContent = 'Ativar a nuvem'; erro.textContent = e.message; }
        })();
        return true;
      }
      if (form.id === 'perfil-form') { aplicarPerfil(values); ctx.save(); ctx.render(); ctx.toast('Dados salvos.'); return true; }
      if (form.id === 'wa-config-form') {
        ctx.state.whatsapp = { modo: 'manual', perguntar: !!values.perguntar };
        ctx.state.perfil.linkPortal = (values.linkPortal || '').trim();
        ctx.save(); ctx.render(); ctx.toast('Preferências do WhatsApp salvas.'); return true;
      }
      return modulos.some(m => m.onSubmit?.(form, values));
    }
  };
}
