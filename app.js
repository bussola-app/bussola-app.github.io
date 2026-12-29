/* Bússola: núcleo do app (navegação, atendimento, painel, importação, legislação, processos, documentos, consultoria).
   Os módulos ficam em relatorio.js, balancete.js, calculadoras.js e agenda.js. */
{
const AG=[
 ["helena","Helena","Diretora financeira: caixa, planejamento e conselho",["cfo-br","fluxo-caixa","modelo-financeiro-br","orcamento-br"],"caixa capital de giro dívida empréstimo covenant investimento roi conselho runway alavancagem"],
 ["rafael","Rafael","Controladoria: fechamento e conciliações",["fechamento-contabil-br","conciliacao-bancaria"],"fechamento conciliação balancete lançamento"],
 ["beatriz","Beatriz","Contabilidade pelos CPCs e IFRS",["contabilidade-cpc-br","demonstracoes-cpc26","provisao-cpc25"],"cpc ifrs contabilização provisão provisionar contingência dre balanço demonstrações receita arrendamento"],
 ["tiago","Tiago","Tesouraria, recebíveis e FIDC",["recebiveis-br","treasury-management","cnab-444"],"tesouraria recebíveis antecipação fidc duplicata cnab boleto"],
 ["marina","Marina","Tributos, comércio exterior, Paraguai e preços de transferência",["comex-br","tributario-brasil","impostos-br","hs-classification"],"imposto tributo icms ipi pis cofins importação exportação comex ex-tarifário ncm frete internacional incoterm reforma tributária ibs cbs paraguai preço de transferência"],
 ["otavio","Otávio","Custos, preço e orçamento",["custos-br","custeio-abc-br","orcamento-br"],"custo preço markup margem orçamento abc"],
 ["lucia","Lúcia","Auditoria e controles internos",["auditoria-br","coso-internal-controls","sox-testing"],"auditoria controle interno sox coso amostragem"],
 ["henrique","Henrique","Valuation, M&A, ESG e riscos",["valuation-br","riscos-corporativos-br"],"valuation m&a aquisição esg risco"],
 ["carolina","Carolina","Mercado de capitais, CVM e derivativos",["mercado-capitais-br"],"cvm debênture ipo derivativo swap hedge ações"],
 ["paulo","Paulo","Seguros, sinistros e garantias",["seguros-br"],"seguro sinistro apólice garantia fiança"],
 ["renata","Renata","Compras e fornecedores",["compras-br","vendor-evaluation"],"compra fornecedor cotação rfp suprimentos"],
 ["diego","Diego","Logística, frete e armazéns",["logistica-br","route-optimization"],"logística frete transporte armazém estoque rota cte"],
 ["camila","Camila","Vendas, comissões e propostas",["vendas-br","proposta-comercial"],"venda comissão proposta cliente funil"],
 ["andre","André","Processos e planejamento estratégico",["process-mapper","bpmn","process-excellence"],"processo fluxo bpmn mapeamento procedimento pop sop melhoria lean estratégia"],
 ["julia","Júlia","Marketing, design, vídeo e conteúdo",["marketing-br","identidade-visual"],"marketing marca conteúdo post vídeo linkedin"],
 ["fernanda","Fernanda","Pessoas, folha, CLT e escala 6x1",["folha-br","custo-demissao-calculator","jornada-ec141-6x1"],"folha salário clt rescisão demissão demitir férias 13º funcionário rh escala jornada"],
 ["eduardo","Eduardo","Contratos, LGPD, societário e holding",["contratos-brasil","review-contract","holding-br"],"contrato cláusula lgpd societário holding sócio acordo"],
 ["sofia","Sofia","Texto das leis e da Constituição",["leis-brasil"],"lei artigo decreto norma constituição instrução normativa"],
 ["lucas","Lucas","Programação, arquitetura e infraestrutura",["architecture-designer","sql-pro"],"sistema software código api sql banco de dados erp"],
 ["patricia","Patrícia","Produtividade, dados e gestão de projetos",["mapa-banco-erp","gestao-projetos-br"],"projeto cronograma dados planilha dashboard indicador"],
 ["gabriel","Gabriel","Inteligência artificial, prompts e automação",["ia-br","prompt-estruturado"],"ia inteligência artificial prompt automação agente"],
 ["isabela","Isabela","Comportamento humano, DISC e negociação",["comportamento-br","negotiation"],"negociação comportamento disc conflito liderança"],
 ["maestro","Maestro","Orquestra a equipe e encontra quem resolve",["mapa-de-skills"],""],
 ["otto","Otto","Testa e melhora as skills",["harness2-optimizer"],""]
];
const IC={
 ferramentas:'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="7" y="4" width="26" height="32" rx="4"/><rect x="12" y="9" width="16" height="7" rx="1.5" fill="#f4b41a" stroke="none"/><path d="M13 22h2M19 22h2M25 22h2M13 28h2M19 28h2M25 28h2"/></svg>',
 legislacao:'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6v28M10 34h20M8 12h24"/><path d="M8 12l-5 10h10zM32 12l-5 10h10z"/><circle cx="20" cy="6" r="2" fill="#f4b41a" stroke="none"/></svg>',
 processos:'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="15" width="10" height="10" rx="2"/><path d="M27 20l6-6 6 6-6 6z" fill="#f4b41a" stroke="none"/><rect x="15" y="4" width="10" height="10" rx="2"/><rect x="15" y="26" width="10" height="10" rx="2"/><path d="M13 20h4M20 14v12M25 20h3"/></svg>',
 documentos:'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10 4h14l8 8v24H10z"/><path d="M24 4v8h8"/><path d="M15 20h12M15 25h12M15 30h7" /><path d="M15 30h7" stroke="#f4b41a"/></svg>',
 consulta:'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 8h30v18H17l-8 7v-7H5z"/><circle cx="14" cy="17" r="2" fill="#f4b41a" stroke="none"/><circle cx="20" cy="17" r="2" fill="#f4b41a" stroke="none"/><circle cx="26" cy="17" r="2" fill="#f4b41a" stroke="none"/></svg>',
 especialistas:'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="13" cy="13" r="5"/><circle cx="27" cy="13" r="5" fill="#f4b41a" stroke="none"/><path d="M4 34c1-7 5-10 9-10s8 3 9 10M18 34c1-7 5-10 9-10s8 3 9 10"/></svg>'
};
const MOD=[
 ["ferramentas","Ferramentas","Calculadoras prontas: importação, frete, balancete, análise de crédito, empréstimo (CET), investimento, preço, folha, escalas e folgas (fim da 6x1) e rescisão."],
 ["legislacao","Legislação","O que a lei diz, o artigo e o link da fonte oficial."],
 ["processos","Desenho de processo","Raias, etapas, sistemas e controles de um processo."],
 ["documentos","Documentos","Rascunho de contrato, política, parecer ou e-mail."],
 ["consulta","Consultoria","Pergunta direta ao especialista da área."],
 ["agenda","Agenda","Vencimentos fiscais e trabalhistas, lembretes, alertas do painel e histórico dos cálculos."],
 ["especialistas","Especialistas","Os 24 especialistas: perfil, temas e conversa direta."]
];
if(window.AGENDA)IC.agenda=AGENDA.IC;
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const brl=v=>"R$ "+v.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
const num=(v,d=2)=>v.toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d});
/* glossário: significado das siglas e legendas usadas no app e nos relatórios */
const GLOSS={
 "Variação":"Quanto o preço mudou desde o fechamento anterior, em %. ▲ verde = subiu; ▼ vermelho = caiu; ■ = estável.",
 "Linha do mês":"Mini gráfico com os fechamentos dos últimos 30 dias. A cor segue a variação do dia, igual à seta: verde se subiu hoje, vermelho se caiu.",
 "Ibovespa":"Principal índice da bolsa brasileira (B3): média das ações mais negociadas, em pontos.",
 "S&P 500":"Índice das 500 maiores empresas dos Estados Unidos, em pontos.",
 "pts":"Pontos: unidade dos índices de bolsa; não é valor em reais.",
 "ON":"Ação ordinária: dá direito a voto nas assembleias.",
 "PN":"Ação preferencial: sem voto (ou voto restrito), com preferência no recebimento de dividendos. PNA e PNB são classes de PN.",
 "Código":"Código de negociação na bolsa: quatro letras da empresa e número da classe (3 = ON, 4 = PN, 5 = PNA).",
 "USD":"Dólar dos Estados Unidos. Dólar comercial é o usado em importação, exportação e contratos.",
 "EUR":"Euro, moeda da zona do euro.",
 "GBP":"Libra esterlina, moeda do Reino Unido.",
 "CNY":"Yuan (renminbi), moeda da China. Referência para importações chinesas.",
 "BTC":"Bitcoin, criptomoeda. Mostrado em reais e em dólares; varia muito mais que as moedas.",
 "NCM":"Nomenclatura Comum do Mercosul: código de 8 dígitos que classifica a mercadoria e define as alíquotas de II e IPI.",
 "TEC":"Tarifa Externa Comum do Mercosul: alíquota padrão do Imposto de Importação para cada NCM.",
 "Anexo II":"Lista de exceções à TEC: alíquota de II que o Brasil aplica no lugar da TEC para algumas NCMs.",
 "II":"Imposto de Importação (federal), calculado sobre o valor aduaneiro.",
 "IPI":"Imposto sobre Produtos Industrializados (federal). Na importação, incide sobre o valor aduaneiro mais o II.",
 "PIS/COFINS-Importação":"Contribuições federais cobradas na importação sobre o valor aduaneiro (Lei 10.865/2004). Valem até 31/12/2026: a partir de 2027 a CBS as substitui (EC 132, ADCT art. 126).",
 "CBS":"Contribuição sobre Bens e Serviços (federal, LC 214/2025). Substitui PIS/COFINS a partir de 2027. Na importação incide sobre o valor aduaneiro mais II, taxa do Siscomex e AFRMM, sem IPI nem ICMS na base (art. 69). Gera crédito no regime regular, inclusive no Lucro Presumido.",
 "IBS":"Imposto sobre Bens e Serviços (estados e municípios, LC 214/2025). Em 2027 e 2028 é cobrado a 0,1% (0,05% estadual e 0,05% municipal); a partir de 2029 substitui aos poucos o ICMS e o ISS.",
 "Regras de 2027":"De 2027 em diante: PIS/COFINS extintos e trocados pela CBS; IBS de 0,1%; IPI zerado, exceto produtos com industrialização incentivada na Zona Franca de Manaus (EC 132, ADCT arts. 126 e 127). Vale a data do registro da declaração.",
 "Alíquota de referência":"Alíquota da CBS e do IBS fixada por resolução do Senado (LC 214, art. 18). Enquanto não houver número publicado, a calculadora usa uma estimativa editável.",
 "ICMS":"Imposto estadual. Na importação é calculado por dentro: o próprio ICMS entra na base de cálculo.",
 "AFRMM":"Adicional ao Frete para Renovação da Marinha Mercante: 8% do frete marítimo de longo curso.",
 "Taxa do Siscomex":"Taxa de uso do sistema de comércio exterior: valor fixo por declaração mais um valor por adição.",
 "Valor aduaneiro":"Base dos tributos de importação: mercadoria + frete + seguro até o porto de destino + capatazia, conforme o Incoterm.",
 "Capatazia":"Movimentação da carga no porto ou aeroporto de destino até o armazém. Entra no valor aduaneiro.",
 "Incoterm":"Regra internacional que define quem paga frete, seguro e riscos até cada ponto (ex.: EXW, FOB, CIF, DDP).",
 "Selic":"Taxa básica de juros da economia, definida pelo Copom do Banco Central a cada 45 dias. Referência para empréstimos, aplicações e dívida pública.",
 "CDI":"Taxa dos empréstimos de um dia entre bancos. Anda colada na Selic e é a referência de aplicações (\"100% do CDI\") e de muitas dívidas.",
 "TJLP":"Taxa de Juros de Longo Prazo, usada em contratos antigos do BNDES. Fixada por trimestre.",
 "IPCA":"Índice oficial de inflação (IBGE). Base da meta de inflação e de reajustes de contratos e salários.",
 "IGP-M":"Índice Geral de Preços da FGV. Pesa muito atacado e câmbio; é comum em aluguéis e contratos antigos.",
 "INCC":"Índice Nacional de Custo da Construção da FGV (série INCC-DI no Banco Central, código 192). Usado para reajustar obras, materiais e mão de obra da construção.",
 "Acumulado 12 meses":"Soma composta das variações dos últimos 12 meses: mostra a inflação de um ano inteiro até o mês de referência.",
 "PTAX":"Taxa de câmbio oficial calculada pelo Banco Central (média das consultas do dia). Serve de referência para contratos, balanços e conversões fiscais. Compra e venda são publicadas a cada dia útil.",
 "Focus":"Pesquisa semanal do Banco Central com as projeções de cerca de 100 instituições para inflação, juros, câmbio e PIB. Mostramos a mediana.",
 "Câmbio fiscal":"Taxa de câmbio usada pela Receita para converter a fatura em reais na data do registro da declaração.",
 "Ex-tarifário":"Redução temporária do II para máquina (BK) ou equipamento de informática (BIT) sem produção nacional equivalente.",
 "BK/BIT":"Bens de capital (máquinas e equipamentos) / bens de informática e telecomunicações.",
 "Adição":"Cada grupo de mercadorias da mesma NCM e mesmas condições dentro da declaração de importação.",
 "DI/DUIMP":"Declaração de Importação registrada na Receita Federal. A DUIMP substitui a DI no Portal Único.",
 "Desembolso":"Tudo que sai do caixa na importação: mercadoria, frete, tributos, taxas e despesas.",
 "Crédito":"Tributo pago na importação que pode ser abatido nos impostos a pagar depois. Depende do regime tributário.",
 "Custo líquido":"Desembolso menos os créditos: o valor que vai para o estoque.",
 "Fator de nacionalização":"Custo líquido dividido pela fatura em reais. Ex.: 1,34 significa que a mercadoria custa 34% a mais depois de nacionalizada.",
 "Lucro Real / Presumido":"Regimes de apuração do IR. Até 2026, só o Lucro Real credita PIS/COFINS. A partir de 2027 a CBS e o IBS dão crédito nos dois regimes (regime regular, LC 214 art. 78); só o Simples Nacional fica de fora.",
 "Peso cubado":"Peso calculado pelo volume da carga. O frete é cobrado pelo maior entre o peso real e o cubado.",
 "W/M":"Weight or measure: no marítimo fracionado, cobra-se por tonelada ou por metro cúbico, o que for maior."
};
const dica=(t,rot)=>GLOSS[t]?`<span class="dica" tabindex="0" data-d="${esc(GLOSS[t])}">${esc(rot??t)}</span>`:esc(rot??t);
if(window.BAL)Object.assign(GLOSS,BAL.GLOSS);if(window.CALC)Object.assign(GLOSS,CALC.GLOSS);if(window.AGENDA)Object.assign(GLOSS,AGENDA.GLOSS);
const q=t=>GLOSS[t]?`<span class="dica q" tabindex="0" role="note" aria-label="${esc(t+": "+GLOSS[t])}" data-d="${esc(GLOSS[t])}">?</span>`:"";
const glossario=L=>`<details class="gls"><summary>O que significa cada termo</summary><dl>${L.filter(t=>GLOSS[t]).map(t=>`<dt>${esc(t)}</dt><dd>${esc(GLOSS[t])}</dd>`).join("")}</dl></details>`;
if(window.BAL)BAL.usar({$,esc,brl,num,dica,glossario});if(window.CALC)CALC.usar({esc,brl,num,dica,glossario,lerPainelDados});
document.addEventListener("click",e=>{const d=e.target.closest(".dica");if(d){e.preventDefault();d.focus()}});
const ladoDica=e=>{const d=e.target.closest&&e.target.closest(".dica");if(d)d.classList.toggle("dir",d.getBoundingClientRect().left>innerWidth/2)};document.addEventListener("mouseover",ladoDica);document.addEventListener("focusin",ladoDica);
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
if(window.AGENDA)AGENDA.usar({esc,brl,num,dica,glossario,store,lerPainelDados,irPara:v=>{if(location.hash==="#"+v)mostrar();else location.hash=v}});
const ag=id=>AG.find(a=>a[0]===id)||AG[22];
let sample=null,BUSCA=false;
const pend={q:"",agente:null,ferramenta:null};

