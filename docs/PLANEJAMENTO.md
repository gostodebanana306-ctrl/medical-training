# Planejamento — Simulador de Atendimentos Médicos

**Nome provisório:** Plantão (a definir) · **Versão do plano:** 1.0 · **Data:** 10/12/2026

---

## 0. Resumo

**O que é:** um aplicativo em que o usuário (acadêmico ou médico) atende pacientes virtuais do início ao fim. Ele conversa com o paciente, examina, pede exames, prescreve, decide o destino e, ao final, recebe um debriefing baseado nas diretrizes vigentes.

**Três cenários, com mecânicas próprias:**

| Cenário | Ritmo | Foco |
|---|---|---|
| **UBS** | Consulta sem pressa, com retornos ao longo de semanas | Anamnese completa, rastreio, prevenção, plano longitudinal, comunicação |
| **UPA** | Urgência, com reavaliações em horas | Estratificação de risco, tratamento inicial, decisão de alta, observação ou transferência |
| **Sala vermelha** | Tempo real, monitor e equipe | Algoritmos de emergência, ações rápidas, paciente que piora ou para |

**Princípio técnico central: custo zero por uso.** O aplicativo não usa nenhuma IA paga nem chave de API. A parte "inteligente" acontece **na criação dos casos**, quando eu pesquiso as diretrizes e escrevo os roteiros nas nossas sessões de desenvolvimento, e não na hora em que o usuário joga. Na hora do uso, tudo roda no próprio aparelho do usuário, com regras programadas e testadas.

**Formato:** web app instalável no celular (PWA), que funciona offline. As lojas (Play Store e App Store) vêm depois, reaproveitando o mesmo código.

**Etapas:** 0) Fundação → 1) Motor + primeiro caso jogável → 2) Os três cenários funcionando → 3) Conteúdo do MVP (12 casos) e teste com usuários → 4) Produto (contas, níveis, voz, offline) → 5) Lançamento comercial → 6) Expansão (45+ casos, modo plantão, lojas, faculdades).

---

## 1. Princípios do projeto

1. **Segurança do conteúdo acima de tudo.** Nenhum caso vai para os usuários sem fonte citada **e** sem revisão de um médico humano.
2. **Custo zero por uso.** Não há IA paga em tempo de execução. Uma chave de API, se um dia existir, será um recurso opcional e isolado, e a última alternativa.
3. **Determinístico e testável.** O mesmo caminho sempre gera a mesma nota. Todo caso tem testes automáticos que jogam o caso sozinhos.
4. **Brasil primeiro.** Protocolos do SUS, medicamentos da RENAME e os recursos realmente disponíveis em cada nível de atenção.
5. **Conteúdo separado do código.** Cada caso é um arquivo de dados, e não programação. Isso permite escalar rápido e, no futuro, ter médicos autores que não programam.
6. **Realismo do processo, e não só da doença.** Tempo, disponibilidade de exames, demora de resultado, comunicação com o paciente e com a equipe.

---

## 2. Público e níveis de dificuldade

| Público | Necessidade | O que oferecemos |
|---|---|---|
| Acadêmico (ciclo clínico ou internato) | Aprender o raciocínio e treinar a anamnese | **Modo guiado:** dicas do preceptor, menu de perguntas visível, explicações durante o caso |
| Recém-formado, Revalida, residência | Treinar sob pressão, no formato de prova prática | **Modo padrão:** sem dicas e com tempo, como uma estação OSCE |
| Médico em atividade | Manter a prática e se atualizar | **Modo plantão real:** sem dicas, prescrição com dose obrigatória e casos atípicos, mais um selo **"Atualizado com a diretriz X (ano)"** e um feed de "O que mudou" |

O mesmo caso serve aos três níveis, porque o que muda é a ajuda e a exigência. Isso multiplica o valor de cada caso escrito.

---

## 3. Os três cenários em detalhe

### 3.1 UBS — Atenção Primária
- **Ambiente:** consultório da UBS, com o paciente e às vezes um acompanhante.
- **Recursos disponíveis:**
  - exame físico completo;
  - glicemia capilar e testes rápidos (HIV, sífilis, hepatites B/C, gravidez);
  - ECG, conforme a unidade;
  - exames laboratoriais e de imagem **com resultado só no retorno**;
  - medicamentos da farmácia básica (RENAME);
  - encaminhamento para a especialidade, pedido de visita domiciliar (ACS) e notificação compulsória.
- **Mecânica especial: retorno.** Um caso pode ter 2 ou 3 consultas. O usuário pede exames, "avança o tempo" e o paciente volta com os resultados, a adesão ao tratamento e os efeitos colaterais. Isso treina o cuidado longitudinal, algo que quase nenhum simulador faz.
- **A avaliação valoriza:** anamnese completa (inclusive hábitos e contexto social), rastreios indicados para a idade, metas terapêuticas, orientação ao paciente, sinais de alarme e retorno adequado.

### 3.2 UPA — Urgência
- **Ambiente:** consultório de urgência e leito de observação.
- **Classificação de risco:** já vem atribuída pela enfermagem. No modo avançado, o próprio usuário classifica.
- **Recursos disponíveis:**
  - ECG imediato;
  - raio-X;
  - laboratório básico, com resultado em cerca de 1 a 2 horas simuladas;
  - medicação EV, IM e inalatória;
  - oxigênio;
  - observação com reavaliação;
  - **regulação** para hospital.
- **Mecânica especial:** **reavaliar após a intervenção** (por exemplo, a asma melhorou após o broncodilatador?) e a **decisão de destino**: alta com orientação, observação ou transferência.
- **A avaliação valoriza:** estratificação de risco (escores como HEART, CURB-65, Wells e outros), tratamento inicial correto, tempo até as condutas-chave e destino seguro.

