// Página de entrada: animação da escada do comer, cadastro do teste e envio ao Mercado Pago.
import { SITE } from './config-site.js?v=7d928d6';
import { iconeAlimento } from './alimentos-icones.js?v=7d928d6';
import { normalizarTelefone, formatarTelefone } from './whatsapp.js?v=7d928d6';
import { novaConta, salvarConta, lerConta, moedaBR, linkAssinatura, usouTeste, jaUsouTeste } from './assinatura.js?v=7d928d6';
import { cadastrar, entrar as entrarNuvem, enviar, registrarCadastro } from './nuvem.js?v=7d928d6';

const $ = s => document.querySelector(s);
const DIA = 86400000;
const dataLonga = d => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });

// ===== Preço e datas das condições (sempre a partir de hoje) =====
const hoje = new Date();
const fim = new Date(hoje.getTime() + (SITE.diasTeste - 1) * DIA);
const cobranca = new Date(hoje.getTime() + SITE.diasTeste * DIA);
$('#preco-valor').textContent = moedaBR(SITE.preco).replace('R$', '').trim();
$('#cond-hoje').textContent = dataLonga(hoje);
$('#cond-fim').textContent = dataLonga(fim);
$('#cond-cobranca').textContent = dataLonga(cobranca);
$('#c-enviar').textContent = SITE.checkoutUrl ? 'Continuar para cadastrar o cartão' : 'Começar meu teste grátis';
$('#miuda-form').textContent = SITE.checkoutUrl
  ? 'No próximo passo você cadastra o cartão no Mercado Pago. Nada é cobrado hoje.'
  : 'Fase de lançamento: o cadastro do cartão ainda não está ativo, então o teste começa direto.';

// ===== Promoção Black: faixa com contagem regressiva e preços (volta sozinho ao normal no fim do prazo) =====
if (SITE.promo) {
  const P = SITE.promo, fimPromo = Date.parse(P.ate), preco = moedaBR(P.preco), normal = moedaBR(SITE.precoNormal);
  document.body.classList.add('com-black');
  const faixa = document.createElement('a');
  faixa.className = 'faixa-black'; faixa.href = '#comecar';
  faixa.innerHTML = `<b>BLACK MASTIGÔ</b><span><s>${normal}</s> <strong>${preco}/mês</strong> por ${P.meses} meses + 7 dias grátis</span><span class="relogio-black">termina em <b id="black-tempo">--:--:--</b></span><em>Garantir</em>`;
  document.body.prepend(faixa);
  const pad = n => String(n).padStart(2, '0');
  const tic = () => {
    const r = fimPromo - Date.now();
    if (r <= 0) { location.reload(); return; }
    const h = Math.floor(r / 3600e3), m = Math.floor(r % 3600e3 / 60e3), sg = Math.floor(r % 60e3 / 1e3);
    $('#black-tempo').textContent = `${pad(h)}:${pad(m)}:${pad(sg)}`;
  };
  tic(); setInterval(tic, 1000);
  const ate = new Date(fimPromo).toLocaleString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
  const heroiBotao = document.querySelector('.heroi-acoes .botao-roxo'); if (heroiBotao) heroiBotao.textContent = `Garantir ${preco}/mês + 7 dias grátis`;
  $('#miuda-heroi').innerHTML = `<b>Black Mastigô até ${ate}:</b> 7 dias grátis e depois <s>${normal}</s> <b>${preco} por mês nas ${P.meses} primeiras mensalidades</b>. Cartão no Mercado Pago, nada é cobrado nos 7 dias. Cancele quando quiser.`;
  const li = document.querySelector('.linha-tempo .cobranca p'); if (li) li.innerHTML = `${preco} no cartão (preço Black). Depois, todo mês no mesmo dia, até você cancelar; da 13ª mensalidade em diante, ${normal}.`;
  const blocoPreco = document.querySelector('.preco');
  if (blocoPreco) {
    blocoPreco.classList.add('preco-black');
    blocoPreco.querySelector('.sobrelinha').textContent = `Black Mastigô · até ${new Date(fimPromo).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })}`;
    blocoPreco.querySelector('.valor').insertAdjacentHTML('beforebegin', `<p class="de-black">de <s>${normal}</s> por</p>`);
    blocoPreco.querySelector('.depois').innerHTML = `por <b>${P.meses} meses</b>, depois de <b>7 dias grátis</b>`;
  }
  const condUl = document.querySelector('#condicoes ul');
  if (condUl) {
    condUl.children[1].innerHTML = `Se você não cancelar até <b id="cond-fim">${dataLonga(fim)}</b>, a primeira mensalidade de <b>${preco}</b> (preço Black) é cobrada no cartão em <b id="cond-cobranca">${dataLonga(cobranca)}</b>.`;
    condUl.children[1].insertAdjacentHTML('afterend', `<li>Preço Black: ${preco} por mês nas ${P.meses} primeiras mensalidades. A partir da ${P.meses + 1}ª, ${normal} por mês; avisaremos por e-mail com 30 dias de antecedência e você pode cancelar sem custo.</li>`);
  }
  const faq = [...document.querySelectorAll('details')].find(d => /primeira cobrança/i.test(d.textContent));
  if (faq) faq.querySelector('p').textContent = `No 8º dia depois do cadastro. Quem assina na Black Mastigô paga ${preco} por mês nas ${P.meses} primeiras mensalidades e ${normal} a partir da ${P.meses + 1}ª. As cobranças acontecem todo mês, no mesmo dia.`;
}