$("nav").innerHTML=[["inicio","Início"],["atendimento","Atendimento"],["especialistas","Especialistas"],...MOD.filter(m=>m[0]!=="especialistas").map(m=>[m[0],m[1]])].map(([h,n])=>`<a href="#${h}" id="n-${h}">${n}</a>`).join("");

/* ---------- roteamento do pedido ---------- */
const TOOLWORDS=/importa|ex-tarif|ex tarif|nacionaliza|afrmm|siscomex|cubagem|peso taxável|frete aéreo|calcul|quanto custa|simul/i;
function rotaLocal(q){
  const t=q.toLowerCase();
  let best=null,score=0;
  const tk=t.normalize("NFD").replace(/[̀-ͯ]/g,"").split(/[^a-z0-9&-]+/).filter(Boolean);
  const bate=w=>{if(w.length<3&&w!=="ia")return false;w=w.normalize("NFD").replace(/[̀-ͯ]/g,"");return w.length<4?tk.includes(w):tk.some(x=>x.startsWith(w.slice(0,Math.max(4,w.length-2))))};
  for(const a of AG){const s=a[4].split(" ").filter(w=>w&&bate(w)).length;if(s>score){score=s;best=a}}
  let modulo="consulta";
  if(/\blei\b|artigo|decreto|instrução normativa|o que diz a|norma|constituição/.test(t))modulo="legislacao";
  else if(/processo|fluxo|bpmn|mapear|procedimento|pop\b|passo a passo do/.test(t))modulo="processos";
  else if(/contrato|minuta|política|parecer|e-mail|email|carta|redig|modelo de/.test(t))modulo="documentos";
  else if(TOOLWORDS.test(t))modulo="ferramentas";
  const agente=best?best[0]:({legislacao:"sofia",processos:"andre",documentos:"eduardo",ferramentas:"marina"}[modulo]||"maestro");
  return{modulo,agente,ferramenta:/cubagem|peso taxável|aéreo/.test(t)?"cubagem":"importacao",motivo:""};
}
async function rotear(q){
  if(!sample)return rotaLocal(q);
  const lista=AG.slice(0,22).map(a=>`${a[0]}: ${a[2]}`).join("\n");
  try{
    const r=await sample.json(`Você é a recepção de uma empresa de especialistas. Classifique o pedido abaixo.
Módulos: ferramentas (calcular custo de importação, Ex-tarifário ou cubagem de frete), legislacao (o que diz uma lei ou norma), processos (desenhar ou melhorar um processo), documentos (redigir contrato, política, parecer, e-mail), consulta (qualquer outra pergunta).
Especialistas:\n${lista}
Responda só com JSON: {"modulo":"...","agente":"id","ferramenta":"importacao|cubagem|null","motivo":"uma frase curta em português"}
Pedido: ${q}`,{modelTier:"quick"});
    if(r&&MOD.some(m=>m[0]===r.modulo)&&AG.some(a=>a[0]===r.agente))return r;
  }catch(e){}
  return rotaLocal(q);
}

/* ---------- pedir ao especialista ---------- */
const CTX={marina:"Use a skill comex-br: valor aduaneiro = FOB+frete+seguro+capatazia; II sobre o VA (TEC; Ex-tarifário reduz para BK/BIT sem similar nacional, Res. Gecex 512/2023); IPI sobre VA+II; PIS-Imp 2,10% e COFINS-Imp 9,65% sobre o VA (regra geral, Lei 10.865/2004); AFRMM 8% do frete marítimo de longo curso; taxa do Siscomex R$ 115,67 + valor por adição; ICMS por dentro; Reporto até 31/12/2028 (Lei 14.787/2023); a partir de 01/01/2027 (EC 132, ADCT arts. 126 e 127; LC 214/2025): PIS/COFINS extintos e trocados pela CBS (alíquota de referência menos 0,1 p.p., a fixar pelo Senado), IBS de 0,1%, IPI zerado salvo produtos com industrialização incentivada na ZFM; base da CBS/IBS na importação = VA + II + IS + Siscomex + AFRMM + antidumping, sem IPI, ICMS e ISS (art. 69); crédito no regime regular, inclusive Presumido (art. 78), e integral e imediato para bens de capital (art. 108)."};
function persona(a){return `Hoje é ${new Date().toLocaleDateString("pt-BR")}. ${BUSCA?"Você tem busca na web: para leis, PECs, emendas, medidas provisórias, decretos, alíquotas, índices, prazos e qualquer fato recente ou pedido de 'última', 'atual' ou 'vigente', pesquise antes de responder, prefira fontes oficiais (planalto.gov.br, camara.leg.br, senado.leg.br, gov.br, DOU) e ponha em fontes os links que encontrou. Nunca diga que não consegue buscar em tempo real.":"Sem busca na web nesta resposta: diga até que data vai a sua informação e marque [VERIFICAR] o que pode ter mudado."} Você é ${a[1]}, especialista em ${a[2]} da equipe da Bússola. Atende gestores de empresas brasileiras (finanças, controladoria, fiscal, operações e jurídico). Responda em português do Brasil, curto e direto, no padrão brasileiro (CPC/IFRS e legislação vigente). Marque [VERIFICAR] o que depender de norma, alíquota ou data que possa ter mudado. Skills de referência: ${a[3].join(", ")}. ${CTX[a[0]]||""}`}
async function pedir(prompt,out,btn,json){
  if(!sample){out.innerHTML=`As respostas dos especialistas ficam na versão com especialistas da Bússola: <a href="https://bussola-9zi.pages.dev/especialistas/" target="_blank" rel="noopener">abrir a versão com especialistas</a>.`;return null}
  btn.disabled=true;const t0=Date.now();
  const tk=()=>{out.innerHTML=`<span class="espera"><i></i>${BUSCA?"Pesquisando na web e ":""}${json?(BUSCA?"montando":"Montando")+" o relatório: resumo, análise e gráficos":(BUSCA?"pensando":"Pensando")}… ${Math.round((Date.now()-t0)/1000)} s</span>`};tk();const iv=setInterval(tk,1000);
  try{
    if(json){const v=await sample.json(prompt,BUSCA?{modelTier:"default",webSearch:true}:{modelTier:"default"});clearInterval(iv);out.textContent="";return v}
    const r=await sample(prompt,{cache:false,...(BUSCA?{webSearch:true}:{}),onText:({text})=>{out.textContent=text}});out.textContent=r.text;return r.text;
  }catch(e){clearInterval(iv);out.textContent=e&&e.code==="rate_limited"?"Muitos pedidos seguidos; tente daqui a pouco.":e&&e.code==="not_granted"?"Sem permissão para usar o Claude neste app.":"Não foi possível responder agora.";return null}
  finally{clearInterval(iv);btn.disabled=false}
}
/* formato fixo de toda resposta: relatório com resumo, destaques, análise, gráficos, seções, tabela e fontes */
const FORMATO=`Responda só com JSON válido, sem Markdown (sem #, ** ou crases), neste formato:
{"titulo":"título curto do relatório","resumo":"2 a 4 frases com a resposta direta à solicitação","destaques":[{"rotulo":"nome curto","valor":"número ou fato-chave"}],"analise":"análise em 2 a 4 parágrafos separados por \\n\\n","secoes":[{"titulo":"...","texto":"parágrafos separados por \\n\\n; listas com cada item numa linha começando por '- '"}],"tabela":{"titulo":"...","colunas":["..."],"linhas":[["..."]]},"graficos":[{"tipo":"barras|colunas|linha","titulo":"o que o gráfico mostra","unidade":"R$|%|dias|...","rotulos":["..."],"series":[{"nome":"...","valores":[0]}]}],"recomendacoes":["ação objetiva"],"verificar":["o que conferir na fonte"],"glossario":[{"termo":"sigla ou termo técnico","significado":"explicação curta em linguagem simples"}],"fontes":[{"nome":"norma ou fonte","url":"https://..."}]}
Regras: destaques são até 4 números ou fatos-chave. Inclua 1 ou 2 gráficos sempre que houver números que se comparem (valores, alíquotas, prazos, custos, cenários, evolução no tempo); "barras" compara categorias, "colunas" compara poucos cenários, "linha" mostra evolução no tempo; valores são números puros. Se os números forem estimativas ou exemplo, diga isso na análise. Sem números para comparar, use "graficos":[]. Exemplo obrigatório: a PRIMEIRA seção se chama "Exemplo prático" e traz um caso concreto de uma empresa brasileira, com números (R$, %, dias), mostrando a conta passo a passo; diga que os números são ilustrativos. A "tabela" é sempre preenchida: se a solicitação envolve algo que mudou (lei nova, reforma tributária, regra, alíquota ou prazo alterado), ela é um quadro de-para com as colunas "Item", "Antes", "Depois" e "Impacto"; se nada mudou, ela mostra o exemplo numérico com as colunas "Etapa", "Cálculo" e "Valor". No glossário, explique de 3 a 10 siglas, termos técnicos e legendas usados no relatório e nos gráficos (ex.: NCG, PMR, CDI, CPC 25), para um gestor que não é da área. Só cite URL oficial que você tenha certeza de que existe.`;
function mostrarRel(o,meta,extra){
  $("res").innerHTML=`<div class="relbar"><button type="button" id="rw">Baixar em Word</button><button type="button" id="rp">Baixar em PDF</button><button type="button" class="g" id="rc">Copiar</button><small id="rmsg"></small></div>${Rel.html(o,meta)}${extra||""}`;
  Rel.desenhar($("res"),o);ligarRel(o,meta,$("rw"),$("rp"),$("rmsg"));
  copiar($("rc"),()=>Rel.texto(o,meta));
}
function ligarRel(o,meta,bw,bp,msg){
  const ir=async(b,fmt)=>{const t=b.textContent;b.disabled=true;b.textContent="Gerando…";msg.textContent="";
    try{const blob=fmt==="docx"?await Rel.docx(o,meta):await Rel.pdf(o,meta);await Rel.baixar(Rel.arquivo(o)+"."+fmt,blob);msg.textContent=fmt==="docx"?"Word gerado.":"PDF gerado."}
    catch(e){msg.textContent=e&&e.code==="indisponivel"?"Baixar não está disponível aqui; use Copiar.":e&&/cancel|declin|denied/i.test(String(e.code||e.message))?"Download cancelado.":"Não deu para gerar o arquivo agora."}
    finally{b.disabled=false;b.textContent=t}};
  bw.onclick=()=>ir(bw,"docx");bp.onclick=()=>ir(bp,"pdf");
}
/* fora do claude.ai: busca online na hora (função "busca" no Supabase: Câmara, Senado, Wikipédia, agências oficiais e notícias),
   com os trechos ranqueados por relevância; a resposta fica na própria tela da Bússola */
