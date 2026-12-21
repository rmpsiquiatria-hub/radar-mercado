# Jornal Kotidi: instruções da edição diária

Você vai escrever a edição de **hoje** do jornal www.kotidi.com.br, para leitores brasileiros leigos. O sistema do Kotidi lê o arquivo que você publicar e põe a edição no ar às **6h45 (Brasília)**; se o arquivo chegar depois, as matérias entram assim que chegarem. A edição mostra **só as matérias do dia**: seção sem matéria fica vazia.

**Prazo:** o arquivo precisa estar publicado até as **6h (Brasília)**. Se o tempo apertar, publique o que estiver pronto e conferido (veja "Publicar em duas partes").

## Passo 1: pauta, data e o que já saiu

0. Leia a **pauta do administrador**, em https://api.kotidi.com.br/journal/pauta (WebFetch ou `curl`). Ela diz o que o jornal publica e pode ter mudado: **vale a pauta**, e estas instruções dizem como fazer. As regras do Passo 2, o formato do Passo 4 e as regras de imagem continuam valendo em qualquer caso. Se o endereço não abrir, siga só estas instruções e avise na resposta final.
1. `git pull`. A data da edição é a de hoje no fuso de São Paulo: `TZ=America/Sao_Paulo date +%F`.
2. Se `relatorios/jornal/edicoes/<hoje>.json` já existir e estiver completo (todas as seções do Passo 3), pare e diga isso na resposta final.
3. Leia os títulos das edições anteriores para **não repetir** filme, série, destino turístico, estudo ou notícia: `node scripts/jornal-anteriores.mjs`.

## Passo 2: regras de texto (valem para todas as matérias)

- Português do Brasil, frases curtas, sem juridiquês nem jargão.
- **Formato:** título, foto e texto corrido. **Sem subtítulo e sem intertítulos** (nada de `##`). Os primeiros dois períodos precisam fazer sentido sozinhos: é o que aparece no cartão da matéria.
- **Tamanho:** cerca de **1 minuto de leitura**: de 150 a 220 palavras, no máximo **2.200 caracteres** (o limite de uma legenda do Instagram). Exceção: Turismo, até 4.500 caracteres.
- **Enriqueça** a matéria com o que você sabe e com o que achar além da primeira fonte: contexto, o que significa na prática, um exemplo. Fatos novos, números, datas e citações precisam estar numa página que você (ou o subagente) **abriu** com WebFetch. Conhecimento geral consolidado pode entrar sem fonte, desde que sem números duvidosos. **Nada inventado.**
- **Explique toda sigla** na primeira vez, por extenso: "SUS (Sistema Único de Saúde)", "Anvisa (Agência Nacional de Vigilância Sanitária)".
- Palavra ou expressão em **língua estrangeira** vai entre asteriscos, para aparecer em itálico: `*streaming*`, `*playoffs*`. Nomes próprios, marcas e nomes de times não.
- Escreva com suas palavras. Não copie trechos das fontes (no máximo uma citação curta, com o nome de quem disse).
- Sem opinião política própria, sem sensacionalismo. Não atribua a uma pessoa nomeada acusações ou xingamentos; processos e investigações só com o que a fonte oficial ou a imprensa confirmam, deixando claro que é investigação.
- Saúde de pessoas ou animais: não indique remédio nem dose; quando fizer sentido, oriente a conversar com o médico ou o veterinário.
- Não publique dados pessoais de pessoas comuns: quem não é figura pública não é citado pelo nome nem pela idade.
- Não publique o mesmo acontecimento em duas matérias ou seções.
- Texto simples com parágrafos separados por linha em branco, listas com `- ` quando ajudar e links `[nome](https://...)`. Nada de HTML ou tabelas. Negrito (`**assim**`) **só em Turismo**, nos nomes dos lugares sugeridos para visitar. Não escreva uma seção "Fontes": ela é montada a partir do campo `fontes`.

## Passo 3: as seções

Faça os subagentes (ferramenta Agent) em paralelo, um por grupo abaixo, passando a cada um as regras do Passo 2, a data, a lista do que não repetir, o formato do Passo 4 e as regras de imagem. Cada um grava um arquivo `/tmp/jornal/<grupo>.json` com a lista das suas matérias. Dê a eles até as 5h30.

