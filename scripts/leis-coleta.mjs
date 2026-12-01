// Radar de leis, step 1: lists everything normative published on one day (no AI).
//   node scripts/leis-coleta.mjs [AAAA-MM-DD]   (default: today in Brasília)
//   node scripts/leis-coleta.mjs --recuperar     (reads again the federal gazette of recent days that failed)
// Sources:
//   federal   Diário Oficial da União, Seção 1 (+ extra edition): INLABS XML when the account is set,
//             otherwise the in.gov.br "leiturajornal" index
//             and each act's page for the full text; Seções 2 (people) and 3 (contracts, tenders,
//             companies) only as a list (lista: true), for the site's filters;
//   estadual  Diário Oficial do RS, the site's own REST backend (doe-backend.pro.rs.gov.br); personnel
//             acts, contracts, tenders and the like (EXCLUIR_RS) only as a list, from the list's snippet;
//   municipal Diário Oficial Eletrônico de Lajeado (Thema GRP, a JSF app): the edition's PDF,
//             turned into text by pdftotext and split at each act's heading.
// Writes relatorios/leis/coleta.json (index: title, summary, link, categories) and relatorios/leis/
// textos/<esfera>.txt (full texts, "=== <id> ===" separated, capped per act) for the analysis routine.
// List-only acts are left out of the texts and of the triage: they are never highlights.
// A source that fails is recorded in coleta.json and the others still go out. Of the federal sections only
// Seção 1 is required; if another one fails the day still counts and the failure is noted.
// Days whose federal part (or extra edition) failed wait in relatorios/leis/pendentes.json for up to a
// week; --recuperar reads them again and writes each one apart, in relatorios/leis/atrasados/<dia>/,
// for the routine to analyse and the e-mail to send, without touching the files of the current day.

import { writeFile, mkdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { categorias } from "./leis-categorias.mjs";

const recuperando = process.argv[2] === "--recuperar";
const dataBrasilia = quando => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(quando);
const dia = (!recuperando && process.argv[2]) || dataBrasilia(new Date());
const [Y, M, D] = dia.split("-");
const UA = { "User-Agent": "Mozilla/5.0 (radar-mercado; coleta diaria de leis)" };
const MAX_TEXTO = 15000;   // characters kept per act (long annexes are cut)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const limpa = s => String(s || "").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>|<\/p>|<\/div>|<\/tr>|<\/h\d>/gi, "\n").replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
async function get(url, opt = {}, tent = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { ...opt, headers: { ...UA, ...(opt.headers || {}) }, signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r;
    } catch (e) { if (i >= tent) throw e; await sleep(2000 * i); }
  }
}
async function pool(list, n, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const k = i++; out[k] = await fn(list[k]).catch(e => ({ erro: String(e.message || e) })); } }));
  return out;
}

