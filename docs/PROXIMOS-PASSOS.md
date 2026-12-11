# Próximos passos: melhorias e casos

*Atualizado em 10/12/2026, depois do primeiro caso jogável (V1, IAM com supra).*
*Complementa o `PLANEJAMENTO.md` (seção 9, Etapas 2 e 3) e reordena o trabalho em ciclos curtos.*

## 1. Como vamos trabalhar daqui pra frente

O trabalho vai em **ciclos curtos**. Em cada ciclo:
1. eu entrego uma prévia jogável (o link de sempre);
2. você joga e anota o que incomodou;
3. o ciclo seguinte começa por essas anotações.

**Regra de ouro:** antes de copiar o modelo para UBS e UPA, a experiência do V1 precisa estar boa. Corrigir a interface com 1 caso é barato; com 12 casos fica caro.

---

## 2. O que o V1 mostrou que precisa melhorar

Problemas que eu mesmo notei ao jogar o caso:

| # | Problema | Por que importa |
|---|---|---|
| 1 | Na tela de atendimento, o paciente vira uma miniatura e a conversa toma tudo | Perde-se a "impressão" do paciente, que é o diferencial do app |
| 2 | O tempo só anda quando você age: não existe urgência | Na sala vermelha, o aprendizado central é tempo (porta-ECG, porta-agulha) |
| 3 | Tudo o que você manda fazer (acesso, monitor) "trava" o seu tempo | Na vida real a equipe faz em paralelo enquanto você conversa |
| 4 | Ícones em emoji e listas longas (diagnósticos, unidades de dose) | Parece protótipo; escolher a unidade entre 10 opções é chato |
| 5 | Exame físico e laudos são só texto, e o ECG é um laudo escrito | O aluno precisa ver o ECG, não ler a conclusão |
| 6 | O paciente responde igual à mesma pergunta repetida e não muda o exame quando piora | Quebra a sensação de paciente vivo |
| 7 | O debriefing é uma lista longa de frases | Difícil enxergar onde errou e o que levar para casa |
| 8 | Não há "O que já fiz", tutorial, progresso salvo nem níveis funcionando | Primeiro uso confuso e pouca razão para voltar |
| 9 | O caso sempre se repete igual | Pouca rejogabilidade |

---

## 3. Melhorias, por frente

Prioridade: **A** = entra no próximo ciclo · **B** = antes do teste com usuários (Etapa 3) · **C** = depois.

### 3.1 Interface

| Melhoria | O que muda | Prioridade |
|---|---|---|
| Nova tela de atendimento | O paciente fica grande no topo, recolhível; tocar no paciente amplia a cena. No celular: cena + monitor em cima, conversa embaixo. No tablet/computador: duas colunas | A |
| Ícones próprios | Ícones desenhados (estetoscópio, tubo de ensaio, seringa…) no lugar dos emojis | A |
| Monitor de verdade | Traçado contínuo na frequência real, curva de SpO₂, alarme visual (e sonoro, opcional) quando um valor fica crítico | A |
| "O que já fiz" | Linha do tempo das suas ações e das ordens em andamento ("acesso venoso: em andamento, 2 min") | A |
| Prescrição mais rápida | O medicamento já sugere a unidade e as vias do catálogo; mostra a apresentação ("AAS 100 mg comprimido"); painel "Prescrição atual" | A |
| Laudos com cara de laudo | Exames de laboratório em tabela com valor de referência e alterados em destaque; documento de laudo para imagem | B |
| ECG em imagem | Traçados reais do PTB-XL (licença CC BY 4.0, uso comercial com crédito), com zoom | B |
| Decidir em dois passos | Primeiro a hipótese (busca e diferenciais recentes), depois o destino | A |
| Tela inicial com cartões ilustrados | Cada caso com o rosto do paciente, cenário, duração estimada, nível e sua melhor nota | B |
| Exame físico por mapa do corpo | Tocar no tórax para auscultar, no abdome para palpar; sons de ausculta quando houver licença livre | C |
| Modo escuro | Útil na sala vermelha e à noite | C |

### 3.2 Jogabilidade