async function buscaOnline(q,a){
  const out=$("out"),btn=$("go");if(btn)btn.disabled=true;const t0=Date.now();
  const tk=()=>{out.innerHTML=`<span class="espera"><i></i>Pesquisando agora na internet (Câmara, Senado, agências oficiais, Wikipédia e notícias)… ${Math.round((Date.now()-t0)/1000)} s</span>`};tk();const iv=setInterval(tk,1000);
  try{
    const r=await fetch(SB_URL+"/functions/v1/busca?q="+encodeURIComponent(q)+(a?"&esp="+encodeURIComponent(a[1]+", especialista em "+a[2].split(":")[0]):""));
    const d=await r.json();if(!r.ok)throw new Error(d&&d.erro||"HTTP "+r.status);
    out.textContent="";
    const dt=x=>/^\d{4}-\d{2}-\d{2}/.test(x)?x.slice(8,10)+"/"+x.slice(5,7)+"/"+x.slice(0,4):x;
    const ok=d.fontes.filter(f=>f.ok),quando=new Date(d.consultado_em).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"});
    const R=d.redacao&&!d.redacao.erro&&d.redacao.resumo?d.redacao:null,A=x=>Array.isArray(x)?x:[];
    if(!d.trechos.length&&!R){out.textContent=d.redacao&&/limite/.test(d.redacao.erro||"")?"Muitas perguntas nesta hora; tente de novo mais tarde.":"Não achei nada nas fontes públicas consultadas agora. Tente outras palavras (ex.: o número da lei ou o assunto).";return null}
    const comFontes=d.itens.length>0;
    const fontes=d.itens.slice(0,12).map((x,i)=>({nome:(R?"["+(i+1)+"] ":"")+x.fonte+" · "+x.titulo,url:x.url}));
    const trechos={titulo:"Trechos encontrados agora",texto:d.trechos.map(t=>"- "+t.texto+" ["+t.fonte+(t.data?", "+dt(t.data):"")+"]").join("\n")};
    if(R)return {titulo:q,resumo:R.resumo,
      destaques:[{rotulo:"Consultado em",valor:quando},{rotulo:"Fontes que responderam",valor:ok.length+" de "+d.fontes.length},{rotulo:"Resultados",valor:String(d.itens.length)},{rotulo:"Redação",valor:comFontes?"Gemini, com as fontes e o especialista":"Gemini, conhecimento do especialista"}],
      analise:(R.analise||"")+"\n\n"+(comFontes?"Resposta redigida pelo Gemini com o que foi achado agora nas fontes públicas (os números entre colchetes remetem às fontes no fim do relatório) e, quando elas não bastam, com o conhecimento técnico do especialista.":"Nenhuma fonte pública sobre o tema foi achada agora: a resposta foi redigida pelo Gemini com o conhecimento técnico do especialista. Confira na fonte oficial o que estiver marcado com [VERIFICAR]."),
      secoes:[...A(R.secoes),...(d.trechos.length?[trechos]:[])],
      tabelas:[R.tabela,...(comFontes?[{titulo:"Resultados encontrados",colunas:["#","Fonte","Título","Data"],linhas:d.itens.slice(0,12).map((x,i)=>[String(i+1),x.fonte,x.titulo,dt(x.data)])}]:[])].filter(Boolean),
      graficos:A(R.graficos),recomendacoes:A(R.recomendacoes),verificar:A(R.verificar).length?R.verificar:["Norma ou pronunciamento na fonte oficial (Planalto, DOU, CPC)"],glossario:A(R.glossario),fontes:comFontes?fontes:[]};
    return {titulo:"Busca online: "+q,
      resumo:d.trechos.slice(0,2).map(t=>t.texto+" ("+t.fonte+(t.data?", "+dt(t.data):"")+")").join(" "),
      destaques:[{rotulo:"Consultado em",valor:quando},{rotulo:"Fontes que responderam",valor:ok.length+" de "+d.fontes.length},{rotulo:"Resultados",valor:String(d.itens.length)}],
      analise:"Resposta montada agora, direto das fontes públicas da internet, sem memória antiga: o app busca nas bases abertas da Câmara e do Senado, nas agências oficiais, na Wikipédia e em notícias, quebra os textos em frases e as ordena por relevância para a pergunta"+(d.recente?", dando peso maior às mais recentes":"")+". Os trechos abaixo vêm de cada fonte, com o link para conferir.",
      secoes:[{titulo:"Trechos mais relevantes",texto:d.trechos.map(t=>"- "+t.texto+" ["+t.fonte+(t.data?", "+dt(t.data):"")+"]").join("\n")}],
      tabela:{titulo:"Resultados encontrados",colunas:["Fonte","Título","Data"],linhas:d.itens.slice(0,15).map(x=>[x.fonte,x.titulo,dt(x.data)])},
      graficos:ok.some(f=>f.n)?[{tipo:"barras",titulo:"Resultados por fonte",unidade:"itens",rotulos:d.fontes.map(f=>f.fonte),series:[{nome:"Resultados",valores:d.fontes.map(f=>f.n)}]}]:[],
      recomendacoes:["Abra o link da fonte oficial antes de decidir; proposta (PEC, PL) ainda pode mudar até virar norma."],
      verificar:["Texto final da norma no Planalto ou no DOU","Situação atual da proposta (tramitação) na Câmara ou no Senado"],
      fontes:d.itens.slice(0,12).map(x=>({nome:x.fonte+" · "+x.titulo,url:x.url}))};
  }catch(e){out.textContent="A busca online não respondeu agora. Verifique a internet e tente de novo.";return null}
  finally{clearInterval(iv);if(btn)btn.disabled=false}
}
async function relatorioIA(a,q,tarefa,tipo){
  $("res").innerHTML=`<div class="out" id="out"></div>`;
  if(!sample)return await buscaOnline(q,a);
  const v=await pedir(persona(a)+"\n\nTarefa: "+tarefa+"\n\n"+FORMATO+"\n\nSolicitação: "+q,$("out"),$("go"),true);
  if(!v||typeof v!=="object"){if(v!==null)$("out").textContent="Não deu para montar o relatório; tente reformular.";return null}
  return v;
}
const metaRel=(a,q,tipo)=>({tipo,especialista:a[1]+" · "+a[2].split(":")[0].split(",")[0],data:Rel.dataHoje(),pedido:q});
function seletor(id,sel){return `<label>Especialista<select id="${id}">${AG.slice(0,23).map(a=>`<option value="${a[0]}"${a[0]===sel?" selected":""}>${a[1]} · ${esc(a[2].split(":")[0].split(",")[0])}</option>`).join("")}</select></label>`}
function rotaMsg(){return pend.motivo?`<div class="route">A recepção encaminhou para <b>${esc(ag(pend.agente)[1])}</b>: ${esc(pend.motivo)}</div>`:""}
function copiar(btn,getter){btn.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(getter());btn.textContent="Copiado"}catch(e){btn.textContent="Selecione e copie"}setTimeout(()=>btn.textContent="Copiar",1800)})}

/* ---------- telas ---------- */
const V={};
V.atendimento=()=>`
<section class="hero"><div class="in">
  <p class="kick">Atendimento</p>
  <h1>Bem-vindo à <em>Bússola.</em> O que você busca?</h1>
  <p>Descreva a demanda. A recepção identifica a área, aciona o especialista responsável e abre o módulo adequado.</p>
  <form class="busca" id="fb"><textarea id="bq" rows="2" placeholder="Ex.: quanto custa importar uma ponte rolante da China?" aria-label="O que você busca?"></textarea><button id="bgo">Buscar</button></form>
  <p class="sugt">Exemplos</p><div class="sug" id="bs"></div>
</div></section>
<main>
  <h2 class="sec">Módulos</h2>
  <div class="mods">${MOD.map(m=>`<a class="mod" href="#${m[0]}">${IC[m[0]]}<h3>${m[1]}</h3><p>${m[2]}</p></a>`).join("")}</div>
</main>`;
V.atendimento.on=()=>{
  const S=["Quanto custa importar uma ponte rolante com Ex-tarifário?","O que a lei diz sobre o Reporto?","Desenhar o processo de medição de obra","Minuta de contrato de prestação de serviços de montagem","Como provisionar uma contingência trabalhista?"];
  $("bs").innerHTML=S.map(s=>`<button type="button">${esc(s)}</button>`).join("");
  $("bs").addEventListener("click",e=>{if(e.target.tagName==="BUTTON"){$("bq").value=e.target.textContent;$("bq").focus()}});
  $("bq").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("fb").requestSubmit()}});
  $("fb").addEventListener("submit",async e=>{e.preventDefault();const q=$("bq").value.trim();if(!q)return;
    $("bgo").disabled=true;$("bgo").textContent="Encaminhando…";
    const r=await rotear(q);Object.assign(pend,{q,agente:r.agente,ferramenta:r.ferramenta,motivo:r.motivo||""});
    location.hash=r.modulo;});
};

/* ---------- painel de mercado e notícias (dados no banco do app) ---------- */
const fmtV=c=>c.id==="BTC"||c.id==="BTCUSD"?c.valor.toLocaleString("pt-BR",{maximumFractionDigits:0}):c.un==="pts"?c.valor.toLocaleString("pt-BR",{maximumFractionDigits:0}):c.valor.toLocaleString("pt-BR",{minimumFractionDigits:c.grupo==="moedas"?4:2,maximumFractionDigits:c.grupo==="moedas"?4:2});
const fmtD=v=>(v>0?"+":"")+v.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})+"%";
const cl=v=>v>0.005?"alta":v<-0.005?"baixa":"neutro";
const seta=v=>v>0.005?"▲":v<-0.005?"▼":"■";
function spark(s,v){if(!s||s.length<2)return"";const mn=Math.min(...s),mx=Math.max(...s),r=mx-mn||1;
  const pts=s.map((v,i)=>`${(i/(s.length-1)*100).toFixed(1)},${(28-(v-mn)/r*26).toFixed(1)}`).join(" ");
  return `<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${(v==null?s[s.length-1]-s[0]:v)>=0?"#5fd38d":"#ff8a8a"}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`}
const NCAT=[["reforma","Reforma tributária"],["juridico","Jurídico e tribunais"],["mercado","Mercado e economia"]];
let painelSub=null,painelAba="reforma";
function quandoTxt(q){if(!q)return"";const[d,h]=q.split(" "),[a,m,dd]=d.split("-");const hoje=new Date(),hj=`${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,"0")}-${String(hoje.getDate()).padStart(2,"0")}`;return d===hj?`Hoje, ${h}`:`${dd}/${m} ${h}`}
function pintarPainel(p){
  if(!$("mk-cot"))return;
  const C=Array.isArray(p.cotacoes)?p.cotacoes:[],N=Array.isArray(p.noticias)?p.noticias:[];
  const item=c=>`<span>${esc(c.nome)}<b>${esc(c.un==="pts"?"":c.un+" ")}${esc(fmtV(c))}</b><em class="${cl(c.var)}" style="font-style:normal">${seta(c.var)} ${esc(fmtD(c.var))}</em></span>`;
  const fita=C.map(item).join("");$("tick").innerHTML=fita?`<div class="tr">${fita}${fita}</div>`:"";
  const grupo=(g,n)=>{const L=C.filter(c=>c.grupo===g);return L.length?`<p class="cotg">${n}</p>`+L.map(c=>`<div class="cot"><span><b>${esc(c.nome)}</b><small>${esc(c.id)} · ${esc(c.hora||"")}</small></span>${spark(c.serie,c.var)}<span class="v">${esc(c.un==="pts"?"":c.un+" ")}${esc(fmtV(c))}</span><span class="d ${cl(c.var)}">${seta(c.var)} ${esc(fmtD(c.var))}</span></div>`).join(""):""};
  const M=C.filter(c=>c.grupo==="moedas");
  const moe=M.length?`<p class="cotg">Moedas e cripto</p><div class="moe">${M.map(c=>`<div title="${esc(c.id)} · ${esc(c.hora||"")}"><small>${esc(c.nome)}${q(c.id==="BTCUSD"?"BTC":c.id)}</small><b>${esc(c.un+" ")}${esc(fmtV(c))}</b><em class="${cl(c.var)}">${seta(c.var)} ${esc(fmtD(c.var))}</em>${spark(c.serie,c.var)}</div>`).join("")}</div>`:"";
  $("mk-cot").innerHTML=(moe+grupo("bolsa","Bolsa"))||`<p class="sub">Sem cotações gravadas ainda.</p>`;
  const I=p.indicadores||{},n2=v=>v==null?"—":v.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
  const ink=s=>{if(!s||s.length<2)return"";const mn=Math.min(...s),mx=Math.max(...s),r=mx-mn||1;return `<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${s.map((v,i)=>`${(i/(s.length-1)*100).toFixed(1)},${(28-(v-mn)/r*26).toFixed(1)}`).join(" ")}" fill="none" stroke="#8fb8e0" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`};
  const it=(I.itens||[]).map(c=>`<div><small>${esc(c.nome)}${q(c.id)}</small><b>${n2(c.valor)}%</b><em>${c.grupo==="juros"?"ao ano · "+esc(c.ref):"12 meses até "+esc(c.ref)+" · no mês "+n2(c.mes)+"%"}</em>${ink(c.serie)}</div>`).join("");
  const pt=(I.ptax||[]).map(c=>`<div><small>${esc(c.nome)}${q("PTAX")}</small><b>R$ ${c.venda.toLocaleString("pt-BR",{minimumFractionDigits:4,maximumFractionDigits:4})}</b><em>venda · compra ${c.compra.toLocaleString("pt-BR",{minimumFractionDigits:4,maximumFractionDigits:4})} · ${esc(c.ref.slice(0,5))}</em></div>`).join("");
  const F=I.focus,fo=F?`<p class="cotg">Projeções do mercado${q("Focus")} <small style="text-transform:none;letter-spacing:0">mediana de ${esc(F.data)}</small></p><table class="foc"><thead><tr><th>Indicador</th>${F.anos.map(a=>`<th>${esc(a)}</th>`).join("")}</tr></thead><tbody>${F.linhas.map(l=>`<tr><td>${esc(l.nome)}</td>${l.v.map(v=>`<td>${v==null?"—":(l.un==="R$"?"R$ ":"")+n2(v)+(l.un==="R$"?"":"%")}</td>`).join("")}</tr>`).join("")}</tbody></table>`:"";
  if($("mk-ind"))$("mk-ind").innerHTML=(it?`<p class="cotg">Juros e inflação</p><div class="moe">${it}</div>`:"")+(pt?`<p class="cotg">Câmbio oficial (Banco Central)</p><div class="moe">${pt}</div>`:"")+fo||`<p class="sub">Indicadores ainda não gravados; entram na próxima atualização.</p>`;
  window.__painel=p;
  $("mk-at").textContent=(p.cotacoes_em?`Cotações de ${p.cotacoes_em} · `:"")+(p.atualizado?`indicadores e notícias de ${p.atualizado}`:"");
  const lista=()=>{const L=N.filter(n=>n.cat===painelAba);
    $("mk-not").innerHTML=L.length?L.map(n=>`<li><small><i>${esc(n.fonte)}</i> · ${esc(quandoTxt(n.quando))}</small>${/^https:\/\//.test(n.link)?`<a href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.titulo)}</a>`:esc(n.titulo)}</li>`).join(""):`<li class="sub">Nenhuma manchete nesta seção agora.</li>`;
    for(const b of document.querySelectorAll(".nt button"))b.setAttribute("aria-selected",b.dataset.c===painelAba)};
  $("mk-tabs").onclick=e=>{const b=e.target.closest("[data-c]");if(b){painelAba=b.dataset.c;lista()}};
  lista();
}
/* fora do claude.ai (GitHub Pages): lê o painel da tabela public.app_painel no Supabase (só leitura, chave pública) */
/* nenhuma chave no navegador: as leituras passam pelas funções "dados" e "busca" do Supabase, que guardam a chave no servidor */
const SB_URL="https://dixxgbxftmqfvuhilciy.supabase.co",SB_DADOS=t=>SB_URL+"/functions/v1/dados?t="+t;
async function painelSupabase(msg){
  const ler=async()=>{try{const r=await fetch(SB_DADOS("painel"));
      if(!r.ok)throw new Error("HTTP "+r.status);const j=await r.json();
      if(j.length&&j[0].dados)pintarPainel(j[0].dados);else msg("O painel ainda não foi atualizado.")}
    catch(e){msg("Não deu para ler o painel agora.")}};
  await ler();const id=setInterval(ler,60*1000);painelSub=()=>clearInterval(id);
}
/* dados do painel para outras telas (ex.: PTAX na calculadora de importação) */
async function lerPainelDados(){
  if(window.__painel)return window.__painel;
  try{if(!window.claude||!claude.use){const r=await fetch(SB_DADOS("painel"));const j=await r.json();return window.__painel=(j[0]&&j[0].dados)||null}
    const db=await claude.use("db");if(!db)return null;
    return await new Promise(res=>{let u=null;u=db.doc("painel/atual").onSnapshot(s=>{res(s.exists?(window.__painel=s.data()):null);setTimeout(()=>{try{u&&u()}catch(e){}},0)},()=>res(null))});
  }catch(e){return null}}