// Dados do fornecedor no rodapé (Decreto 7.962/2013), quando preenchidos em config-site.js
const e = SITE.empresa || {};
$('#empresa').textContent = [e.nome, e.documento, e.endereco, e.email, e.whatsapp && formatarTelefone(normalizarTelefone(e.whatsapp))].filter(Boolean).join(' · ');

// "Entrar" do topo é só para quem fez o cadastro e cadastrou o cartão no Mercado Pago.
// Quem já fez, vê o atalho para o sistema; quem parou antes do cartão, o atalho para terminar.
const conta = lerConta(), pendente = conta?.status === 'aguardando-cartao' && SITE.checkoutUrl;
if (conta) {
  const a = document.querySelector('.topo-links .botao');
  if (pendente) { a.textContent = 'Cadastrar o cartão'; a.href = linkAssinatura(conta); }
  else { a.textContent = 'Abrir o sistema'; a.href = './sistema.html'; }
}
// Veio do "Entrar" sem ter assinado: explica o caminho em cima do formulário
if (new URLSearchParams(location.search).has('entrar')) {
  const av = $('#aviso-entrar');
  av.innerHTML = pendente
    ? `<b>Falta só o cartão.</b> Seu cadastro está feito; para entrar, conclua a assinatura no Mercado Pago (${usouTeste(conta) ? `como você já usou o teste grátis, a cobrança de ${moedaBR(SITE.preco)} é feita na hora` : `os ${SITE.diasTeste} primeiros dias são grátis`}). <a href="${linkAssinatura(conta)}">Cadastrar o cartão</a>`
    : `<b>Para entrar no Mastigô, faça seu cadastro.</b> Preencha os dados abaixo e cadastre o cartão no Mercado Pago: os ${SITE.diasTeste} primeiros dias são grátis.`;
  av.hidden = false;
  history.replaceState(null, '', location.pathname + location.hash);
}

// ===== Assinatura visual: o brócolis sobe a escada do comer =====
const etapas = ['tolerou no prato', 'brincou com o garfo', 'cheirou e fez careta', 'pegou com a mão', 'encostou na boca', 'mastigou!'];
const degraus = [...document.querySelectorAll('#escada li')];
const alimento = $('#alimento'), legenda = $('#escada-legenda'), carimbo = $('#carimbo');
alimento.innerHTML = iconeAlimento('brocolis');
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
function posicionar(i) {
  const cartao = $('.escada-cartao').getBoundingClientRect(), d = degraus[i].getBoundingClientRect();
  const x = d.left - cartao.left + d.width / 2 - 31, y = d.top - cartao.top - 58;
  alimento.style.transform = `translate(${x}px, ${y}px)`;
  degraus.forEach((li, k) => { li.classList.toggle('feito', k < i); li.classList.toggle('agora', k === i); });
  legenda.textContent = `${i === 5 ? 'Hoje' : 'Dia ' + (i * 4 + 1)}: ${etapas[i]}`;
  carimbo.classList.toggle('mostra', i === 5);
}
let passo = semMovimento ? 5 : 0;
posicionar(passo);
addEventListener('resize', () => posicionar(passo));
if (!semMovimento) {
  const ciclo = () => { passo = passo === 5 ? 0 : passo + 1; posicionar(passo); setTimeout(ciclo, passo === 5 ? 3000 : 1300); };
  setTimeout(ciclo, 1300);
}