| Melhoria | O que muda | Prioridade |
|---|---|---|
| **Ordens à equipe em paralelo** | "Monitorizar", "acesso venoso", "ECG" viram ordens que a Enf. Carla executa enquanto você conversa ("Feito, doutor"). Seu tempo só anda com o que **você** faz | A |
| **Níveis funcionando** | **Acadêmico:** por turnos, roteiro de anamnese e dicas. **Padrão:** relógio correndo (acelerado, com pausa), sem dicas. **Plantão:** relógio mais rápido, eventos mais duros e sem "Você quis dizer…?" | A |
| Paciente mais vivo | Repetiu a pergunta? "Já falei, doutor." Com dor forte, responde curto. As respostas e o exame físico mudam quando ele melhora ou piora | A |
| Complicações reais | No V1, sem monitor e sem reperfusão, ele pode fazer **FV** e você precisa desfibrilar (exige o modo PCR, ver 3.3) | B |
| Pedir ajuda à preceptora | No acadêmico, até 3 dicas por caso, com pequeno desconto na nota | B |
| **Debriefing visual** | Nota por categoria em barras; **sua linha do tempo × a ideal** (porta-ECG, porta-agulha); 3 pontos para levar para casa; "ver o caminho ideal" | A |
| Variações do caso | O mesmo quadro com outro contexto muda a conduta. Ex.: V1 com hemodinâmica a 60 min → angioplastia primária, não fibrinólise | B |
| Tutorial | Um caso curto e guiado ensina os controles na primeira vez | B |
| Progresso salvo | Histórico, melhor nota por caso e mapa de competências (no aparelho; conta na nuvem só na Etapa 5) | B |
| Voz | Perguntar falando (Web Speech, gratuito no Chrome/Android; no iPhone, parcial) | B |

### 3.3 Motor (o que os próximos casos exigem)

Cada caso novo puxa recursos do motor. Construir o recurso uma vez serve a vários casos:

| Recurso do motor | Para que serve | Casos que usam |
|---|---|---|
| M1. Achados e respostas que mudam com eventos | O exame, o ECG e as falas mudam quando o paciente piora ou melhora | Todos (asma, sepse, IAM pós-lise) |
| M2. Tendências contínuas e efeito por dose | Sinais que vão mudando aos poucos; o efeito depende da dose (ex.: volume em mL/kg, noradrenalina) | Sepse, asma, dengue, AVC |
| M3. Ordens em paralelo | Equipe executa enquanto você age (item da jogabilidade) | Todos da UPA e sala vermelha |
| M4. Reavaliação e exames seriados | Reavaliar após tratamento; troponina 0 e 1–3 h; ECG seriado; doses repetidas (3 nebulizações a cada 20 min) | Asma, SCA sem supra, dengue |
| M5. Consultas múltiplas (retorno) | "Consulta 1 → retorno em 4 semanas", com resultados de exames e adesão dependendo do que você fez | HAS, DM2, dengue (UBS) |
| M6. Receita e plano de alta | Dose, frequência e duração para casa; orientações; sinais de alarme para voltar | HAS, DM2, asma, cistite, dengue |
| M7. Escolhas de fala | Momentos de comunicação com opções (explicar diagnóstico, riscos da fibrinólise, má notícia) que pontuam em "comunicação" | Todos, sobretudo UBS |
| M8. Escalas e escores interativos | Você preenche (NIHSS, CURB-65, HEART, classificação da dengue) e o motor confere | AVC, pneumonia, SCA sem supra, dengue |
| M9. Modo PCR | Desfibrilador, ciclos de 2 min, checagem de ritmo, adrenalina e amiodarona no tempo certo, 5H/5T | PCR (V3), complicação do V1 |
| M10. Variações paramétricas | Gerar variantes de um caso (idade, peso, contexto) com a rubrica certa para cada uma | V1, HAS, asma |

---

## 4. Ordem dos casos

### 4.1 Os 12 do MVP (Etapas 2 e 3)

A ordem prioriza **reaproveitar fichas e recursos do motor**:

| Ordem | Caso | Cenário | Por que nesta posição | Recursos novos |
|---|---|---|---|---|
| ✅ | **V1** IAM com supra | Sala vermelha | Feito (rascunho, aguardando revisão) | — |
| 1 | **U1** HAS ("Seu Antônio") | UBS | Lote L1; abre a mecânica de retorno da UBS | M5, M6, M7 |
| 2 | **P1** Crise asmática | UPA | Lote L1; abre reavaliação e alta da UPA | M1, M2, M4, M6 |
| 3 | **P2** SCA sem supra | UPA | Reaproveita a ficha do IAM e os catálogos de dor torácica | M4 (troponina seriada), M8 (HEART) |
| 4 | **U3** Dengue A/B | UBS | Uma ficha (MS 2024) rende dois casos | M8 (classificação), M5 |
| 5 | **P4** Dengue grupo C | UPA | Mesma ficha do U3 | M2 (hidratação por peso) |
| 6 | **V2** Choque séptico | Sala vermelha | Exige infusões e metas de tempo; base para vários casos graves | M2 (noradrenalina, volume) |
| 7 | **U4** Cistite | UBS | Curto, ensina uso racional (não pedir urocultura) | M6 |
| 8 | **U2** DM2 | UBS | Usa retorno e exames de rotina já prontos | M5, M6 |
| 9 | **P3** Pneumonia | UPA | Escore e decisão de destino | M8 (CURB-65) |
| 10 | **V4** AVC isquêmico | Sala vermelha | Janela de tempo e escala NIHSS | M8 (NIHSS), M2 |
| 11 | **V3** PCR em FV/TV | Sala vermelha | Exige o modo PCR, que também vira complicação do V1 | M9 |

### 4.2 Depois do MVP (Etapa 6, já catalogados no plano)

