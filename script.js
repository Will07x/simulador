/* =========================================================
   CONFIGURAÇÕES: troque aqui
   ========================================================= */
// Seu WhatsApp com DDI + DDD, só números. Ex.: 5511999998888
const WHATSAPP_NUMERO = "5511958328242";
// Link do seu perfil no Instagram
const INSTAGRAM_URL = "https://www.instagram.com/williamalves.consorcio/";

// Regras do simulador
const PLANOS = {
  veiculo: { nome: "Veículos",               acrescimo: 0.16, prazo: 90,  min: 20000,  max: 300000,  passo: 5000,  inicial: 80000 },
  imovel:  { nome: "Imóvel ou investimento", acrescimo: 0.24, prazo: 220, min: 100000, max: 2000000, passo: 10000, inicial: 300000 },
};
/* ========================================================= */

const fmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const fmtInt = new Intl.NumberFormat("pt-BR");
const brl = (v) => fmt.format(v);
const $ = (s) => document.querySelector(s);

const valorInput = $("#valor");
const faixa = $("#faixa");
const parcelaEl = $("#parcela");
const prazoEl = $("#prazo-txt");
const cartaEl = $("#b-carta");
const taxaLabelEl = $("#b-taxa-label");
const taxaEl = $("#b-taxa");
const totalEl = $("#b-total");
const ctaEl = $("#cta-whatsapp");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let tipo = "veiculo";
let valor = PLANOS.veiculo.inicial;
let parcelaMostrada = 0;
let animId = 0;
let renderPendente = false;
let animarProximo = false;

function calcular() {
  const p = PLANOS[tipo];
  const total = valor * (1 + p.acrescimo);
  return { p, total, taxa: total - valor, parcela: total / p.prazo };
}

// Contagem só quando troca o tipo; ao arrastar, o valor muda direto (sem travar)
function mostrarParcela(destino, animar) {
  cancelAnimationFrame(animId);
  if (!animar || reduceMotion) {
    parcelaMostrada = destino;
    parcelaEl.textContent = brl(destino);
    return;
  }
  const inicio = parcelaMostrada;
  const t0 = performance.now();
  const passo = (t) => {
    const k = Math.min(1, (t - t0) / 500);
    parcelaMostrada = inicio + (destino - inicio) * (1 - Math.pow(1 - k, 3));
    parcelaEl.textContent = brl(parcelaMostrada);
    if (k < 1) animId = requestAnimationFrame(passo);
  };
  animId = requestAnimationFrame(passo);
}

function render() {
  renderPendente = false;
  const { p, total, taxa, parcela } = calcular();
  mostrarParcela(parcela, animarProximo);
  animarProximo = false;
  prazoEl.textContent = `por mês, em ${p.prazo} meses`;
  cartaEl.textContent = brl(valor);
  taxaLabelEl.textContent = `Acréscimo (${Math.round(p.acrescimo * 100)}%)`;
  taxaEl.textContent = brl(taxa);
  totalEl.textContent = brl(total);
  const pct = ((Math.min(Math.max(valor, p.min), p.max) - p.min) / (p.max - p.min)) * 100;
  faixa.style.setProperty("--pct", pct.toFixed(1) + "%");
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

valorInput.addEventListener("input", () => {
  const digitos = valorInput.value.replace(/\D/g, "").slice(0, 10);
  const n = Number(digitos || 0);
  valorInput.value = digitos ? fmtInt.format(n) : "";
  setValor(n, "input");
});
valorInput.addEventListener("focus", () => valorInput.select());
faixa.addEventListener("input", () => setValor(Number(faixa.value), "faixa"));
$("#simulador").addEventListener("submit", (e) => { e.preventDefault(); valorInput.blur(); });

document.querySelectorAll('input[name="tipo"]').forEach((r) =>
  r.addEventListener("change", () => {
    tipo = r.value;
    const p = PLANOS[tipo];
    faixa.min = p.min; faixa.max = p.max; faixa.step = p.passo;
    animarProximo = true;
    setValor(p.inicial);
  })
);

// Mensagem do WhatsApp com a simulação
function linkWhatsApp() {
  const { p, parcela } = calcular();
  const msg =
    `Olá, William! Fiz uma simulação no seu site:\n` +
    `• Consórcio: ${p.nome}\n` +
    `• Carta: ${brl(valor)}\n` +
    `• Parcela estimada: ${brl(parcela)} em ${p.prazo} meses\n\n` +
    `Quero montar minha estratégia com você.`;
  return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(msg)}`;
}
const atualizarLink = () => { ctaEl.href = linkWhatsApp(); };
ctaEl.addEventListener("pointerdown", atualizarLink);
ctaEl.addEventListener("focus", atualizarLink);
ctaEl.addEventListener("click", atualizarLink);

document.querySelectorAll(".js-instagram").forEach((a) => (a.href = INSTAGRAM_URL));
$("#ano").textContent = new Date().getFullYear();

setValor(valor);
atualizarLink();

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
