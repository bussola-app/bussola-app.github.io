# Bússola

App da equipe de especialistas (finanças, controladoria, fiscal, comex, custos, jurídico e outras áreas): apresentação, recepção, abas de especialistas, módulos e calculadora de importação com NCM, TEC, listas Gecex e TIPI.

- **Página:** https://bussola-app.github.io/
- **Versão com especialistas** (respostas pelo Claude de quem acessa): https://bussola-app.github.io/especialistas/

## Onde fica cada coisa
| O quê | Onde |
|---|---|
| Código do app | `index.html` (este repositório, publicado pelo GitHub Pages) |
| Projeto Supabase | ref `dixxgbxftmqfvuhilciy`, São Paulo), só deste app |
| Base de comex | Supabase: `ncm_arvore`, `ncm_itens`, `comex_fontes` (lida por `rpc/comex_base`) |
| Painel de cotações e notícias | Supabase: `app_painel`, gravado pela Edge Function `painel` (agendada no pg_cron) |
| Estrutura do banco | `supabase/migrations/` |
| Scripts | `scripts/tabelas-comex.py` (monta a base a partir das tabelas oficiais), `scripts/painel-mercado.py` (coleta o painel) |

## Segurança
- A chave do Supabase no `index.html` é a **publicável** (feita para ir no navegador). Ela só lê: `app_painel`, `ncm_arvore`, `ncm_itens`, `comex_fontes` e a função `comex_base`. Gravar, apagar e as funções de carga (schema `privado`) exigem o dono do projeto.
- A Edge Function `painel` grava com a chave de serviço que o próprio Supabase injeta nela (a chave nunca sai do Supabase) e não refaz a coleta se chamada a menos de 10 min da anterior.
- A extensão `http` só existe durante a carga da base (`privado.comex_carregar` cria e remove).
- O navegador guarda a base de comex (IndexedDB) e só baixa de novo quando a versão no banco muda.
- A biblioteca de planilhas (SheetJS no cdnjs) carrega com verificação de integridade (SRI).
- Nunca ponha aqui a chave `service_role`, senhas ou a chave da API da Anthropic: o repositório é público.

## Atualizar a base de comex (resolução Gecex nova, TIPI nova)
1. Baixe as tabelas oficiais e rode `python3 scripts/tabelas-comex.py --ncm ... --tec ... --tipi ...` (gera `dados-comex.json`).
2. Commit e push.
3. No Supabase: `select privado.comex_carregar();` (`supabase/carregar-comex.sql`).

O `dados-comex.json` fica no repositório porque a versão do claude.ai não consegue ler bancos externos: lá o app usa o arquivo.

## Painel (independente de computador)
- **Sem chaves no navegador:** o site não carrega nenhuma chave. As leituras do banco passam pela Edge Function `dados` (painel, versão e base do comex) e a busca pela `busca`; as chaves ficam só no servidor (variáveis e cofre do Supabase). O agendamento do painel lê a chave do cofre (Vault, `painel_cron_jwt`).
- **Busca online (site público, sem o Claude):** a Edge Function `busca` (`supabase/functions/busca/index.ts`) consulta na hora as bases abertas da Câmara e do Senado, as agências oficiais (Câmara, Senado, Receita), a Wikipédia e notícias (GDELT), quebra os textos em frases e as ordena por relevância (BM25, com peso maior às mais recentes quando a pergunta pede "última" ou "atual"). Consultoria, Legislação, Documentos e Processos respondem na própria tela com esse resultado e os links. Só lê; sem chave; cache de 15 minutos.
- **GitHub Pages:** a Edge Function `painel` (`supabase/functions/painel/index.ts`) busca câmbio, bolsa e manchetes e grava em `app_painel`. O `pg_cron` do próprio Supabase chama a função de hora em hora, das 9h às 18h dos dias úteis (`supabase/migrations/20261214160000_painel_agendado.sql`). Nada depende de um computador ligado ou do Claude aberto.
- **claude.ai:** a página de lá não acessa bancos externos; o painel dela vem de uma tarefa agendada no app do Claude (`scripts/painel-mercado.py`), que só roda com o computador ligado.
- Moedas: dólar, euro, libra e yuan em reais; bitcoin em reais e em dólar.
- Fontes: AwesomeAPI (câmbio; se recusar, Yahoo Finance), Yahoo Finance (bolsa), RSS da Receita, Senado, Câmara, Conjur, InfoMoney e Google Notícias.
- Conferir a última execução: `select status_code, left(content, 300) from net._http_response order by id desc limit 5;`

## Respostas dos especialistas
Usam o Claude: só funcionam com o app aberto no claude.ai.

Valores e manchetes são informativos, com atraso; não são recomendação de investimento.

## Indicadores do Banco Central
O painel traz Selic, CDI, TJLP, IPCA, IGP-M e INCC (12 meses), PTAX de dólar, euro e libra e as projeções do Focus, das APIs públicas do Banco Central (SGS, PTAX e Expectativas). A Edge Function `painel` grava junto com as cotações; a calculadora de importação sugere a PTAX como câmbio.

## Relatórios (Word e PDF)
- Toda resposta dos especialistas sai como relatório: resumo da solicitação, destaques, análise, gráficos quando há números, seções, tabela, recomendações, pontos a verificar e fontes.
- `relatorio.js` monta o relatório na tela e gera o `.docx` e o PDF no próprio navegador, sem biblioteca externa e sem enviar dados a servidor.
- A calculadora de importação gera o mesmo relatório (também no GitHub Pages, sem o especialista).
- No claude.ai, o download usa a capacidade `downloads` do artifact.