Os próximos casos saem do catálogo de 45, escolhidos assim:
- **mais pedidos** pelos testadores;
- **variações baratas** de casos prontos: V1 com angioplastia disponível, V1 com paciente de 80 anos, P7 pseudocrise hipertensiva (reaproveita o U1), P14 FA (reaproveita o monitor);
- **casos de prova de residência e OSCE**.

### 4.3 O que cada caso precisa para ficar pronto

Este checklist vira "Definição de pronto" no `PADRAO-DE-CASOS.md`:
1. ficha de evidências com fontes lidas na íntegra;
2. YAML validado;
3. personagem ilustrado (cena da impressão inicial);
4. jogador robô: o caminho ideal tira 100 e os erros típicos são pegos;
5. sua revisão como primeira validação clínica;
6. revisão do médico da equipe antes de virar "aprovado".

---

## 5. Ciclos propostos

| Ciclo | Entrega | Você testa |
|---|---|---|
| **1. V1 polido** | Nova tela de atendimento; ícones; monitor animado; "O que já fiz"; prescrição mais rápida; decidir em 2 passos; ordens à equipe em paralelo (M3); paciente mais vivo (M1, básico); debriefing visual com linha do tempo; níveis acadêmico e padrão | Jogar o V1 nos 2 níveis e dizer se ficou bom de usar |
| **2. UBS + U1 HAS** | Ficha HAS (Diretriz Brasileira 2025); tela da UBS (consultório); retorno (M5); receita (M6); escolhas de fala (M7); ontologia ~150 | Jogar o U1 com as 2 consultas |
| **3. UPA + P1 asma** | Ficha asma (GINA e SBPT, versões vigentes); tela da UPA; reavaliação e doses repetidas (M4); tendências (M2); alta com receita | Jogar o P1; **mostrar os 3 casos a 3–5 colegas** (validação da Etapa 1) |
| **4. Produto mínimo** | Tela inicial nova; tutorial; progresso salvo; voz; ECG em imagem; variação V1 com hemodinâmica | Primeiro teste "de fora" com colegas |
| **5–8. Conteúdo do MVP** | Casos 3 a 11 da tabela 4.1, cerca de 2 a 3 por ciclo, com os recursos M8 e M9 | Revisar cada ficha e caso; o médico da equipe revisa em lote |
| **9. Teste com usuários** | 15–30 testadores, questionário, registro anônimo de perguntas não entendidas | Recrutar testadores (Etapa 3) |

---

## 6. Decisões que preciso de você

| Decisão | Minha recomendação |
|---|---|
| Relógio em tempo real nos níveis padrão e plantão? | Sim: acadêmico por turnos; padrão com relógio acelerado e botão de pausa; plantão sem pausa |
| Trazer a voz para antes do teste com usuários? | Sim (ciclo 4): é gratuita e é um diferencial na anamnese |
| Ordem dos casos da tabela 4.1 | Manter. Se quiser priorizar temas de prova, troque P3/V4 por outros do catálogo |
| Revisão do médico da equipe | Revisar em lotes de 3–4 casos, a partir do ciclo 5, para não travar o ritmo |
| Assinatura visual (nome e logo definitivos) | Decidir até o ciclo 4, antes de mostrar a pessoas de fora |

---

## 7. Plano de ação (execução)

As decisões da seção 6 seguem as recomendações:
- **Acadêmico:** por turnos.
- **Padrão:** relógio acelerado com pausa.
- **Plantão:** relógio sem pausa.
- **Voz:** entra no ciclo 4.
- **Ordem dos casos:** a da tabela 4.1.

Cada ciclo termina com:
- todos os testes passando, `tsc` e lint limpos;
- uma partida de verdade no navegador (Playwright, tela de celular);
- commit + push;
- a prévia republicada;
- o registro em 7.9.

### 7.1 Ciclo 1a — motor
- [x] **Ordens à equipe (M3):**
  - Procedimentos viram ordens que a Enf. Carla executa em paralelo: o médico gasta 0,25 min e a ordem conclui depois do tempo do procedimento.
  - O registro (que vale para rubrica e eventos) é feito quando a ação **acontece**, não quando é pedida.
- [x] **Remédio IV exige acesso venoso:**
  - Com acesso pendente, a dose é feita quando o acesso fica pronto.
  - Sem acesso pedido, a enfermeira avisa e a prescrição fica aguardando.
  - VO, SL, IM, SC e inalatória não precisam de acesso.
- [x] **Eventos mudam o paciente (M1):** eventos podem sobrescrever respostas da anamnese, achados do exame físico e resultados de exames. O resultado de um exame é o do momento da coleta.
- [x] **Pergunta repetida:** o paciente responde "Como eu falei, doutor: …".
- [x] **Níveis:** `nivel` na partida.
  - Acadêmico: roteiro, "você quis dizer" e até 3 dicas, com −2 pontos cada.
  - Padrão: sem roteiro e sem dicas; relógio de 1 s real = 6 s simulados, com pausa.
  - Plantão: relógio de 1 s = 10 s, sem pausa e sem "você quis dizer".