### 3.3 Sala vermelha — Emergência
- **Ambiente:** leito com **monitor multiparamétrico animado** (traçado de ECG, oximetria, PA, FR e alarmes sonoros), carrinho de emergência, desfibrilador e uma equipe com enfermeira e técnico.
- **Tempo real:** o relógio corre e o paciente responde, ou piora, conforme as condutas.
- **Ações rápidas:**
  - comandos à equipe, como "monitorizar, O2, acesso calibroso, coletar exames";
  - desfibrilação e cardioversão;
  - sequência rápida de intubação;
  - drogas vasoativas;
  - algoritmos de PCR.
- **Mecânica especial:** **comunicação em alça fechada**, em que o usuário dá a ordem e a equipe confirma. Há também eventos inesperados, como uma PCR durante o caso, hipotensão após a intubação ou uma reação a medicamento.
- **A avaliação valoriza:** o tempo até cada ação crítica (porta-ECG, porta-agulha, tempo até antibiótico), a sequência correta do algoritmo e as doses certas.

---

## 4. Como tudo funciona sem IA paga

Esta é a parte mais importante do projeto. Cada interação com o paciente é tratada por um "motor" próprio, programado e testável.

### 4.1 Conversa com o paciente (anamnese)

**Problema:** sem IA, como o usuário conversa livremente com o paciente?

**Solução: uma ontologia de anamnese.** É um catálogo único com cerca de 400 a 600 "perguntas padronizadas", também chamadas de intenções, que cobre a anamnese inteira:

```
Identificação · Queixa principal · HDA (início, duração, localização, irradiação,
caráter, intensidade, fatores de melhora/piora, sintomas associados) ·
Interrogatório sintomatológico por sistema · Antecedentes pessoais · Medicações ·
Alergias · Antecedentes familiares · Hábitos (tabagismo, álcool, drogas, atividade
física, alimentação) · Contexto social, trabalho, moradia · Gineco-obstétrico ·
Vacinação · Sono · Humor
```

- Cada intenção tem dezenas de **formas de perguntar**, em linguagem técnica e popular. Por exemplo, a intenção `HDA.dor.irradiacao` pode vir como "a dor vai pra algum lugar?", "irradia?", "espalha pro braço?" ou "dói em outro lugar junto?".
- Cada caso só precisa escrever **as respostas do paciente** às intenções relevantes. O que o caso não especificar recebe uma resposta padrão coerente com o perfil do paciente ("Não, doutor, isso não").
- **O catálogo é construído uma vez e reaproveitado em todos os casos.** Esse é o grande investimento inicial, e ele reduz muito o custo de cada caso novo.

**O motor de entendimento, em camadas, todas sem custo:**

| Camada | Como funciona | Quando |
|---|---|---|
| **1. Regras locais** | Normaliza o texto (minúsculas, sem acento), consulta um dicionário de sinônimos médicos e populares, tolera erros de digitação e calcula uma pontuação por palavras-chave. Se a confiança for baixa, mostra "Você quis dizer…?" com 3 opções | MVP |
| **2. Modelo semântico no aparelho** | Um modelo pequeno de linguagem (embeddings multilíngue) roda **no próprio navegador**, baixado uma vez e guardado em cache, e entende paráfrases que as regras não pegam. Custo por uso: zero | Etapa 4–6 |
| **3. IA generativa** | Só se um dia fizer sentido, como recurso premium opcional. Não faz parte do plano | Fora do plano |

O texto livre também evita a "cola": no menu, o usuário veria as perguntas que deveria lembrar sozinho. O menu completo só aparece no **modo guiado**.

Tudo que o usuário pergunta fica registrado. Isso alimenta a avaliação ("não perguntou sobre uso de anticoagulante") e, com o tempo, mostra quais frases o motor não entendeu, para que a gente melhore o dicionário.

### 4.2 Exame físico
- Um menu por sistema (geral, sinais vitais, cabeça e pescoço, cardiovascular, respiratório, abdome, neurológico, extremidades, pele) e, dentro de cada um, manobras específicas (ausculta cardíaca, sinal de Murphy, Blumberg, Glasgow, NIHSS e outras).
- O caso define os achados alterados. **O restante vem de um "normal" padrão** ajustado à idade e ao sexo.
- Cada manobra consome tempo simulado.
- Mídia (sons de ausculta, fotos de lesões) entra numa etapa posterior, só com licença comercial válida.

### 4.3 Exames complementares
- Um catálogo de cerca de 150 exames, com **disponibilidade por cenário** (a UBS não tem troponina na hora; a sala vermelha tem gasometria) e **tempo até o resultado**.
- O caso define os resultados alterados. Os exames não especificados retornam normais, com valores de referência por idade e sexo.
- **ECG de verdade:** traçados de 12 derivações da base pública PTB-XL, que tem licença que permite uso comercial com atribuição (CC BY 4.0), renderizados como papel de ECG.
- Opcionalmente, o usuário pode ver o "custo para o sistema", para treinar o uso racional de exames.

### 4.4 Prescrição
- Um catálogo de medicamentos com apresentação, via, faixa de dose (adulto e pediátrica por kg), contraindicações e interações relevantes.
- O usuário prescreve com dose, via e frequência. Nos modos mais difíceis, a dose é obrigatória.
- O motor checa automaticamente se a dose está na faixa, se há alergia do paciente, contraindicação no caso ou duplicidade.
- Também há procedimentos e ordens: oxigênio, acesso venoso, sonda, IOT, cardioversão, desfibrilação, monitorização, reposição volêmica, encaminhamento, notificação, alta, internação e transferência.