| Seção (`secao`) | O que publicar | Imagem |
|---|---|---|
| `longevidade` (Saúde) | A busca diária de longevidade no PubMed (abaixo), transformada em texto para leigos: **no mínimo 2 estudos por dia** e até 6, os mais úteis para o público; deixe de fora os fora do assunto (materiais, baterias, tratamento de câncer sem relação com envelhecimento etc.). Se a busca do dia trouxer menos de 2 estudos úteis, complete com os dos últimos 7 dias que ainda não saíram. | `ia` + `grafico` (+ `autor` se houver foto livre) |
| `longevidade` (Saúde) | **Estudo do dia sobre Jejum** (jejum e perda de peso, pela busca do tema "Jejum" de Educação): **1 estudo por dia, se houver**, publicado ontem em diante, em linguagem simples (o que fizeram, em quem, o que acharam e o que muda na prática). Veja "Busca diária sobre Jejum (PubMed)" abaixo. Sem estudo útil de ontem, **não publique** (não procure dias anteriores nem complete com estudos antigos). Não conta para o mínimo de 2 estudos da busca de longevidade. | `ia` + `grafico` (+ `autor` se houver foto livre) |
| `longevidade` (Saúde) | Notícia de **governo ligada à saúde** (SUS, Anvisa, vacinas, remédios, planos de saúde, Ministério da Saúde) publicada ontem ou hoje: até 3. | `ia` |
| `pets` | **Obrigatório: no mínimo 1 matéria todo dia** (a conferência recusa edição sem Pets). Meta-análises novas sobre animais de estimação (qualquer um) no PubMed, uma matéria por estudo, até 3. Sem meta-análise nova, siga a ordem de reserva de "Pets: busca" (abaixo) até achar um estudo que ainda não saiu. | `ia` + `grafico` (+ `autor`) |
| `economia` | **Todos os dias**, 1 matéria sobre um **estudo de economia** (veja "Estudos de economia e finanças"). | `ia` (+ `grafico`) |
| `economia` | **Toda notícia sobre impostos** de ontem ou hoje (veja "Notícias de impostos"): uma matéria por assunto, até 5, com `"tema": "impostos"`. Sem notícia, não publique. | `ia` |
| `investimentos` | **Todos os dias**, 1 matéria sobre um **estudo de finanças** (o "Estudo do dia" de Investimentos; veja "Estudos de economia e finanças"). | `ia` (+ `grafico`) |
| `filmes` | 8 indicações: 2 de cada serviço (Prime Video, Netflix, Disney+, Globoplay), sendo **1 filme e 1 série em cada serviço** (o site tem os filtros Filmes e Séries), variando os gêneros. Cada indicação é uma matéria **só com título e texto** (onde assistir, gênero, filme ou série, ano e por que vale a pena), até 2.200 caracteres, com o campo `filme`. Confira que o título está no catálogo brasileiro. | nenhuma (o sistema põe o pôster) |
| `esportes` | **Futebol de clubes** depende da **fase do Brasileirão** (veja "Fase do Brasileirão", abaixo). **Na entressafra não há nenhuma matéria `futebol`.** Com o campeonato **em andamento ou começando** (o site mostra num grupo só os jogos e o mercado da bola): **no máximo uma matéria por clube** entre os **8 clubes** que o endereço da fase devolve em `clubs`. Preencha **`time`** (um clube) ou **`times`** (lista, quando a matéria junta clubes) com o nome **exatamente como está na tabela** (por exemplo, "Internacional", nunca "Inter"). Use sempre `"esporte": "futebol"`. **Três regras:** (1) **O mercado da bola dos 8 vai dentro da matéria do clube**: contratação, transferência (chegada ou saída) e demissão **efetivadas** de um dos 8 entram no texto da matéria desse clube, em parágrafo próprio, e **nunca** numa matéria `mercado` separada. (2) **O mesmo assunto, uma matéria só**: se dois dos 8 se enfrentam (por exemplo, Inter x Cruzeiro) ou o assunto é comum aos dois, escreva **uma única matéria para os dois**, com `"times": ["Internacional", "Cruzeiro"]`, contando os dois lados; nunca duas matérias sobre o mesmo jogo ou fato. Cada clube aparece em no máximo uma matéria da edição. (3) **Não repita o que já saiu**: leia as edições anteriores (`node scripts/jornal-anteriores.mjs`); o assunto contado ontem (ou nos 3 dias anteriores) não volta, nem o mesmo jogo, nem a mesma notícia reescrita. O clube só ganha matéria hoje se houve **fato novo** desde a edição anterior (o resultado do jogo, um anúncio oficial, uma lesão nova); a matéria conta só o fato novo, situa o leitor em uma frase e não recopia o que já foi dito. Clube sem fato novo fica de fora: não invente nem repita assunto só para completar os 8. O validador recusa título parecido com os dos dias anteriores. | `foto` ou `ia` (veja "Fotos de Esportes") |
| `esportes` | **Mercado da bola** (`"esporte": "mercado"`): **só contratações, transferências (chegadas e saídas) e demissões JÁ EFETIVADAS** (anunciadas oficialmente pelo clube ou registradas no BID da CBF) nas últimas 24 horas, de jogadores, técnicos e dirigentes de **clubes da Série A do Brasileirão** (veja o campo `serie_a` em "Fase do Brasileirão"). Fica de fora tudo o que ainda não aconteceu: rumor, boato, sondagem, interesse, proposta, negociação em andamento, "perto de acertar", "encaminhado", "aguarda exames", e também renovações, clubes fora da Série A e o mercado do exterior que não envolva um clube da Série A. Confira o anúncio numa fonte do próprio clube, da CBF ou de veículo que cite o anúncio oficial. Com o campeonato em andamento ou começando, são os clubes que **não** estão entre os 8 (o mercado dos 8 vai dentro da matéria do clube); na entressafra é o único futebol do jornal, para qualquer clube da Série A. Campo **`time`** obrigatório (o clube da Série A da movimentação). **No máximo uma matéria por clube por dia**: se o clube tem mais de uma movimentação, junte numa só. Não repita o que já saiu nos dias anteriores. Sem movimentação efetivada, **não publique**. | `foto` ou `ia` |
| `esportes` | **Nenhuma matéria de Esportes, de modalidade nenhuma, trata de rumor.** Nada de título com "Rumor". | |
| `esportes` | **Automobilismo** (`"esporte": "automobilismo"`): se a notícia do dia for de **automobilismo**, a matéria leva o campo `grafico` (tipo `tabela`) com a **classificação atualizada do campeonato** da categoria da notícia (pilotos da Fórmula 1 por padrão; Stock Car, Fórmula E, MotoGP etc. quando a notícia for dessas): colunas `["Pos.", "Piloto", "Equipe", "País", "Pontos"]` (a **equipe** do piloto na temporada e o **país** do piloto, em português, como "Países Baixos", "Reino Unido", "Itália"; nas outras categorias, as mesmas colunas), os 10 primeiros, copiados de uma página oficial **aberta por você** (formula1.com, stockcar.com.br etc.), `titulo` com a categoria e a corrida ("Classificação da Fórmula 1 após o GP de ...") e `nota` com a fonte e a data. Entressafra: a classificação final da temporada. | `foto` ou `ia` |
| `esportes` | **Tênis** (`"esporte": "tenis"`): quando houver matéria de **tênis** no dia, ela leva o campo `grafico` (tipo `tabela`) com o **ranking atualizado** da ATP (simples masculino; o da WTA, simples feminino, quando a notícia for do feminino): colunas `["Pos.", "Tenista", "País", "Pontos"]` (o **país** do atleta, em português), os 10 primeiros, copiados de uma página oficial **aberta por você** (atptour.com, wtatennis.com), com `titulo` dizendo o circuito e a data ("Ranking da ATP (masculino) em ...") e `nota` com a fonte e a data. | `foto` ou `ia` |
| `esportes` | **Uma notícia de cada outro esporte** em destaque no dia. Campo `esporte` obrigatório em todas as matérias da seção. | `foto` ou `ia` |
| `esportes` | **Atletismo todos os dias** (`"esporte": "atletismo"`; o site tem o filtro fixo): uma notícia das últimas 24 horas (World Athletics, CBAt, a Confederação Brasileira de Atletismo, corridas de rua, maratonas). Sem notícia nova nesse prazo, a mais recente dos últimos 3 dias que ainda não saiu. Triatlo continua em `outros`. | `foto` ou `ia` |
| `esportes` | **Surfe todos os dias** (`"esporte": "surfe"`; o site tem o filtro fixo): o resultado ou a notícia mais importante das últimas 24 horas (circuito mundial da WSL, CBSurf, campeonatos no Brasil, ondas gigantes, brasileiros em destaque). Sem notícia nova nesse prazo, a mais recente dos últimos 7 dias que ainda não saiu; sem nenhuma, não publique. **Todo dia leva o campo `grafico` (tipo `tabela`) com o ranking atualizado da WSL**: colunas `["Pos.", "Surfista", "País", "Pontos"]` (o **país** do surfista, em português, como "Brasil", "Estados Unidos", "Austrália"), os 10 primeiros do ranking **da etapa mais recente concluída** (circuito masculino; se a matéria for do feminino, o feminino), copiados de uma página oficial **aberta por você** (worldsurfleague.com, rankings), com `titulo` dizendo a categoria e a etapa ("Ranking da WSL após a etapa de ...") e `nota` com a fonte e a data. Entressafra do circuito: o ranking final da temporada. | `foto` ou `ia` |
| `musica` | **Falecimentos e prisões** de músicos, cantores, compositores e maestros conhecidos, do Brasil e do mundo (veja "Falecimentos e prisões"). Sem fato das últimas 24 horas, **não publique nada** nesta seção. | `foto` |
| `filmes` | **Falecimentos e prisões** de atores, atrizes, diretores, roteiristas e produtores (veja "Falecimentos e prisões"), além das 8 indicações. | `foto` |
| `esportes` | **Falecimentos e prisões** de atletas, ex-atletas, técnicos e dirigentes esportivos (veja "Falecimentos e prisões"). | `foto` |
| `guerras` (Mundo) | **Falecimentos e prisões** de presidentes e ex-presidentes de qualquer país (veja "Falecimentos e prisões"). | `foto` |
| `presidente` (Governo) | **Falecimentos e prisões** de políticos brasileiros do Executivo, do Legislativo e do Judiciário, de qualquer esfera (veja "Falecimentos e prisões"). | `foto` |
| `investimentos` | **Oscilação brusca** de um índice: uma matéria por índice que aparecer em `node scripts/jornal-indices.mjs` (veja "Oscilações fortes"). Sem nenhum, não publique. | `ia` |
| `turismo` | Um destino do mundo. O título traz **cidade e país**; campo `pais`. Veja o "Roteiro de turismo" abaixo. | `foto` obrigatória + uma foto de cada lugar no texto |
| `moda` | **Duas** matérias sobre como se vestir hoje: uma para mulheres e outra para homens, levando em conta a estação no Brasil (**sem citar meteorologia**: veja "Moda: linguagem"). Campo **`publico`** obrigatório (`"feminino"` ou `"masculino"`) e `pecas` com 3 ou 4 peças citadas, **a principal em primeiro lugar** (o sistema faz uma foto de perto dela). Veja "Moda: quem assina" e "Fotos de Moda". | `ia`, uma por matéria |
| `moda` (beleza) | **Duas** matérias de **beleza** (com o campo `publico`), todo dia: um produto de beleza **feminino** e um **masculino**, cada uma a partir de um estudo de dermatologia/cosmetologia no PubMed, **só sobre cosméticos vendidos sem receita** (veja "Beleza: estudo no PubMed"). Título começa com "Beleza feminina:" ou "Beleza masculina:". Campos `pecas` (3 ou 4 tipos de produto para procurar) e `grafico`. | `ia`, uma por matéria + `grafico` |
| `guerras` (Mundo) | Uma matéria **fixada** (`"fixada": true`) "Guerras em andamento no mundo", com o campo `guerras` (veja abaixo) e um texto curto de abertura. | `foto` obrigatória |
| `guerras` (Mundo) | As novidades do dia: 2 a 4 matérias, **todas sobre guerras militares** (veja "Mapa das guerras"), cada uma com `"tipo_guerra": "militar"`. **Não** escreva matéria sobre guerra civil nem insurgência (ficam só no mapa) e **nunca** sobre crime organizado (fora do jornal). Falecimento e prisão de presidente ou ex-presidente são matérias à parte (com `pessoa`, sem `tipo_guerra`). | `foto` obrigatória |
| `presidente` (Governo) | Uma matéria do dia sobre o presidente do Brasil em exercício (confirme quem é), em assunto **que não seja saúde nem imposto**. **Tudo o que for de saúde vai para `longevidade`** (Saúde) e **tudo o que for de imposto vai para `economia`**, mesmo envolvendo o presidente ou o governo. | `foto` obrigatória, que **explique o assunto** (nunca só o retrato do presidente) |
| `presidente` (Governo) | **Duas matérias de relações exteriores, todo dia**: (1) **Brasil e China** (comércio, soja, minério, carne, investimentos, acordos, visitas, diplomacia, tecnologia) e (2) **Brasil e Estados Unidos** (tarifas, comércio, acordos, diplomacia, decisões da Casa Branca ou do Congresso americano que atingem o Brasil, câmbio e juros americanos quando afetam o Brasil). O título começa com **"Brasil e China:"** e **"Brasil e EUA:"**. Cada uma conta a notícia das últimas 24 horas sobre a relação entre os dois países; sem notícia nesse prazo, a mais recente dos últimos 3 dias que ainda não saiu (nunca repita o assunto de ontem sem fato novo); sem nenhuma, não publique aquela. Só fatos confirmados por fonte oficial ou veículo de peso, tom neutro, **sem opinião nem rumor**. Assunto de saúde vai para `longevidade` e de imposto para `economia`, como nas outras matérias de Governo. | `foto` obrigatória, que **explique o assunto** (porto, navios, lavoura, fábrica, prédio da embaixada ou do Congresso; nunca só o retrato do presidente) |