- [x] **Caminho ideal no YAML** (`caminho_ideal`): o jogador robô passa a usá-lo e o debriefing o mostra. Uma fonte só.
- [x] Caso V1 atualizado:
  - falas e achados que mudam (dor 9, hipotensão, pós-lise com supra reduzido no ECG);
  - `pontos_chave`;
  - marcos (porta-ECG, porta-agulha).

### 7.2 Ciclo 1b — interface
- [x] Ícones SVG próprios (`Icone`) no lugar dos emojis.
- [x] **Tela de atendimento:**
  - Celular: palco grande (cena + monitor) e recolhível, com a conversa embaixo.
  - Tela larga (≥ 900 px): duas colunas.
- [x] **Monitor:**
  - traçado de ECG animado na FC real e curva de SpO₂;
  - valores críticos piscam;
  - antes da monitorização, só os sinais da triagem.
- [x] **Prontuário ("O que já fiz"):**
  - linha do tempo das ações;
  - ordens em andamento com contagem regressiva;
  - prescrições feitas.
- [x] **Prescrição:**
  - unidades e vias do catálogo primeiro;
  - apresentação do remédio (`apresentacoes` no catálogo).
- [x] **Decidir em 2 abas** (Hipótese | Destino); o contexto do serviço fica visível.
- [x] Escolha de nível na tela inicial (por caso).

### 7.3 Ciclo 1c — debriefing e relógio
- [x] Barras de nota por categoria.
- [x] Linha do tempo: suas ações × metas (`ate_minuto` + `marco` na rubrica).
- [x] "Para levar para casa": `pontos_chave` do caso.
- [x] "Caminho ideal" expansível, com o tempo de cada passo.
- [x] Relógio em tempo real nos níveis padrão e plantão, com pausa no padrão.

### 7.4 Ciclo 2 — UBS + U1 HAS
- [x] Pesquisa: Diretriz Brasileira de HA 2025 (abccardiol.org) → `evidencias/has.md`.
- [x] **Motor:**
  - consultas múltiplas (M5): `consultas: [inicial, retorno]`, com o intervalo entre elas;
  - os exames pedidos na 1ª consulta chegam no retorno;
  - a adesão e a PA do retorno dependem da conduta.
- [x] **Receita e orientações (M6):** dose, frequência, duração e orientações não farmacológicas por escolha.
- [x] **Escolhas de fala (M7):** momentos com 2–4 opções que pontuam em "comunicação".
- [x] Tela da UBS (consultório): sem monitor; PA medida como manobra (inclusive em 2 braços).
- [x] Personagem Seu Antônio, caso YAML, robô.
- [x] Ontologia ≥ 150 intenções.

### 7.5 Ciclo 3 — UPA + P1 asma
- [x] Pesquisa GINA vigente (GINA 2026) + PCDT da Asma 2026 do Ministério da Saúde → `evidencias/asma.md`.
- [x] **Motor:**
  - reavaliação explícita;
  - doses repetidas com efeito cumulativo (M4);
  - tendências contínuas de sinais (M2).
- [x] PFE e escala de gravidade; alta com receita e plano de ação.
- [x] Tela da UPA, personagem Mariana, caso YAML, robô.
- [ ] Validação: os 3 casos mostrados a 3–5 colegas (com você). **Depende de você:** a prévia já tem os 3 casos.

### 7.6 Ciclo 4 — produto mínimo
- [x] Tela inicial com cartões ilustrados: o paciente como chega, a melhor nota e as tentativas.
- [x] Tutorial curto: 5 passos no primeiro uso, reaberto em "Como jogar".
- [x] Progresso salvo (localStorage): melhor nota por nível, tentativas, resumo no topo.
- [x] Voz (Web Speech): microfone para perguntar e leitura das respostas. Some onde o navegador não tem o recurso; no Chrome, o ditado precisa de internet.
- [x] ECG em imagem (PTB-XL, CC BY 4.0): traçados reais no IAM (supra V1–V4) e na HAS (normal), com laudos reescritos a partir deles.
- [x] Variação do V1 com hemodinâmica disponível a tempo (`iam-csst-hemodinamica`): ICP primária, clopidogrel 600 mg ou ticagrelor 180 mg, fibrinólise como erro crítico.
- [ ] Teste da voz num celular de verdade (Android/Chrome e iPhone/Safari). **Depende de você.**

### 7.7 Ciclos 5–8 — casos do MVP
- [ ] Recursos do motor:
  - [x] M8: motor de escores interativos, com o HEART (ciclo 5a);
  - [x] M8: classificação da dengue (ciclo 6: escores do tipo `classificacao`, que mostram o grupo em vez de pontos);
  - [ ] M8: CURB-65, NIHSS (junto dos casos que os usam);
  - [x] M2: infusões contínuas tituladas (ciclo 7: noradrenalina com `infusao: true`; eventos e rubrica por faixa de dose; soma de volume em etapas);
  - [ ] M9: modo PCR.