### 4.5 Motor fisiológico (o paciente "vive")
- **Estado do paciente:** FC, PA, FR, SpO₂, temperatura, glicemia, nível de consciência (Glasgow), ritmo cardíaco, dor (0–10) e estados clínicos ("estável", "piorando", "choque", "PCR").
- **Regras declarativas no caso**, sem programação. Exemplos:
  - *a cada 5 minutos sem volume, a PAM cai 3 mmHg;*
  - *se a PAM ficar abaixo de 65 após o volume, só melhora com vasopressor;*
  - *aos 20 minutos sem reperfusão, há chance de evento arrítmico.*
- **Eventos programados:** em um certo minuto, ou após uma certa ação, algo acontece. Por exemplo, a enfermeira avisa "Doutor, o paciente está mais sonolento", ou surge uma reação alérgica ao antibiótico.

### 4.6 Hipóteses diagnósticas
- O usuário registra a hipótese principal e os diagnósticos diferenciais, escolhendo de uma lista pesquisável (subconjunto da CID-10 com sinônimos).
- No modo avançado, o diagnóstico pode ser exigido **antes** de certos exames, para treinar o raciocínio.

### 4.7 Avaliação e debriefing
Cada caso traz uma **rubrica declarativa**: uma lista de itens, cada um com uma condição, um peso, uma categoria e uma explicação com referência.

- **Categorias:** anamnese, exame físico, raciocínio diagnóstico, exames, conduta, tempo, segurança do paciente e comunicação.
- **Tipos de item:**
  - *obrigatório*: precisa ser feito;
  - *desejável*: soma pontos;
  - *desnecessário*: perde pouco;
  - **erro crítico**: ação perigosa, como trombolisar um AVC hemorrágico ou dar alta a uma dengue com sinal de alarme, que reprova o caso e é destacada.
- **O debriefing**, conduzido pelo personagem do preceptor, mostra:
  1. a nota por competência, num gráfico de radar;
  2. a **linha do tempo** do usuário lado a lado com a ideal;
  3. o que faltou e o que foi erro, cada item com explicação curta e **referência à diretriz** (nome, ano, seção);
  4. as "pérolas" do caso;
  5. quando for o caso, **"O que mudou na diretriz"**, que é o diferencial para o médico que quer se atualizar.

### 4.8 Comunicação
Sem IA, a comunicação é avaliada por **momentos de escolha de fala**, como em um jogo narrativo. Em pontos-chave (explicar o diagnóstico, dar uma má notícia, lidar com um paciente que recusa tratamento, orientar sinais de alarme), o usuário escolhe entre 3 ou 4 falas. Cada fala tem uma consequência na reação do paciente e na nota.

Também contam ações simples: apresentar-se, confirmar o nome do paciente, perguntar o que ele entendeu, combinar o retorno.

### 4.9 Voz (sem custo)
- **Fala para texto:** reconhecimento de voz nativo do navegador, que funciona bem em português no Chrome e no Android. O usuário fala a pergunta, e ela entra no mesmo motor da seção 4.1.
- **Texto para fala:** a voz do sistema do próprio aparelho lê as respostas do paciente.
- Os dois recursos são opcionais, e o texto continua sempre disponível.

### 4.10 Variações paramétricas (mais casos com o mesmo esforço)
Cada caso pode declarar variações:
- idade e sexo;
- comorbidades;
- **alergia que muda a conduta**;
- **contraindicação** (por exemplo, uma cirurgia recente que impede a trombólise);
- apresentação atípica (IAM em mulher diabética idosa).

Um caso bem escrito vira 3 a 5 experiências diferentes, e o usuário não decora o caminho.

---

## 5. Arquitetura técnica

| Camada | Escolha | Por quê |
|---|---|---|
| Linguagem | **TypeScript** | Tipagem forte, porque erro em caso médico não pode passar despercebido |
| Interface | **React + Vite** | Padrão de mercado, rápido e com muito material de apoio |
| Estado do jogo | Zustand + motor próprio em TypeScript puro | O motor fica separado da interface e é 100% testável |
| Casos (conteúdo) | Arquivos **YAML** validados por esquema (Zod) | Legíveis por médicos não programadores, versionados e verificados automaticamente |
| Gráficos | SVG e Canvas | Monitor, ECG e personagens leves |
| Offline / instalável | **PWA** (Service Worker) | Funciona sem internet, instala pelo navegador e não paga taxa de loja |
| Testes | Vitest (motor e casos) + Playwright (interface) | Cada caso é testado sozinho por um "jogador robô" |
| Hospedagem | Cloudflare Pages, Netlify ou Vercel, no plano gratuito | Custo zero no início |
| Backend (só na Etapa 5) | Supabase, no plano gratuito para começar | Login, progresso na nuvem e controle de assinatura, sem IA |
| Pagamentos (Etapa 5) | Mercado Pago ou Stripe, com Pix e cartão, **pela web** | Evita a taxa de 15–30% das lojas |
| Lojas (Etapa 6) | Capacitor, que empacota o mesmo app | Um único código para web, Android e iOS |

### Estrutura do repositório (proposta)
```
simulador/
├── docs/                    ← planejamento, padrões de escrita de casos, fichas de evidência
├── conteudo/
│   ├── ontologia/           ← intenções de anamnese + sinônimos
│   ├── catalogos/           ← exames, medicamentos, procedimentos, exame físico, diagnósticos
│   ├── personagens/         ← pacientes, acompanhantes, equipe, preceptor
│   └── casos/
│       ├── ubs/
│       ├── upa/
│       └── sala-vermelha/
├── evidencias/              ← uma "ficha de evidências" por tema, com as fontes
├── src/
│   ├── motor/               ← relógio, fisiologia, ações, rubrica, entendimento de texto
│   ├── ui/                  ← telas, cenários, monitor, personagens
│   └── app/
└── testes/                  ← testes do motor + "jogador robô" de cada caso
```