// ===== Cadastro do teste =====
const form = $('#cadastro'), erro = $('#erro');
function marcar(campo, invalido) { campo.setAttribute('aria-invalid', invalido ? 'true' : 'false'); }
form.addEventListener('submit', async ev => {
  ev.preventDefault();
  const v = Object.fromEntries(new FormData(form));
  const nome = String(v.nome || '').trim(), email = String(v.email || '').trim().toLowerCase(), tel = normalizarTelefone(v.whatsapp);
  marcar(form.nome, nome.split(/\s+/).length < 2);
  marcar(form.email, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email));
  marcar(form.whatsapp, !tel);
  if (nome.split(/\s+/).length < 2) return falha('Informe nome e sobrenome.', form.nome);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return falha('Confira o e-mail.', form.email);
  if (!tel) return falha('Informe o WhatsApp com DDD, por exemplo (48) 99999-0000.', form.whatsapp);
  const senha = String(v.senha || '');
  marcar(form.senha, senha.length < 8);
  if (senha.length < 8) return falha('Crie uma senha com pelo menos 8 caracteres.', form.senha);
  if (!v.aceite) return falha('Para começar, marque que concorda com as condições da assinatura.', form.aceite);
  erro.textContent = '';
  // Conta na nuvem (e-mail + senha): os dados ficam salvos e abrem em qualquer aparelho
  $('#c-enviar').disabled = true; $('#c-enviar').textContent = 'Criando sua conta…';
  let nuvem = 'ok';
  try {
    const r = await cadastrar(email, senha, nome);
    if (r.confirmar) nuvem = 'confirmar';
  } catch (e) {
    if (/Já existe uma conta/.test(e.message)) {
      try { await entrarNuvem(email, senha); } catch {
        $('#c-enviar').disabled = false; $('#c-enviar').textContent = SITE.checkoutUrl ? 'Continuar para cadastrar o cartão' : 'Começar meu teste grátis';
        return falha('Já existe uma conta com este e-mail. Se for sua, use a mesma senha ou entre em "Entrar".', form.senha);
      }
    } else if (/senha/i.test(e.message)) {
      $('#c-enviar').disabled = false; $('#c-enviar').textContent = SITE.checkoutUrl ? 'Continuar para cadastrar o cartão' : 'Começar meu teste grátis';
      return falha(e.message, form.senha);
    } else nuvem = 'depois'; // sem internet ou servidor fora: segue o cadastro e ativa a nuvem depois em Minha clínica
  }
  const conta = salvarConta(novaConta({ nome, email, whatsapp: tel, crn: String(v.crn || '').trim(), ...(SITE.promo ? { promo: 'black', precoPromo: SITE.promo.preco, mesesPromo: SITE.promo.meses } : {}), aceiteEm: new Date().toISOString(), termosVersao: '2026-12-06', aceiteTexto: [...document.querySelectorAll('#condicoes li')].map(li => li.textContent.trim()) }));
  conta.nuvem = nuvem; salvarConta(conta);
  if (nuvem === 'ok') { try { await registrarCadastro({ nome, email, whatsapp: tel, crn: conta.crn, origem: new URLSearchParams(location.search).get('utm_source') || document.referrer.replace(/^https?:\/\/([^/]+).*$/, '$1') || 'direto' }); } catch { /* não impede o cadastro */ } }
  if (nuvem === 'ok') { try { const local = JSON.parse(localStorage.getItem('pipoca-demo-v1') || 'null'); if (local) await enviar({ ...local, __conta: conta }); } catch { /* sobe na primeira abertura do sistema */ } }
  if (SITE.checkoutUrl) {
    // Já começou um teste antes (mesmo e-mail ou mesmo nome completo): sem novo teste, cobrança na hora
    if (!conta.usouTeste && SITE.checkoutSemTesteUrl) {
      let lista = null;
      try { const r = await fetch('./assinantes.json', { cache: 'no-store' }); if (r.ok) lista = await r.json(); } catch { /* sem lista: segue com o teste */ }
      if (await jaUsouTeste(email, nome, lista)) {
        conta.usouTeste = true; conta.fimTeste = conta.inicioTeste; salvarConta(conta);
        $('#c-enviar').textContent = `Você já usou o teste grátis: ${moedaBR(SITE.preco)} serão cobrados na hora. Abrindo o Mercado Pago…`;
        await new Promise(r => setTimeout(r, 2500));
      }
    }
    if (!conta.usouTeste) $('#c-enviar').textContent = 'Abrindo o Mercado Pago…';
    location.href = linkAssinatura(conta);
  } else {
    location.href = './sistema.html?assinatura=teste';
  }
  return conta;
});
function falha(msg, campo) { erro.textContent = msg; campo.focus(); return false; }