- [ ] Casos, cada um com ficha, YAML, personagem e robô:
  - [x] P2 SCA sem supra na UPA (ciclo 5b): ficha SBC 2021, ECG real PTB-XL 02101, HEART, troponina seriada, enoxaparina por contexto, Dona Cida na cena da UPA, robô com 10 testes;
  - [x] U3 dengue grupo B na UBS (ciclo 6): ficha MS 2024, duas consultas (hoje e no dia da defervescência), hemograma com espera em observação, receita de dipirona, notificação, Dona Lourdes no consultório da UBS;
  - [x] P4 dengue grupo C na UPA (ciclo 6): expansão 10 mL/kg por hora, hematócrito de controle, manutenção 25 mL/kg, choque se o soro atrasar, internação; Rafael com a mão na barriga;
  - [x] V2 choque séptico na sala vermelha (ciclo 7): ficha SSC 2021, pacote da primeira hora (lactato, hemoculturas, antibiótico em 60 min), 30 mL/kg em etapas, noradrenalina titulada até PAM 65, lactato de controle, UTI; Dona Sebastiana na maca da sala vermelha;
  - [ ] U4, U2, P3, V4, V3.

### 7.8 O que não depende de mim
- Sua revisão de cada ficha e caso.
- Revisão do médico da equipe (lotes de 3–4 casos).
- Teste com colegas e usuários.
- Nome e marca definitivos.
- ACC/AHA 2025 de SCA: o site bloqueia o acesso automático; se você conseguir o PDF, eu confiro o V1 e a variação.
- Revisão médica dos pontos 5 a 7 de `evidencias/iam-csst.md` (premissa de 45 min até o balão, ticagrelor no SUS, laudo × traçado).
- Revisão médica dos 5 pontos em aberto de `evidencias/sepse.md` (protocolo ILAS, faixas de dose dos antibióticos, dose-alvo da noradrenalina, soma de Ringer com soro fisiológico, prazo das hemoculturas). O site do ILAS está fora da rede desta sessão: se você tiver o PDF do protocolo, eu confiro o caso.
- Revisão médica dos 5 pontos em aberto de `evidencias/dengue.md` (primeira dose de antitérmico na UBS, faixa de dose da dipirona, hemograma em 2 h na UBS, valor de hemoconcentração, ondansetrona no grupo C).
- Revisão médica dos 5 pontos em aberto de `evidencias/scassst.md` (versão do HEART com troponina ultrassensível, fonte explícita contra fibrinólise na SCA sem supra, fondaparinux, troponina seriada antes de transferir, clopidogrel antes do transporte).