### Custos previstos
| Item | Custo | Quando |
|---|---|---|
| Desenvolvimento e hospedagem | R$ 0 nos planos gratuitos | Desde já |
| Domínio (.com.br) | cerca de R$ 40 por ano | Etapa 5 |
| Supabase | gratuito até certo volume; plano pago só com tração | Etapa 5 |
| Taxa do meio de pagamento | percentual por venda, só quando há receita | Etapa 5 |
| Google Play / Apple | US$ 25 uma vez / US$ 99 por ano | Etapa 6, opcional |
| **IA por uso** | **R$ 0, porque não usamos** | — |

**Ponto de atenção:** como os casos rodam no aparelho, um usuário técnico poderia extrair o conteúdo. A mitigação é que os casos premium sejam baixados do servidor só após o login, e não fiquem embutidos no app. É um risco aceitável, comum a apps de conteúdo.

---

## 6. Pipeline de conteúdo: como eu busco as diretrizes e crio os casos

Este é o processo que vou seguir para **cada** caso. Ele foi pensado para que nenhuma informação médica entre sem rastreabilidade.

```
1. Tema  →  2. Pesquisa de fontes  →  3. Ficha de evidências  →  4. Roteiro do caso (YAML)
   →  5. Validação automática  →  6. Jogador robô  →  7. Revisão médica humana  →  8. Publicação
   →  9. Vigilância de atualizações
```

1. **Tema:** escolhemos a doença, o cenário (UBS, UPA ou sala vermelha), os objetivos de aprendizagem e o nível.
2. **Pesquisa de fontes,** seguindo esta hierarquia:
   1. **Ministério da Saúde e SUS:** PCDTs, Cadernos de Atenção Básica, manuais e notas técnicas. É o padrão do sistema de saúde brasileiro e de acesso público.
   2. **Sociedades brasileiras:** SBC, SBD, SBPT, SBP, FEBRASGO, SBI, ABRAMEDE, SBMFC e outras.
   3. **Internacionais,** quando a brasileira estiver desatualizada ou não existir: AHA, ESC, Surviving Sepsis, GINA, GOLD, KDIGO, ADA e OMS.
   4. Eu leio o **texto completo** da diretriz, e não só resumos de portais. Se dois documentos divergirem, registro a divergência e decidimos juntos qual seguir.
3. **Ficha de evidências** (`evidencias/<tema>.md`): cada recomendação usada no caso fica registrada com **documento, ano, seção, página e classe de recomendação**, escrita com palavras próprias e sem copiar tabelas ou figuras (veja a nota sobre direitos autorais abaixo).
4. **Roteiro do caso:** o paciente, a personalidade, as respostas, os achados, os resultados, a fisiologia, os eventos e a rubrica. Cada item da rubrica aponta para um item da ficha.
5. **Validação automática:**
   - o esquema está correto;
   - todo exame, medicamento e intenção citados existem nos catálogos;
   - as doses estão dentro das faixas do catálogo;
   - toda regra da rubrica pode de fato ser cumprida;
   - todo item tem referência.
6. **Jogador robô:** um teste automático joga o caso seguindo a **conduta ideal** e precisa tirar a nota máxima. Depois, joga **caminhos errados conhecidos** e precisa disparar os erros críticos esperados.
7. **Revisão médica humana:** um médico confere o caso com um checklist (fidelidade à diretriz, realismo clínico, doses, coerência da evolução, clareza do debriefing). O caso recebe o status `aprovado`, com o nome do revisor, a data e a versão da diretriz.
8. **Publicação:** só casos `aprovado` vão para os usuários.
9. **Vigilância:** cada caso tem uma "data de validade" de revisão, de no máximo 12 meses. Quando sai uma diretriz nova, os casos afetados são marcados para revisão, e o feed **"O que mudou"** ganha conteúdo.

> **Direitos autorais:** diretrizes de sociedades são obras protegidas. Podemos **basear** os casos nelas e **citá-las**, mas não reproduzir trechos extensos, tabelas ou fluxogramas. Os documentos do Ministério da Saúde costumam permitir reprodução com citação da fonte. Mais adiante, vale buscar parceria ou chancela de sociedades, o que também dá credibilidade comercial.

> **Limite honesto do meu papel:** eu consigo pesquisar, ler, extrair e estruturar as diretrizes com cuidado e com fontes. Mas posso errar, como qualquer autor. Por isso a **revisão médica humana (passo 7) é inegociável** antes de qualquer usuário real.

### Diretrizes atuais já confirmadas na pesquisa desta sessão
| Tema | Documento vigente encontrado |
|---|---|
| Hipertensão | Diretriz Brasileira de Hipertensão Arterial **2025** (SBC/SBH/SBN), Arq Bras Cardiol 2025;122(9) |
| Dengue | MS, *Dengue: diagnóstico e manejo clínico – adulto e criança*, **6ª ed. (2024)**, ainda citada como referência pelo MS em 2026 |
| PCR / ACLS | **2025** AHA Guidelines for CPR and ECC (Part 9: Adult Advanced Life Support) |
| AVC isquêmico | **2026** AHA/ASA Guideline for the Early Management of Acute Ischemic Stroke (jan/2026, substitui a de 2019) |
| Sepse | Surviving Sepsis Campaign **2026** (adultos, mar/2026, substitui a de 2021) |
| ECG (mídia) | PTB-XL, PhysioNet: licença CC BY 4.0, que permite uso comercial com atribuição |

As fontes dos demais casos serão confirmadas, uma a uma, no passo 2 de cada caso.

---

## 7. Catálogo inicial de casos