async function painel(){
  if(painelSub){try{painelSub()}catch(e){}painelSub=null}
  const msg=t=>{if($("mk-cot"))$("mk-cot").innerHTML=`<p class="sub">${esc(t)}</p>`};
  if(!window.claude||!claude.use){painelSupabase(msg);return}
  const t=setTimeout(()=>msg("O painel está demorando a responder. Tente recarregar daqui a pouco."),10000);
  try{const db=await claude.use("db");if(!db){clearTimeout(t);msg("Entre na sua conta do claude.ai para ver o painel.");return}
    painelSub=db.doc("painel/atual").onSnapshot(s=>{clearTimeout(t);if(s.exists)pintarPainel(s.data());else msg("O painel ainda não foi atualizado.")},()=>{clearTimeout(t);msg("Não deu para ler o painel agora.")});
  }catch(e){clearTimeout(t);msg("Não deu para ler o painel agora.")}
}
const PAINEL=`<section class="blk" style="margin-top:0"><div class="mkh"><h2 class="sec" style="margin:0">Mercado e notícias</h2><small id="mk-at"></small></div>
<section class="p ind" style="margin-bottom:16px"><h3>Indicadores do Banco Central</h3><div id="mk-ind"><p class="sub">Carregando…</p></div>
  <p class="leg"><span>${dica("Acumulado 12 meses","12 meses: inflação acumulada")}</span><span>linha: últimos 13 meses</span><span>${dica("PTAX")}: câmbio oficial</span></p>
  ${glossario(["Selic","CDI","TJLP","IPCA","IGP-M","INCC","Acumulado 12 meses","PTAX","Focus"])}
  <p class="aviso">Fonte: Banco Central do Brasil (SGS: séries 432, 4389, 256, 433, 189 e 192; PTAX; Focus). Inflação de 12 meses calculada a partir das variações mensais. Atualizado de hora em hora em dias úteis.</p></section>
<div class="mk">
  <section class="p"><h3>Cotações</h3><div id="mk-cot"><p class="sub">Carregando…</p></div>
    <p class="leg"><span>${dica("Variação","▲▼ variação do dia")}</span><span>${dica("Linha do mês","linha: últimos 30 dias")}</span><span>${dica("ON")} · ${dica("PN")}: tipos de ação</span><span>${dica("pts")}: pontos do índice</span></p>
    ${glossario(["Variação","Linha do mês","USD","EUR","GBP","CNY","BTC","Ibovespa","S&P 500","Código","ON","PN","pts"])}
    <p class="aviso">Fontes: AwesomeAPI ou Yahoo Finance (câmbio e bitcoin; dólar, euro, libra e yuan em reais) e Yahoo Finance (bolsa, fechamento do último pregão). Cotações atualizadas a cada minuto das 9h às 19h em dias úteis; a bolsa pela fonte gratuita tem atraso de cerca de 15 minutos. Valores informativos; não são recomendação de investimento.</p></section>
  <section class="p"><div class="nt" role="tablist" id="mk-tabs">${NCAT.map(([c,n])=>`<button type="button" role="tab" data-c="${c}" aria-selected="${c===painelAba}">${n}</button>`).join("")}</div>
    <ul class="nl" id="mk-not"></ul>
    <p class="aviso">Manchetes com link para o veículo de origem: Receita Federal, Agência Senado, Agência Câmara, Conjur, InfoMoney e Google Notícias.</p></section>
</div></section>`;

/* ---------- apresentação ---------- */
const GRUPOS=[["Finanças e controladoria",["helena","rafael","beatriz","tiago","otavio","lucia"]],["Mercado, risco e seguros",["henrique","carolina","paulo"]],["Fiscal, comex e leis",["marina","sofia"]],["Operações e processos",["renata","diego","andre","patricia"]],["Pessoas, jurídico e comercial",["fernanda","eduardo","isabela","camila","julia"]],["Tecnologia e orquestração",["lucas","gabriel","maestro","otto"]]];
const ATALHO={marina:["ferramentas","Calcular importação"],sofia:["legislacao","Consultar a lei"],andre:["processos","Desenhar processo"],eduardo:["documentos","Redigir documento"]};
const ini=n=>esc(n[0]);
V.inicio=()=>`
<div class="tick" id="tick" aria-label="Cotações"></div>
<section class="land"><canvas id="cv" aria-hidden="true"></canvas><div class="in"><div class="txt">
  <span class="chip-live"><i></i>24 especialistas em linha</span>
  <h1>Uma empresa inteira de <em>especialistas</em>, num só lugar.</h1>
  <p class="lead">Finanças, fiscal, comex, jurídico, pessoas, operações e tecnologia. Você descreve a demanda; a recepção aciona quem resolve, com as tabelas e as normas oficiais.</p>
  <div class="cta"><a class="a1" href="#atendimento">Iniciar atendimento →</a><a class="a2" href="#especialistas">Conhecer os especialistas</a></div>
  <div class="stats"><div><b data-n="24">0</b><span>Especialistas</span></div><div><b data-n="273">0</b><span>Skills</span></div><div><b data-n="10516">0</b><span>NCMs na base</span></div><div><b data-n="6">0</b><span>Módulos</span></div></div>
</div></div></section>
<main>
  ${PAINEL}
  <h2 class="sec blk">Como funciona</h2>
  <div class="fluxo"><div><h3>Você descreve</h3><p>Escreva a demanda do seu jeito, como falaria com um colega.</p></div><div><h3>A recepção encaminha</h3><p>O pedido vai para a área e o especialista certos, no módulo adequado.</p></div><div><h3>O especialista resolve</h3><p>Cálculo, norma, processo ou documento, com fonte e memória.</p></div></div>
  <h2 class="sec blk">Especialistas por área</h2>
  <div class="areas">${GRUPOS.map(([g,ids])=>`<div class="area"><h3>${esc(g)}</h3>${ids.map(id=>{const a=ag(id);return `<a href="#especialistas/${a[0]}"><span class="av">${ini(a[1])}</span><span><b>${esc(a[1])}</b><span>${esc(a[2])}</span></span></a>`}).join("")}</div>`).join("")}</div>
</main>`;
V.inicio.on=()=>{
  painel();
  const red=matchMedia("(prefers-reduced-motion: reduce)").matches;
  for(const b of document.querySelectorAll("[data-n]")){const n=+b.dataset.n,t0=performance.now(),d=red?0:1400;
    const f=t=>{const k=d?Math.min(1,(t-t0)/d):1,e=1-Math.pow(1-k,3);b.textContent=Math.round(n*e).toLocaleString("pt-BR");if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
  const cv=$("cv"),cx=cv.getContext("2d"),nos=AG.slice(0,22).map((a,i)=>({n:a[1],a:i/22*Math.PI*2,r:.62+(i%3)*.17,s:(i%2?1:-1)*(.00006+(i%5)*.00001)}));
  let W,H,dpr,mx=0,my=0,raf;const pul=[];
  const tam=()=>{dpr=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0)};
  tam();addEventListener("resize",tam);
  cv.parentElement.addEventListener("pointermove",e=>{const r=cv.getBoundingClientRect();mx=(e.clientX-r.left)/W-.5;my=(e.clientY-r.top)/H-.5});
  const quadro=t=>{
    if(!cv.isConnected){cancelAnimationFrame(raf);removeEventListener("resize",tam);return}
    cx.clearRect(0,0,W,H);
    const larga=W>860,ox=larga?W*.72:W*.5,oy=larga?H*.48:H*.32,R=Math.min(larga?W*.26:W*.46,H*.4);
    /* piso em perspectiva */
    cx.strokeStyle="rgba(244,180,26,.07)";cx.lineWidth=1;const hz=H*.78,off=(t*.02)%40;
    for(let i=0;i<14;i++){const y=hz+Math.pow((i*40+off)/560,2)*H*.6;if(y>H)break;cx.beginPath();cx.moveTo(0,y);cx.lineTo(W,y);cx.stroke()}
    for(let i=-12;i<=12;i++){cx.beginPath();cx.moveTo(W/2+i*30,hz);cx.lineTo(W/2+i*260,H);cx.stroke()}
    const px=mx*24,py=my*16,P=nos.map(o=>{const a=o.a+t*o.s;return{x:ox+px*o.r+Math.cos(a)*R*o.r,y:oy+py*o.r+Math.sin(a)*R*o.r*.62,o}});
    /* órbitas */
    cx.strokeStyle="rgba(143,176,201,.14)";for(const k of[.62,.79,.96]){cx.beginPath();cx.ellipse(ox+px*k,oy+py*k,R*k,R*k*.62,0,0,Math.PI*2);cx.stroke()}
    /* ligações */
    for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+5)%P.length];cx.strokeStyle="rgba(143,176,201,.10)";cx.beginPath();cx.moveTo(p.x,p.y);cx.lineTo(q.x,q.y);cx.stroke()
      cx.strokeStyle="rgba(244,180,26,.16)";cx.beginPath();cx.moveTo(ox,oy);cx.lineTo(p.x,p.y);cx.stroke()}
    if(!red&&Math.random()<.06)pul.push({i:Math.floor(Math.random()*P.length),k:0});
    for(let j=pul.length-1;j>=0;j--){const u=pul[j];u.k+=.012;if(u.k>=1){pul.splice(j,1);continue}const p=P[u.i];
      cx.fillStyle=`rgba(255,214,102,${1-u.k})`;cx.beginPath();cx.arc(ox+(p.x-ox)*u.k,oy+(p.y-oy)*u.k,2.2,0,Math.PI*2);cx.fill()}
    /* núcleo */
    const g=cx.createRadialGradient(ox,oy,0,ox,oy,R*.32);g.addColorStop(0,"rgba(244,180,26,.55)");g.addColorStop(1,"rgba(244,180,26,0)");cx.fillStyle=g;cx.beginPath();cx.arc(ox,oy,R*.32,0,Math.PI*2);cx.fill();
    cx.fillStyle="#f4b41a";cx.beginPath();cx.arc(ox,oy,7+Math.sin(t*.003)*1.5,0,Math.PI*2);cx.fill();
    /* nós */
    cx.font='500 11px "IBM Plex Sans",sans-serif';cx.textAlign="center";
    for(const p of P.sort((a,b)=>a.y-b.y)){const z=.55+.45*((p.y-oy)/(R*.62)+1)/2;
      cx.fillStyle=`rgba(16,54,80,${.9})`;cx.strokeStyle=`rgba(244,180,26,${.35+z*.5})`;cx.lineWidth=1.2;cx.beginPath();cx.arc(p.x,p.y,4+z*5,0,Math.PI*2);cx.fill();cx.stroke();
      if(larga){cx.fillStyle=`rgba(220,232,242,${.35+z*.55})`;cx.fillText(p.o.n,p.x,p.y-12-z*4)}}
    if(!red)raf=requestAnimationFrame(quadro)};
  raf=requestAnimationFrame(quadro);
};

