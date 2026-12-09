/* =========================================================
   CONFIGURAÇÕES: troque aqui
   ========================================================= */
// Seu WhatsApp com DDI + DDD, só números. Ex.: 5511999998888
const WHATSAPP_NUMERO = "5511958328242";
// Link do seu perfil no Instagram
const INSTAGRAM_URL = "https://www.instagram.com/williamalves.consorcio/";

// Regras do simulador
// carta: faixa do controle quando simula pelo valor da carta
// parcela: faixa do controle quando simula pela parcela
// fin: financiamento usado na comparação (taxa ao mês em %, prazo em meses
//   e entrada exigida, em fração do valor: 0.30 = 30%)
//   Taxas = mediana dos bancos no Banco Central (veículos: 17 a 24/nov/2026;
//   imóvel: taxas de mercado pós-fixadas na TR, out/2026). Atualize quando quiser.
const PLANOS = {
  veiculo: {
    nome: "Veículos", acrescimo: 0.16, prazo: 90,
    carta:   { min: 20000,  max: 300000,  passo: 5000,  inicial: 100000 },
    parcela: { min: 300,    max: 4000,    passo: 50,    inicial: 1300 },
    fin: { taxaMes: 1.81, prazo: 60, entrada: 0.30, rotulo: "veículos" },
  },
  imovel: {
    nome: "Imóvel", acrescimo: 0.24, prazo: 220,
    carta:   { min: 100000, max: 2000000, passo: 10000, inicial: 300000 },
    parcela: { min: 500,    max: 12000,   passo: 100,   inicial: 1700 },
    fin: { taxaMes: 0.96, prazo: 220, entrada: 0.30, rotulo: "imóvel" },
  },
  // Construir e Investimento seguem a mesma regra do imóvel
  construir: {
    nome: "Construir", acrescimo: 0.24, prazo: 220,
    carta:   { min: 100000, max: 2000000, passo: 10000, inicial: 300000 },
    parcela: { min: 500,    max: 12000,   passo: 100,   inicial: 1700 },
    fin: { taxaMes: 0.96, prazo: 220, entrada: 0.30, rotulo: "construção" },
  },
  investimento: {
    nome: "Investimento", acrescimo: 0.24, prazo: 220,
    carta:   { min: 100000, max: 2000000, passo: 10000, inicial: 300000 },
    parcela: { min: 500,    max: 12000,   passo: 100,   inicial: 1700 },
    fin: { taxaMes: 0.96, prazo: 220, entrada: 0.30, rotulo: "investimento" },
  },
};
/* ========================================================= */

const fmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const fmt0 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const fmtInt = new Intl.NumberFormat("pt-BR");
const brl = (v) => fmt.format(v);
const brl0 = (v) => fmt0.format(v);
const $ = (s) => document.querySelector(s);

const valorInput = $("#valor");
const faixa = $("#faixa");
const destaqueEl = $("#parcela");
const ctaEl = $("#cta-whatsapp");
const waFloat = $("#wa-float");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let tipo = "veiculo";
let modo = "parcela"; // "parcela" ou "carta"
let valor = PLANOS.veiculo.parcela.inicial;
let destaqueMostrado = 0;
let animId = 0;
let renderPendente = false;
let animarProximo = false;

// Parcela do financiamento (tabela Price)
function price(pv, taxaMes, n) {
  const i = taxaMes / 100;
  return (pv * i) / (1 - Math.pow(1 + i, -n));
}

function calcular() {
  const p = PLANOS[tipo];
  let carta, parcela;
  if (modo === "carta") {
    carta = valor;
    parcela = (carta * (1 + p.acrescimo)) / p.prazo;
  } else {
    parcela = valor;
    carta = (parcela * p.prazo) / (1 + p.acrescimo);
  }
  const totalCons = parcela * p.prazo;
  const entrada = carta * p.fin.entrada;
  const financiado = carta - entrada;
  const parcelaFin = financiado > 0 ? price(financiado, p.fin.taxaMes, p.fin.prazo) : 0;
  const totalFin = entrada + parcelaFin * p.fin.prazo;
  return { p, carta, parcela, totalCons, entrada, parcelaFin, totalFin, economia: Math.max(0, totalFin - totalCons) };
}