### 7.9 Registro de andamento
| Data | Ciclo | O que foi feito | Commit |
|---|---|---|---|
| 10/12/2026 | 1a–1c | Ordens à equipe, paciente que muda com eventos, níveis e dicas; nova tela de atendimento (palco, monitor animado, prontuário, 2 colunas); debriefing visual (metas de tempo, áreas, pontos-chave, caminho ideal); relógio em tempo real | ver `git log` |
| 10/12/2026 | 2a–2b | Ficha da Diretriz Brasileira de HA 2025; consultas com retorno (eventos por conduta, exames que chegam no retorno); receita com frequência, duração e dose diária; catálogo de 10 orientações; escolhas de fala pontuando em Comunicação; caso U1 HAS com Seu Antônio no consultório e robô (21 testes); ontologia com 151 intenções. Pendente: revisão médica dos pontos abertos em `evidencias/has.md` | ver `git log` |
| 10/12/2026 | 3a–3b | Ficha da asma (GINA 2026 e PCDT da Asma 2026); motor com doses repetidas (`vezes`, `dose`), reavaliação (`depois_de`, `espera_min`, ação Reavaliar), sinais que mudam aos poucos (`ao_longo_de`), receita de alta (`receitar`) e tempo de observação por caso; caso P1 com Mariana na UPA, PFE, recaída sem corticoide e alta com corticoide inalatório; robô com 22 testes; folha Prescrever com abas, botão Aguardar e tela larga sem cena cortada. Pendente: validação com colegas e revisão médica de `evidencias/asma.md` | ver `git log` |
| 10/12/2026 | 4a–4c | Tela inicial com cartões ilustrados e melhor nota; progresso salvo no aparelho; tutorial de 5 passos; voz pelo navegador (ditado e leitura); ECG em imagem a partir de traçados reais do PTB-XL (componente de papel milimetrado, laudos reescritos pelas medidas, crédito CC BY 4.0, offline); faixas de dose por contexto (`contextos_dose`); caso V1b com hemodinâmica e robô (6 testes). Pendente: teste da voz em celular real e revisão médica dos pontos 5–7 de `evidencias/iam-csst.md` | ver `git log` |
| 10/12/2026 | 5a–5b | Motor de escores (M8): catálogo com o HEART (Six 2008), folha de preenchimento item a item, conferência com o esperado do caso (`correto: true`) e comparação no debriefing; caso P2 "Aperto no peito que vai e volta" (SCA sem supra na UPA) com ficha da Diretriz SBC 2021, ECG real com infra de ST (PTB-XL 02101), troponina que sobe na repetição, faixas de enoxaparina por contexto (`sca-sem-supra`), Dona Cida desenhada na cena da UPA (mão no peito com dor ≥ 4) e robô com 10 testes. Pendente: revisão médica de `evidencias/scassst.md` | ver `git log` |
| 11/12/2026 | 6 | Ficha da dengue (MS, 6ª ed., 2024); estadiamento A–D como escore do tipo classificação; catálogos de exames, exame físico, orientações, diagnósticos e soro fisiológico em mL/kg; caso U3 "Febre, dor no corpo e uma vizinha com dengue" (grupo B na UBS, com retorno) e caso P4 "A febre passou, mas a barriga começou a doer" (grupo C na UPA); Dona Lourdes no consultório da UBS (janela e cartaz do mosquito) e Rafael na UPA; procedimentos (notificação) dentro de Orientar na UBS; "retorno para amanhã" quando é 1 dia; perguntas com dois sentidos ("teve algum sangramento?") resolvidas pelo que o caso responde; robô com 14 testes. Pendente: revisão médica de `evidencias/dengue.md` | ver `git log` |
| 11/12/2026 | 7 | Motor: infusões contínuas (prescrever de novo ajusta a dose; "Correndo agora" e botão "Ajustar a dose"; seção "Infusões correndo" no prontuário), conversão de dose total ↔ por kg (incluindo mcg/min ↔ mcg/kg/min), `faixa_dose` em gatilhos e na rubrica, `dose_total` para volume em etapas, `unidade_padrao` no catálogo; ficha da sepse (Surviving Sepsis Campaign 2021); caso V2 "Febre, confusão e pressão baixa" (choque séptico de foco urinário) com Dona Sebastiana na maca da sala vermelha (olhos pesados com Glasgow < 15); exames de cultura com resultado "depois do atendimento"; robô com 11 testes e testes de conversão de dose. Pendente: revisão médica de `evidencias/sepse.md` | ver `git log` |

## 8. Projeto de aperfeiçoamento visual (antes do ciclo 8)

O motor, os casos e a estrutura das telas ficam como estão. Este projeto muda só a apresentação: a forma como o jogador vê, encontra e sente as coisas. Nenhuma função é removida.

### 8.1 O que a auditoria mostrou (11/12/2026)
Fiz um tour pelas telas no celular (390 px) e numa tela larga (1280 px). Os problemas encontrados:
- **Topo do atendimento:** no celular, o local e o nome do paciente aparecem cortados ("UPA · CON…", "Sra. Apa…"). A causa são 3 ícones sem rótulo: dica, prontuário e voz.
- **Elementos cortados:**
  - o texto do cartão "Reavaliar agora" é cortado no celular;
  - o botão "Recolher" fica cortado no alto da cena.
- **Listas longas e planas:** exames, medicamentos e diagnósticos aparecem sem grupos e sem filtro rápido, e a busca tem pouco destaque.
  - Aparecem escores fora de contexto, como o estadiamento da dengue num caso de dor no peito.
- **Paciente parado:** não respira, não pisca e não reage na hora em que algo muda. As respostas aparecem de uma vez, sem a sensação de conversa.
- **Mudanças pouco visíveis:** uma piora ou melhora dos sinais aparece só como número novo no monitor.
- **Tela larga:**
  - as folhas abrem como janela no meio, cobrindo o paciente;
  - a área da conversa fica grande e vazia.
- **Tela inicial:** é uma coluna estreita, sem visão de progresso, sem filtro e sem informações do caso (tempo, tema, dificuldade).
- **Debriefing:** é uma página longa. A nota aparece sem destaque e não há resumo no topo.

### 8.2 Regras do projeto
- **Nada se perde:** toda ação que existe hoje continua a no máximo o mesmo número de toques. O robô (`testes/casos.test.ts`) continua tirando 100 em todos os casos.
- **Movimento com propósito:** cada animação comunica algo, por exemplo:
  - a respiração acompanha a FR;
  - o paciente "fala" antes de a resposta aparecer;
  - o sinal que piorou pisca uma vez.
- **Acessibilidade:** com `prefers-reduced-motion`, as animações são desligadas e a informação continua presente (cor, texto, ícone). O foco do teclado e os rótulos `aria` são mantidos.
- **Desempenho:** só CSS e SVG, sem biblioteca nova de animação. As animações usam `transform` e `opacity`.
- **Uma etapa por vez:** cada etapa termina com:
  - `tsc` e lint limpos e testes passando;
  - capturas antes/depois no celular e na tela larga;
  - commit e push;
  - a prévia republicada;
  - o registro em 7.9.