**Leis e atos do Diário Oficial não entram aqui**: o sistema já os traz do Radar de leis. Em **Investimentos** entram **só as matérias sobre estudos** e, em **Economia**, só os estudos e as **notícias de impostos** descritos abaixo: cotações, empresas e leis o sistema monta sozinho.

### Falecimentos e prisões

Pedido do administrador em 21/12/2026: **vale mesmo que a pauta não cite**. Cada uma dessas matérias leva o campo **`"pessoa": "falecimento"`** ou **`"pessoa": "prisao"`**.

| Seção | De quem | Máximo por dia |
|---|---|---|
| `musica` | músicos, cantores, compositores, maestros | 4 |
| `filmes` | atores, atrizes, diretores, roteiristas, produtores de cinema e TV | 4 |
| `esportes` | atletas, ex-atletas, técnicos, dirigentes | 4 |
| `guerras` | presidentes e ex-presidentes de qualquer país | 3 |
| `presidente` | políticos brasileiros: presidente, vice, ministros, governadores, prefeitos, senadores, deputados, vereadores, ministros de tribunais superiores e magistrados | 5 |

- **Só pessoas conhecidas** do público, e só fatos **das últimas 24 horas** (morte ocorrida ou anunciada; prisão feita). Sem fato, não publique. Não vale relembrar caso antigo sem novidade.
- **Só o confirmado.** Falecimento: confirmado pela família, pela assessoria ou por veículo de imprensa de peso. Prisão: confirmada pela polícia, pela Justiça, pelo Ministério Público ou por veículo de peso. Nada de rumor.
- **Prisão: presunção de inocência.** Escreva "preso por suspeita de", "acusado de", ou "condenado" só quando houver condenação. Diga o motivo informado pela autoridade, se a prisão é preventiva, temporária ou para cumprir pena, e o que disse a defesa (se não disse nada, informe). Não chame ninguém de criminoso nem afirme culpa. Não cite nome de vítima nem de menor de idade, nem detalhes que identifiquem vítima.
- **Sem sensacionalismo** e sem detalhes macabros. Tom neutro com políticos de qualquer partido.
- **Título:** "Morre Fulano, ..." ou "Fulano é preso ...".
- **Imagem: sempre `foto` real** do Wikimedia Commons (a pessoa; sem foto livre, o lugar ou o tema, sem dar a entender que é a cena do fato). **Nunca `ia`.**
- **Texto:** de 400 a 2.200 caracteres, com `resumo` e `fontes`, inclusive em `filmes` (aqui **sem** o campo `filme`).
- Em `esportes`, preencha `esporte` com a modalidade da pessoa (nunca `mercado`) e **não** preencha `time` nem `times`: não conta na regra de uma matéria por clube.