// Contagem só quando troca tipo ou modo; ao arrastar, o número muda direto (sem travar)
function mostrarDestaque(destino, animar, formatar) {
  cancelAnimationFrame(animId);
  if (!animar || reduceMotion) {
    destaqueMostrado = destino;
    destaqueEl.textContent = formatar(destino);
    return;
  }
  const inicio = destaqueMostrado;
  const t0 = performance.now();
  const passo = (t) => {
    const k = Math.min(1, (t - t0) / 500);
    destaqueMostrado = inicio + (destino - inicio) * (1 - Math.pow(1 - k, 3));
    destaqueEl.textContent = formatar(destaqueMostrado);
    if (k < 1) animId = requestAnimationFrame(passo);
  };
  animId = requestAnimationFrame(passo);
}

function render() {
  renderPendente = false;
  const r = calcular();
  const { p } = r;
  const f = PLANOS[tipo][modo];

  if (modo === "carta") {
    mostrarDestaque(r.parcela, animarProximo, brl);
    $("#readout-label").textContent = "Parcela estimada";
    $("#prazo-txt").textContent = `por mês, em ${p.prazo} meses`;
  } else {
    mostrarDestaque(r.carta, animarProximo, brl0);
    $("#readout-label").textContent = "Carta que você alcança";
    $("#prazo-txt").textContent = `pagando ${brl(r.parcela)} por mês, em ${p.prazo} meses`;
  }
  animarProximo = false;

  const pct = ((Math.min(Math.max(valor, f.min), f.max) - f.min) / (f.max - f.min)) * 100;
  faixa.style.setProperty("--pct", pct.toFixed(1) + "%");

  // Comparação com financiamento
  $("#economia-mini").textContent = brl0(r.economia);
  $("#cmp-carta").textContent = brl0(r.carta);
  $("#cmp-tipo").textContent = p.fin.rotulo;
  $("#cmp-cons-total").textContent = brl0(r.totalCons);
  $("#cmp-fin-total").textContent = brl0(r.totalFin);
  $("#cmp-cons-parc").textContent = `${brl(r.parcela)} por mês em ${p.prazo} meses, sem juros`;
  $("#cmp-fin-parc").textContent = `${brl(r.parcelaFin)} por mês em ${p.fin.prazo} meses, com juros de ${p.fin.taxaMes.toFixed(2).replace(".", ",")}% ao mês`;
  $("#cmp-economia").textContent = brl0(r.economia);
  $("#cmp-entrada").textContent = brl0(r.entrada);
  const maior = Math.max(r.totalCons, r.totalFin) || 1;
  $("#bar-cons").style.width = ((r.totalCons / maior) * 100).toFixed(1) + "%";
  $("#bar-ent").style.width = ((r.entrada / maior) * 100).toFixed(1) + "%";
  $("#bar-fin").style.width = (((r.totalFin - r.entrada) / maior) * 100).toFixed(1) + "%";
}

// No máximo uma atualização por quadro
function agendarRender() {
  if (renderPendente) return;
  renderPendente = true;
  requestAnimationFrame(render);
}

function setValor(v, origem) {
  valor = Math.max(0, Math.round(v));
  if (origem !== "input") valorInput.value = fmtInt.format(valor);
  if (origem !== "faixa") faixa.value = valor;
  agendarRender();
}

function aplicarFaixa() {
  const f = PLANOS[tipo][modo];
  faixa.min = f.min; faixa.max = f.max; faixa.step = f.passo;
  $("#valor-label").textContent = modo === "carta" ? "Valor da carta" : "Quanto você quer pagar por mês";
  animarProximo = true;
  setValor(f.inicial);
}

valorInput.addEventListener("input", () => {
  const digitos = valorInput.value.replace(/\D/g, "").slice(0, 10);
  const n = Number(digitos || 0);
  valorInput.value = digitos ? fmtInt.format(n) : "";
  setValor(n, "input");
});
valorInput.addEventListener("focus", () => valorInput.select());
faixa.addEventListener("input", () => setValor(Number(faixa.value), "faixa"));
$("#simulador").addEventListener("submit", (e) => { e.preventDefault(); valorInput.blur(); });

