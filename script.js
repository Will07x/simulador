/* =========================================================
   CONFIGURAÇÕES: troque aqui
   ========================================================= */
// Seu WhatsApp com DDI + DDD, só números. Ex.: 5511999998888
const WHATSAPP_NUMERO = "5511958328242";
// Link do seu perfil no Instagram
const INSTAGRAM_URL = "https://www.instagram.com/williamalves.consorcio/";

// Regras do simulador
const PLANOS = {
  veiculo: { nome: "Veículo ou moto", acrescimo: 0.16, prazo: 90, min: 20000, max: 300000, passo: 5000, inicial: 80000 },
  imovel:  { nome: "Imóvel",          acrescimo: 0.24, prazo: 220, min: 100000, max: 2000000, passo: 10000, inicial: 300000 },
};
/* ========================================================= */

const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 });
const $ = (s) => document.querySelector(s);

const valorInput = $("#valor");
const faixa = $("#faixa");
const parcelaEl = $("#parcela");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let tipo = "veiculo";
let valor = PLANOS.veiculo.inicial;
let parcelaAtual = 0;
let anim;

function calcular() {
  const p = PLANOS[tipo];
  const total = valor * (1 + p.acrescimo);
  return { p, total, taxa: total - valor, parcela: total / p.prazo };
}

function animarNumero(destino) {
  cancelAnimationFrame(anim);
  const inicio = parcelaAtual;
  if (reduceMotion) { parcelaAtual = destino; parcelaEl.textContent = brl(destino); return; }
  const t0 = performance.now();
  const dur = 600;
  const passo = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    parcelaAtual = inicio + (destino - inicio) * e;
    parcelaEl.textContent = brl(parcelaAtual);
    if (k < 1) anim = requestAnimationFrame(passo);
  };
  anim = requestAnimationFrame(passo);
  parcelaEl.classList.remove("pulse");
  void parcelaEl.offsetWidth;
  parcelaEl.classList.add("pulse");
}

function render() {
  const { p, total, taxa, parcela } = calcular();
  animarNumero(parcela);
  $("#prazo-txt").textContent = `por mês, em ${p.prazo} meses`;
  $("#b-carta").textContent = brl(valor);
  $("#b-taxa-label").textContent = `Acréscimo (${Math.round(p.acrescimo * 100)}%)`;
  $("#b-taxa").textContent = brl(taxa);
  $("#b-total").textContent = brl(total);
  const pct = ((Math.min(Math.max(valor, p.min), p.max) - p.min) / (p.max - p.min)) * 100;
  faixa.style.setProperty("--pct", pct + "%");

  const msg =
    `Olá, William! Fiz uma simulação no seu site:\n` +
    `• Consórcio: ${p.nome}\n` +
    `• Carta: ${brl(valor)}\n` +
    `• Parcela estimada: ${brl(parcela)} em ${p.prazo} meses\n\n` +
    `Quero montar minha estratégia com você.`;
  $("#cta-whatsapp").href = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(msg)}`;
}

function setValor(v, origem) {
  valor = Math.max(0, Math.round(v));
  if (origem !== "input") valorInput.value = valor.toLocaleString("pt-BR");
  if (origem !== "faixa") faixa.value = valor;
  render();
}

valorInput.addEventListener("input", () => {
  const digitos = valorInput.value.replace(/\D/g, "").slice(0, 10);
  const n = Number(digitos || 0);
  valorInput.value = digitos ? n.toLocaleString("pt-BR") : "";
  setValor(n, "input");
});
faixa.addEventListener("input", () => setValor(Number(faixa.value), "faixa"));

document.querySelectorAll('input[name="tipo"]').forEach((r) =>
  r.addEventListener("change", () => {
    tipo = r.value;
    const p = PLANOS[tipo];
    faixa.min = p.min; faixa.max = p.max; faixa.step = p.passo;
    document.body.dataset.tipo = tipo;
    setValor(p.inicial);
  })
);

document.querySelectorAll(".js-instagram").forEach((a) => (a.href = INSTAGRAM_URL));
$("#ano").textContent = new Date().getFullYear();

setValor(valor);