/* ---------- federal: DOU ---------- */
const SECOES_DOU = { do1: "DOU", do1e: "DOU (extra)", do2: "DOU Seção 2", do3: "DOU Seção 3" };
const TODAS_SECOES = Object.keys(SECOES_DOU);
// Since 25/11/2026 in.gov.br answers robots with "Request Rejected". When the INLABS account is set
// (secrets INLABS_EMAIL / INLABS_SENHA), the gazette comes from INLABS, the Imprensa Nacional's free
// service for programs: one ZIP of XML files per section and day, with each act's full text inside.
// Without the account (or if INLABS fails) the old in.gov.br page is tried.
const INLABS = "https://inlabs.in.gov.br/", ORIGEM = { origem: "736372697074" };
const SECOES_INLABS = { do1: "DO1", do1e: "DO1E", do2: "DO2", do3: "DO3" };
let inlabsCookie;
async function inlabsLogin() {
  if (inlabsCookie !== undefined) return inlabsCookie;
  inlabsCookie = null;
  const { INLABS_EMAIL: email, INLABS_SENHA: senha } = process.env;
  if (!email || !senha) return null;
  const r = await fetch(INLABS + "logar.php", { method: "POST", redirect: "manual", signal: AbortSignal.timeout(60000),
    headers: { ...UA, ...ORIGEM, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ email, password: senha }) });
  const c = (r.headers.getSetCookie?.() || []).map(x => x.split(";")[0]).find(x => x.startsWith("inlabs_session_cookie="));
  if (!c) throw new Error("INLABS recusou o login (confira os segredos INLABS_EMAIL e INLABS_SENHA)");
  return (inlabsCookie = c);
}
const attr = (s, n) => (s.match(new RegExp("\\b" + n + '="([^"]*)"')) || [])[1] || "";
const tag = (s, n) => ((s.match(new RegExp("<" + n + "\\b[^>]*>([\\s\\S]*?)</" + n + ">", "i")) || [])[1] || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
async function inlabsDou(secao, quando) {
  const cookie = await inlabsLogin();
  if (!cookie) return null;
  const arq = `${quando}-${SECOES_INLABS[secao]}.zip`;
  let r;
  for (let i = 1; ; i++) {
    try {
      r = await fetch(`${INLABS}index.php?p=${quando}&dl=${arq}`, { redirect: "manual", headers: { ...UA, ...ORIGEM, Cookie: cookie }, signal: AbortSignal.timeout(120000) });
      if (r.status < 500) break;
      throw new Error("HTTP " + r.status);
    } catch (e) { if (i >= 3) throw e; await sleep(3000 * i); }
  }
  if (r.status === 404) {
    if (secao === "do1") throw new Error("edição do DOU ainda não disponível no INLABS");
    return [];   // no extra edition (or no Seção 2/3) that day
  }
  if (r.status !== 200) throw new Error("INLABS HTTP " + r.status);
  const zip = Buffer.from(await r.arrayBuffer());
  if (zip.subarray(0, 2).toString() !== "PK") throw new Error("INLABS não devolveu o arquivo (sessão recusada?)");
  const pasta = join(tmpdir(), "inlabs-" + arq.replace(".zip", ""));
  await mkdir(pasta, { recursive: true });
  await writeFile(pasta + ".zip", zip);
  execFileSync("unzip", ["-o", "-qq", pasta + ".zip", "-d", pasta]);
  const xmls = execFileSync("find", [pasta, "-iname", "*.xml"], { encoding: "utf8" }).split(/\r?\n/).filter(Boolean);
  const itens = [];
  for (const x of xmls) {
    const xml = await readFile(x, "utf8");
    for (const [, a, corpo] of xml.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/g)) {
      const hier = limpa(attr(a, "artCategory")).split("/").map(s => s.trim()).filter(Boolean);
      const titulo = limpa(tag(corpo, "Identifica")) || limpa(attr(a, "name"));
      const texto = limpa(tag(corpo, "Texto"));
      const ementa = limpa(tag(corpo, "Ementa"));
      const link = attr(a, "pdfPage").replace(/&amp;/g, "&").replace(/^http:/, "https:");
      itens.push({
        id: "dou-" + (attr(a, "idMateria") || attr(a, "id")), esfera: "federal", fonte: SECOES_DOU[secao], ...(/^do[23]/.test(secao) ? { lista: true } : {}),
        tipo: limpa(attr(a, "artType")), orgao: hier[0] || "", unidade: hier.length > 1 ? hier[0] + " / " + hier.at(-1) : hier[0] || "", titulo,
        ementa: ementa || texto.replace(titulo, "").trim().slice(0, 300), url: link || "https://www.in.gov.br/leiturajornal",
        pagina: attr(a, "numberPage"), ...(/^do[23]/.test(secao) ? {} : { texto }),
      });
    }
  }
  if (secao === "do1" && !itens.length) throw new Error("arquivo do INLABS sem atos");
  return itens;
}
async function indiceDou(secao, quando) {
  try { const r = await inlabsDou(secao, quando); if (r) return r; }
  catch (e) { console.error(`INLABS ${quando} ${secao}: ${e.message}; tentando in.gov.br`); }
  const [ano, mes, d] = quando.split("-");
  const h = await (await get(`https://www.in.gov.br/leiturajornal?data=${d}-${mes}-${ano}&secao=${secao}`)).text();
  const m = h.match(/<script id="params" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) throw new Error("índice do DOU sem dados");
  return (JSON.parse(m[1]).jsonArray || []).map(x => ({
    id: "dou-" + x.urlTitle.match(/(\d+)$/)?.[1], esfera: "federal", fonte: SECOES_DOU[secao], ...(/^do[23]/.test(secao) ? { lista: true } : {}),
    tipo: x.artType, orgao: x.hierarchyList?.[0] || x.hierarchyStr,
    unidade: x.hierarchyList?.length > 1 ? x.hierarchyList[0] + " / " + x.hierarchyList.at(-1) : x.hierarchyStr, titulo: x.title || x.titulo,
    ementa: (x.content || "").replace(/\s+/g, " ").replace((x.title || "").replace(/\s+/g, " "), "").trim(), url: "https://www.in.gov.br/web/dou/-/" + x.urlTitle, pagina: x.numberPage,
  }));
}
async function dou(quando = dia, secoes = TODAS_SECOES) {
  const itens = [], falhas = [];
  for (const secao of secoes) {
    try { itens.push(...await indiceDou(secao, quando)); }
    catch (e) {
      // Without Seção 1 (or, when only a missing part is asked for, without that part) there is no day.
      const erro = String(e.message || e);
      if (secao === "do1" || !secoes.includes("do1")) throw new Error(`${erro} (${secao})`);
      console.error(`DOU ${quando} ${secao} falhou: ${erro}`);
      falhas.push({ secao, erro });
    }
  }
  const normas = itens.filter(it => !it.lista && it.texto === undefined);   // INLABS already brings the text
  const textos = await pool(normas, 4, async it => {
    const h = await (await get(it.url)).text();
    const i = h.indexOf('class="texto-dou"'); if (i < 0) return "";
    return limpa(h.slice(i, h.indexOf("</article>", i) > 0 ? h.indexOf("</article>", i) : i + 200000).replace(/^[^>]*>/, ""));
  });
  normas.forEach((it, k) => { it.texto = typeof textos[k] === "string" ? textos[k] : ""; });
  return { itens, ...(falhas.length ? { falhas } : {}) };
}