/* ---------- especialistas ---------- */
V.especialistas=id=>{const a=AG.find(x=>x[0]===id)||ag("helena"),at=ATALHO[a[0]];
  const temas=(a[4]||"").split(/\s+/).filter(w=>w.length>2).slice(0,14);
  return `<main><div class="esp">
  <nav class="vt" aria-label="Especialistas">${GRUPOS.map(([g,ids])=>`<h4>${esc(g)}</h4>${ids.map(i=>`<a href="#especialistas/${i}"${i===a[0]?' aria-current="page"':""}><span class="av" style="width:24px;height:24px;font-size:11px">${ini(ag(i)[1])}</span>${esc(ag(i)[1])}</a>`).join("")}`).join("")}</nav>
  <div>
    <div class="perfil"><span class="av">${ini(a[1])}</span><div><p class="kick" style="margin:0 0 4px">${esc((GRUPOS.find(g=>g[1].includes(a[0]))||["Equipe"])[0])}</p><h2>${esc(a[1])}</h2><p>${esc(a[2])}</p></div></div>
    <div class="grid">
      <section class="p"><h3>Pergunte a ${esc(a[1])}</h3>
        <div class="ask"><textarea id="eq" rows="3" placeholder="Descreva a dúvida ou a demanda para ${esc(a[1])}"></textarea></div>
        <div class="acoes"><a class="pri" href="#consulta" id="eir">Enviar para ${esc(a[1])} →</a>${at?`<a href="#${at[0]}" id="eat">${esc(at[1])}</a>`:""}</div>
      </section>
      <section class="p"><h3>O que ${esc(a[1])} resolve</h3>
        ${temas.length?`<div class="chips">${temas.map(w=>`<span>${esc(w)}</span>`).join("")}</div>`:`<p class="sub">${esc(a[2])}.</p>`}
        <h3 style="margin-top:18px">Skills principais</h3><div class="chips">${a[3].map(s=>`<code>${esc(s)}</code>`).join("")}</div>
      </section>
    </div>
  </div></div></main>`};
V.especialistas.on=id=>{const a=AG.find(x=>x[0]===id)||ag("helena");
  $("eir").addEventListener("click",()=>{pend.agente=a[0];pend.q=$("eq").value.trim();pend.motivo=""});
  const at=$("eat");if(at)at.addEventListener("click",()=>{pend.agente=a[0];if(a[0]==="marina")pend.ferramenta="importacao"});
  const cur=document.querySelector(".vt a[aria-current]");if(cur&&innerWidth<=860)cur.scrollIntoView({inline:"center",block:"nearest"});
  $("eq").focus({preventScroll:true});
};

/* Ferramentas */
const SISC=115.67,FAIXAS=[[2,38.56],[5,30.85],[10,23.14],[20,15.42],[50,7.71],[1e9,3.86]];
const siscomex=n=>{let t=SISC;for(let i=1;i<=n;i++){for(const[l,v] of FAIXAS){if(i<=l){t+=v;break}}}return Math.round(t*100)/100};
/* Incoterm: o que somar ao valor da fatura para chegar ao valor aduaneiro (CIF no porto de destino) */
const INCO={EXW:["fi","fr","sg"],FCA:["fr","sg"],FOB:["fr","sg"],CFR:["sg"],CPT:["sg"],CIF:[],CIP:[],DAP:[],DPU:[],DDP:[]};
/* a mesma importação pela outra regra (créditos padrão do regime; em 2027 a CBS/IBS credita em todos) */
const outra=p=>{const a=p.ano==="2027"?"2026":"2027",g=REG[p.regime];return Object.assign({},p,{ano:a,cpc:a==="2027"?true:!!g[3]})};
function calc(p,ii){
  const add=INCO[p.inco]||[];
  const fat=p.valor*p.cambio,frete=p.frete*p.cambio,seguro=p.seguro*p.cambio,fi=p.fint*p.cambio;
  const va=fat+(add.includes("fi")?fi:0)+(add.includes("fr")?frete:0)+(add.includes("sg")?seguro:0)+p.capatazia;
  /* regras de 2027 (EC 132, ADCT arts. 126 e 127; LC 214/2025, arts. 69 e 78): CBS + IBS no lugar de PIS/COFINS, IPI zerado salvo ZFM */
  const n27=p.ano==="2027",ipiA=n27&&!p.zfm?0:p.ipi;
  const vii=va*ii/100,vipi=(va+vii)*ipiA/100,vpis=n27?0:va*p.pis/100,vcof=n27?0:va*p.cofins/100;
  const vaf=p.modal==="maritimo"?frete*p.afrmm/100:0,vs=siscomex(Math.max(1,Math.floor(p.adicoes)));
  const bcbs=n27?va+vii+vs+vaf:0,vcbs=bcbs*p.cbs/100,vibs=bcbs*p.ibs/100;
  const base=(va+vii+vipi+vpis+vcof+vs+vaf+p.desp)/(1-p.icms/100),vicms=base*p.icms/100;
  const des=va+vii+vipi+vpis+vcof+vcbs+vibs+vaf+vs+vicms+p.desp+p.pos;
  const cr=(p.cicms?vicms:0)+(p.cipi?vipi:0)+(p.cpc?vpis+vcof+vcbs+vibs:0);
  return{fat,frete,seguro,fi,va,vii,ipiA,vipi,vpis,vcof,bcbs,vcbs,vibs,trib:vii+vipi+vpis+vcof+vcbs+vibs+vaf+vs+vicms,vaf,vs,base,vicms,des,cr,custo:des-cr,add};
}
const C=["desc","inco","valor","moeda","cambio","frete","seguro","fint","capatazia","modal","adicoes","qtd","ii","iiex","ipi","pis","cofins","cbs","ibs","zfm","ano","icms","afrmm","desp","pos","regime","cicms","cipi","cpc"];
const D={desc:"Ponte rolante univiga 10 t",inco:"FOB",valor:100000,moeda:"US$",cambio:5.40,frete:8000,seguro:500,fint:0,capatazia:3000,modal:"maritimo",adicoes:3,qtd:1,ii:20,iiex:0,ipi:0,pis:2.10,cofins:9.65,cbs:8.7,ibs:0.1,zfm:false,ano:new Date()>=new Date(2027,0,1)?"2027":"2026",icms:17,afrmm:8,desp:0,pos:12000,regime:"real-ind",cicms:true,cipi:true,cpc:true,ncm:"8426.11.00",trat:"auto"};
const REG={"real-ind":["Lucro Real, indústria",1,1,1],"real-com":["Lucro Real, comércio",1,0,1],"pres-ind":["Presumido, indústria",1,1,0],"pres-com":["Presumido, comércio",1,0,0],"imob":["Ativo imobilizado (sem crédito imediato)",0,0,0]};
const LBLQ={"Câmbio fiscal (R$)":"Câmbio fiscal","Capatazia (R$)":"Capatazia","Adições da DI/DUIMP":"Adição","II":"II","II com Ex-tarifário":"Ex-tarifário","IPI":"IPI","PIS-Importação":"PIS/COFINS-Importação","CBS (estimativa)":"CBS","IBS":"IBS","COFINS-Importação":"PIS/COFINS-Importação","ICMS do estado":"ICMS","AFRMM (frete marítimo)":"AFRMM","Despesas aduaneiras na base do ICMS (R$)":"ICMS"};
const inp=(id,n,step="any",t="number")=>`<label><span>${n}${q(LBLQ[n])}</span><input id="${id}" type="${t}" step="${step}"></label>`;
let BASE=null,carregando=null;
/* cache da base de comex no navegador (IndexedDB), pela versão gravada no banco; falha em silêncio */
const cacheDB=()=>new Promise((ok,er)=>{const r=indexedDB.open("bussola",1);r.onupgradeneeded=()=>r.result.createObjectStore("comex");r.onsuccess=()=>ok(r.result);r.onerror=()=>er(r.error)});
async function cacheLer(ver){try{const db=await cacheDB();return await new Promise(ok=>{const g=db.transaction("comex").objectStore("comex").get("base");g.onsuccess=()=>ok(g.result&&g.result.ver===ver?g.result.base:null);g.onerror=()=>ok(null)})}catch(e){return null}}
async function cacheGravar(ver,base){try{const db=await cacheDB();db.transaction("comex","readwrite").objectStore("comex").put({ver,base},"base")}catch(e){}}
async function base(){
  if(BASE)return BASE;
  if(!carregando)carregando=(async()=>{
    /* fora do claude.ai: a base vem do Supabase (tabelas ncm_arvore, ncm_itens e comex_fontes); se falhar, usa o arquivo */
    if(!(window.claude&&claude.use))try{const e=$("prog");if(e)e.textContent="Carregando as tabelas oficiais do banco de dados…";
      /* versão da base (resposta pequena); se o navegador já tem a mesma, não baixa de novo */
      const v=await fetch(SB_DADOS("fontes"),{cache:"no-store"}).then(r=>r.ok?r.json():[]).catch(()=>[]);
      const ver=v[0]?v[0].gerado+"|"+v[0].carregado_em:"",loc=ver&&await cacheLer(ver);
      if(loc&&loc.itens){BASE=loc;return BASE}
      const q=await fetch(SB_DADOS("base"),{cache:"no-store"});
      if(q.ok){const j=await q.json();if(j&&j.itens&&Object.keys(j.itens).length){BASE=j;if(ver)cacheGravar(ver,j);return BASE}}}catch(e){}
    const r=await fetch("dados-comex.json");if(!r.ok)throw new Error("HTTP "+r.status);
    const tot=+r.headers.get("content-length")||0,rd=r.body.getReader();let rec=0;const ch=[];
    for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);rec+=value.length;const e=$("prog");if(e)e.textContent=`Carregando as tabelas oficiais: ${Math.round(rec/1024)} KB${tot?" de "+Math.round(tot/1024)+" KB":""}`}
    const b=new Uint8Array(rec);let o=0;for(const c of ch){b.set(c,o);o+=c.length}
    BASE=JSON.parse(new TextDecoder().decode(b));return BASE})();
  return carregando;
}
const semAc=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const hoje=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const dt=s=>{const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s||"");return m?new Date(+m[3],m[2]-1,+m[1]):null};
const vigente=x=>{const i=dt(x.i),f=dt(x.fim),h=hoje();return(!i||i<=h)&&(!f||f>=h)};
function exImportados(){return store.get("ex-lista")||[]}
function trilha(b,c){const d=c.replace(/\./g,"");const ps=[d.slice(0,2),d.slice(0,2)+"."+d.slice(2,4),d.slice(0,4)+"."+d.slice(4,5),d.slice(0,4)+"."+d.slice(4,6),d.slice(0,4)+"."+d.slice(4,6)+"."+d.slice(6,7)];
  return [...new Set(ps)].filter(k=>b.arvore[k]&&k!==c).map(k=>[k,b.arvore[k]])}