Os casos são divididos em lotes:
- **L1:** os 3 primeiros casos, um por cenário;
- **MVP:** 12 casos, quatro por cenário;
- **L3:** expansão até cerca de 45 casos.

As fontes listadas são preliminares e serão confirmadas no passo 2 do pipeline.

### 7.1 UBS
| # | Caso (paciente-tipo) | Tema / objetivo | Fontes preliminares | Lote |
|---|---|---|---|---|
| U1 | "Seu Antônio", 54a, motorista, "PA alta na farmácia" | Diagnóstico de HAS, estratificação de risco, início do tratamento, retorno | Diretriz Brasileira de HA 2025 | **L1** |
| U2 | "Dona Cida", 61a, sede e perda de peso | Diagnóstico de DM2, metformina, rastreio de complicações | Diretriz SBD vigente; PCDT DM2 (MS) | MVP |
| U3 | Jovem com febre há 2 dias, sem sinais de alarme | Dengue grupos A/B, hidratação, sinais de alarme, retorno | MS Dengue 6ª ed. 2024 | MVP |
| U4 | Mulher, 28a, disúria | Cistite não complicada, quando não pedir urocultura | A definir (MS / sociedades) | MVP |
| U5 | Pedreiro com lombalgia aguda | *Red flags*, não pedir imagem sem indicação, orientações | A definir | L3 |
| U6 | Cefaleia recorrente | Enxaqueca × tensional, sinais de alarme, profilaxia | SBCe / internacionais | L3 |
| U7 | "Não tenho vontade de nada" | Rastreio de depressão (PHQ-9), risco de suicídio, conduta na APS | MS / internacionais | L3 |
| U8 | Primeira consulta de pré-natal | Exames, suplementação, vacinas, risco gestacional | MS pré-natal | L3 |
| U9 | Criança, 3a, febre e otalgia | Otite média aguda, antibiótico × observação | SBP | L3 |
| U10 | Tosse há 4 semanas | Sintomático respiratório, investigação de TB | MS Manual TB | L3 |
| U11 | Asmático "usando muita bombinha" | Controle da asma, ajuste de etapa, técnica inalatória | GINA / SBPT | L3 |
| U12 | Dor de garganta | Faringoamigdalite, escore de Centor/McIsaac, uso racional de antibiótico | A definir | L3 |
| U13 | Gestante com teste rápido de sífilis reagente | Tratamento, parceria, notificação | PCDT IST (MS) | L3 |
| U14 | Colesterol alto no exame | Risco cardiovascular, metas, estatina | Diretriz SBC de dislipidemia vigente | L3 |
| U15 | "Quero parar de fumar" | Abordagem breve/intensiva, farmacoterapia | PCDT Tabagismo (MS) | L3 |

### 7.2 UPA
| # | Caso | Tema / objetivo | Fontes preliminares | Lote |
|---|---|---|---|---|
| P1 | Mulher, 34a, asmática, falta de ar há 6h | Crise asmática: gravidade, broncodilatador, corticoide, reavaliação, alta × observação | GINA / SBPT | **L1** |
| P2 | Homem, 62a, dor torácica há 3h, ECG sem supra | SCA sem supra × dor não cardíaca, escore HEART, troponina seriada, transferência | SBC / ACC-AHA 2025 | MVP |
| P3 | Idoso com tosse, febre e confusão | Pneumonia comunitária, CURB-65, antibiótico, internação | SBPT / internacionais | MVP |
| P4 | Dengue com dor abdominal e vômitos | Grupo C, sinais de alarme, hidratação venosa, reavaliação | MS Dengue 2024 | MVP |
| P5 | Febre, dor lombar e calafrios | Pielonefrite, critérios de internação | A definir | L3 |
| P6 | Dor lombar em cólica | Cólica renal, analgesia, sinais de complicação | A definir | L3 |
| P7 | "Minha pressão está 190×110" | Urgência × pseudocrise hipertensiva, evitar redução abrupta | Diretriz HA 2025 | L3 |
| P8 | Diabético sonolento | Hipoglicemia (e variação com hiperglicemia) | SBD | L3 |
| P9 | Dor em fossa ilíaca direita | Apendicite, escore de Alvarado, encaminhamento cirúrgico | A definir | L3 |
| P10 | Urticária após camarão | Alergia × anafilaxia, adrenalina IM quando indicada | ASBAI / WAO | L3 |
| P11 | Convulsão em casa, chega pós-ictal | Primeira crise × epiléptico conhecido, investigação | A definir | L3 |
| P12 | Lactente com diarreia e vômitos | Grau de desidratação, planos A/B/C | MS / OMS | L3 |
| P13 | Panturrilha inchada após viagem | TVP, escore de Wells, D-dímero, anticoagulação | A definir | L3 |
| P14 | Palpitação, FA de alta resposta estável | Controle de frequência, anticoagulação (CHA₂DS₂-VA) | SBC / AHA / ESC | L3 |
| P15 | DPOC com piora da falta de ar | Exacerbação, O₂ controlado, broncodilatador, corticoide, antibiótico | GOLD | L3 |