/* ---------- estadual: DOE-RS ---------- */
const RS = "https://doe-backend.pro.rs.gov.br/public/";
// Not norms: people (hiring, leave, retirement), contracts, tenders, notices and company filings.
const EXCLUIR_RS = /recursos humanos|atos de pessoal|contratos?|licita|editais|edital|conv[eê]nios|homologa|transfer[eê]ncias volunt|extratos?|atas|aviso/i;
async function doeRS() {
  const q = p => `${RS}materias/?page=${p}&tipoDiario=DOE&dataIni=${dia}&dataFim=${dia}`;
  const first = await (await get(q(1))).json();
  const total = first.collectionSize || 0, pags = Math.ceil(total / (first.pageSize || 10));
  const lista = [...first.collection];
  const resto = await pool(Array.from({ length: Math.max(0, pags - 1) }, (_, i) => i + 2), 4, async p => (await (await get(q(p))).json()).collection);
  resto.forEach(c => Array.isArray(c) && lista.push(...c));
  const normas = lista.filter(m => !EXCLUIR_RS.test(m.tipoMateria || ""));
  // the rest only from the list's 500-character snippet (a detail call each would be ~900 more requests)
  const outros = lista.filter(m => EXCLUIR_RS.test(m.tipoMateria || "")).map(m => {
    const linhas = limpa(m.texto).split("\n").map(s => s.trim()).filter(s => s && !/^ESTADO DO RIO GRANDE DO SUL$/i.test(s));
    if (/prefeitura municipal|munic[íi]pio de/i.test(linhas.slice(0, 3).join(" ")) && !/lajeado/i.test(linhas.join(" "))) return null;
    const titulo = linhas.find(s => /\bn[º°o]\.?\s*\d|^(contrato|extrato|edital|aviso|termo|portaria|ata|s[úu]mula)/i.test(s) && s.length < 200) || linhas[0] || m.tipoMateria;
    return { id: "rs-" + m.id, esfera: "estadual", fonte: "DOE-RS", lista: true, tipo: m.tipoMateria, orgao: "", titulo: titulo.slice(0, 200),
      ementa: linhas.filter(s => s !== titulo).join(" ").slice(0, 250), url: "https://www.diariooficial.rs.gov.br/materia?id=" + m.id };
  }).filter(Boolean);
  const det = await pool(normas, 4, async m => (await get(RS + "materias/" + m.id)).json());
  // Other cities also publish in the state gazette; only Lajeado's are kept (its own gazette is read below anyway).
  const fora = (m, k) => det[k]?.tipoEntidade === "PREFEITURA" && !/lajeado/i.test(det[k].nomeEntidade || "");
  return { total, itens: normas.map((m, k) => {
    if (fora(m, k)) return null;
    const d = det[k] && !det[k].erro ? det[k] : {};
    const texto = limpa(d.conteudo || m.texto);
    const linhas = texto.split("\n").map(s => s.trim()).filter(s => s && !/^ESTADO DO RIO GRANDE DO SUL$/i.test(s));
    // title: the act's own heading ("DECRETO Nº 58.123, DE ...", "Portaria SES nº 512/2026"), not the
    // department name that usually comes first
    const topo = linhas.slice(0, 10);
    const titulo = topo.find(s => /^(LEI|DECRETO|PORTARIA|RESOLU|INSTRU|DELIBERA|ORDEM|ATO|PARECER|S[ÚU]MULA|EMENDA|EDITAL|ATA|AVISO|NOMEA)/i.test(s) && s.length < 200)
      || topo.find(s => /\bn[º°o]\.?\s*\d/i.test(s) && s.length < 200) || topo.find(s => s !== s.toUpperCase()) || linhas[0] || m.tipoMateria;
    return { id: "rs-" + m.id, esfera: "estadual", fonte: "DOE-RS", tipo: d.nomeTipoMateria || m.tipoMateria, orgao: d.nomeEntidade || "",
      unidade: d.nomeEntidadeCliente || "", titulo: titulo.slice(0, 200), ementa: linhas.filter(s => s !== titulo).slice(0, 3).join(" ").slice(0, 400),
      url: "https://www.diariooficial.rs.gov.br/materia?id=" + m.id, texto };
  }).filter(Boolean).concat(outros) };
}