### 8.3 Etapas
**E1 — Fundamentos e correções rápidas**
- [x] Tokens de design em `:root`:
  - espaçamentos, raios e sombras;
  - cores de estado: sucesso, atenção, perigo e informação;
  - duração e curva dos movimentos (`--rapido`, `--medio`, `--lento`, `--mola`).
- [x] Regra global de movimento reduzido.
- [x] Topo do atendimento:
  - "O que já fiz" saiu do topo e virou uma pílula com rótulo sobre a cena, ao lado de "Recolher", com contador de ordens em andamento. Continua a um toque; um menu "⋯" custaria um toque a mais e foi descartado;
  - dica, pausa e voz continuam à vista;
  - no celular a idade vai para uma linha própria e a sala ("Consultório", "Leito 1") só aparece na tela larga;
  - local e nome não são mais cortados (conferido a 360 px nos três cenários).
- [x] Cartão "Reavaliar agora" com o texto inteiro. Botão "Recolher/Ver paciente" sem corte.
- [x] Folhas que sobem com animação (celular) e fundo que escurece aos poucos.
- [x] Correção extra: dentro das folhas, nada encolhe. A busca e o "Reavaliar" eram esmagados pelo flex, e por isso a busca parecia fina. A busca ganhou lupa, sombra e foco verde.
- [x] Botões com resposta ao toque (leve redução de escala).
- Aceite: nenhum texto cortado no topo a 360 px; capturas sem sobreposição.

**E2 — Conversa viva**
- [x] Indicador "digitando…" (três pontos) por um instante antes da resposta do paciente e da equipe. A resposta já está no estado; é só apresentação. Não aparece no movimento reduzido nem no relógio do plantão.
- [x] Mensagens que entram deslizando. Avatares pequenos na fala do paciente e da equipe.
- [x] Avisos flutuantes (toast) no alto da tela, por cima das folhas, que somem sozinhos. Eles aparecem em dois casos:
  - resultado pronto, com o botão "Ver";
  - fala da equipe enquanto uma folha cobre a conversa. As confirmações ("Certo, doutor…") não geram aviso.
  - Os avisos também ficam na conversa.
  - A voz do paciente acompanha o que aparece na tela.
- [x] Sinal vital que mudou ganha seta ↑/↓ e um realce curto no monitor, com a cor do sentido clínico.
- Aceite: partida completa sem atraso perceptível; robô inalterado.

**E3 — Paciente vivo**
- [x] Respiração: o tórax e os ombros sobem e descem no ritmo da FR, mais curtos e rápidos na dispneia.
- [x] Piscar natural, com intervalos irregulares. Olhos pesados no Glasgow < 15, como já existe.
- [x] Transições suaves de pele e postura quando um evento muda o paciente (palidez do choque, melhora da dispneia).
- [x] Gotas de suor que escorrem, em vez de paradas. Mão no peito com leve tremor de dor.
- [x] Consultório da UBS: o paciente respira e pisca.
- Como funciona:
  - as classes `vivo-*` no CSS fazem a animação;
  - `src/componentes/vivo.ts` calcula o ritmo: o ciclo da respiração é 60/FR s, com amplitude maior na dispneia;
  - o intervalo do piscar é próprio de cada personagem;
  - as cores da pele mudam com transição de 1,2 s;
  - ao mudar de postura, o corpo "assenta".
- Aceite: todos os casos com o paciente animado; movimento reduzido mostra a cena parada, como hoje.

**E4 — Encontrar as coisas (listas e folhas)**
- [x] Busca com ícone, maior e fixa no alto da folha ao rolar.
- [x] Filtros em fichas (chips) por grupo, nas listas com mais de 8 itens e 3 ou mais grupos. Escrever na busca procura em todos os grupos.
  - Exames: pela `categoria` que já existia (laboratório, ECG e traçados, imagem, beira-leito).
  - Medicamentos: campo novo `classe` no catálogo, que vale `outros` quando falta. As 47 drogas foram classificadas em analgesia, antitrombóticos, cardiovascular, respiratório, corticoides, antimicrobianos, soros e soluções, vasoativos e outros.
  - Diagnósticos: capítulo da CID-10 pela letra do código. Choque, R57, fica em "Sinais, sintomas e choque", como na CID.
  - Roteiro e exame físico: os grupos que já existiam ganharam os filtros.
- [x] Escores: **decisão revista.** Mostrar primeiro os escores que o caso usa entregaria a resposta ("este caso quer o HEART"). Por isso a folha mostra todos os escores do cenário, como uma calculadora real, e o estadiamento da dengue num caso de dor torácica é um distrator legítimo.
- [x] Resultado pronto destacado na lista de exames (borda e fundo verdes), e a folha com busca tem altura fixa, para não pular ao filtrar.
- [x] Itens já feitos com marca visual (✓) e cor, além do texto.
- Aceite: os caminhos do robô continuam funcionando; Playwright joga 1 caso por cenário.

