// Confere a edição do jornal antes de publicar. Sai com 1 e lista os problemas.
//   node scripts/jornal-validar.mjs [AAAA-MM-DD] [--parcial]   (padrão: hoje em Brasília; --parcial: primeira parte de uma publicação em duas partes)
import { readFile, readdir } from "node:fs/promises";

const args = process.argv.slice(2);
const parcial = args.includes("--parcial");
const dia = args.find(a => !a.startsWith("--")) || new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
const clubesDe = m => [...new Set([m.time, ...(Array.isArray(m.times) ? m.times : [])].filter(x => typeof x === "string" && x.trim().length >= 2).map(x => x.trim()))];
const SECOES = ["longevidade", "pets", "filmes", "esportes", "turismo", "moda", "guerras", "presidente", "economia", "investimentos"];
// Seções que a edição aceita mas não exige todos os dias (obituário de músico só quando houver).
const OPCIONAIS = ["musica"];
const IA = ["longevidade", "pets", "moda", "economia", "investimentos"];
// Nestas seções, só matéria sobre estudo.
const ESTUDOS = ["economia", "investimentos"];
// Em Esportes vale a foto real ou, sem foto da pessoa, a cena criada por IA.
const FOTO_OU_IA = ["esportes"];
const ESPORTES = ["futebol", "mercado", "basquete", "automobilismo", "tenis", "volei", "atletismo", "surfe", "lutas", "americano", "outros"];
const SERVICOS = ["Netflix", "Prime Video", "Disney+", "Globoplay"];
const MAXIMO = { turismo: 4500, guerras: 2600 };
const arquivo = new URL(`../relatorios/jornal/edicoes/${dia}.json`, import.meta.url);
const ed = JSON.parse(await readFile(arquivo, "utf8"));
const erros = [], avisos = [];
const texto = (v, min, max) => typeof v === "string" && v.trim().length >= min && v.trim().length <= max;
const https = v => typeof v === "string" && v.length <= 600 && /^https:\/\/[^\s"'<>]+$/.test(v);
const wikimedia = v => https(v) && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(v);

function grafico(g, e) {
  if (!g || !["barras", "tabela", "fluxo"].includes(g.tipo)) return e("grafico.tipo deve ser barras, tabela ou fluxo");
  if (!texto(g.titulo, 3, 160)) e("grafico precisa de titulo (3 a 160 caracteres)");
  if (g.nota && !texto(g.nota, 1, 240)) e("grafico.nota com até 240 caracteres");
  if (g.tipo === "tabela") {
    const n = g.colunas?.length;
    if (!(n >= 2 && n <= 5) || !g.colunas.every(c => texto(c, 1, 60))) return e("tabela: de 2 a 5 colunas (até 60 caracteres)");
    if (!Array.isArray(g.linhas) || !g.linhas.length || g.linhas.length > 10 || !g.linhas.every(l => Array.isArray(l) && l.length === n && l.every(c => texto(c, 1, 120)))) e("tabela: de 1 a 10 linhas, cada uma com o mesmo número de colunas (até 120 caracteres)");
    return;
  }
  if (!Array.isArray(g.itens) || g.itens.length < 2 || g.itens.length > 8) return e("grafico precisa de 2 a 8 itens");
  for (const i of g.itens) {
    if (!texto(i.rotulo, 1, 160)) e("cada item do grafico precisa de rotulo");
    if (i.texto && !texto(i.texto, 1, 60)) e("item.texto com até 60 caracteres");
    if (g.tipo === "barras" && !(typeof i.valor === "number" && i.valor >= 0)) e("barras: cada item precisa de valor numérico (zero ou positivo)");
  }
}

const PARTES = ["passagem", "hospedagem", "alimentacao", "passeios", "transporte", "seguro", "chip"];
function custos(c, e) {
  if (!c || !texto(c.saida, 2, 60) || !(Number.isInteger(c.dias) && c.dias >= 1 && c.dias <= 60)) return e("turismo precisa do campo custos {saida, dias, itens}");
  for (const parte of PARTES) {
    const i = c.itens?.[parte];
    if (!i || !(i.valor === null || (typeof i.valor === "number" && i.valor >= 0 && i.valor <= 1000000))) e(`custos.itens.${parte}: {valor em reais ou null, nota}`);
    else if (i.nota && !texto(i.nota, 2, 200)) e(`custos.itens.${parte}.nota com até 200 caracteres`);
    else if (i.valor === null && !i.nota) e(`custos.itens.${parte}: sem valor, diga o motivo em nota`);
  }
  if (!PARTES.some(p => typeof c.itens?.[p]?.valor === "number")) e("custos: nenhum valor preenchido");
}

function guerras(lista, e) {
  if (!Array.isArray(lista) || !lista.length || lista.length > 40) return e("a matéria fixada precisa do campo guerras (1 a 40)");
  for (const [k, g] of lista.entries()) {
    const x = t => e(`guerra ${k + 1} (${g.nome || "?"}): ${t}`);
    if (!texto(g.nome, 3, 160) || !texto(g.regiao, 2, 60) || !texto(g.inicio, 4, 60)) x("precisa de nome, regiao e inicio");
    if (g.tipo === "crime") x("crime organizado não entra no jornal: tire da lista");
    else if (!["militar", "civil", "insurgencia"].includes(g.tipo)) x("precisa de tipo: militar, civil ou insurgencia");
    if (!texto(g.situacao, 10, 400)) x("precisa de situacao (como o conflito está hoje, até 400 caracteres)");
    if (!Array.isArray(g.paises) || !g.paises.length || g.paises.length > 12 || !g.paises.every(p => /^[A-Z]{3}$/.test(p))) x("paises: códigos ISO de 3 letras");
    if (!(Math.abs(g.lat) <= 90 && Math.abs(g.lon) <= 180)) x("lat e lon em graus");
    if (!Array.isArray(g.lados) || !g.lados.length || g.lados.length > 6 || !g.lados.every(l => texto(l.nome, 2, 120) && (l.mortos === null || texto(l.mortos, 2, 120)))) x("lados: nome e mortos (texto ou null)");
    if (g.lados?.some(l => l.mortos) && !g.fonte) x("com número de mortos, informe a fonte");
    if (g.fonte && !(texto(g.fonte.nome, 2, 120) && https(g.fonte.url))) x("fonte: nome e url");
    if (g.nota_mortos && !texto(g.nota_mortos, 2, 400)) x("nota_mortos com até 400 caracteres");
  }
}

if (ed.data !== dia) erros.push(`data "${ed.data}" diferente de ${dia}`);
if (!Array.isArray(ed.materias) || !ed.materias.length) erros.push("materias precisa ser uma lista com matérias");
if ((ed.materias || []).length > 90) erros.push("no máximo 90 matérias");
const ids = new Set(), titulos = new Set();
for (const [k, m] of (ed.materias || []).entries()) {
  const nome = `matéria ${k + 1} (${m.id || "sem id"})`;
  const e = t => erros.push(`${nome}: ${t}`);
  if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(m.id || "")) e("id inválido (minúsculas, números e hífen)");
  if (ids.has(m.id)) e("id repetido");
  ids.add(m.id);
  if (![...SECOES, ...OPCIONAIS].includes(m.secao)) { e(`seção "${m.secao}" não existe`); continue; }
  // Nome de filme pode ser curto.
  if (!texto(m.titulo, m.secao === "filmes" ? 1 : 8, 200)) e("título precisa ter de 8 a 200 caracteres (filmes: o nome)");
  const t = String(m.titulo || "").trim().toLowerCase();
  if (titulos.has(t)) e("título repetido");
  titulos.add(t);
  if (/<[a-z/!]/i.test(`${m.titulo} ${m.texto || ""}`)) e("sem HTML");
  if (/^##/m.test(m.texto || "")) e("sem subtítulos (##) no texto");
  if (m.pessoa !== undefined && m.pessoa !== null) {
    if (!["falecimento", "prisao"].includes(m.pessoa)) e('pessoa: "falecimento" ou "prisao"');
    if (!["musica", "filmes", "esportes", "guerras", "presidente"].includes(m.secao)) e("falecimento e prisão só em Música, Filmes, Esportes, Mundo e Governo");
    if (m.imagem?.tipo !== "foto") e("falecimento e prisão levam foto real (Wikimedia Commons), nunca imagem de IA");
  }
  if (m.indice !== undefined && m.indice !== null && !(m.secao === "investimentos" && texto(m.indice, 2, 12))) e("indice: o código do índice, só em Investimentos");
  if (m.secao === "filmes" && !m.pessoa) {
    if (!texto(m.texto, 80, 2200)) e("texto de filme precisa ter de 80 a 2.200 caracteres");
    if (m.imagem || m.fontes?.length) e("filme não tem imagem nem fontes");
    const f = m.filme;
    if (!f || !texto(f.titulo_original, 1, 160) || !["filme", "serie"].includes(f.tipo) || !SERVICOS.includes(f.servico) || !Number.isInteger(f.ano)) e("filme: {titulo_original, titulo, ano, tipo: filme|serie, servico}");
    continue;
  }
  const max = MAXIMO[m.secao] || 2200;
  if (!texto(m.texto, 400, max)) e(`texto precisa ter de 400 a ${max} caracteres (tem ${String(m.texto || "").trim().length})`);
  if (m.secao !== "turismo" && /!\[/.test(m.texto || "")) e("fotos no texto só em Turismo");
  if (!Array.isArray(m.fontes) || !m.fontes.length || m.fontes.length > 10) e("de 1 a 10 fontes");
  else for (const f of m.fontes) if (!texto(f.nome, 2, 200) || !https(f.url) || (f.data && !/^\d{4}-\d\d-\d\d$/.test(f.data))) e(`fonte inválida: ${JSON.stringify(f).slice(0, 160)}`);
  const i = m.imagem;
  if (!m.pessoa && (IA.includes(m.secao) || (FOTO_OU_IA.includes(m.secao) && i?.tipo === "ia"))) {
    if (i?.tipo !== "ia" || !texto(i.cena, 40, 700)) e("precisa de imagem do tipo ia, com cena de 40 a 700 caracteres");
  } else if (i?.tipo !== "foto") e("precisa de foto real (Wikimedia Commons)" + (FOTO_OU_IA.includes(m.secao) ? " ou cena do tipo ia" : ""));
  else {
    if (!wikimedia(i.url)) e("foto só do Wikimedia Commons");
    if (!texto(i.credito, 5, 200) || !/wikimedia commons/i.test(i.credito)) e("crédito: Autor / Wikimedia Commons (licença)");
    if (i.legenda && !texto(i.legenda, 3, 200)) e("legenda com até 200 caracteres");
  }
  if (m.secao === "esportes" && !ESPORTES.includes(m.esporte)) e(`esporte deve ser um destes: ${ESPORTES.join(", ")}`);
  if (!m.pessoa && m.secao === "esportes" && ["futebol", "mercado"].includes(m.esporte) && !clubesDe(m).length) e("futebol e mercado precisam do campo time (um clube) ou times (lista de clubes), como está na tabela do Brasileirão");
  if (m.secao === "esportes" && m.times !== undefined && m.times !== null && !(Array.isArray(m.times) && m.times.length >= 1 && m.times.length <= 4 && m.times.every(x => texto(x, 2, 60)))) e("times deve ser uma lista de 1 a 4 clubes, cada um com 2 a 60 letras");
  if (m.secao === "turismo") {
    if (!texto(m.pais, 2, 60)) e("turismo precisa do campo pais");
    const fotos = [...String(m.texto || "").matchAll(/^!\[[^\]]*\]\(([^)\s]+(?:\([^)\s]*\)[^)\s]*)*)\)\s*$/gm)].map(x => x[1]);
    if (fotos.filter(wikimedia).length < 3 || fotos.some(u => !wikimedia(u))) e("turismo: pelo menos 3 fotos de lugares no texto, só do Wikimedia, uma por linha");
    if (!/R\$/.test(m.texto || "")) e("turismo: roteiro com valores estimados por adulto (R$)");
    custos(m.custos, e);
  }
  if (m.secao === "moda" && !["feminino", "masculino"].includes(m.publico)) e('moda precisa do campo publico: "feminino" ou "masculino"');
  if (m.secao === "moda" && !(Array.isArray(m.pecas) && m.pecas.length >= 2 && m.pecas.length <= 6 && m.pecas.every(p => texto(p.nome, 2, 120) && texto(p.busca, 2, 120)))) e("moda: pecas com 2 a 6 itens {nome, busca}");
  if (m.secao === "moda" && /^\s*beleza/i.test(m.titulo || "") && /espelh|mirror/i.test(m.imagem?.cena || "")) e("beleza: a cena não pode ter espelho; mostre a pessoa de frente, usando o produto, em outro lugar");
  // Moda: linguagem do dia a dia, sem meteorologia; beleza sem remédio de receita e sem termo técnico de pesquisa.
  if (m.secao === "moda") {
    const lido = JSON.stringify([m.titulo, m.resumo, m.texto, m.grafico, m.pecas, (m.fontes || []).map(f => f.nome)]);
    const tempo = lido.match(/INMET|Instituto Nacional de Meteorologia|Climatempo|MetSul|meteorologw*|d+s*(?:°|º)s*C?|d+ graus/i);
    if (tempo) e(`moda: não cite meteorologia nem temperatura em graus ("${tempo[0]}")`);
    if (/^s*beleza/i.test(m.titulo || "")) {
      const remedio = lido.match(/finasterid|dutasterid|minoxidil|espironolacton|isotretino|tretino|adapaleno|tazaroteno|retin[óo]ides?|hidroquinon|doxiciclin|minociclin|clindamicin|antibi[óo]tic|cortic[óo]ide|toxina botul|semaglutid|tirzepatid|5-alfa.redutase|tranex[âa]mico (?:oral|por via oral)/i);
      if (remedio) e(`beleza: não pode falar de remédio de receita ("${remedio[0]}"); escolha outro estudo`);
      const tecnico = lido.match(/meta-?an[áa]lise|revis[ãa]o sistem[áa]tica|ensaios? cl[íi]nicos?|randomizadw*|duplo-cego|placebo/i);
      if (tecnico) e(`beleza: troque o termo técnico "${tecnico[0]}" por estudo ou pesquisa`);
    }
  }
  const estudo = (m.secao === "pets" || m.secao === "longevidade" || m.secao === "moda") && (m.fontes || []).some(f => /pubmed/i.test(f.url || ""));
  if (estudo && !m.grafico) e("matéria de estudo científico precisa do campo grafico");
  const imposto = m.secao === "economia" && m.tema === "impostos";
  if (m.tema && !imposto) e('tema só aceita "impostos", em Economia');
  if (ESTUDOS.includes(m.secao) && !imposto && !m.indice) {
    const x = m.estudo;
    if (!x || !texto(x.onde, 2, 120) || !/^\d{4}-\d\d-\d\d$/.test(x.publicado_em || "") || typeof x.revisado !== "boolean") e("precisa do campo estudo {onde, publicado_em: AAAA-MM-DD, revisado: true|false}");
    else if (x.publicado_em > dia) e("estudo.publicado_em está no futuro");
  }
  if (m.grafico) grafico(m.grafico, e);
  if (m.secao === "esportes" && ["surfe", "automobilismo"].includes(m.esporte)) {
    if (!(m.grafico?.tipo === "tabela" && m.grafico.linhas?.length >= 3)) avisos.push(`${m.id}: ${m.esporte} precisa do grafico tipo tabela com o ranking/classificação atualizado (top 10, de página oficial aberta por você)`);
    else if (!m.grafico.nota) avisos.push(`${m.id}: o ranking precisa da nota com a fonte e a data`);
  }
  if (m.secao === "musica" && !m.pessoa) e('Música só leva falecimento ou prisão de músico: preencha "pessoa"');
  if (m.autor && !(texto(m.autor.nome, 2, 120) && wikimedia(m.autor.foto) && texto(m.autor.credito, 5, 200) && /wikimedia commons/i.test(m.autor.credito))) e("autor: nome, foto do Wikimedia Commons e crédito (ou omita)");
  if (m.secao === "guerras" && m.fixada) guerras(m.guerras, e);
  if (m.secao === "guerras" && !m.fixada && !m.pessoa && m.tipo_guerra !== "militar") e('em Mundo a matéria do dia é só de guerra militar: "tipo_guerra": "militar" (se o assunto for guerra civil, insurgência ou crime organizado, tire a matéria)');
  if (m.secao !== "turismo" && /\*\*/.test(m.texto || "")) e("negrito (**) só em Turismo");
  if (m.secao === "turismo" && !/\*\*[^*\n]+\*\*/.test(m.texto || "")) avisos.push(`${m.id}: ponha em **negrito** o nome de cada lugar sugerido`);
}
const n = s => (ed.materias || []).filter(m => m.secao === s).length;
// Esportes: no máximo uma matéria por clube na edição (futebol e mercado da bola juntos), mercado dos 8 dentro da matéria do clube,
// uma matéria só para o mesmo jogo e nada repetido de dias anteriores.
const chave = v => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\b(fc|ec|sc|clube|futebol|de|do|da)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
const doTime = (ed.materias || []).filter(m => !m.pessoa && m.secao === "esportes" && ["futebol", "mercado"].includes(m.esporte) && clubesDe(m).length);
const porTime = new Map();
for (const m of doTime) for (const c of clubesDe(m)) porTime.set(chave(c), [...(porTime.get(chave(c)) || []), m]);
for (const [, lista] of porTime) if (new Set(lista).size > 1) erros.push(`clube "${clubesDe(lista[0]).find(c => chave(c) === chave(clubesDe(lista[0])[0])) ?? clubesDe(lista[0])[0]}" está em ${new Set(lista).size} matérias (${[...new Set(lista)].map(m => m.id).join(", ")}): é no máximo uma por clube na edição; se for o mesmo jogo ou assunto, junte numa matéria só com o campo times`);
// A tabela do jornal: quem são os 4 primeiros e os 4 últimos e como cada clube se chama lá.
const tabela = await fetch("https://api.kotidi.com.br/journal/sports/brasileirao", { signal: AbortSignal.timeout(15000) }).then(r => r.json()).then(j => (j?.table?.groups?.[0]?.rows || []).map(r => r.name)).catch(() => []);
// A fase do campeonato: em andamento ou começando, o jornal diz quem são os 8; na entressafra, futebol é só mercado.
const fase = await fetch("https://api.kotidi.com.br/journal/sports/temporada", { signal: AbortSignal.timeout(15000) }).then(r => r.json()).then(j => j?.season ?? null).catch(() => null);
const entressafra = fase?.phase === "entressafra";
const oito = entressafra ? new Set() : fase?.clubs?.length === 8 ? new Set(fase.clubs.map(chave)) : tabela.length >= 12 ? new Set([...tabela.slice(0, 4), ...tabela.slice(-4)].map(chave)) : null;
// Esportes sem rumor; no mercado da bola, só negócio efetivado e de clube da Série A.
const RUMOR = /\brumor(es)?\b|\bboatos?\b|especula/i;
const ABERTO = /(^|\s)(sonda(m|gem)?|sondou|interesse|interessad[oa]|na mira|mira|negocia(m|ndo)?|negocia[çc](ão|ões)|conversas?|pode(m)?|poderá|perto de|próximo de|a caminho|avalia(m)?|cogita(m)?|monitora(m)?|encaminha(m|d[oa])?|aguarda(m)?|deve(m)?|quer(em)?|tenta(m)?|estuda(m)?|prepara(m)? (uma )?proposta|faz(em)? proposta|alvo)(?=$|[\s,.;:!?)])/i;
const serieA = fase?.serie_a ?? (entressafra ? null : fase?.teams ?? (tabela.length ? tabela : null));
const mesmoClube = (a, b) => { const x = chave(a), y = chave(b); return !!x && !!y && (x.startsWith(y) || y.startsWith(x) || (x.split(" ")[0].length >= 4 && x.split(" ")[0] === y.split(" ")[0])); };
for (const m of (ed.materias || []).filter(x => x.secao === "esportes" && !x.pessoa)) {
  if (RUMOR.test(m.titulo || "")) erros.push(`${m.id}: Esportes não publica rumor`);
  if (m.esporte !== "mercado") continue;
  if (ABERTO.test(m.titulo || "")) erros.push(`${m.id}: mercado da bola só com contratação, transferência ou demissão já efetivada (o título fala de negócio em aberto)`);
  if (serieA && clubesDe(m).length && !clubesDe(m).some(c => serieA.some(s => mesmoClube(c, s)))) erros.push(`${m.id}: mercado da bola é só de clube da Série A`);
}
if (entressafra) for (const m of doTime.filter(x => x.esporte === "futebol")) erros.push(`${m.id}: o Brasileirão está na entressafra: nada de matéria futebol; só contratações, demissões e transferências, com esporte mercado`);
if (!oito && doTime.length) avisos.push("Não deu para ler a tabela do Brasileirão (api.kotidi.com.br): confira à mão os 4 primeiros e os 4 últimos e os nomes dos clubes");
const nomeDaTabela = c => tabela.find(n => chave(n) !== chave(c) && chave(c).length >= 4 && (chave(n).startsWith(chave(c)) || chave(c).startsWith(chave(n))));
const mencionado = (titulo, c) => chave(titulo).split(" ").some(w => w.length >= 4 && (chave(c) === w || chave(c).startsWith(w) || w.startsWith(chave(c))));
if (oito) {
  for (const m of doTime) {
    if (m.esporte === "mercado" && clubesDe(m).some(c => oito.has(chave(c)))) erros.push(`${m.id}: o mercado da bola dos 4 primeiros e 4 últimos vai dentro da matéria do clube (esporte futebol), não numa matéria mercado separada`);
    for (const c of clubesDe(m)) { const certo = nomeDaTabela(c); if (certo) erros.push(`${m.id}: escreva o clube como está na tabela ("${certo}"), não "${c}"`); }
  }
}
// Duas matérias de futebol sobre o mesmo jogo: cada título cita o clube da outra.
const fut = doTime.filter(m => m.esporte === "futebol");
for (let i = 0; i < fut.length; i++) for (let j = i + 1; j < fut.length; j++) {
  const A = fut[i], B = fut[j];
  const aCitaB = clubesDe(B).some(c => mencionado(A.titulo, c)), bCitaA = clubesDe(A).some(c => mencionado(B.titulo, c));
  if (aCitaB && bCitaA) erros.push(`${A.id} e ${B.id} parecem contar o mesmo jogo ou assunto: junte numa matéria só, com o campo times (os dois clubes)`);
}
const palavras = t => new Set(chave(t).split(" ").filter(w => w.length > 3));
const parecido = (a, b) => { const A = palavras(a), B = palavras(b); if (!A.size || !B.size) return 0; let comum = 0; for (const w of A) if (B.has(w)) comum++; return comum / (A.size + B.size - comum); };
// Texto parecido só acha cópia quase igual; o mesmo assunto contado de novo se parece menos. Quando as duas matérias citam o mesmo clube, o limite é mais baixo.
const repetida = (novo, velho, clubes) => { const s = parecido(novo, velho); return s >= 0.6 || (s >= 0.35 && clubes.some(c => mencionado(novo, c) && mencionado(velho, c))); };
const antes = (await readdir(new URL("../relatorios/jornal/edicoes/", import.meta.url)).catch(() => [])).filter(f => f.endsWith(".json") && f.slice(0, 10) < dia).sort().slice(-3);
for (const nome of antes) {
  const velha = JSON.parse(await readFile(new URL(`../relatorios/jornal/edicoes/${nome}`, import.meta.url), "utf8").catch(() => "{}") || "{}");
  for (const v of (velha.materias || []).filter(m => !m.pessoa && m.secao === "esportes" && ["futebol", "mercado"].includes(m.esporte)))
    for (const m of (ed.materias || []).filter(x => !x.pessoa && x.secao === "esportes" && ["futebol", "mercado"].includes(x.esporte)))
      if (repetida(m.titulo, v.titulo, clubesDe(m))) erros.push(`${m.id}: parece repetir "${v.titulo}" de ${velha.data}; o assunto de ontem não volta: só escreva se houve fato novo (resultado, anúncio oficial) e conte só o fato novo`);
}
// Esportes: nada de edição só com estádios.
const estadios = (ed.materias || []).filter(m => m.secao === "esportes" && m.imagem?.tipo === "foto" && /est[aá]dio|arena|gin[aá]sio|stadium/i.test(m.imagem.legenda || ""));
if (estadios.length > 1) avisos.push(`Esportes tem ${estadios.length} fotos de estádio ou ginásio (máximo 1): ${estadios.map(m => m.id).join(", ")}. Troque pela pessoa da notícia ou por uma cena do tipo ia`);
if (n("presidente")) {
  const gov = (ed.materias || []).filter(m => m.secao === "presidente");
  if (!gov.some(m => /^s*Brasil e China/i.test(m.titulo || ""))) avisos.push('Governo: falta a matéria "Brasil e China: ..." (relação do Brasil com a China, todo dia)');
  if (!gov.some(m => /^s*Brasil e (EUA|Estados Unidos)/i.test(m.titulo || ""))) avisos.push('Governo: falta a matéria "Brasil e EUA: ..." (relação do Brasil com os Estados Unidos, todo dia)');
}
// Investimentos: um estudo de finanças por dia (até a versão 1.0.204 do site, era só aos domingos).
const faltam = SECOES.filter(s => !n(s));
const estudosDe = s => (ed.materias || []).filter(m => m.secao === s && m.tema !== "impostos" && !m.indice).length;
if (estudosDe("investimentos") > 1 || estudosDe("economia") > 1) avisos.push("o combinado é um estudo por seção");
if (n("economia") - estudosDe("economia") > 5) avisos.push("no máximo 5 notícias de impostos");
if (faltam.length) avisos.push("seções sem matéria: " + faltam.join(", "));
// Pets é obrigatório todo dia: sem matéria, refaça o grupo Pets (veja "Pets: busca" nas instruções). Só a primeira parte de uma publicação em duas partes pode sair sem.
if (!n("pets")) (parcial ? avisos : erros).push("Pets sem matéria: é obrigatória ao menos 1 por dia; refaça o grupo Pets seguindo a ordem de reserva de \"Pets: busca\"" + (parcial ? " e publique a segunda parte" : ""));
// Filmes e séries: um de cada em cada serviço.
for (const s of SERVICOS) for (const tipo of ["filme", "serie"]) if (n("filmes") && !(ed.materias || []).some(m => m.secao === "filmes" && m.filme?.servico === s && m.filme?.tipo === tipo)) avisos.push(`Filmes e séries: falta ${tipo === "serie" ? "uma série" : "um filme"} em ${s}`);
if (n("esportes") && !(ed.materias || []).some(m => m.secao === "esportes" && m.esporte === "atletismo")) avisos.push("Esportes: falta a notícia de atletismo");
if (n("esportes") && !(ed.materias || []).some(m => m.secao === "esportes" && m.esporte === "surfe")) avisos.push("Esportes: falta a notícia de surfe (se houver alguma dos últimos 7 dias)");
if (n("moda") !== 4) avisos.push(`Moda tem ${n("moda")} matéria(s); o combinado são 4 (roupa para mulheres e para homens, mais beleza feminina e masculina)`);
const estudosSaude = (ed.materias || []).filter(m => m.secao === "longevidade" && (m.fontes || []).some(f => /pubmed/i.test(f.url || ""))).length;
if (estudosSaude < 2) avisos.push(`Saúde tem ${estudosSaude} estudo(s) de longevidade; o combinado são pelo menos 2 por dia`);
if (!(ed.materias || []).some(m => m.secao === "guerras" && m.fixada)) avisos.push("falta a lista fixada das guerras em Mundo");
// Quem é quem do Executivo: a lista que o site mostra em Governo.
const governo = await readFile(new URL("../relatorios/jornal/governo.json", import.meta.url), "utf8").then(JSON.parse).catch(x => (x.code === "ENOENT" ? null : (erros.push("governo.json não é um JSON válido"), null)));
if (governo) {
  if (!Array.isArray(governo.membros) || governo.membros.length < 30 || governo.membros.length > 80) erros.push("governo.json: a lista de membros precisa ter de 30 a 80 nomes");
  else for (const g of governo.membros) if (!texto(g.nome, 3, 120) || !texto(g.cargo, 3, 200) || (g.partido && !texto(g.partido, 1, 40)) || (g.foto && !(wikimedia(g.foto.url) && texto(g.foto.credito, 3, 220)))) erros.push(`governo.json: confira "${g.nome || "sem nome"}" (nome, cargo, partido e foto do Wikimedia com crédito)`);
  if (!(governo.salario?.valor > 0)) erros.push("governo.json: falta salario.valor");
}
if (erros.length) { console.error("Problemas:\n- " + erros.join("\n- ")); process.exit(1); }
for (const a of avisos) console.log("Aviso:", a);
console.log(`ok: ${ed.materias.length} matérias em ${dia} (${SECOES.map(s => `${s} ${n(s)}`).join(", ")})`);
