// Confere a edição do jornal antes de publicar. Sai com 1 e lista os problemas.
//   node scripts/jornal-validar.mjs [AAAA-MM-DD]   (padrão: hoje em Brasília)
import { readFile, readdir } from "node:fs/promises";

const dia = process.argv[2] || new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
const SECOES = ["longevidade", "pets", "filmes", "esportes", "turismo", "moda", "guerras", "presidente", "economia", "investimentos"];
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
    if (!(n >= 2 && n <= 4) || !g.colunas.every(c => texto(c, 1, 60))) return e("tabela: de 2 a 4 colunas (até 60 caracteres)");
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
  if (!SECOES.includes(m.secao)) { e(`seção "${m.secao}" não existe`); continue; }
  // Nome de filme pode ser curto.
  if (!texto(m.titulo, m.secao === "filmes" ? 1 : 8, 200)) e("título precisa ter de 8 a 200 caracteres (filmes: o nome)");
  const t = String(m.titulo || "").trim().toLowerCase();
  if (titulos.has(t)) e("título repetido");
  titulos.add(t);
  if (/<[a-z/!]/i.test(`${m.titulo} ${m.texto || ""}`)) e("sem HTML");
  if (/^##/m.test(m.texto || "")) e("sem subtítulos (##) no texto");
  if (m.secao === "filmes") {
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
  if (IA.includes(m.secao) || (FOTO_OU_IA.includes(m.secao) && i?.tipo === "ia")) {
    if (i?.tipo !== "ia" || !texto(i.cena, 40, 700)) e("precisa de imagem do tipo ia, com cena de 40 a 700 caracteres");
  } else if (i?.tipo !== "foto") e("precisa de foto real (Wikimedia Commons)" + (FOTO_OU_IA.includes(m.secao) ? " ou cena do tipo ia" : ""));
  else {
    if (!wikimedia(i.url)) e("foto só do Wikimedia Commons");
    if (!texto(i.credito, 5, 200) || !/wikimedia commons/i.test(i.credito)) e("crédito: Autor / Wikimedia Commons (licença)");
    if (i.legenda && !texto(i.legenda, 3, 200)) e("legenda com até 200 caracteres");
  }
  if (m.secao === "esportes" && !ESPORTES.includes(m.esporte)) e(`esporte deve ser um destes: ${ESPORTES.join(", ")}`);
  if (m.secao === "esportes" && ["futebol", "mercado"].includes(m.esporte) && !texto(m.time, 2, 60)) e("futebol e mercado precisam do campo time (o clube, como está na tabela do Brasileirão)");
  if (m.secao === "turismo") {
    if (!texto(m.pais, 2, 60)) e("turismo precisa do campo pais");
    const fotos = [...String(m.texto || "").matchAll(/^!\[[^\]]*\]\(([^)\s]+(?:\([^)\s]*\)[^)\s]*)*)\)\s*$/gm)].map(x => x[1]);
    if (fotos.filter(wikimedia).length < 3 || fotos.some(u => !wikimedia(u))) e("turismo: pelo menos 3 fotos de lugares no texto, só do Wikimedia, uma por linha");
    if (!/R\$/.test(m.texto || "")) e("turismo: roteiro com valores estimados por adulto (R$)");
    custos(m.custos, e);
  }
  if (m.secao === "moda" && !(Array.isArray(m.pecas) && m.pecas.length >= 2 && m.pecas.length <= 6 && m.pecas.every(p => texto(p.nome, 2, 120) && texto(p.busca, 2, 120)))) e("moda: pecas com 2 a 6 itens {nome, busca}");
  const estudo = (m.secao === "pets" || m.secao === "longevidade" || m.secao === "moda") && (m.fontes || []).some(f => /pubmed/i.test(f.url || ""));
  if (estudo && !m.grafico) e("matéria de estudo científico precisa do campo grafico");
  const imposto = m.secao === "economia" && m.tema === "impostos";
  if (m.tema && !imposto) e('tema só aceita "impostos", em Economia');
  if (ESTUDOS.includes(m.secao) && !imposto) {
    const x = m.estudo;
    if (!x || !texto(x.onde, 2, 120) || !/^\d{4}-\d\d-\d\d$/.test(x.publicado_em || "") || typeof x.revisado !== "boolean") e("precisa do campo estudo {onde, publicado_em: AAAA-MM-DD, revisado: true|false}");
    else if (x.publicado_em > dia) e("estudo.publicado_em está no futuro");
  }
  if (m.grafico) grafico(m.grafico, e);
  if (m.autor && !(texto(m.autor.nome, 2, 120) && wikimedia(m.autor.foto) && texto(m.autor.credito, 5, 200) && /wikimedia commons/i.test(m.autor.credito))) e("autor: nome, foto do Wikimedia Commons e crédito (ou omita)");
  if (m.secao === "guerras" && m.fixada) guerras(m.guerras, e);
  if (m.secao !== "turismo" && /\*\*/.test(m.texto || "")) e("negrito (**) só em Turismo");
  if (m.secao === "turismo" && !/\*\*[^*\n]+\*\*/.test(m.texto || "")) avisos.push(`${m.id}: ponha em **negrito** o nome de cada lugar sugerido`);
}
const n = s => (ed.materias || []).filter(m => m.secao === s).length;
// Esportes: uma matéria por time na edição (futebol e mercado da bola juntos) e nada repetido de dias anteriores.
const chave = v => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\b(fc|ec|sc|clube|futebol|de|do|da)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
const doTime = (ed.materias || []).filter(m => m.secao === "esportes" && ["futebol", "mercado"].includes(m.esporte) && m.time);
const porTime = new Map();
for (const m of doTime) porTime.set(chave(m.time), [...(porTime.get(chave(m.time)) || []), m]);
for (const [, lista] of porTime) if (lista.length > 1) erros.push(`time "${lista[0].time}" tem ${lista.length} matérias (${lista.map(m => m.id).join(", ")}): é uma por time na edição; junte ou apague as outras`);
const futebolTimes = new Set((ed.materias || []).filter(m => m.secao === "esportes" && m.esporte === "futebol" && m.time).map(m => chave(m.time)));
if (n("esportes") && futebolTimes.size < 8) avisos.push(`Futebol tem notícia de ${futebolTimes.size} time(s) dos 8 (4 primeiros e 4 últimos); o combinado é uma de cada`);
const palavras = t => new Set(chave(t).split(" ").filter(w => w.length > 3));
const parecido = (a, b) => { const A = palavras(a), B = palavras(b); if (!A.size || !B.size) return 0; let comum = 0; for (const w of A) if (B.has(w)) comum++; return comum / (A.size + B.size - comum); };
const antes = (await readdir(new URL("../relatorios/jornal/edicoes/", import.meta.url)).catch(() => [])).filter(f => f.endsWith(".json") && f.slice(0, 10) < dia).sort().slice(-3);
for (const nome of antes) {
  const velha = JSON.parse(await readFile(new URL(`../relatorios/jornal/edicoes/${nome}`, import.meta.url), "utf8").catch(() => "{}") || "{}");
  for (const v of (velha.materias || []).filter(m => m.secao === "esportes" && ["futebol", "mercado"].includes(m.esporte)))
    for (const m of (ed.materias || []).filter(x => x.secao === "esportes" && ["futebol", "mercado"].includes(x.esporte)))
      if (parecido(m.titulo, v.titulo) >= 0.6) erros.push(`${m.id}: o título parece repetir "${v.titulo}" de ${velha.data}; só publique de novo se houver fato novo e comece por ele`);
}
// Esportes: nada de edição só com estádios.
const estadios = (ed.materias || []).filter(m => m.secao === "esportes" && m.imagem?.tipo === "foto" && /est[aá]dio|arena|gin[aá]sio|stadium/i.test(m.imagem.legenda || ""));
if (estadios.length > 1) avisos.push(`Esportes tem ${estadios.length} fotos de estádio ou ginásio (máximo 1): ${estadios.map(m => m.id).join(", ")}. Troque pela pessoa da notícia ou por uma cena do tipo ia`);
const domingo = new Date(`${dia}T12:00:00Z`).getUTCDay() === 0;
const faltam = SECOES.filter(s => !n(s) && (s !== "investimentos" || domingo));
if (n("investimentos") && !domingo) avisos.push("Investimentos (estudo de finanças) é só aos domingos");
const estudosDe = s => (ed.materias || []).filter(m => m.secao === s && m.tema !== "impostos").length;
if (estudosDe("investimentos") > 1 || estudosDe("economia") > 1) avisos.push("o combinado é um estudo por seção");
if (n("economia") - estudosDe("economia") > 5) avisos.push("no máximo 5 notícias de impostos");
if (faltam.length) avisos.push("seções sem matéria: " + faltam.join(", "));
// Filmes e séries: um de cada em cada serviço.
for (const s of SERVICOS) for (const tipo of ["filme", "serie"]) if (n("filmes") && !(ed.materias || []).some(m => m.secao === "filmes" && m.filme?.servico === s && m.filme?.tipo === tipo)) avisos.push(`Filmes e séries: falta ${tipo === "serie" ? "uma série" : "um filme"} em ${s}`);
if (n("esportes") && !(ed.materias || []).some(m => m.secao === "esportes" && m.esporte === "atletismo")) avisos.push("Esportes: falta a notícia de atletismo");
if (n("esportes") && !(ed.materias || []).some(m => m.secao === "esportes" && m.esporte === "surfe")) avisos.push("Esportes: falta a notícia de surfe (se houver alguma dos últimos 7 dias)");
if (n("moda") !== 4) avisos.push(`Moda tem ${n("moda")} matéria(s); o combinado são 4 (roupa para mulheres e para homens, mais beleza feminina e masculina)`);
const estudosSaude = (ed.materias || []).filter(m => m.secao === "longevidade" && (m.fontes || []).some(f => /pubmed/i.test(f.url || ""))).length;
if (estudosSaude < 2) avisos.push(`Saúde tem ${estudosSaude} estudo(s) de longevidade; o combinado são pelo menos 2 por dia`);
if (!(ed.materias || []).some(m => m.secao === "guerras" && m.fixada)) avisos.push("falta a lista fixada das guerras em Mundo");
if (erros.length) { console.error("Problemas:\n- " + erros.join("\n- ")); process.exit(1); }
for (const a of avisos) console.log("Aviso:", a);
console.log(`ok: ${ed.materias.length} matérias em ${dia} (${SECOES.map(s => `${s} ${n(s)}`).join(", ")})`);