const cenas = document.querySelectorAll(".scene-art");
function trocarCena() { cenas.forEach((c) => c.classList.toggle("on", c.dataset.scene === tipo)); }
document.querySelectorAll('input[name="tipo"]').forEach((r) =>
  r.addEventListener("change", () => { tipo = r.value; trocarCena(); aplicarFaixa(); })
);
document.querySelectorAll('input[name="modo"]').forEach((r) =>
  r.addEventListener("change", () => { modo = r.value; aplicarFaixa(); })
);

// Mensagem do WhatsApp com a simulação
function linkWhatsApp() {
  const r = calcular();
  const msg =
    `Olá, William! Fiz uma simulação no seu site:\n` +
    `• Consórcio: ${r.p.nome}\n` +
    `• Carta: ${brl0(r.carta)}\n` +
    `• Parcela estimada: ${brl(r.parcela)} em ${r.p.prazo} meses\n\n` +
    `Quero montar minha estratégia com você.`;
  return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(msg)}`;
}
for (const a of [ctaEl, waFloat]) {
  const atualizar = () => { a.href = linkWhatsApp(); };
  a.addEventListener("pointerdown", atualizar);
  a.addEventListener("focus", atualizar);
  a.addEventListener("click", atualizar);
}

document.querySelectorAll(".js-instagram").forEach((a) => (a.href = INSTAGRAM_URL));
$("#ano").textContent = new Date().getFullYear();

aplicarFaixa();
ctaEl.href = waFloat.href = linkWhatsApp();

// Botão flutuante aparece quando o botão principal já ficou para trás
// (usa a posição de layout, que não muda com o efeito 3D)
function topoAbsoluto(el) { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }
let limiteFloat = 0;
const medirFloat = () => { limiteFloat = topoAbsoluto(ctaEl) + ctaEl.offsetHeight; };
const checarFloat = () => waFloat.classList.toggle("on", window.scrollY > limiteFloat);
medirFloat();
window.addEventListener("scroll", checarFloat, { passive: true });
window.addEventListener("resize", () => { medirFloat(); checarFloat(); });
window.addEventListener("load", () => { medirFloat(); checarFloat(); });

/* =========================================================
   Rolagem 3D cinematográfica: cada bloco entra por baixo
   inclinado e sai pelo topo "voando" para fora da tela.
   Só usa transform e opacity (leve no celular).
   ========================================================= */
if (!reduceMotion) {
  const blocos = [...document.querySelectorAll("[data-3d]")];
  const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  let pendente = false;
  let posicoes = [];

  // posição de layout (não muda com a transformação)
  function medir() {
    posicoes = blocos.map((el) => {
      let y = 0, n = el;
      while (n) { y += n.offsetTop; n = n.offsetParent; }
      return { el, y, h: el.offsetHeight };
    });
  }

  function cena() {
    pendente = false;
    const vh = window.innerHeight;
    const sy = window.scrollY;
    for (const { el, y, h } of posicoes) {
      const topo = y - sy;
      const base = topo + h;
      if (base < -vh || topo > vh * 2) continue;
      const entrada = clamp((topo - vh * 0.72) / (vh * 0.36));
      const saida = clamp((vh * 0.28 - base) / (vh * 0.36));
      if (entrada > 0) {
        const e = entrada * entrada;
        el.style.transform = `perspective(1100px) translate3d(0, ${(e * 90).toFixed(1)}px, ${(-e * 260).toFixed(1)}px) rotateX(${(e * 32).toFixed(2)}deg)`;
        el.style.opacity = (1 - e).toFixed(3);
      } else if (saida > 0) {
        const s = saida * saida;
        el.style.transform = `perspective(1100px) translate3d(0, ${(-s * 40).toFixed(1)}px, ${(s * 220).toFixed(1)}px) rotateX(${(-s * 24).toFixed(2)}deg)`;
        el.style.opacity = (1 - s).toFixed(3);
      } else if (el.style.transform) {
        el.style.transform = "";
        el.style.opacity = "";
      }
    }
  }
  const agendar = () => { if (!pendente) { pendente = true; requestAnimationFrame(cena); } };
  window.addEventListener("scroll", agendar, { passive: true });
  const remedir = () => { medir(); agendar(); };
  window.addEventListener("resize", remedir);
  window.addEventListener("load", remedir);
  document.fonts && document.fonts.ready.then(remedir);
  medir();
  cena();
}