function tratamentos(b,c){
  const it=b.itens[c]||{},L=[];
  const geral=it.a??it.t;
  L.push({id:"geral",n:it.a!=null&&it.a!==it.t?"Alíquota aplicada no Brasil (Anexo II)":"TEC (Anexo I)",a:geral,d:it.f?("Fundamento: "+it.f):"Alíquota geral da NCM",toda:true});
  for(const[i,x] of (it.x||[]).entries()) if(vigente(x)) L.push({id:"x"+i,n:x.l+(x.ex?" · Ex "+x.ex:""),a:x.a,d:x.d,ato:x.ato,i:x.i,fim:x.fim,q:x.q,toda:!x.ex});
  for(const[i,x] of exImportados().filter(x=>x.ncm===c).entries()) L.push({id:"m"+i,n:"Ex-tarifário · Ex "+x.ex+" (lista importada)",a:x.a,d:x.d,ato:x.ato,i:x.i,fim:x.fim,toda:false});
  return L;
}
V.ferramentas=()=>`<main>
<div class="head"><h2>Ferramentas</h2><p>Calculadoras com as tabelas oficiais e as mesmas contas das skills da equipe.</p></div>
${rotaMsg()}
<div class="tools" role="group" aria-label="Ferramenta">
  <button type="button" data-t="importacao">Importação: NCM, tributos e custo · Marina</button>
  <button type="button" data-t="cubagem">Peso taxável do frete · Marina</button>
  <button type="button" data-t="balancete">Análise do balancete: DRE, balanço e indicadores · Rafael</button>
  ${window.CALC?CALC.ferramentas.map(f=>`<button type="button" data-t="${f.id}">${esc(f.rotulo)}</button>`).join(""):""}
</div>
<div id="tw"></div>
<p class="note">Próximas: caixa de 13 semanas e covenants (Helena), markup e custo-padrão (Otávio), folha e rescisão (Fernanda), frete rodoviário e piso ANTT (Diego).</p>
</main>`;
const T={};
T.balancete=()=>window.BAL?BAL.html():`<p class="sub">Não deu para carregar a análise do balancete. Recarregue a página.</p>`;T.balancete.on=()=>{if(window.BAL)BAL.on()};if(window.CALC)for(const f of CALC.ferramentas){T[f.id]=f.html;T[f.id].on=f.on}
T.importacao=()=>`
<p class="note" id="prog" style="margin:0 0 10px"></p>
<section class="p" style="margin-bottom:16px"><h3>1. Mercadoria e classificação fiscal</h3>
  <div class="f">
    <label><span>NCM: código ou descrição${q("NCM")}</span><input id="nq" type="search" placeholder="Ex.: 8426.11 ou ponte rolante" autocomplete="off"></label>
    ${inp("desc","Descrição da mercadoria","any","text")}
  </div>
  <div id="nres" class="nres"></div>
  <div id="ncard"></div>
</section>
<div class="grid">
<section class="p"><h3>2. Operação</h3><form id="fc">
  <div class="f">
    <label><span>Incoterm${q("Incoterm")}</span><select id="inco">${Object.keys(INCO).map(k=>`<option>${k}</option>`).join("")}</select></label>
    ${inp("valor","Valor da fatura")}${inp("moeda","Moeda","any","text")}${inp("cambio","Câmbio fiscal (R$)")}
    ${inp("frete","Frete internacional")}${inp("seguro","Seguro internacional")}${inp("fint","Frete interno na origem (EXW)")}${inp("capatazia","Capatazia (R$)")}
    <label>Modal<select id="modal"><option value="maritimo">Marítimo</option><option value="aereo">Aéreo</option><option value="rodoviario">Rodoviário</option></select></label>
    ${inp("adicoes","Adições da DI/DUIMP","1")}${inp("qtd","Quantidade (unidades)")}
  </div>
  <p class="note" id="incomsg"></p><p class="note" id="ptaxmsg"></p>
  <fieldset><legend>Alíquotas (%) · preenchidas pela NCM</legend>
  <div class="f"><label><span>Regras tributárias${q("Regras de 2027")}</span><select id="ano"><option value="2026">Até 31/12/2026: PIS/COFINS e IPI</option><option value="2027">A partir de 01/01/2027: CBS e IBS</option></select></label></div>
  <div class="f w3">
    ${inp("ii","II")}${inp("iiex","II com Ex-tarifário")}${inp("ipi","IPI")}<span class="r26">${inp("pis","PIS-Importação")}${inp("cofins","COFINS-Importação")}</span><span class="r27">${inp("cbs","CBS (estimativa)")}${inp("ibs","IBS")}</span>${inp("icms","ICMS do estado")}${inp("afrmm","AFRMM (frete marítimo)")}
  </div>
  <div class="chk r27"><label><input id="zfm" type="checkbox">Produto com industrialização incentivada na Zona Franca de Manaus (mantém o IPI)</label></div>
  <p class="note" id="regnota"></p></fieldset>
  <fieldset><legend>Despesas e regime do importador</legend><div class="f">
    ${inp("desp","Despesas aduaneiras na base do ICMS (R$)")}${inp("pos","Despesas depois do desembaraço (R$)")}
    <label><span>Regime${q("Lucro Real / Presumido")}</span><select id="regime">${Object.entries(REG).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join("")}</select></label>
  </div>
  <div class="chk"><label><input id="cicms" type="checkbox">Credita ICMS</label><label><input id="cipi" type="checkbox">Credita IPI</label><label><input id="cpc" type="checkbox"><span id="cpcl">Credita PIS/COFINS</span></label></div></fieldset>
  <div class="tools" style="margin:14px 0 0"><button type="button" id="reset">Voltar ao exemplo</button></div>
</form></section>
<section class="p" aria-live="polite"><h3>3. Custo líquido no estoque</h3>
  <p class="sub" style="margin:0">${dica("Custo líquido","Custo líquido")} = ${dica("Desembolso","desembolso")} − ${dica("Crédito","créditos")}</p><p class="big" id="r-custo"></p><p class="sub" id="r-sub"></p><div class="kpi" id="r-kpi"></div><div class="bars" id="r-bars"></div>
  <div id="r-ex" style="margin-top:16px;border-top:1px solid var(--line);padding-top:14px"></div>
</section></div>
<section class="p" style="margin-top:16px"><h3>Memória de cálculo</h3>
  <div class="scroll"><table class="mem" id="mem"></table></div>
  <div class="relbar" style="margin:12px 0 0"><button type="button" id="irv">Ver relatório</button><button type="button" id="irw">Relatório em Word</button><button type="button" id="irp">Relatório em PDF</button><button type="button" class="g" id="cpm">Copiar tabela</button><small id="irmsg"></small></div>
  <p class="note">O relatório traz sumário, resumo, análise, gráfico da composição do custo e a memória de cálculo. "Copiar tabela" leva a memória pronta para colar no Excel.</p>
</section>
<div id="irel" style="margin-top:16px"></div>
<section class="p" style="margin-top:16px"><h3>Ex-tarifários concedidos</h3>
  <p class="sub">A lista oficial de Ex-tarifários de BK e BIT vigentes fica no <a href="https://www.gov.br/mdic/pt-br/assuntos/sdic/ex-tarifario/estatisticas/ex-tarifarios-vigentes">painel do MDIC</a>. Carregue aqui uma planilha (CSV ou Excel) com as colunas NCM, Ex, Descrição, Alíquota, Ato, Início e Término: os Ex da NCM aparecem na classificação acima.</p>
  <div class="tools"><label class="up"><input id="exup" type="file" accept=".csv,.xlsx,.xls">Carregar planilha de Ex</label><button type="button" id="exlimpa">Limpar lista</button></div>
  <p class="note" id="exmsg"></p>
</section>
<section class="p" style="margin-top:16px"><h3>Glossário da importação</h3><p class="sub" style="margin:0">Siglas e termos usados nesta calculadora. Passe o mouse ou toque no <b>?</b> ao lado de cada campo para ver o significado ali mesmo.</p>
${glossario(["NCM","TEC","Anexo II","II","IPI","PIS/COFINS-Importação","ICMS","AFRMM","Taxa do Siscomex","Valor aduaneiro","Capatazia","Incoterm","Câmbio fiscal","Ex-tarifário","BK/BIT","Adição","DI/DUIMP","Desembolso","Crédito","Custo líquido","Fator de nacionalização","Lucro Real / Presumido","CBS","IBS","Regras de 2027","Alíquota de referência"]).replace("<details ","<details open ")}</section>
<p class="note" id="fontes"></p>`;
T.importacao.on=async()=>{
  let st=Object.assign({},D,store.get("imp")||{});
  const put=v=>{for(const c of C){const e=$(c);if(!e)continue;if(e.type==="checkbox")e.checked=!!v[c];else e.value=v[c]}};
  const ler=()=>{const p={ncm:st.ncm,trat:st.trat};for(const c of C){const e=$(c);p[c]=e.type==="checkbox"?e.checked:(e.tagName==="SELECT"||e.type==="text")?e.value:(parseFloat(e.value)||0)}return p};
  put(st);
  const go=()=>{const p=ler();st=p;store.set("imp",p);
    const add=INCO[p.inco];$("incomsg").textContent=`${p.inco}: somam ao valor aduaneiro ${add.length?add.map(a=>({fi:"frete interno na origem",fr:"frete internacional",sg:"seguro"}[a])).join(", "):"nada além da fatura"} e a capatazia.`+(["DAP","DPU","DDP"].includes(p.inco)?" Tire da fatura o que for posterior à chegada.":"")+(p.inco==="DDP"?" DDP com importador estrangeiro não funciona no Brasil.":"");
    if(p.icms>=100||p.cambio<=0){$("r-custo").textContent="—";$("r-sub").textContent="Confira câmbio e ICMS.";return}
    const n27=p.ano==="2027";for(const e of document.querySelectorAll(".r26"))e.hidden=n27;for(const e of document.querySelectorAll(".r27"))e.hidden=!n27;
    $("cpcl").textContent=n27?"Credita CBS/IBS":"Credita PIS/COFINS";
    $("regnota").innerHTML=n27?`CBS e IBS sobre o valor aduaneiro + II + taxa do Siscomex + AFRMM, sem IPI nem ICMS na base (LC 214, art. 69). IPI ${p.zfm?"mantido (ZFM)":"zerado"} (EC 132, ADCT art. 126, III). A CBS de ${num(p.cbs)}% é estimativa: a alíquota de referência é fixada pelo Senado (LC 214, art. 18) e em 2027 cai 0,1 ponto (ADCT art. 127). Confira antes de usar.`:"Em 2026 a CBS (0,9%) e o IBS (0,1%) de teste são compensados com PIS/COFINS (EC 132, ADCT art. 125) e não mudam o custo.";
    const r=calc(p,p.ii);$("r-custo").textContent=brl(r.custo);
    $("r-sub").textContent=`Desembolso ${brl(r.des)} menos ${brl(r.cr)} de créditos. Fator de nacionalização ${num(r.custo/r.fat,4)} sobre a fatura em reais.`;
    $("r-kpi").innerHTML=[[dica("Valor aduaneiro"),r.va],["Tributos e taxas",r.trib],["Custo por unidade",p.qtd>0?r.custo/p.qtd:r.custo]].map(([n,v])=>`<div><span>${n}</span><b>${brl(v)}</b></div>`).join("");
    const L=[["Fatura",r.fat],["Frete e seguro no VA",r.va-r.fat-p.capatazia],["Capatazia",p.capatazia],["II",r.vii],["IPI",r.vipi]].concat(n27?[["CBS",r.vcbs],["IBS",r.vibs]]:[["PIS/COFINS-Imp.",r.vpis+r.vcof]],[["AFRMM",r.vaf],["Taxa do Siscomex",r.vs],["ICMS",r.vicms],["Despesas",p.desp+p.pos],["(−) Créditos",-r.cr]]);
    const mx=Math.max(...L.map(x=>Math.abs(x[1])),1);
    $("r-bars").innerHTML=L.map(([n,v])=>`<div class="row"><span>${n}</span><i class="${v<0?"t":""}" style="width:${Math.max(.5,Math.abs(v)/mx*100)}%"></i><em>${brl(v)}</em></div>`).join("");
    if(p.iiex!==p.ii){const e=calc(p,p.iiex);$("r-ex").innerHTML=`<h3 style="font-size:15px;margin-bottom:6px;border:0;padding:0">Com Ex-tarifário (II de ${num(p.ii)}% para ${num(p.iiex)}%)</h3><p style="margin:0">Economia no custo: <b style="color:var(--hot)">${brl(r.custo-e.custo)}</b> · no desembolso: <b style="color:var(--hot)">${brl(r.des-e.des)}</b></p>`}
    else $("r-ex").innerHTML=`<p class="note" style="margin:0">Informe o II com Ex-tarifário para ver a economia.</p>`;
    const o=calc(outra(p),p.ii),d=o.custo-r.custo;st.cmp={o,lado:n27?"2026":"2027"};
    $("r-ex").insertAdjacentHTML("beforeend",`<p style="margin:10px 0 0">${n27?"Pelas regras de 2026":"Pelas regras de 2027"}: custo ${brl(o.custo)} (<b style="color:var(--hot)">${d>=0?"+":"−"}${brl(Math.abs(d))}</b>) · desembolso ${brl(o.des)}.</p>`);
    const vaTxt=`Fatura ${p.inco}${r.add.length?" + "+r.add.map(a=>({fi:"frete interno",fr:"frete",sg:"seguro"}[a])).join(" + "):""} + capatazia`;
    const M=[["Mercadoria",(p.desc||"")+(p.ncm?" · NCM "+p.ncm:""),"","",""],["Valor aduaneiro",vaTxt,"",r.va,"Acordo de Valoração Aduaneira; capatazia: STJ, Tema 1.014"],
      ["II","Valor aduaneiro",p.ii,r.vii,st.fundII||"TEC / listas de exceção"],["IPI","VA + II",r.ipiA,r.vipi,n27?(p.zfm?"TIPI; mantido para produto incentivado na ZFM (ADCT art. 126, III)":"Zerado a partir de 2027 (EC 132, ADCT art. 126, III)"):"TIPI"],
      ...(n27?[["CBS","VA + II + Siscomex + AFRMM: "+brl(r.bcbs),p.cbs,r.vcbs,"LC 214/2025, art. 69; alíquota estimada [VERIFICAR]"],["IBS","Mesma base da CBS",p.ibs,r.vibs,"EC 132, ADCT art. 127"]]
        :[["PIS-Importação","Valor aduaneiro",p.pis,r.vpis,"Lei 10.865/2004, art. 8º"],["COFINS-Importação","Valor aduaneiro",p.cofins,r.vcof,"Lei 10.865/2004, art. 8º"]]),
      ["AFRMM","Frete marítimo",p.modal==="maritimo"?p.afrmm:0,r.vaf,"Lei 10.893/2004"],["Taxa do Siscomex",`1 declaração + ${Math.floor(p.adicoes)} adições`,"",r.vs,"Portaria ME 4.131/2021"],
      ["ICMS","Por dentro: "+brl(r.base),p.icms,r.vicms,"Lei Kandir e lei do estado"],["Despesas","Aduaneiras + pós-desembaraço","",p.desp+p.pos,""],
      ["Desembolso total","","",r.des,""],["(−) Créditos",REG[p.regime][0],"",-r.cr,""],["Custo líquido no estoque","","",r.custo,""],["Custo por unidade",num(p.qtd,0)+" un.","",p.qtd>0?r.custo/p.qtd:r.custo,""]];
    $("mem").innerHTML=`<thead><tr><th>Item</th><th>Base</th><th>Alíquota</th><th>Valor</th><th>Fundamento</th></tr></thead><tbody>${M.map(m=>`<tr><td>${esc(m[0])}</td><td>${esc(m[1])}</td><td>${m[2]===""?"":num(+m[2])+"%"}</td><td>${m[3]===""?"":brl(+m[3])}</td><td>${esc(m[4])}</td></tr>`).join("")}</tbody>`;
    st.mem=M;st.ult={p,r};
  };
  /* relatório da importação (funciona também fora do claude.ai, sem o especialista) */
  const relImp=()=>{const{p,r}=st.ult,trib=r.trib,n27=p.ano==="2027",cmp=st.cmp,uni=p.qtd>0?r.custo/p.qtd:r.custo;
    const comp=[["Mercadoria (fatura)",r.fat],["Frete e seguro",r.va-r.fat-p.capatazia],["Capatazia",p.capatazia],["II",r.vii],["IPI",r.vipi],["PIS/COFINS-Importação",r.vpis+r.vcof],["CBS",r.vcbs],["IBS",r.vibs],["AFRMM",r.vaf],["Taxa do Siscomex",r.vs],["ICMS",r.vicms],["Despesas",p.desp+p.pos]].filter(x=>Math.abs(x[1])>.005);
    const maior=comp.slice(1).sort((a,b)=>b[1]-a[1])[0];const ex=p.iiex!==p.ii?calc(p,p.iiex):null;
    const pct=v=>num(v/r.des*100,1)+"%";const dif=v=>Math.abs(v)<.005?"sem diferença":(v>0?"aumento de ":"redução de ")+brl(Math.abs(v));
    return{titulo:"Custo de importação: "+(p.desc||"mercadoria")+(p.ncm?" (NCM "+p.ncm+")":""),
      resumo:`O custo líquido no estoque é ${brl(r.custo)}${p.qtd>1?` (${brl(uni)} por unidade)`:""}. O desembolso total é ${brl(r.des)}, dos quais ${brl(r.cr)} voltam como créditos no regime ${REG[p.regime][0]}. O fator de nacionalização é ${num(r.custo/r.fat,4)} sobre a fatura em reais. Cálculo pelas regras ${n27?"de 2027 (CBS e IBS)":"de 2026 (PIS/COFINS e IPI)"}.`,
      destaques:[{rotulo:"Custo líquido no estoque",valor:brl(r.custo)},{rotulo:"Desembolso total",valor:brl(r.des)},{rotulo:"Tributos e taxas",valor:brl(trib)},{rotulo:"Fator de nacionalização",valor:num(r.custo/r.fat,4)}],
      analise:`Tributos e taxas somam ${brl(trib)}, ${pct(trib)} do desembolso. Fora a mercadoria, o maior item é ${maior?maior[0]+" ("+brl(maior[1])+", "+pct(maior[1])+")":"—"}. O ICMS é calculado por dentro, sobre ${brl(r.base)}, à alíquota de ${num(p.icms)}%.\n\nOs créditos de ${brl(r.cr)} reduzem o custo do estoque, mas não o caixa da importação: o desembolso de ${brl(r.des)} sai antes e os créditos voltam pela apuração dos meses seguintes.`+(ex?`\n\nCom Ex-tarifário, o II cai de ${num(p.ii)}% para ${num(p.iiex)}%: economia de ${brl(r.custo-ex.custo)} no custo e de ${brl(r.des-ex.des)} no desembolso.`:"")+(cmp?`\n\nPelas regras de ${cmp.lado}, o custo líquido seria ${brl(cmp.o.custo)} (${dif(cmp.o.custo-r.custo)}) e o desembolso ${brl(cmp.o.des)} (${dif(cmp.o.des-r.des)}). Em 2027 o IPI cai a zero (salvo ZFM) e a CBS e o IBS dão crédito também no Lucro Presumido; em compensação, incidem sobre uma base maior que a do PIS/COFINS (VA + II + Siscomex + AFRMM). A alíquota da CBS ainda depende de resolução do Senado.`:""),
      graficos:[{tipo:"barras",titulo:"Composição do desembolso",unidade:"R$",rotulos:comp.map(x=>x[0]),series:[{nome:"Valor",valores:comp.map(x=>Math.round(x[1]*100)/100)}]}].concat(ex?[{tipo:"colunas",titulo:"Custo líquido: sem e com Ex-tarifário",unidade:"R$",rotulos:["Sem Ex-tarifário","Com Ex-tarifário"],series:[{nome:"Custo líquido",valores:[Math.round(r.custo),Math.round(ex.custo)]}]}]:[]).concat(cmp?[{tipo:"colunas",titulo:"Regras de 2026 x 2027",unidade:"R$",rotulos:["Custo líquido","Desembolso"],series:(n27?[["2026",cmp.o],["2027",r]]:[["2026",r],["2027",cmp.o]]).map(([n,x])=>({nome:"Regras de "+n,valores:[Math.round(x.custo),Math.round(x.des)]}))}]:[]),
      tabela:{titulo:"Memória de cálculo",colunas:["Item","Base","Alíquota","Valor","Fundamento"],linhas:(st.mem||[]).map(m=>[m[0],String(m[1]),m[2]===""?"":num(+m[2])+"%",m[3]===""?"":brl(+m[3]),m[4]])},
      glossario:["Valor aduaneiro","II","IPI","PIS/COFINS-Importação","CBS","IBS","Regras de 2027","ICMS","AFRMM","Taxa do Siscomex","Capatazia","Crédito","Custo líquido","Fator de nacionalização","Ex-tarifário","DI/DUIMP"].map(t=>({termo:t,significado:GLOSS[t]})),
      verificar:["Câmbio fiscal e alíquotas na data do registro da DI/DUIMP","Regras pela data do registro: até 31/12/2026 PIS/COFINS e IPI; a partir de 01/01/2027 CBS e IBS","Alíquota da CBS: estimativa até a resolução do Senado (LC 214, art. 18)","Se o estado inclui CBS e IBS na base do ICMS","ICMS e benefícios do estado de destino","Enquadramento do bem no Ex-tarifário, se usado"],
      fontes:[{nome:"TEC e TIPI (Gecex/Receita Federal), Lei 10.865/2004 (PIS/COFINS-Importação), EC 132/2023 (ADCT arts. 125 a 127) e LC 214/2025 (arts. 18, 69, 78 e 108), Lei 10.893/2004 (AFRMM), Portaria ME 4.131/2021 (taxa do Siscomex)"}]}};
  const metaImp={tipo:"Ferramenta de importação",especialista:"Marina · Tributos e comércio exterior",pedido:""};
  const gerar=fmt=>async()=>{const b=fmt==="docx"?$("irw"):$("irp"),t=b.textContent;b.disabled=true;b.textContent="Gerando…";$("irmsg").textContent="";
    try{const o=Rel.normalizar(relImp()),m=Object.assign({},metaImp,{data:Rel.dataHoje()});await Rel.baixar(Rel.arquivo(o)+"."+fmt,fmt==="docx"?await Rel.docx(o,m):await Rel.pdf(o,m));$("irmsg").textContent=fmt==="docx"?"Word gerado.":"PDF gerado."}
    catch(e){$("irmsg").textContent=e&&e.code==="indisponivel"?"Baixar não está disponível aqui; use Copiar tabela.":"Não deu para gerar o arquivo agora."}
    finally{b.disabled=false;b.textContent=t}};
  $("irw").onclick=gerar("docx");$("irp").onclick=gerar("pdf");
  $("irv").onclick=()=>{const o=Rel.normalizar(relImp()),m=Object.assign({},metaImp,{data:Rel.dataHoje()});$("irel").innerHTML=Rel.html(o,m);Rel.desenhar($("irel"),o);$("irel").scrollIntoView({block:"start"})};
  $("fc").addEventListener("input",go);$("fc").addEventListener("submit",e=>e.preventDefault());$("desc").addEventListener("input",go);
  $("regime").addEventListener("change",()=>{const g=REG[$("regime").value];$("cicms").checked=!!g[1];$("cipi").checked=!!g[2];$("cpc").checked=$("ano").value==="2027"?true:!!g[3];go()});
  $("ano").addEventListener("change",()=>{const g=REG[$("regime").value];$("cpc").checked=$("ano").value==="2027"?true:!!g[3];go()});
  $("reset").addEventListener("click",()=>{st=Object.assign({},D);put(st);escolher(st.ncm,true)});
  copiar($("cpm"),()=>(st.mem||[]).map(m=>m.map(x=>typeof x==="number"?String(x).replace(".",","):x).join("\t")).join("\n"));
  go();
  /* PTAX do Banco Central (gravada no painel) como referência para o câmbio */
  const ptaxSug=async()=>{const d=await lerPainelDados();if(!$("moeda")||!$("ptaxmsg"))return;const m={"US$":"USD","USD":"USD","€":"EUR","EUR":"EUR","£":"GBP","GBP":"GBP"}[($("moeda").value||"").trim().toUpperCase()]||null;
    const x=d&&d.indicadores&&(d.indicadores.ptax||[]).find(c=>c.id===m);if(!$("ptaxmsg"))return;
    if(!x){$("ptaxmsg").textContent="";return}
    $("ptaxmsg").innerHTML=`${dica("PTAX","PTAX")} venda de ${esc(x.ref)}: <b>R$ ${x.venda.toLocaleString("pt-BR",{minimumFractionDigits:4,maximumFractionDigits:4})}</b> <button type="button" class="g" id="useptax" style="padding:2px 10px;min-height:0">Usar</button> · confira a taxa do Siscomex na data do registro.`;
    $("useptax").onclick=()=>{$("cambio").value=x.venda;go()}};
  ptaxSug();$("moeda").addEventListener("change",ptaxSug);
  /* tabelas oficiais */
  let b;try{b=await base()}catch(e){if($("prog"))$("prog").textContent="Não deu para carregar as tabelas oficiais; preencha as alíquotas à mão.";return}
  if(!$("prog"))return; /* a pessoa já saiu da tela */
  $("prog").textContent="";
  const f=b.fontes;$("fontes").textContent=`Fontes: NCM ${f.ncm.fonte}, ${f.ncm.versao} (${f.ncm.ato}). TEC e listas de exceção: ${f.tec.fonte}; TEC ${f.tec.tec}; LEBITBK ${f.tec.LEBITBK||""}; LETEC ${f.tec.LETEC||""}. IPI: ${f.tipi.fonte}. Base montada em ${b.gerado}. Confira o Diário Oficial para resoluções posteriores.`;
  const cods=Object.keys(b.itens),idx=cods.map(c=>[c,c.replace(/\./g,""),semAc(b.arvore[c]+" "+trilha(b,c).map(x=>x[1]).join(" "))]);
  const busca=q=>{const t=semAc(q.trim());if(t.length<2)return[];const dig=t.replace(/[^0-9]/g,"");
    if(dig.length>=2&&/^[0-9.\s]+$/.test(t))return idx.filter(x=>x[1].startsWith(dig)).slice(0,30);
    const ws=t.split(/\s+/).filter(w=>w.length>1);return idx.filter(x=>ws.every(w=>x[2].includes(w))).slice(0,30)};
  const lista=()=>{const r=busca($("nq").value);
    $("nres").innerHTML=r.length?r.map(x=>`<button type="button" data-n="${x[0]}"><b>${x[0]}</b> ${esc(b.arvore[x[0]])}<small>${esc(trilha(b,x[0]).slice(-2).map(y=>y[1]).join(" › "))}</small></button>`).join(""):($("nq").value.trim().length>1?`<p class="note">Nenhuma NCM encontrada. Tente outra palavra ou o código.</p>`:"")};
  $("nq").addEventListener("input",lista);
  $("nres").addEventListener("click",e=>{const x=e.target.closest("[data-n]");if(x){$("nq").value="";$("nres").innerHTML="";st.trat="auto";escolher(x.dataset.n,true)}});
  function escolher(c,preencher){
    if(!b.itens[c]){$("ncard").innerHTML="";return}
    st.ncm=c;const it=b.itens[c],tr=tratamentos(b,c);
    let sel=st.trat&&tr.find(t=>t.id===st.trat)?st.trat:"auto";
    if(sel==="auto"){const toda=tr.filter(t=>t.toda&&t.id!=="geral");sel=(toda.length?toda[toda.length-1]:tr[0]).id}
    const ipiTxt=it.i==="NT"?"NT (não tributado)":(it.i!==undefined&&it.i!==""?num(parseFloat(String(it.i).replace(",","."))||0)+"%":"—");
    $("ncard").innerHTML=`<div class="ncm">
      <div class="nhead"><div><b class="ncod">${c}</b> ${it.k?`<span class="tag">${esc(it.k)}</span>`:""}</div><div class="ndesc">${esc(b.arvore[c])}</div>
      <ol class="trilha">${trilha(b,c).map(([k,d])=>`<li><b>${k}</b> ${esc(d)}</li>`).join("")}</ol></div>
      <div class="kpi"><div><span>TEC</span><b>${num(it.t??0)}%</b></div><div><span>Alíquota aplicada (Anexo II)</span><b>${it.a!=null?num(it.a)+"%":"= TEC"}</b></div><div><span>IPI (TIPI)</span><b>${ipiTxt}</b></div><div><span>Ex-tarifário</span><b>${it.k?"Elegível ("+esc(it.k)+")":"Não se aplica"}</b></div></div>
      <h3 style="font-size:15px;margin:4px 0 8px;border:0;padding:0">Tratamento do II</h3>
      <div class="trat" role="radiogroup">${tr.map(t=>`<label class="op${t.id===sel?" on":""}"><input type="radio" name="trat" value="${t.id}"${t.id===sel?" checked":""}><span><b>${esc(t.n)} · ${t.a!=null?num(t.a)+"%":"—"}</b>${t.toda?' <span class="tag">toda a NCM</span>':' <span class="tag g">só se o bem se enquadrar</span>'}<small>${esc(t.d||"")}</small>${t.ato?`<small>${esc(t.ato)}${t.i?" · desde "+esc(t.i):""}${t.fim?" · até "+esc(t.fim):""}${t.q?" · quota "+esc(t.q):""}</small>`:""}</span></label>`).join("")}</div>
      ${(it.ie||[]).length?`<p class="note">A TIPI tem Ex desta NCM: ${(it.ie||[]).map(x=>`Ex ${esc(x.ex)} (${esc(x.a)}%): ${esc(x.d)}`).join("; ")}. Ajuste o IPI se o bem se enquadrar.</p>`:""}
      ${it.k?`<p class="note">Bem ${esc(it.k)} sem produção nacional equivalente pode ter o II reduzido por Ex-tarifário (Res. Gecex 512/2023). Consulte os Ex vigentes ou peça um novo no MDIC; o campo "II com Ex-tarifário" simula a economia.</p>`:""}
    </div>`;
    const aplicar=id=>{const t=tr.find(x=>x.id===id);if(!t)return;st.trat=id;$("ii").value=t.a??0;st.fundII=t.id==="geral"?(it.a!=null&&it.a!==it.t?"Anexo II, Res. Gecex 272/2021"+(it.f?" ("+it.f+")":""):"TEC, Anexo I da Res. Gecex 272/2021"):(t.n+(t.ato?", "+t.ato:""));
      for(const l of document.querySelectorAll(".trat .op"))l.classList.toggle("on",l.querySelector("input").value===id);go()};
    $("ncard").querySelector(".trat").addEventListener("change",e=>aplicar(e.target.value));
    if(preencher){$("ipi").value=it.i==="NT"?0:(parseFloat(String(it.i).replace(",","."))||0);if(!$("desc").value)$("desc").value=b.arvore[c];aplicar(sel)}else{st.fundII=st.fundII||"";go()}
  }
  escolher(st.ncm,!store.get("imp"));
  /* Ex importados */
  const exmsg=()=>{const n=exImportados().length;$("exmsg").textContent=n?`${n} Ex-tarifário${n>1?"s":""} carregado${n>1?"s":""} neste navegador.`:"Nenhuma lista carregada."};exmsg();
  $("exlimpa").addEventListener("click",()=>{store.set("ex-lista",[]);exmsg();escolher(st.ncm,false)});
  $("exup").addEventListener("change",async e=>{const fl=e.target.files[0];if(!fl)return;$("exmsg").textContent="Lendo a planilha…";
    try{let rows;
      if(/\.csv$/i.test(fl.name)){const tx=await fl.text();const sep=tx.split("\n")[0].includes(";")?";":",";rows=tx.split(/\r?\n/).filter(Boolean).map(l=>l.split(sep).map(c=>c.replace(/^"|"$/g,"").trim()))}
      else{if(!window.XLSX)await new Promise((ok,er)=>{const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";s.integrity="sha512-r22gChDnGvBylk90+2e/ycr3RVrDi8DIOkIGNhJlKfuyQM4tIRAI062MaV8sfjQKYVGjOBaZBOA87z+IhZE9DA==";s.crossOrigin="anonymous";s.referrerPolicy="no-referrer";s.onload=ok;s.onerror=er;document.head.appendChild(s)});
        const wb=XLSX.read(await fl.arrayBuffer());rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false})}
      const h=rows.findIndex(r=>r.some(c=>/^ncm$/i.test(String(c).trim())));if(h<0)throw new Error("sem coluna NCM");
      const cab=rows[h].map(c=>semAc(c));const col=(...k)=>cab.findIndex(c=>k.some(x=>c.includes(x)));
      const cn=col("ncm"),ce=cab.findIndex(c=>/^(n.? ?)?ex\b|^ex$/.test(c)),cd=col("descri"),ca=col("aliquota"),cat=col("ato","resolu"),ci=col("inicio"),cf=col("termino","vencimento","validade");
      const L=[];for(const r of rows.slice(h+1)){let n=String(r[cn]||"").replace(/\D/g,"");if(n.length!==8)continue;n=n.slice(0,4)+"."+n.slice(4,6)+"."+n.slice(6);
        L.push({ncm:n,ex:String(r[ce]??"").trim(),d:String(r[cd]??"").trim().slice(0,400),a:parseFloat(String(r[ca]??"0").replace(",","."))||0,ato:String(r[cat]??"").trim(),i:String(r[ci]??"").trim(),fim:String(r[cf]??"").trim()})}
      store.set("ex-lista",L);exmsg();escolher(st.ncm,false)}
    catch(err){$("exmsg").textContent="Não deu para ler a planilha: confira se há uma coluna NCM."}});
};
T.cubagem=()=>`<div class="grid"><section class="p"><h3>Peso taxável do frete</h3><form id="fk"><div class="f">
  <label><span>Modal${q("W/M")}</span><select id="kmodal"><option value="aereo">Aéreo (1:6000)</option><option value="maritimo">Marítimo LCL (W/M)</option><option value="rodoviario">Rodoviário (300 kg/m³)</option></select></label>
  ${inp("kpeso","Peso bruto (kg)")}${inp("km3","Volume (m³)")}${inp("ktar","Tarifa (por kg ou por t/m³)")}</div></form></section>
<section class="p" aria-live="polite"><h3>Resultado</h3><p class="big" id="k-out"></p><p class="sub" id="k-sub"></p>${glossario(["Peso cubado","W/M"])}</section></div>`;
T.cubagem.on=()=>{
  const k=Object.assign({m:"aereo",peso:450,m3:4.2,tar:3.8},store.get("marina-cub")||{});
  $("kmodal").value=k.m;$("kpeso").value=k.peso;$("km3").value=k.m3;$("ktar").value=k.tar;
  const go=()=>{const m=$("kmodal").value,peso=parseFloat($("kpeso").value)||0,m3=parseFloat($("km3").value)||0,tar=parseFloat($("ktar").value)||0;
    store.set("marina-cub",{m,peso,m3,tar});const f={maritimo:1000,aereo:1e6/6000,rodoviario:300}[m],cub=m3*f,tx=Math.max(peso,cub),un=m==="maritimo"?tx/1000:tx;
    $("k-out").textContent=num(tx,1)+" kg";
    $("k-sub").textContent=`Peso ${cub>peso?"cubado":"real"} manda (real ${num(peso,1)} kg, cubado ${num(cub,1)} kg).`+(tar?` Frete estimado: ${num(un,3)} × ${num(tar)} = ${num(un*tar)} na moeda da tarifa.`:"");};
  $("fk").addEventListener("input",go);$("fk").addEventListener("submit",e=>e.preventDefault());go();
};
V.ferramentas.on=()=>{
  const abrir=t=>{for(const b of document.querySelectorAll("[data-t]"))b.setAttribute("aria-pressed",b.dataset.t===t);$("tw").innerHTML=T[t]();T[t].on();if(window.AGENDA)AGENDA.aposAbrir(t);store.set("ferramenta",t)};
  document.querySelector(".tools").addEventListener("click",e=>{const t=e.target.closest("[data-t]");if(t)abrir(t.dataset.t)});
  abrir(pend.ferramenta&&T[pend.ferramenta]?pend.ferramenta:(T[store.get("ferramenta")]?store.get("ferramenta"):"importacao"));pend.ferramenta=null;
};