### 7.3 Sala vermelha
| # | Caso | Tema / objetivo | Fontes preliminares | Lote |
|---|---|---|---|---|
| V1 | "Seu José", 58a, dor torácica há 40 min, sudorese | **IAM com supra:** ECG em 10 min, terapia antitrombótica, reperfusão (angioplastia × fibrinólise e tempos), possível FV no caso | SBC / ACC-AHA 2025 / AHA 2025 | **L1** |
| V2 | Idosa febril, hipotensa e confusa | **Choque séptico:** reconhecimento, culturas, antibiótico na 1ª hora, volume, vasopressor, alvo de PAM | SSC 2026 | MVP |
| V3 | Colapso súbito na recepção | **PCR em FV/TV sem pulso:** RCP de qualidade, choque, drogas, causas reversíveis | AHA 2025 | MVP |
| V4 | Hemiparesia há 1h30 | **AVC isquêmico:** NIHSS, imagem, trombólise (critérios e contraindicações), trombectomia | AHA/ASA 2026 | MVP |
| V5 | PCR em AESP | 5H/5T, ritmo não chocável | AHA 2025 | L3 |
| V6 | Anafilaxia grave | Adrenalina IM, via aérea, volume, refratariedade | WAO / ASBAI | L3 |
| V7 | Dispneia súbita, crepitações, PA 210×120 | Edema agudo de pulmão: nitrato, VNI, diurético | SBC / ESC | L3 |
| V8 | Jovem diabético com vômitos e taquipneia | CAD: hidratação, insulina, potássio | SBD / ADA | L3 |
| V9 | Crise convulsiva que não para | Estado de mal epiléptico: benzodiazepínico e 2ª linha | A definir | L3 |
| V10 | Dispneia súbita e hipotensão pós-operatória | TEP de alto risco: trombólise | ESC / AHA | L3 |
| V11 | Taquicardia com instabilidade | Cardioversão sincronizada | AHA 2025 | L3 |
| V12 | Bradicardia com síncope | Atropina, marcapasso transcutâneo, drogas | AHA 2025 | L3 |
| V13 | Hematêmese e choque | HDA: ressuscitação, transfusão, terapia medicamentosa, endoscopia | A definir | L3 |
| V14 | Insuficiência respiratória refratária | Sequência rápida de intubação, ventilação inicial | ABRAMEDE / internacionais | L3 |
| V15 | Trabalhador rural com miose e sialorreia | Intoxicação por organofosforado: atropina, descontaminação | MS / CIATox | L3 |

**Por que esses três primeiros (L1):** HAS, asma e IAM com supra são de altíssima prevalência e alto impacto. Além disso, cada um exercita um pedaço diferente do motor:
- a **HAS** exercita a anamnese longa e o retorno;
- a **asma** exercita a reavaliação após a intervenção;
- o **IAM** exercita o tempo real, o monitor e os eventos.

Se os três funcionarem bem, o motor está pronto para os outros 40.

### 7.4 Como fica um caso (exemplo ilustrativo de formato)
> Os valores abaixo são **ilustrativos do formato**: o conteúdo real virá da ficha de evidências e da revisão médica.

```yaml
id: sv-iam-csst-01
titulo: "Dor no peito que não passa"
cenario: sala-vermelha
nivel: [academico, padrao, plantao]
status: rascunho            # rascunho → revisao → aprovado
referencias: [ev-sca-csst#reperfusao, ev-sca-csst#antitromboticos]

paciente:
  nome: "José Ribeiro"
  idade: 58
  sexo: M
  personalidade: [ansioso, colaborativo]
  avatar: { pele: 4, cabelo: grisalho-curto, expressao_inicial: dor }

abertura: "Doutor, tá apertando aqui no peito... já faz uns 40 minutos."

respostas:                  # intenção da ontologia → fala do paciente
  HDA.dor.localizacao: "Aqui no meio do peito, ó." 
  HDA.dor.irradiacao: "Vai pro braço esquerdo e pro queixo."
  HDA.dor.carater: "É um aperto, como se tivesse um peso em cima."
  HV.tabagismo: "Fumo desde os 18, um maço por dia."
  AP.medicacoes: "Tomo losartana... e às vezes esqueço."
  ALERGIAS: "Que eu saiba, nenhuma."
  # intenções não listadas → resposta padrão negativa coerente

estado_inicial: { FC: 98, PAS: 150, PAD: 90, FR: 20, SpO2: 96, ritmo: sinusal, dor: 8 }

exames:
  ecg-12: { resultado: ptbxl:<registro_escolhido>, laudo_oculto: "Supra de ST V1–V4" }
  troponina: { tempo_min: 60, resultado: "elevada" }

eventos:
  - quando: { minuto: 25, sem_acao: reperfusao }
    efeito: { ritmo: FV, estado: PCR }
    fala_equipe: "Doutor, ele não responde! Monitor mostrando FV!"

rubrica:
  - id: ecg-10min
    tipo: obrigatorio
    condicao: { acao: pedir-exame:ecg-12, ate_minuto: 10 }
    peso: 15
    categoria: tempo
    ref: ev-sca-csst#ecg
  - id: fibrinolitico-com-contraindicacao
    tipo: erro-critico
    condicao: { acao: prescrever:fibrinolitico, se: variacao.contraindicacao }
    ref: ev-sca-csst#contraindicacoes

variacoes:
  - id: avc-previo
    muda: { AP.avc: "Tive um derrame há 2 meses." }
    efeito_na_conduta: contraindicacao-fibrinolise
```

---

## 8. Visual, personagens e mídia

- **Estilo:** ilustração 2D limpa e profissional, como um "jogo sério". Nada infantil, mas acolhedor.
- **Pacientes:** **avatares SVG modulares** que nós mesmos criamos (formato do rosto, tom de pele, cabelo, idade, roupas, acessórios), com **expressões** (neutro, dor, ansioso, aliviado, sonolento, irritado). Com isso:
  - temos diversidade real, com pacientes de várias idades, etnias e contextos brasileiros;
  - não há custo nem problema de licença;
  - a expressão muda conforme o estado (a dor melhora após a analgesia e o rosto mostra isso).
- **Personagens fixos:**
  - o **preceptor**, que é o "rosto" do app e conduz debriefings e dicas;
  - a **enfermeira da UPA e da sala vermelha**;
  - o **ACS da UBS**.
  Eles criam identidade de marca.