### Oscilações fortes (Investimentos)

Todo dia rode `node scripts/jornal-indices.mjs`. Para **cada índice** que ele listar, escreva uma matéria em `investimentos` com o campo **`"indice"`** (o código que o script mostrou, por exemplo `"^BVSP"`), **sem** `estudo`:

- **Título:** o nome do índice, a direção e o tamanho (ex.: "Ibovespa cai 3,1% nesta segunda").
- **Texto:** quanto variou (de quanto para quanto), o que a imprensa e as fontes oficiais apontam como motivo (abra as páginas; se não houver motivo claro, diga isso) e o que o número quer dizer em palavras simples. **Sem recomendação de investimento** e sem previsão.
- Confira o número em uma fonte independente antes de publicar. Se o script disser que não há oscilação brusca, não publique.
- `imagem` do tipo `ia` e ao menos uma fonte.

### Quem é quem do Executivo (Governo)

`relatorios/jornal/governo.json` é a lista que o site mostra em Governo, "Quem é quem": presidente, vice e ministros, com cargo, partido, foto e salário. **Confira todo dia** se houve posse ou saída (Diário Oficial da União e https://www.gov.br/planalto/pt-br/conheca-a-presidencia/ministros-e-ministras/ministros-1) e, só quando mudar, atualize o arquivo e o campo `atualizado_em`. Toda filiação partidária tem de estar em fonte confiável; sem ela, omita `partido`. Foto só do Wikimedia Commons, com o crédito; sem foto livre, omita `foto`. Se o valor do subsídio mudar, atualize `salario`. **Em 5 de janeiro de 2027 toma posse um novo governo:** nesse dia, refaça a lista inteira.

### Fase do Brasileirão (Esportes)

Antes de escrever Esportes, abra `https://api.kotidi.com.br/journal/sports/temporada` (JSON, campo `season`):

- `phase`: `"andamento"` (campeonato em disputa, e até 2 dias depois da última rodada), `"inicio"` (os primeiros jogos: os 8 são os 4 primeiros do ano anterior e os 4 que subiram) ou `"entressafra"` (entre o fim e o começo: **só mercado da bola**, nenhuma matéria `futebol`);
- `clubs`: os 8 clubes das matérias diárias, já com os nomes certos (vazio na entressafra);
- `teams`: os clubes da Série A da temporada; `serie_a` (quando vem, na entressafra): os clubes da Série A da **temporada seguinte** (os que ficaram e os que subiram). No mercado da bola valem os de `serie_a`; se o campo não vier na entressafra, confirme na CBF quem subiu e quem caiu.

Se o endereço não abrir, use a tabela em `https://api.kotidi.com.br/journal/sports/brasileirao` (ou a da ESPN) e avise na resposta final.

### Fotos de Moda

- **O cenário das fotos de Moda é sempre um estúdio fotográfico**, nas matérias de roupa e nas de beleza: fundo liso num tom suave e luz de estúdio. Não descreva rua, café, parque, praia, casa, janela, hora do dia nem clima em `imagem.cena`.
- **Matérias de roupa:** em `imagem.cena`, o look de **corpo inteiro, dos pés à cabeça**, no estúdio: as peças, as cores, os tecidos, a pose e o tom do fundo.
- **A primeira peça de `pecas` é a principal do look**: o sistema faz sozinho uma segunda foto, de perto, com ênfase nela. Ela precisa aparecer na cena e no texto.
- **Moda masculina:** guarda-roupa **masculino clássico e atual**: camiseta, polo lisa, camisa de botão, suéter, jaqueta, jeans, chino, alfaiataria de corte reto, bermuda, tênis, bota, mocassim discreto, cinto e relógio; cores sóbrias (azul, cinza, branco, preto, verde-oliva, marrom, bege) e caimento reto ou regular. **Não sugira** lenço no pescoço, sandália, calça fluida, muito justa ou curta, tricô vazado, transparência, colar ou brinco, nem cor viva como destaque. Em `imagem.cena`, o homem de pé, firme, pés afastados na largura dos ombros, expressão tranquila e confiante.
- **Matérias de beleza (cosméticos):** a cena **nunca tem espelho** (nem pia de banheiro com espelho, nem reflexo). Mostre a pessoa no estúdio, usando o produto, vista de frente.

### Moda: linguagem

Vale para as quatro matérias de Moda (título, resumo, texto, gráfico, peças e fontes):

- **Não cite meteorologia nem órgãos de previsão** (INMET, Climatempo, MetSul e parecidos), nem como fonte, e não escreva temperaturas em graus, umidade ou chance de chuva. Fale do tempo como numa conversa: "o calor de dezembro", "as noites mais frescas", "semana de pancadas de chuva".
- Texto leve e do dia a dia, sem tom de relatório.

### Moda: quem assina

Abra `https://api.kotidi.com.br/journal/moda/colunistas`. Para o `publico` que tiver colunista, o sistema põe o nome e a foto dele na abertura da matéria e faz a foto principal com ele. Então:

- escreva as duas matérias daquele público (roupa e beleza) **em primeira pessoa, no tom de colunista** ("eu apostaria...", "meu conselho é..."), seguindo o `jeito_de_falar` e respeitando o `nao_dizer`;
- **nunca invente vivências**: nada de "testei", "usei", "comprei", "na minha pele", viagens, encontros ou formação; opinião de estilo pode, fato precisa de fonte;
- não precisa citar o nome do colunista no texto nem falar de inteligência artificial (o sistema cuida da assinatura e do aviso);
- em `imagem.cena`, descreva **uma pessoa só** vestindo o look (ou usando o produto) no estúdio, sem descrever rosto, cabelo ou corpo (vêm do colunista).

Sem colunista para o público, escreva a matéria como sempre.

### Notícias de impostos

Tudo o que for notícia sobre impostos, taxas cobradas pelo governo e contribuições: Imposto de Renda, IPVA, IPTU, ICMS, IOF, reforma tributária, Receita Federal, prazos, descontos, isenções, votações no Congresso e decisões da Justiça sobre impostos. Fontes: Receita Federal, Ministério da Fazenda, secretarias da Fazenda, Agência Brasil, Agência Senado, Agência Câmara e imprensa conhecida. Cada matéria diz **quem paga, quanto muda e a partir de quando**, só com o que a fonte traz. Não repita como matéria uma lei que já saiu no Diário Oficial (o sistema a traz). Cada uma vai em `economia` com `"tema": "impostos"`, imagem `ia` e **sem** o campo `estudo`.

### Matérias sobre estudos científicos (Saúde e Pets)

- Conte **o que o estudo descobriu e o que muda na prática**. Sobre limitações, no máximo **uma frase curta** no fim; não faça um bloco de ressalvas.
- Campo **`grafico`** obrigatório: o resumo visual do achado principal, que o site desenha no meio da matéria. Escolha um tipo e use **só números e fatos do resumo do estudo**:
  - `{"tipo": "barras", "titulo": "...", "itens": [{"rotulo": "Com cão na consulta", "valor": 32, "texto": "32%"}, ...], "nota": "de onde vêm os números"}` (2 a 8 itens, valores positivos na mesma unidade);
  - `{"tipo": "tabela", "titulo": "...", "colunas": ["Hábito", "O que o estudo achou"], "linhas": [["Sono", "..."], ...]}` (2 a 5 colunas);
  - `{"tipo": "fluxo", "titulo": "...", "itens": [{"rotulo": "Falha na autofagia"}, {"rotulo": "Acúmulo de proteínas", "texto": "explicação curta"}, ...]}` (um mapa conceitual de causa e efeito, 2 a 6 passos).
- Campo **`autor`** (quando der): a foto do **primeiro autor**, somente se houver foto dele no **Wikimedia Commons** (licença livre) e você tiver certeza de que é a mesma pessoa (confira a descrição e a instituição):
  `"autor": {"nome": "Nome Sobrenome", "foto": "https://upload.wikimedia.org/...", "credito": "Autor da foto / Wikimedia Commons (licença)"}`. Foto de site de universidade, rede social ou revista **não pode** (direito de imagem). Na dúvida, omita o campo.

### Estudos de economia e finanças

**Economia (todo dia):** escolha o estudo **publicado ontem** que mais interessa ao leitor comum (preços, emprego, salário, juros, impostos, dívida das famílias, educação, saúde pública). Sem estudo bom de ontem (fim de semana, feriado), pegue o melhor **dos últimos 7 dias** que ainda não saiu no jornal.

**Finanças (todo dia, seção `investimentos`):** o estudo mais útil para quem investe, **publicado ontem**; sem um bom de ontem (fim de semana, feriado), o melhor **dos últimos 7 dias** que ainda não saiu (`node scripts/jornal-anteriores.mjs`). Nunca repita um estudo que já saiu.

Onde procurar (confira a data e abra a página do estudo):

- NBER (National Bureau of Economic Research), novidades: `https://www.nber.org/rss/new.xml` (siga o redirecionamento);
- arXiv: `https://export.arxiv.org/api/query?search_query=cat:econ*&sortBy=submittedDate&sortOrder=descending&max_results=40` (economia) e `cat:q-fin*` (finanças);
- revistas revisadas, pela Crossref: `https://api.crossref.org/journals/<ISSN>/works?filter=from-created-date:AAAA-MM-DD,until-created-date:AAAA-MM-DD&rows=40`. Economia: 0002-8282 (American Economic Review), 0033-5533 (Quarterly Journal of Economics), 0022-3808 (Journal of Political Economy), 0012-9682 (Econometrica), 0034-6527 (Review of Economic Studies). Finanças: 0022-1082 (Journal of Finance), 0304-405X (Journal of Financial Economics), 0893-9454 (Review of Financial Studies);
- Brasil: Texto para Discussão do Ipea e Trabalhos para Discussão do Banco Central; RePEc/IDEAS (`https://ideas.repec.org/`) para localizar.

Regras:

- Escreva a partir de uma página que você abriu (ao menos o resumo do estudo). Sem resumo acessível, escolha outro.
- Conte **a pergunta, o que o estudo achou e o que isso muda na vida de quem lê**, para leigos. Diga de que país são os dados.
- Campo **`estudo`** obrigatório: `{"onde": "NBER (documento de trabalho)", "publicado_em": "AAAA-MM-DD", "revisado": false}`. `revisado` é `true` **só** para artigo publicado em revista com revisão por outros pesquisadores; documento de trabalho (NBER, arXiv, Ipea, Banco Central) é `false`.
- A fonte da matéria é a página do estudo. Não repita um estudo já publicado.
- **Finanças:** não é recomendação de investimento: não diga o que comprar ou vender, não cite ações específicas como oportunidade e lembre que resultado passado não garante o futuro.

### Roteiro de turismo

O texto tem: um parágrafo de abertura (por que ir e quando); "O que fazer:" com **cada lugar sugerido em um parágrafo curto seguido de uma foto dele** numa linha própria, no formato `![Nome do lugar (foto: Autor / Wikimedia Commons, licença)](https://upload.wikimedia.org/...)` (pelo menos 3 lugares com foto); e um **roteiro sugerido** de 3 a 5 dias em lista (`- Dia 1: ... — cerca de R$ X por adulto`), com o **total estimado por adulto** em reais (hospedagem, alimentação, passeios e transporte local; passagem aérea à parte), dizendo que são estimativas, com as fontes dos preços e a cotação usada. **O nome de cada lugar sugerido para visitar vai em negrito** (`**Teatro Colón**`), no parágrafo do lugar e toda vez que aparecer no roteiro; nada mais em negrito, e nunca dentro da legenda da foto. No texto, o total é só o do roteiro: o quadro completo vai no campo `custos`. Se o **título** falar em preço, diga o que fica de fora (por exemplo, "sem a passagem").

#### Quanto custa ir (campo `custos`, obrigatório)

O site desenha o quadro "Quanto custa ir" e soma o total. Valores em reais, **por adulto, para a viagem inteira** (os mesmos dias do roteiro), saindo de São Paulo, com as sete partes:

```json
"custos": {"saida": "São Paulo", "dias": 4, "itens": {
  "passagem": {"valor": 5200, "nota": "ida e volta, classe econômica"},
  "hospedagem": {"valor": 420, "nota": "3 noites, metade de um quarto duplo simples"},
  "alimentacao": {"valor": 360, "nota": "4 dias em restaurantes simples"},
  "passeios": {"valor": 220, "nota": "ingressos dos lugares do roteiro"},
  "transporte": {"valor": 90, "nota": "ônibus do aeroporto e táxis curtos"},
  "seguro": {"valor": 120, "nota": "seguro-saúde de viagem, 5 dias"},
  "chip": {"valor": 60, "nota": "chip virtual (eSIM) com dados para a semana"}
}}
```

- Cada preço precisa vir de uma página que você **abriu** (companhia ou buscador de passagens, hotel ou guia, seguradora, operadora de eSIM); ponha essas páginas em `fontes`. Use a mesma cotação do roteiro.
- Os valores de hospedagem, alimentação, passeios e transporte precisam bater com o roteiro do texto.
- `nota` curta (até 200 caracteres) dizendo o que o valor inclui.
- Não achou preço confiável: `{"valor": null, "nota": "por que não há preço"}`. **Nunca invente.** Destino no Brasil: o seguro-saúde e o chip podem ser `null` com a nota "não é necessário em viagem pelo Brasil".

### Mapa das guerras

Na matéria fixada, o campo `guerras` lista as guerras e conflitos armados em andamento, **menos o crime organizado**: cartéis, gangues e quadrilhas (ex.: México, Haiti, Equador) **não entram no jornal**, nem na lista nem em matéria. O **texto** dessa matéria é só uma abertura (400 a 900 caracteres: o que mudou no dia e de onde vem a lista), **sem repetir a lista por região**: o que se sabe de cada guerra vai no quadro dela, no campo `situacao`.

Cada guerra leva o campo `tipo` (obrigatório), que é o filtro da tela:

- `militar`: forças armadas de um país contra as de outro, ou operação militar de um país fora das suas fronteiras ou contra um território que não controla (ex.: Rússia e Ucrânia; EUA, Israel e Irã; Gaza; Israel e Hezbollah; Paquistão e Afeganistão).
- `civil`: luta interna pelo poder ou pelo território de um país, mesmo com apoio de fora (ex.: Sudão, Iêmen, Mianmar, Somália, Etiópia, leste do Congo).
- `insurgencia`: grupos armados, separatistas ou jihadistas contra o Estado, sem chegar a guerra civil (ex.: Sahel, Baluchistão, Nigéria, Colômbia, Camarões).

As **matérias do dia** em Mundo são só de guerras `militar`, e o texto de abertura da matéria fixada também fala só das novidades das guerras militares. O mapa continua listando as guerras civis e as insurgências.

```json
{"nome": "Guerra na Ucrânia", "tipo": "militar", "regiao": "Europa", "inicio": "24 de fevereiro de 2022", "paises": ["UKR", "RUS"], "lat": 48.5, "lon": 35.0,
 "situacao": "Invasão em larga escala da Rússia. Nesta semana, ataques com drones aos dois lados.",
 "lados": [{"nome": "Rússia", "mortos": "cerca de 200 mil a 250 mil militares"}, {"nome": "Ucrânia", "mortos": null}],
 "nota_mortos": "De onde vêm os números e o que entra neles.", "fonte": {"nome": "nome da fonte", "url": "https://..."}}
```

- `situacao` (obrigatório): **como o conflito está hoje**, em 1 ou 2 frases curtas (até 300 caracteres): quem luta, se há trégua e a novidade mais recente. Só fatos de páginas abertas.
- `paises`: códigos ISO de 3 letras dos países em cujo território há o conflito ou que são parte direta dele. `lat`/`lon`: um ponto no centro da área do conflito.
- `lados`: cada lado e o **número estimado de mortos daquele lado**, de fonte reconhecida (UCDP, ACLED, ONU, governos, institutos, imprensa citando a fonte). Sem estimativa confiável, `"mortos": null`. **Nunca invente nem divida um total por conta própria**; se a fonte só tem o total, use `null` nos lados e diga o total em `nota_mortos`.
- Confira todo dia se alguma guerra começou ou acabou e atualize os números quando houver fonte nova.

### Beleza: estudo no PubMed (Moda)

Todo dia, **duas matérias de beleza**: uma sobre um produto ou cuidado de beleza **feminino** e outra **masculino**, cada uma contando o que um estudo mostrou.

**Duas regras que não têm exceção:**

1. **Nunca fale de remédio que precisa de receita**, nem como comparação, nem no gráfico ou nas peças: finasterida, dutasterida, minoxidil (de qualquer forma), espironolactona, isotretinoína, tretinoína, adapaleno, tazaroteno, "retinoides" (escreva só sobre **retinol**), hidroquinona, antibióticos, corticoides, ácido tranexâmico por via oral, toxina botulínica, preenchimentos, semaglutida, tirzepatida e qualquer outro de prescrição. Se o estudo comparar um cosmético com um deles, **escolha outro estudo**.
2. **Sem termos técnicos de pesquisa.** Não escreva "meta-análise", "revisão sistemática", "ensaio clínico", "randomizado", "duplo-cego" nem "placebo". Diga **estudo** ou **pesquisa**; para a comparação, diga "um grupo que usou o creme sem o ingrediente".

Para escolher, procure no PubMed (os filtros abaixo são só para a busca; os nomes deles não vão para o texto). Use o PubMed (E-utilities), com a data de entrada de ontem (`reldate=1`); sem resultado útil, `reldate=7`, depois `reldate=14` e `reldate=30`, sempre pulando o que já saiu:

```
https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=40&datetype=edat&reldate=<DIAS>&term=<TERMO codificado>
```

TERMO (ensaios clínicos sobre pele, cabelo e cosméticos):

```
(("Skin"[mh] OR skin[ti] OR dermat*[ti] OR "hair"[ti] OR wrinkle*[tiab] OR "photoaging"[tiab] OR "skin aging"[tiab] OR "skin barrier"[tiab] OR "acne"[tiab] OR "melasma"[tiab] OR "alopecia"[tiab] OR "hyperpigmentation"[tiab] OR cosmetic*[tiab] OR cosmeceutical*[tiab] OR moisturi*[tiab] OR sunscreen*[tiab]) AND ("Randomized Controlled Trial"[pt] OR "Clinical Trial"[pt]))
```

Regras:

- Escolha um estudo que fale de **um tipo de produto ou de ingrediente** que o leitor encontra à venda (hidratante, protetor solar, vitamina C, retinol, ácido hialurônico, niacinamida, shampoo etc.). Para a matéria **feminina**, prefira temas como manchas, rugas, hidratação e cabelo; para a **masculina**, cuidado do cabelo e do couro cabeludo, barba, pele oleosa e proteção solar. Se o estudo não separa por sexo, escreva o enfoque para o público da matéria e diga que o resultado vale para as pessoas estudadas.
- Conte **quem foi estudado, o que foi testado, quanto tempo durou e o que mudou**, só com o resumo do estudo (abra a página com WebFetch). Se o estudo foi pequeno, pago pela marca ou sem um grupo de comparação, diga em uma frase, com palavras simples.
- **Nada de marca como recomendação**: fale do tipo de produto e do ingrediente. Não indique dose nem diga que cura ou trata doença; oriente conversar com um dermatologista.
- Campos: `secao` = `moda`, título com "Beleza feminina:" ou "Beleza masculina:", `pecas` (3 ou 4 tipos de produto, com a `busca` para o Mercado Livre), `grafico` (veja "Matérias sobre estudos científicos") e `fontes` com a página do PubMed (`https://pubmed.ncbi.nlm.nih.gov/<id>/`). Imagem `ia`: uma fotografia de uma pessoa (adulta, brasileira, sem ser famosa) usando ou aplicando o tipo de produto, **nunca diante de um espelho**, sem marca visível, sem texto e sem nudez.
- Sem estudo útil nos últimos 30 dias para um dos dois, vale um trabalho que reúna vários estudos do mesmo tema (no texto, também chamado só de pesquisa); só se não houver nada, deixe de publicar essa e diga na resposta final.

### Busca diária de longevidade (PubMed)

Use a API do PubMed (E-utilities) com a data de entrada de ontem (`reldate=1`). **Meta: pelo menos 2 estudos úteis por dia.** Se vierem menos de 2 úteis, repita com `reldate=3` e depois `reldate=7`, sempre pulando o que já saiu (`node scripts/jornal-anteriores.mjs`). Esta busca é mais ampla que a do grupo "Longevidade" de Educação (a palavra "Longevity" sozinha traz poucos resultados e muito ruído); o grupo de Educação continua como está.

```
https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=40&datetype=edat&reldate=1&term=<TERMO codificado>
```

TERMO:

```
(("Longevity"[tiab] OR "healthy aging"[tiab] OR "healthy ageing"[tiab] OR "successful aging"[tiab] OR "healthspan"[tiab] OR "lifespan extension"[tiab] OR "centenarians"[tiab] OR "geroscience"[tiab] OR "biological aging"[tiab] OR "biological age"[tiab] OR "life expectancy"[tiab]) AND ("Clinical Trial"[pt] OR "Review"[pt] OR systematic[sb] OR "Randomized Controlled Trial"[pt] OR "Meta-Analysis"[pt]) AND (humans[mh] OR (all[sb] NOT medline[sb]))) NOT ("insufficiency"[tiab] OR "crisis"[tiab] OR "Endodontics"[tiab] OR "Inflammatory Bowel Disease"[tiab] OR "IBD"[tiab] OR "Surgeon"[tiab] OR "HIV"[tiab] OR "Human Immunodeficiency Virus"[tiab] OR "Dentin"[tiab] OR "Frailty"[tiab] OR "Implant"[tiab] OR "Nanobubble"[tiab] OR "Prostatectomy"[tiab] OR "Inlay"[tiab] OR "elite"[tiab] OR "Wastewater"[tiab] OR "Meniscus"[tiab] OR "Resin"[tiab] OR "electrolysis"[tiab] OR "battery"[tiab] OR "alloy"[tiab] OR "CAR T"[tiab])
```

Resumos: `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&rettype=abstract&retmode=text&id=<ids>`. A fonte de cada matéria é `https://pubmed.ncbi.nlm.nih.gov/<id>/`.

Pets: busca. Mesmo serviço, com o animal **no título** (no resumo, "PET" de tomografia e "canine" de dente trazem estudos de pessoas):

```
((dog[ti] OR dogs[ti] OR canine[ti] OR puppies[ti] OR cat[ti] OR cats[ti] OR feline[ti] OR kittens[ti] OR horse[ti] OR horses[ti] OR equine[ti] OR rabbits[ti] OR "companion animal"[ti] OR "companion animals"[ti] OR pets[ti] OR veterinary[ti]) NOT (orthodontic*[tiab] OR "canine teeth"[tiab] OR "canine tooth"[tiab] OR "maxillary canine"[tiab]))
```

Ordem de reserva, parando no primeiro degrau que tiver um estudo que ainda não saiu (`node scripts/jornal-anteriores.mjs`) e com resumo: (1) `AND "Meta-Analysis"[pt]`, últimos 7 dias, depois 30 dias; (2) `AND systematic[sb]`, 30 dias; (3) `AND "Randomized Controlled Trial"[pt]`, 60 dias; (4) `AND ("Clinical Trial"[pt] OR "Observational Study"[pt] OR "Comparative Study"[pt] OR "Review"[pt])`, 30 dias. Confira no resumo que o estudo é mesmo sobre animais. **Se o subagente de Pets terminar sem matéria ou falhar, refaça o grupo Pets antes de publicar.** Se mesmo assim faltar, o site do Kotidi escreve uma matéria de reserva às 6h10, mas isso é o último recurso.

### Busca diária sobre Jejum (PubMed)

É exatamente a busca do tema "Jejum" que está cadastrado em Educação (palavras-chave "Jejum" e "Perda de peso", todas juntas; meta-análises, ensaios clínicos randomizados e revisões sistemáticas; humanos). **Não acrescente nem tire termos, tipos de estudo ou filtros.** Use a API do PubMed (E-utilities) com a data de entrada de ontem (`reldate=1`), no mesmo formato da busca de longevidade. **Só daqui para a frente: não procure dias anteriores.**

TERMO (a mesma busca do tema "Jejum" de Educação, **sem mudar nada**):

```
((("Fasting"[tiab]) AND ("Weight Loss"[tiab])) AND ("Meta-Analysis"[pt] OR "Randomized Controlled Trial"[pt] OR systematic[sb]) AND (humans[mh] OR (all[sb] NOT medline[sb]))) NOT ("Anestesia"[tiab] OR "Anesthesia"[tiab])
```

Escolha **no máximo 1** estudo, o mais útil para o público, que ainda não saiu (`node scripts/jornal-anteriores.mjs`) e que tenha resumo. Siga as regras de "Matérias sobre estudos científicos (Saúde e Pets)" (campo `grafico`, `autor` quando der) e use `"secao": "longevidade"`, `ia` e a fonte `https://pubmed.ncbi.nlm.nih.gov/<id>/`. Título que deixe claro que é sobre jejum.

## Passo 4: o arquivo da edição

`relatorios/jornal/edicoes/AAAA-MM-DD.json`:

```json
{
  "data": "AAAA-MM-DD",
  "gerado_em": "data e hora ISO",
  "materias": [
    {
      "id": "saude-1",
      "secao": "longevidade",
      "titulo": "até 200 caracteres, claro, dizendo o que há de novo",
      "texto": "a matéria",
      "fixada": false,
      "imagem": { "tipo": "ia", "cena": "descrição de uma FOTOGRAFIA realista que conte a notícia" },
      "fontes": [{ "nome": "nome do veículo ou revista", "url": "https://...", "data": "AAAA-MM-DD" }],
      "grafico": { "tipo": "barras", "titulo": "...", "itens": [] }
    }
  ]
}
```

Campos por seção:

- `esportes`: `"esporte"`: `futebol`, `mercado`, `basquete`, `automobilismo`, `tenis`, `volei`, `atletismo`, `surfe`, `lutas`, `americano` ou `outros`. Em `futebol` e `mercado`, também `"time"` (o clube da matéria) ou `"times"` (lista de clubes, quando a matéria junta clubes ou os dois lados do mesmo jogo): um clube = no máximo uma matéria por edição; o validador recusa rumor em qualquer modalidade, mercado com negócio ainda em aberto ou de clube fora da Série A, repetição, mercado dos 8 em matéria separada, duas matérias do mesmo jogo e título parecido com os dos dias anteriores.
- `economia` e `investimentos`: `"estudo": {...}` (veja "Estudos de economia e finanças"); nas notícias de impostos, em vez dele, `"tema": "impostos"`.
- `turismo`: `"pais": "África do Sul"` e `"custos"` (veja "Quanto custa ir").
- `moda`: `"publico": "feminino"` ou `"masculino"` e `"pecas": [{"nome": "Calça pantalona de linho", "busca": "calça pantalona linho feminina"}]` (a `busca` é o que se digitaria no Mercado Livre).
- `filmes`: `"filme": {"titulo_original": "Mission: Impossible - Rogue Nation", "titulo": "Missão: Impossível – Nação Secreta", "ano": 2015, "tipo": "filme" ou "serie", "servico": "Netflix" | "Prime Video" | "Disney+" | "Globoplay"}`. Para série, `ano` é o da estreia da primeira temporada.
- `id`: único na edição, só letras minúsculas, números e hífen (ex.: `saude-1`, `pets-1`, `filme-netflix-2`, `bola-3`, `guerras-lista`). **Não mude o id de uma matéria já publicada.**
- **Filmes** (indicações): só `id`, `secao`, `titulo`, `texto` e `filme`; sem `imagem` e `fontes`. Falecimento e prisão em `filmes` seguem o formato das outras matérias, com `pessoa`.
- `pessoa`: `"falecimento"` ou `"prisao"` (veja "Falecimentos e prisões").
- `investimentos` sobre oscilação de índice: `"indice": "^BVSP"`, sem `estudo`.
- Todas as outras precisam de ao menos uma fonte e de imagem.

### Imagens: sempre realistas, e toda matéria com imagem

- `"tipo": "ia"` (Saúde, Pets, Moda, Economia, Investimentos e, quando não houver foto da pessoa, Esportes): em `cena`, descreva uma **fotografia** possível de acontecer, como a de um fotojornalista: quem aparece (pessoas brasileiras e diversas, ou o animal), fazendo o quê, onde, com que luz. A cena sozinha deve contar o assunto. Nunca peça desenho, ilustração, 3D, montagem, setas, textos, gráficos, logotipos ou pessoas famosas.
- `"tipo": "foto"` (Turismo, Mundo, Governo e, de preferência, Esportes): fotografia real do **Wikimedia Commons** com licença livre:
  `{ "tipo": "foto", "url": "https://upload.wikimedia.org/...", "legenda": "o que a foto mostra, com o ano se for de arquivo", "credito": "Autor / Wikimedia Commons (licença)" }`.
  Ache pela API: `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrsearch=<termo>&gsrlimit=10&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1600` e use o campo `thumburl`.
  - **Esportes:** veja "Fotos de Esportes", abaixo.
  - **Mundo:** o lugar, a cidade, o equipamento ou a organização da notícia.
  - **Governo:** o que **explica o assunto** (o lugar, o prédio em uso, a obra, a atividade). Nunca só o presidente.
  - Tente pelo menos 3 buscas diferentes antes de desistir. A legenda não pode dar a entender que uma foto antiga é de hoje.

#### Fotos de Esportes (variadas; nada de estádio repetido)

1. **Primeiro, a pessoa da notícia** (`foto`): o jogador, o técnico, o dirigente ou o atleta, pelo nome completo no Wikimedia Commons. Vale foto antiga, em outro clube ou na seleção, com o ano na legenda. Em notícia de um clube, escolha o personagem central (quem fez o gol, quem chega ou sai, o técnico).
2. **Sem foto da pessoa, uma cena criada** (`ia`), que mostre o assunto de perto e de um jeito diferente a cada matéria, por exemplo: contratação ou renovação, mãos assinando um contrato ao lado de uma bola; saída, uma mala esportiva e chuteiras no banco do vestiário; lesão, o fisioterapeuta cuidando de um tornozelo; técnico, uma prancheta tática na beira do campo; goleiro, luvas sujas de grama; torcida, torcedores de costas com as cores do clube; dinheiro e dívidas, a mesa de uma reunião. **Sem rosto reconhecível, sem pessoa real, sem escudo, uniforme oficial, logotipo de clube ou marca, e sem texto na imagem.**
3. **Estádio ou ginásio só quando a notícia é sobre ele** (obra, venda, interdição, local da final), no **máximo 1 por edição**.
- Não repita a mesma foto nem o mesmo tipo de cena em duas matérias.

## Passo 5: validar e publicar

```
node scripts/jornal-montar.mjs /tmp/jornal      # junta os arquivos dos grupos na edição de hoje
node scripts/jornal-validar.mjs                 # confere o formato (aponta o que corrigir)
git add relatorios/jornal/
git commit -m "Jornal AAAA-MM-DD"
git pull --rebase && git push origin HEAD:main
```

**Publicar em duas partes:** se às 5h30 ainda faltar algum grupo, monte, valide (com `--parcial`, que só aceita faltar Pets nesta primeira parte) e publique o que está pronto; quando o resto ficar pronto, rode de novo os mesmos comandos (o montador mantém o que já estava e acrescenta o novo).

Resposta final: data, nº de matérias por seção, seções que faltaram, matérias sem imagem, páginas abertas, se o push deu certo e qualquer problema.