**E5 — Tela larga como painel lateral**
- [x] A partir de 900 px, as folhas abrem como painel na coluna da conversa: o paciente e o monitor continuam à vista.
- [x] Barra de ações à esquerda da conversa, em vez de embaixo.
- [x] O botão da folha aberta fica marcado na barra (escuro; "Decidir" em verde). Isso vale também no celular.
- [x] As folhas de fora do atendimento ("Sair do caso?", "Como jogar") continuam como janela no meio da tela.
- Aceite: na tela larga, o paciente nunca fica coberto.

**E6 — Tela inicial**
- [x] Faixa de progresso: casos feitos do total e média das melhores notas.
- [x] Filtro por cenário (UBS · UPA · Sala vermelha).
- [x] Cartões com tema, tempo estimado e dificuldade:
  - `tema` e `dificuldade` são campos novos e opcionais do caso, preenchidos nos 8 casos e documentados em PADRAO-DE-CASOS;
  - o tempo estimado sai do tamanho do caminho ideal;
  - a dificuldade aparece em três barrinhas coloridas.
- [x] Grade de 2–3 colunas na tela larga.
- [x] Entrada animada dos cartões.
- Aceite: cartão com a mesma informação de hoje e mais as novas.

**E7 — Debriefing**
- [x] Nota com contagem animada e anel colorido.
- [x] Resumo no topo:
  - "Acertou": os 3 itens que mais valeram;
  - "Para melhorar": erro crítico, depois os obrigatórios e depois o que valia mais.
- [x] As seções de detalhe abrem e fecham, com a contagem de itens. Vêm abertas quando há algo a corrigir: o que faltou, fora do tempo, cuidado, diagnóstico errado, escore divergente, impressão diferente ou fala a melhorar. "Para levar para casa", metas, áreas e erro crítico ficam sempre à vista.
- [x] As barras de área e de metas crescem ao abrir a tela.
- [x] Botões "Outros casos", "Repetir" e "Próximo caso". O próximo caso é o primeiro ainda não jogado, na ordem da tela inicial.
- Aceite: todas as seções de hoje continuam; leitura em telas menores.

### 8.4 Ordem
E1 → E2 → E3 → E4 → E5 → E6 → E7 (**concluídas em 11/12/2026**), e depois o **ciclo 8 (U4 cistite)**. Os casos seguintes já nascem com a interface nova.

### 8.5 Registro do projeto
| Data | Etapa | O que foi feito | Commit |
|---|---|---|---|
| 11/12/2026 | E1 | Tokens de design e de movimento; movimento reduzido global; topo do atendimento sem cortes (idade em linha própria, "O que já fiz" como pílula com rótulo sobre a cena); folhas que sobem com alça; itens das folhas sem encolher (busca e "Reavaliar agora" inteiros); busca com lupa; resposta ao toque nos botões | ver `git log` |
| 11/12/2026 | E2 | Conversa viva: "digitando…" antes da fala do paciente e da equipe (exceto plantão e movimento reduzido), mensagens que entram deslizando, avatares com a inicial, avisos flutuantes (resultado pronto com "Ver"; fala da equipe com folha aberta), setas ↑/↓ e realce por sentido clínico nos sinais do monitor. Partidas no navegador com as mesmas notas de antes | ver `git log` |
| 11/12/2026 | E3 | Paciente vivo nas 3 cenas (UPA/sala vermelha, leito do V1, consultório da UBS): respiração no ritmo da FR, maior na dispneia; piscar com intervalo próprio (não pisca com Glasgow < 15 nem na careta de dor); suor que escorre; mão no peito que treme com dor ≥ 7; pele que muda aos poucos (palidez do choque) e postura que assenta ao mudar. Tudo para com movimento reduzido | ver `git log` |
| 11/12/2026 | E4 | Busca fixa no alto da folha; filtros em fichas (exames por categoria, medicamentos pela nova `classe`, diagnósticos por capítulo da CID-10, roteiro e exame físico por grupo); marca ✓ em itens feitos e resultado pronto destacado; escores do cenário mantidos todos, para não entregar a resposta | ver `git log` (commit junto com E5) |
| 11/12/2026 | E5 | Tela larga: folhas abrem como painel na coluna da conversa (paciente e monitor à vista), barra de ações vira trilho vertical com o botão ativo marcado; conversa com mais respiro | ver `git log` |
| 11/12/2026 | E6 | Tela inicial: painel de progresso com anel (casos jogados, média das melhores notas, tentativas), filtro por cenário com contagem, cartões com tema/tempo estimado/dificuldade, grade de 2–3 colunas na tela larga, entrada escalonada dos cartões | ver `git log` |
| 11/12/2026 | E7 | Debriefing: nota que sobe com anel colorido, resumo "Acertou / Para melhorar", seções que abrem e fecham (abertas quando há algo a corrigir), barras que crescem, botões Outros casos · Repetir · Próximo caso (primeiro ainda não jogado) | ver `git log` |