- **Ambientes:** consultório da UBS, consultório e observação da UPA, e a sala vermelha com monitor.
- **Monitor multiparamétrico:** desenhado em Canvas, com o traçado contínuo de ECG e da oximetria, os números e os alarmes sonoros sintetizados (sem arquivos de terceiros).
- **ECG de 12 derivações:** PTB-XL (CC BY 4.0), com atribuição nos créditos.
- **Imagens radiológicas e fotos clínicas:** só fontes com licença que **permita uso comercial**. Bancos populares com licença "não comercial", como os de muitos sites de radiologia, **não servem**. Até termos imagens licenciadas, usamos laudo descritivo.
- **Sons de ausculta:** numa etapa posterior, com licença verificada ou gravações próprias.

---

## 9. Etapas de desenvolvimento

> A ordem detalhada de melhorias e casos depois do V1 está em [`PROXIMOS-PASSOS.md`](PROXIMOS-PASSOS.md) (ciclos curtos com prévia jogável a cada ciclo).

> Os prazos são estimativas e dependem do ritmo das nossas sessões. Cada etapa termina com algo **jogável e demonstrável**.

### Etapa 0 — Fundação (cerca de 1 semana)
- **Objetivo:** deixar a base pronta para construir sem retrabalho.
- **Entregas:**
  - decisões da seção 13 tomadas;
  - repositório no GitHub criado (essencial, porque este ambiente de trabalho é temporário e tudo que não for salvo no GitHub se perde);
  - projeto configurado (React + TypeScript + PWA + testes);
  - **esquemas de dados** de caso, ontologia e catálogos;
  - documento "Padrão de escrita de casos";
  - direção visual (paleta, tipografia, 2 ou 3 avatares de teste).
- **Pronto quando:** um caso vazio passa pela validação automática e o app abre no celular.

### Etapa 1 — Motor e primeiro caso jogável (cerca de 3 a 4 semanas)
- **Objetivo:** provar a ideia inteira com um caso só, o **V1 (IAM com supra)**.
- **Entregas:**
  - motor (relógio, estado fisiológico, eventos, ações, rubrica);
  - motor de entendimento de texto, camada 1;
  - primeira versão da ontologia (cerca de 150 intenções para dor torácica e anamnese geral);
  - catálogos mínimos;
  - tela da sala vermelha com monitor;
  - debriefing;
  - **ficha de evidências** do IAM;
  - jogador robô.
- **Pronto quando:** dá para jogar o caso do início ao fim pelo celular, receber nota e debriefing, e o jogador robô passa.
- **Validação:** você joga e mostra para 3 a 5 colegas.
- **Andamento (10/12/2026):** motor, entendimento de texto (camada 1 com pesos IDF), 84 intenções, telas da sala vermelha e debriefing prontos; o caso V1 é jogável do início ao fim e o jogador robô passa (73 testes). Falta: ampliar a ontologia até cerca de 150 intenções, imagem real de ECG (PTB-XL) no lugar do laudo em texto, revisão médica da ficha e do caso, e a validação com colegas.

### Etapa 2 — Os três cenários (cerca de 3 semanas)
- **Entregas:**
  - tela da **UBS**, com mecânica de retorno, e caso **U1 (HAS)**;
  - tela da **UPA**, com reavaliação e decisão de destino, e caso **P1 (asma)**;
  - momentos de escolha de fala (comunicação);
  - ontologia ampliada (cerca de 300 intenções);
  - menu inicial com escolha de cenário e nível.
- **Pronto quando:** os 3 casos L1 estão jogáveis nos 3 níveis e passam nos testes.

### Etapa 3 — Conteúdo do MVP e teste com usuários (cerca de 4 a 6 semanas)
- **Entregas:**
  - mais 9 casos, totalizando os **12 do MVP**;
  - variações paramétricas;
  - **revisão médica** de todos os casos;
  - registro anônimo de "perguntas não entendidas", para melhorar o dicionário;
  - **teste com 15 a 30 usuários** (acadêmicos e médicos), com questionário.
- **Pronto quando:**
  - pelo menos 70% dos testadores dizem que usariam de novo;
  - o motor entende pelo menos 85% das perguntas digitadas;
  - nenhum erro médico em aberto.

### Etapa 4 — Produto (cerca de 4 semanas)
- **Entregas:**
  - perfil e progresso: mapa de competências, histórico, casos concluídos;
  - **voz** (falar e ouvir);
  - modo offline completo;
  - feed "O que mudou na diretriz";
  - onboarding;
  - acessibilidade;
  - polimento visual;
  - camada 2 do motor de texto (modelo semântico no aparelho), se os dados da Etapa 3 mostrarem necessidade.
- **Pronto quando:** o app está estável o bastante para cobrar por ele.

### Etapa 5 — Lançamento comercial (cerca de 3 a 4 semanas)
- **Entregas:**
  - login e sincronização na nuvem (Supabase);
  - **assinatura** com Pix e cartão via web;
  - casos premium entregues pelo servidor;
  - landing page;
  - **termos de uso, política de privacidade (LGPD) e aviso de finalidade educacional**;
  - painel de métricas (uso, conversão, retenção);
  - **beta pago** com os primeiros assinantes.
- **Pré-requisitos jurídicos (da sua parte):** CNPJ (MEI ou ME), registro da marca no INPI e, idealmente, uma revisão jurídica dos termos.

### Etapa 6 — Expansão (contínua)
- Catálogo de 45 casos ou mais (lote L3), com um ritmo sugerido de 2 a 4 casos por mês.
- **Modo plantão:** vários pacientes ao mesmo tempo, com priorização.
- **Modo estação OSCE / Revalida.**
- Publicação na Play Store e na App Store via Capacitor.
- **Painel do professor** e licenças para faculdades (B2B).
- **Editor visual de casos**, para que médicos autores criem casos sem programar.
- Módulo de trauma.
- Possível expansão para pediatria e obstetrícia como trilhas próprias.