/* Módulos com o especialista (Claude) */
function modTexto(id,titulo,desc,agPadrao,ph,montar,extra){
  V[id]=()=>`<main><div class="head"><h2>${titulo}</h2><p>${desc}</p></div>${rotaMsg()}
  <section class="p"><div class="f" style="margin-bottom:12px">${seletor("ag-"+id,pend.agente||agPadrao)}${extra||""}</div>
  <form class="ask" id="fq"><textarea id="q" rows="2" placeholder="${esc(ph)}" aria-label="Pedido"></textarea><button id="go">Pedir</button></form>
  <div class="formato"><span>Resumo</span><span>Análise</span><span>Gráficos</span><span>Word</span><span>PDF</span></div>
  <div class="who" id="who"></div></section>
  <div id="res" style="margin-top:16px"><div class="out" id="out">O relatório aparece aqui: resumo da solicitação, análise, gráficos quando houver números, e botões para baixar em Word e PDF.</div></div>
  <p class="note">${sample?"Resposta gerada pelo especialista com o Claude.":"Resposta buscada agora em fontes públicas da internet (Câmara, Senado, agências oficiais, Wikipédia e notícias)."} Confira normas, alíquotas e prazos na fonte oficial antes de decidir.</p></main>`;
  V[id].on=()=>{
    const who=()=>{const a=ag($("ag-"+id).value);$("who").innerHTML=`<span class="av">${esc(a[1][0])}</span><span><b style="color:var(--ink)">${esc(a[1])}</b> · ${esc(a[2])}</span>`};
    $("ag-"+id).addEventListener("change",who);who();
    if(pend.q){$("q").value=pend.q}
    $("q").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("fq").requestSubmit()}});
    $("fq").addEventListener("submit",async e=>{e.preventDefault();const q=$("q").value.trim();if(!q)return;
      const a=ag($("ag-"+id).value);await montar(a,q);});
    const auto=!!pend.q;Object.assign(pend,{q:"",agente:null,motivo:""});
    if(auto)$("fq").requestSubmit();
  };
}
modTexto("consulta","Consultoria","Pergunta direta ao especialista da área, com resposta em relatório.","maestro","Escreva a pergunta",
  async(a,q)=>{const v=await relatorioIA(a,q,"responda à pergunta como parecer técnico do especialista, com números e exemplos quando couber.","Consultoria");if(v)mostrarRel(Rel.normalizar(v),metaRel(a,q,"Consultoria"))});