/* ---------- municipal: Lajeado ---------- */
const GRP = "https://grp.lajeado.rs.gov.br";
async function lajeado() {
  const jar = {};
  const req = async (url, opt = {}) => {
    const r = await fetch(url, { ...opt, redirect: "manual", signal: AbortSignal.timeout(90000), headers: { ...UA, Cookie: Object.entries(jar).map(([k, v]) => k + "=" + v).join("; "), ...(opt.headers || {}) } });
    for (const c of r.headers.getSetCookie?.() || []) { const kv = c.split(";")[0], i = kv.indexOf("="); jar[kv.slice(0, i)] = kv.slice(i + 1); }
    if (r.status >= 300 && r.status < 400) return req(new URL(r.headers.get("location"), url).href);
    if (!r.ok) throw new Error("HTTP " + r.status);
    return { r, url };
  };
  const action = (h, url) => new URL(h.match(/<form id="form"[^>]*action="([^"]+)"/)[1].replace(/&amp;/g, "&"), url).href;
  const campos = h => Object.fromEntries([...h.slice(h.indexOf('<form id="form"'), h.indexOf("</form>", h.indexOf('<form id="form"'))).matchAll(/<input[^>]*>/g)]
    .map(m => [m[0].match(/name="([^"]+)"/)?.[1], (m[0].match(/value="([^"]*)"/) || [, ""])[1], m[0]]).filter(x => x[0] && !/type="(submit|button|checkbox)"/.test(x[2])).map(x => [x[0], x[1]]));
  const post = (url, f) => req(url, { method: "POST", body: new URLSearchParams(f), headers: { "Content-Type": "application/x-www-form-urlencoded" } });
  // The service page is a launcher that posts itself into the gazette program.
  const start = GRP + "/erp/acessoexterno/programaAcessoExterno.faces?codigo=704084";
  let { r, url } = await req(start); let h = await r.text();
  // The two hidden fields are found by their class: their generated names (form:j_id_..) change
  // whenever the city updates the system.
  const campo = cls => h.match(new RegExp(`<input[^>]*name="([^"]+)"[^>]*class="${cls}"`))?.[1];
  if (!campo("parametros") || !campo("urlOriginal")) throw new Error("formulário de entrada mudou");
  ({ r, url } = await post(action(h, url), { [campo("parametros")]: "{codigo=704084}", [campo("urlOriginal")]: start, "form:acao": "acao", form_SUBMIT: "1", "javax.faces.ViewState": h.match(/name="javax.faces.ViewState" value="([^"]*)"/)[1] }));
  const lista = await r.text(), listaUrl = url;
  const eds = [...lista.matchAll(/id="(form:[^"]+)"[^>]*rel="diarioOficialEdicao"[\s\S]*?title="Edi[^"]{1,20}o (\d+)"[\s\S]*?>(\d\d)\/(\d\d)\/(\d{4})<[\s\S]*?class="badge[^"]*">([^<]*)</g)]
    .map(m => ({ link: m[1], numero: m[2], data: `${m[5]}-${m[4]}-${m[3]}`, tipo: m[6], registro: m[1].match(/:(\d+):/)[1] }));
  if (!eds.length) throw new Error("lista de edições vazia");
  const doDia = eds.filter(e => e.data === dia);
  const itens = [];
  for (const e of doDia) {
    // each edition opens from the list page, so the list is loaded again for the next one
    const { r: r0, url: u0 } = itens.length ? await post(action(lista, listaUrl), campos(lista)) : { r: null, url: listaUrl };
    const base = r0 ? await r0.text() : lista;
    ({ r, url } = await post(action(base, u0), { ...campos(base), "form:_idcl": e.link, identificador: "diarioOficialEdicao", registro: e.registro }));
    const pag = await r.text();
    const src = pag.match(/(?:src|data)="([^"]*MediaOutputResource[^"]*)"/)?.[1]?.replace(/&amp;/g, "&");
    if (!src) throw new Error("PDF da edição " + e.numero + " não encontrado");
    const pdf = Buffer.from(await (await req(new URL(src, url).href)).r.arrayBuffer());
    const f = join(tmpdir(), `lajeado-${e.numero}.pdf`);
    await writeFile(f, pdf);
    const txt = execFileSync("pdftotext", ["-layout", "-enc", "UTF-8", f, "-"], { maxBuffer: 64 << 20 }).toString("utf8")
      .split("\n").filter(l => !/Di[áa]rio Oficial Eletr[ôo]nico Edi[çc][ãa]o \d+ +P[áa]gina/.test(l)).join("\n");
    itens.push(...atosLajeado(txt, e));
  }
  return { edicoes: doDia.map(e => `${e.numero} (${e.tipo})`), itens };
}
// Splits an edition's text at each act heading ("DECRETO Nº 14.449, DE 27 DE OUTUBRO DE 2026.").
function atosLajeado(txt, ed) {
  const re = /^\s*((?:LEI(?: COMPLEMENTAR| MUNICIPAL)?|DECRETO(?: LEGISLATIVO)?|PORTARIA|RESOLU[ÇC][ÃA]O|INSTRU[ÇC][ÃA]O NORMATIVA|EDITAL|AVISO|EXTRATO|ATA|ERRATA|RETIFICA[ÇC][ÃA]O|TERMO|ORDEM DE SERVI[ÇC]O)\b[^\n]{0,120}?N[º°o.]*\s*[\d.\/-]+[^\n]*)$/gmi;
  const heads = [...txt.matchAll(re)];
  const url = "https://www.lajeado.rs.gov.br/servico/704084/4975?titulo=Di%C3%A1rio+Oficial+Eletr%C3%B4nico";
  if (!heads.length) return [{ id: `laj-${ed.numero}`, esfera: "municipal", fonte: "DOM Lajeado", tipo: "Edição", orgao: "Prefeitura de Lajeado",
    titulo: `Edição ${ed.numero}`, ementa: "", url, texto: txt.trim() }];
  return heads.map((m, k) => {
    const corpo = txt.slice(m.index, heads[k + 1]?.index ?? txt.length);
    const linhas = corpo.split("\n").map(s => s.trim()).filter(Boolean);
    const titulo = linhas[0].replace(/\s+/g, " ");
    // the summary is the indented block right after the heading, before "A PREFEITA..." / "DECRETA"
    const ementa = linhas.slice(1, 8).join(" ").split(/\b(A PREFEITA|O PREFEITO|O PRESIDENTE|A PRESIDENTE|DECRETA|FAZ SABER)\b/)[0].trim().slice(0, 400);
    return { id: `laj-${ed.numero}-${k + 1}`, esfera: "municipal", fonte: `DOM Lajeado ed. ${ed.numero}`, tipo: titulo.split(/\s+N/)[0].replace(/\s+/g, " "),
      orgao: "Prefeitura de Lajeado", titulo, ementa, url, texto: linhas.join("\n") };
  });
}

/* ---------- files ---------- */
const dir = new URL("../relatorios/leis/", import.meta.url);
const lerJson = u => readFile(u, "utf8").then(JSON.parse).catch(() => null);
const resumoFonte = (res, lst) => ({ ok: true, atos: lst.filter(i => !i.lista).length, lista: lst.filter(i => i.lista).length, ...(res.total != null ? { publicados: res.total } : {}), ...(res.edicoes ? { edicoes: res.edicoes } : {}), ...(res.falhas ? { falhas: res.falhas } : {}) });
// coleta.json and textos/ of one day, in the folder given (the current day, or a recovered one).
async function gravar(base, quando, fontes, itens, extra = {}) {
  const esferas = ["federal", "estadual", "municipal"].filter(e => fontes[e]);
  await mkdir(new URL("textos/", base), { recursive: true });
  for (const esf of esferas) {
    const t = itens.filter(i => i.esfera === esf && !i.lista).map(i => `=== ${i.id} ===\n${i.titulo}\n${(i.texto || i.ementa || "").slice(0, MAX_TEXTO)}${(i.texto || "").length > MAX_TEXTO ? "\n[… texto cortado; íntegra no link]" : ""}\n`).join("\n");
    await writeFile(new URL(`textos/${esf}.txt`, base), t);
  }
  // One line per act, for the analysis to pick what deserves a full read (the full index is too big).
  const linha = i => [i.id, i.tipo, i.unidade || i.orgao, i.titulo, (i.ementa || "").replace(/\s+/g, " ").slice(0, 250)].map(x => String(x || "").replace(/\s*\|\s*/g, " / ")).join(" | ");
  await writeFile(new URL("textos/triagem.txt", base), [`Atos normativos publicados em ${quando} — id | tipo | órgão | título | começo do texto`,
    ...esferas.flatMap(e => [``, `## ${e.toUpperCase()} (${itens.filter(i => i.esfera === e && !i.lista).length})${fontes[e]?.ok === false ? " — FONTE FALHOU: " + fontes[e].erro : ""}`, ...itens.filter(i => i.esfera === e && !i.lista).map(linha)])].join("\n") + "\n");
  const index = { data: quando, coletado_em: new Date().toISOString(), ...extra, fontes,
    itens: itens.map(({ texto, ...i }) => ({ ...i, unidade: i.unidade && i.unidade !== i.orgao ? i.unidade : undefined,
      ementa: (i.ementa || "").replace(/\s+/g, " ").slice(0, i.lista ? 250 : 400), cats: categorias(i), ...(i.lista ? {} : { tamanho: (texto || "").length }) })) };
  await writeFile(new URL("coleta.json", base), JSON.stringify(index, null, 1));
}

/* ---------- days that failed ---------- */
const JANELA = 7;   // days a failed day is tried again
const lerPendentes = async () => (await lerJson(new URL("pendentes.json", dir))) || {};
const gravarPendentes = p => writeFile(new URL("pendentes.json", dir), JSON.stringify(Object.fromEntries(Object.entries(p).sort()), null, 1) + "\n");
const faltaExtra = falhas => falhas?.find(f => f.secao === "do1e");

async function recuperar() {
  // The day of the normal collection ("now minus 9 hours", as in the workflow) and later ones are left to it.
  const principal = dataBrasilia(new Date(Date.now() - 9 * 3600e3));
  const limite = dataBrasilia(new Date(Date.now() - JANELA * 86400e3));
  const pend = await lerPendentes(), inicio = Date.now();
  for (const quando of Object.keys(pend).sort()) {
    if (!/^\d{4}-\d\d-\d\d$/.test(quando) || quando < limite) { console.log(`${quando}: mais de ${JANELA} dias sem conseguir ler; desistindo`); delete pend[quando]; await gravarPendentes(pend); continue; }
    if (quando >= principal) continue;
    const pasta = new URL(`atrasados/${quando}/`, dir);
    if (existsSync(new URL("coleta.json", pasta))) { console.log(`${quando}: recuperação anterior ainda não foi enviada; fica para depois`); continue; }
    if (Date.now() - inicio > 12 * 60e3) { console.log("tempo esgotado; o restante fica para a próxima vez"); break; }
    const secoes = pend[quando].secoes?.length ? pend[quando].secoes : TODAS_SECOES;
    try {
      const res = await dou(quando, secoes);
      const normas = res.itens.filter(i => !i.lista);
      // The index may come back before the acts' pages do: without the texts there is nothing to analyse.
      if (normas.filter(i => !i.texto).length > normas.length / 2) throw new Error("textos dos atos indisponíveis");
      if (normas.length) await gravar(pasta, quando, { federal: resumoFonte(res, res.itens) }, res.itens, { recuperado: true, ...(secoes.includes("do1") ? {} : { parcial: true }) });
      const extra = faltaExtra(res.falhas);
      if (extra) pend[quando] = { secoes: ["do1e"], erro: extra.erro }; else delete pend[quando];
      console.log(`${quando}: recuperado, ${normas.length} atos normativos`);
    } catch (e) {
      pend[quando] = { secoes, erro: String(e.message || e) };
      console.error(`${quando}: ainda sem leitura: ${e.message || e}`);
    }
    await gravarPendentes(pend);
  }
}

/* ---------- run ---------- */
if (recuperando) {
  await recuperar();
  process.exit(0);
}
await mkdir(dir, { recursive: true });
const fontes = {}, itens = [];
for (const [nome, fn] of [["federal", () => dou()], ["estadual", doeRS], ["municipal", lajeado]]) {
  try {
    const res = await fn(), lst = Array.isArray(res) ? res : res.itens;
    itens.push(...lst);
    fontes[nome] = resumoFonte(res, lst);
    console.log(nome, lst.length);
  } catch (e) { fontes[nome] = { ok: false, erro: String(e.message || e) }; console.error(nome, "falhou:", e.message || e); }
}
// A federal gazette (or its extra edition) that could not be read waits to be tried again.
const pend = await lerPendentes();
const anterior = await lerJson(new URL("coleta.json", dir));
const jaLido = (await lerJson(new URL(`historico/${dia}.json`, dir)))?.fontes?.federal?.ok === true
  || (!itens.length && anterior?.data === dia && anterior.fontes?.federal?.ok === true);
const extra = faltaExtra(fontes.federal.falhas);
if (fontes.federal.ok && !extra) delete pend[dia];
else if (!jaLido) pend[dia] = extra ? { secoes: ["do1e"], erro: extra.erro } : { secoes: TODAS_SECOES, erro: fontes.federal.erro };
await gravarPendentes(pend);
// Weekends and holidays usually have nothing: keep the previous day's files, so the routine and the
// e-mail find a day already done and stop.
if (!itens.length) { console.log(`coleta de ${dia}: nada publicado; arquivos anteriores mantidos`); process.exit(0); }
await gravar(dir, dia, fontes, itens);
console.log(`coleta de ${dia}: ${itens.length} atos`);
if (!Object.values(fontes).some(f => f.ok)) process.exit(1);