---

## 10. Modelo comercial (resumo)

- **Freemium:** de 3 a 5 casos gratuitos (um ou mais de cada cenário) e a assinatura libera tudo.
- **Assinatura mensal e anual,** com o preço a testar no beta. Uma faixa inicial de referência é de R$ 29 a 49 por mês, com desconto no plano anual.
- **Argumento para o médico:** "pratique 15 minutos por dia e esteja sempre atualizado", com casos atualizados quando a diretriz muda.
- **Venda pela web** no início, para evitar as taxas das lojas.
- **Fase B2B (Etapa 6):** licença anual por aluno para faculdades e cursinhos, com painel do professor.
- **Aviso permanente:** ferramenta educacional; não substitui o julgamento clínico e não deve ser usada para decidir condutas em pacientes reais.

---

## 11. Riscos e mitigação

| Risco | Impacto | Mitigação |
|---|---|---|
| Erro médico em um caso | Muito alto | Ficha de evidências, validação automática, jogador robô, **revisão médica obrigatória**, botão "reportar erro" em cada caso |
| Diretriz desatualizada | Alto | Validade de 12 meses por caso e vigilância de novas publicações |
| O motor não entende o que o usuário digita | Alto (frustração) | "Você quis dizer…?", registro de falhas para melhorar o dicionário, camada 2 semântica e modo guiado como alternativa |
| Direitos autorais (diretrizes, imagens) | Médio | Paráfrase com citação, apenas mídia com licença comercial e créditos |
| Escopo grande demais | Alto | Etapas pequenas, cada uma jogável, e começar com apenas 3 casos |
| Perda de trabalho (ambiente temporário) | Alto | **Repositório no GitHub desde a Etapa 0**, com commits frequentes |
| Cópia do conteúdo | Médio | Casos premium vindos do servidor após o login |
| LGPD | Médio | Coletar o mínimo de dados, ter termos claros e não guardar nada sensível sem necessidade |

---

## 12. Divisão de papéis

| Quem | Faz |
|---|---|
| **Claude (eu)** | Pesquisa e leitura das diretrizes, fichas de evidência, roteiros dos casos, todo o código (motor, telas, testes), personagens SVG, documentação |
| **Você** | Visão do produto, prioridades, teste de cada etapa, levar o app a colegas, decisões, parte jurídica e comercial |
| **Revisor(es) médico(s)** | Aprovação clínica de cada caso. Pode ser você, se for médico(a), e idealmente também especialistas por área |

---

## 13. Decisões tomadas (10/12/2026)

| Decisão | Resposta |
|---|---|
| Formação e revisão | Usuário é estudante (formatura em poucos meses); revisa durante o desenvolvimento. Um médico da equipe valida antes do lançamento |
| Natureza do app | Treino com cenários fictícios; sem responsabilidade sobre condutas reais (aviso nos termos e na abertura) |
| Nome | "Medical Training" (provisório) |
| Plataforma | PWA primeiro, lojas depois |
| Lote L1 | HAS (UBS), crise asmática (UPA), IAM com supra (sala vermelha), começando pelo IAM |
| Visual | **A + B**: interface leve e arredondada (A) com personagens e cenas semi-realistas (B), e uma tela de **impressão inicial** em todo caso (o usuário observa o paciente, classifica como estável, potencialmente grave ou grave e marca o que notou) |
| Público de lançamento | Acadêmicos |

## 13.1 Perguntas originais (histórico)


1. **Formação e revisão médica:** você é estudante ou médico(a)? Quem vai fazer a revisão médica dos casos?
2. **Repositório:** você tem conta no GitHub? Precisamos de um repositório (pode ser privado) para salvar o trabalho entre as sessões.
3. **Nome do app:** "Plantão" é provisório. Tem alguma ideia? Posso sugerir opções e checar a disponibilidade de domínio.
4. **Plataforma:** posso confirmar **PWA primeiro** (web instalável) e lojas depois?
5. **Lote L1:** posso confirmar **HAS (UBS), crise asmática (UPA) e IAM com supra (sala vermelha)**, começando pelo IAM?
6. **Estilo visual:** prefere ilustração mais realista ou mais estilizada e "flat"? Se tiver apps que você acha bonitos, me mande os nomes como referência.
7. **Público de lançamento:** quer lançar mirando primeiro em acadêmicos ou em médicos? Isso muda a linguagem da landing page e a ordem dos casos.

---

## Fontes consultadas nesta etapa de planejamento
- Diretriz Brasileira de Hipertensão Arterial 2025 — https://abccardiol.org/wp-content/uploads/2025/09/2025-0624_Diretriz_Hipertensao_2025_port.x66747.pdf
- MS, Dengue: diagnóstico e manejo clínico, 6ª ed. — https://portaldeboaspraticas.iff.fiocruz.br/biblioteca/dengue-diagnostico-e-manejo-clinico-adulto-e-crianca/
- MS, Dengue: manual de enfermagem (2026) — https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/guias-e-manuais/2026/dengue-manual-de-enfermagem.pdf
- AHA 2025, Part 9: Adult Advanced Life Support — https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-advanced-life-support
- AHA/ASA 2026, Early Management of Acute Ischemic Stroke — https://professional.heart.org/en/guidelines-statements/2026-guideline-for-the-early-management-of-patients-with-acute-ischemic-strokestr0000000000000513
- Surviving Sepsis Campaign 2026 — https://www.sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026
- PTB-XL (licença) — https://registry.opendata.aws/ptb-xl/ · https://physionet.org/content/ptb-xl/
