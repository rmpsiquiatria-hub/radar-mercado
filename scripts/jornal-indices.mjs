// Índices de Investimentos com oscilação brusca no último pregão. Cada um que aparecer aqui vira uma matéria no jornal.
//   node scripts/jornal-indices.mjs
const API = "https://api.kotidi.com.br/journal/market/quotes";
// Variação de um dia, em %, a partir da qual é brusca (para cima ou para baixo). Cada índice tem o seu normal.
const LIMITES = { "^BVSP": 2, "IFIX.SA": 1.5, "INDX.SA": 2.5, "ICON.SA": 3, "USDBRL=X": 1.5, "EURBRL=X": 1.5, "^GSPC": 2, "^IXIC": 2.5, "^STOXX50E": 2, "AGRO-BR": 2.5, "BZ=F": 4, "BTC-USD": 7 };

const emBrasilia = t => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(t));
const hoje = emBrasilia(Date.now()), ontem = emBrasilia(Date.now() - 86400_000);
const ler = async range => (await (await fetch(`${API}?range=${range}`, { signal: AbortSignal.timeout(60000) })).json()).quotes || [];
const [mes, dia] = await Promise.all([ler("1mo"), ler("1d")]);

const achados = [], semDado = [];
for (const [codigo, limite] of Object.entries(LIMITES)) {
  // Primeiro o fechamento de ontem contra o anterior; sem ele na série do mês, a cotação do dia contra o fechamento anterior.
  const serie = new Map((mes.find(q => q.symbol === codigo)?.points || []).map(([t, v]) => [new Date(t * 1000).toISOString().slice(0, 10), v]));
  const fechados = [...serie].filter(([d]) => d < hoje);
  let data, antes, depois;
  if (fechados.length >= 2 && fechados.at(-1)[0] === ontem) [[, antes], [data, depois]] = fechados.slice(-2);
  else {
    const q = dia.find(x => x.symbol === codigo), ultimo = q?.points?.at(-1);
    if (!ultimo || !q.base || !q.price) { semDado.push(codigo); continue; }
    data = emBrasilia(ultimo[0] * 1000);
    if (data !== ontem && data !== hoje) continue;
    antes = q.base; depois = q.price;
  }
  const variacao = (depois / antes - 1) * 100;
  if (Math.abs(variacao) >= limite) achados.push({ indice: codigo, nome: dia.find(x => x.symbol === codigo)?.label || codigo, data, variacao_pct: Number(variacao.toFixed(2)), de: antes, para: depois, limite_pct: limite });
}
console.log(achados.length ? JSON.stringify(achados, null, 1) : "Nenhuma oscilação brusca.");
if (semDado.length) console.log("Sem cotação agora:", semDado.join(", "));