modTexto("legislacao","Legislação","O dispositivo, o que ele diz na prática e o link da fonte oficial.","sofia","Ex.: o que a lei diz sobre o Reporto?",
  async(a,q)=>{const v=await relatorioIA(a,q,"responda com base na legislação brasileira. Nas seções: 'Norma e dispositivo' (lei, artigo, parágrafo), 'O que diz, em linguagem simples' e 'Aplicação prática para a empresa'. Nas fontes, o link oficial (planalto.gov.br, gov.br ou normas.receita.fazenda.gov.br). Em 'verificar', alterações recentes e prazos. Gráfico só se houver alíquotas, prazos ou valores para comparar. Não invente número de artigo: se não tiver certeza, diga.","Legislação");if(v)mostrarRel(Rel.normalizar(v),metaRel(a,q,"Legislação"))});
modTexto("documentos","Documentos","Rascunho pronto para revisar e copiar.","eduardo","Ex.: minuta de contrato de prestação de serviços de montagem",
  async(a,q)=>{const tipo=$("tipo").value;const v=await relatorioIA(a,q,`redija o documento pedido (${tipo}), completo e pronto para revisão, no padrão brasileiro, com campos a preencher entre colchetes. O resumo diz o que o documento cobre; a análise traz os pontos de atenção e riscos; cada cláusula ou parte do documento é uma seção, na ordem, com o texto integral. Gráficos só se houver valores ou prazos para comparar.`,tipo);if(v)mostrarRel(Rel.normalizar(v),metaRel(a,q,tipo))},
  `<label>Tipo<select id="tipo"><option>Contrato</option><option>Política interna</option><option>Parecer</option><option>E-mail</option><option>Procedimento (POP)</option></select></label>`);
modTexto("processos","Desenho de processo","Raias, etapas, sistemas e controles, prontos para o BPMN.","andre","Ex.: processo de medição de obra até o faturamento",
  async(a,q)=>{const v=await relatorioIA(a,q,`desenhe o processo pedido (AS-IS típico de uma empresa brasileira de médio porte). Além do formato acima, inclua no JSON "raias":["área 1","área 2"] e "etapas":[{"raia":"área 1","acao":"verbo + objeto","sistema":"ERP/planilha/...","controle":"controle interno ou vazio","risco":"risco ou vazio"}], entre 6 e 14 etapas em ordem. A análise aponta gargalos e riscos; as recomendações são as melhorias; um gráfico de barras mostra o número de etapas por área.`,"Desenho de processo");
    if(!v)return;
    const E=Array.isArray(v.etapas)?v.etapas.filter(x=>x&&x.acao):[];
    if(E.length&&!(v.tabela&&v.tabela.linhas))v.tabela={titulo:"Etapas do processo",colunas:["#","Área","Ação","Sistema","Controle","Risco"],linhas:E.map((x,i)=>[String(i+1),x.raia||"",x.acao||"",x.sistema||"",x.controle||"",x.risco||""])};
    if(!(v.recomendacoes||[]).length&&Array.isArray(v.melhorias))v.recomendacoes=v.melhorias;
    const raias=Array.isArray(v.raias)&&v.raias.length?v.raias:[...new Set(E.map(x=>x.raia))];
    const lanes=E.length?`<section class="p" style="margin-top:16px"><h3>Raias do processo</h3><div class="lanes">${raias.map(r=>`<div class="lane"><b>${esc(r)}</b><div class="steps">${E.map((x,i)=>x.raia===r?`<div class="step${x.controle?" c":""}"><small>Etapa ${i+1}${x.sistema?" · "+esc(x.sistema):""}</small>${esc(x.acao)}${x.controle?`<small>Controle: ${esc(x.controle)}</small>`:""}${x.risco?`<small>Risco: ${esc(x.risco)}</small>`:""}</div>`:"").join("")}</div></div>`).join("")}</div><p class="note">Etapas com borda amarela têm controle interno. Use a lista para desenhar no BPMN.</p></section>`:"";
    mostrarRel(Rel.normalizar(v),metaRel(a,q,"Desenho de processo"),lanes)});

function mostrar(){
  const[id,arg]=(location.hash||"#inicio").slice(1).split("/"),v=V[id]?id:"inicio";
  for(const a of document.querySelectorAll("#nav a"))a.toggleAttribute("aria-current",a.id==="n-"+v);
  $("view").innerHTML=V[v](arg);V[v].on&&V[v].on(arg);window.scrollTo(0,0);
  if(v==="atendimento")$("bq").focus({preventScroll:true});
}
addEventListener("hashchange",mostrar);mostrar();
if(window.AGENDA){V.agenda=AGENDA.html;V.agenda.on=AGENDA.on;if(location.hash==="#agenda")mostrar();AGENDA.badge()}

(async()=>{
  try{const s=await window.claude?.use?.("sample");if(s){sample=s;try{BUSCA=!!(await s.limits()).webSearch}catch(e){}}}catch(e){}
  try{const d=await window.claude?.use?.("desktop");if(d&&!d.fs&&d.install){const st=await d.install.state();const b=$("inst");
    if(st==="available"){b.hidden=false;b.onclick=()=>d.install.request()}
    else if(st==="installed"&&d.install.open){b.hidden=false;b.textContent="Abrir o app";b.onclick=()=>d.install.open()}}}catch(e){}
  /* fora do claude.ai: app instalável (PWA) no celular e no computador, e funciona sem internet com a última cópia */
  if(!window.claude&&"serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="127.0.0.1"||location.hostname==="localhost")){
    try{await navigator.serviceWorker.register("sw.js")}catch(e){}
    let ev=null;const b=$("inst");
    addEventListener("beforeinstallprompt",e=>{e.preventDefault();ev=e;b.hidden=false;b.textContent="Instalar o app";b.onclick=async()=>{ev.prompt();await ev.userChoice;ev=null;b.hidden=true}});
    addEventListener("appinstalled",()=>{b.hidden=true});
  }
})();
}