## Análise do balancete
Em Ferramentas, "Análise do balancete" lê o balancete exportado do ERP (CSV ou Excel, com código, descrição e saldo; saldos com D/C, com sinal ou sem sinal) e monta DRE, balanço patrimonial e indicadores (margens, liquidez, endividamento, prazos médios, ciclo financeiro, dívida líquida/EBITDA, ROE e ROA), com relatório em Word e PDF. A classificação das contas é automática e pode ser ajustada na tela. O arquivo é processado só no navegador (`balancete.js`): nada é enviado nem guardado.

## Calculadoras financeiras
Em Ferramentas (`calculadoras.js`), com as mesmas contas dos scripts das skills e relatório em Word e PDF:
- **Empréstimo pelo CET** (cfo-br): até 3 propostas, Price ou SAC, prefixada ou CDI + spread (CDI do painel), IOF diário e adicional, tarifas.
- **Investimento** (cfo-br): VPL, TIR, payback simples e descontado, índice de lucratividade.
- **Preço pelo markup divisor** (custos-br): tributos por dentro (Tema 69), Simples, despesas, margem e tributos por fora (IPI, CBS, IBS).
- **Salário líquido e custo do empregado** (folha-br, tabelas de 2026): INSS, IRRF com a redução da Lei 15.270/2025, encargos, provisões e custo por hora.
- **Análise de crédito de cliente**: 5 Cs com pesos, rating A a E, limite pelo menor entre necessidade (compras no prazo) e capacidade (PL e faturamento), garantias, perda esperada (CPC 48) e custo do prazo pelo CDI; traz os números da Análise do balancete. A política (pesos, faixas de rating, PD, limites, garantias, folga e travas) é editável e pode ser salva como padrão da empresa. Aceita o balanço e a DRE já montados (Excel, CSV, PDF ou foto; PDF escaneado e foto passam por OCR em português, Tesseract.js, Apache 2.0, no navegador): reconhece as linhas pelo nome, detecta a unidade (reais, mil, milhões), ignora a coluna de nota explicativa mostra a linha usada em cada campo e confere os totais (ativo = passivo + PL; circulante + não circulante) para pegar dígito trocado. Com as demonstrações completas, faz a análise de balanço em dois anos (liquidez, endividamento, margens, ROE, prazos médios, ciclo de caixa, cobertura de juros e qualidade do lucro pela DFC) com apontamentos por nível de risco; lê as notas explicativas e o relatório do auditor atrás de continuidade operacional, opinião modificada, covenants, contingências, garantias, parcelamentos, partes relacionadas, concentração e eventos subsequentes; e lê o relatório do bureau (Serasa, Boa Vista, Quod) para preencher score e restrições. Tudo vira um relatório executivo único em Word e PDF.
- **Rescisão** (custo-demissao-calculator): sem justa causa, pedido, acordo e justa causa; aviso proporcional com projeção, 13º e férias por avos, multa e saque do FGTS, custo para a empresa.

## Escalas e folgas: fim da 6x1

Ferramenta da Fernanda (RH) para a EC 141/2026: compara a escala atual com a nova (6x1, 5x2 de 44h, 42h ou 40h, 4x3 e 12x36), calcula as pessoas necessárias para cobrir o horário, o custo da equipe e o novo salário-hora (divisores 220, 210 e 200). Monta uma escala de 4 semanas que a pessoa edita clicando nas células, e confere na hora a cobertura de cada dia, o teto semanal, as duas folgas, o domingo de folga no comércio e os plantões da 12x36. Relatório com resumo executivo, plano de ação e pontos a verificar. A folha (salário e custo do empregado) também traz resumo executivo e o salário-hora com a nova jornada.

## Agenda e histórico
Aba **Agenda** (`agenda.js`), tudo guardado só no navegador:
- **Vencimentos** dos próximos 60 dias por regime (Simples, Presumido, Real) e com ou sem empregados: salário, FGTS, INSS, IRRF, DAS, PIS/COFINS, IRPJ/CSLL, EFD-Reinf e 13º, com feriados nacionais e a regra de antecipar ou prorrogar. Exporta `.ics` para Outlook e Google Agenda (12 meses, aviso 3 dias antes).
- **Lembretes** próprios (uma vez, mensal ou anual) e **alertas do painel** (cotação, indicador ou PTAX acima ou abaixo de um valor).
- **Histórico de cálculos**: cada ferramenta tem "Salvar no histórico"; dá para reabrir com as mesmas premissas e comparar dois cálculos (premissas que mudaram e diferença de cada resultado).
- O menu mostra quantos avisos há (vencimento em até 5 dias, lembrete no prazo ou alerta disparado).

## Estrutura, testes e instalação
- **Arquivos:** `index.html` (só a página), `app.css`, `app.js` (navegação, atendimento, painel, importação e demais telas), `relatorio.js`, `balancete.js`, `calculadoras.js` e `agenda.js`.
- **Testes:** abra `/testes/` no navegador (156 verificações: contas das calculadoras contra os scripts das skills, balancete, vencimentos, Word e PDF, e todas as telas sem erro). O GitHub Actions roda os mesmos testes a cada push (`.github/workflows/testes.yml`).
- **Instalar (PWA):** no celular ou no computador, o navegador oferece "Instalar o app" (ou "Adicionar à tela inicial" no iPhone). Sem internet, abre com a última cópia guardada (`sw.js`); cotações e IA precisam de internet.
