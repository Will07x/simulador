# Site William Alves – Simulador de consórcio

Site estático (HTML, CSS e JS). Abra `index.html` no navegador.

## O que trocar
| O quê | Onde |
|---|---|
| Número do WhatsApp | `script.js`, linha `WHATSAPP_NUMERO` (DDI + DDD + número, só dígitos) |
| Link do Instagram | `script.js`, linha `INSTAGRAM_URL` |
| Sua foto | coloque `img/william.jpg` e descomente a linha em `index.html` |
| Textos "Sobre" e "Trajetória" | `index.html`, blocos marcados com `EDITE` |

## Regras do simulador (`script.js`, objeto `PLANOS`)
- Veículo ou moto: (carta × 1,16) ÷ 90
- Imóvel: (carta × 1,24) ÷ 220

## Comparação com financiamento (`script.js`, campo `fin` de cada plano)
- Entrada considerada: 30% (campo `entrada`)
- Veículos: 1,81% ao mês em 60 meses (mediana dos bancos no Banco Central, nov/2026)
- Imóvel: 0,96% ao mês em 220 meses (mediana, taxas de mercado + TR, out/2026)
Atualize as taxas de vez em quando.

## Imagens
- `img/compartilhar.jpg`: prévia quando o link é enviado no WhatsApp/Instagram
- `img/icone.png`: ícone da aba
