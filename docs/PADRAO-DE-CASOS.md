# Padrão de escrita de casos

Este documento diz **como um caso nasce** e **como o arquivo é escrito**.
O validador (`npm run validar`) recusa qualquer caso fora deste padrão.

## 1. Fluxo de um caso
1. **Tema e objetivos**: doença, cenário (`ubs`, `upa`, `sala-vermelha`), níveis e 2 a 5 objetivos de aprendizagem.
2. **Ficha de evidências** em `evidencias/<tema>.md`: cada recomendação usada, com documento, ano, seção e página.
   Escrita com palavras próprias, sem copiar tabelas ou fluxogramas das diretrizes.
3. **Arquivo do caso** em `conteudo/casos/<cenário>/<id>.yaml`, com `status: rascunho`.
4. **Validação automática** (`npm run validar`) e, quando o motor existir, o **jogador robô**.
5. **Revisão médica**: o revisor confere e o caso recebe `status: aprovado` com o bloco `revisao` (revisor e data).
6. Só casos `aprovado` vão para os usuários.

## 2. Estrutura do arquivo
Veja o exemplo completo em `conteudo/casos/exemplo/exemplo-formato.yaml`. Os blocos são:

| Bloco | O que contém |
|---|---|
| `id`, `versao`, `titulo`, `cenario`, `niveis`, `status` | Identificação. O `id` usa minúsculas e hífens, e o arquivo fica na pasta do cenário |
| `tema`, `dificuldade` | Opcionais, aparecem no cartão da tela inicial. `tema` é um rótulo curto da área (até 30 caracteres, ex.: "Cardiologia"); `dificuldade` é `basico`, `intermediario` ou `avancado`. O tempo estimado do cartão sai do tamanho do `caminho_ideal` |
| `contexto` | O que o usuário sabe do serviço antes de começar: recursos disponíveis, distância até a referência, regulação. Precisa conter tudo o que a conduta esperada depende (ex.: "sem hemodinâmica, referência a 3 h" justifica a fibrinólise) |
| `objetivos` | O que o usuário deve aprender |
| `referencias` | Documentos usados (id, documento, ano, seção, url). Todo item da rubrica aponta para um deles |
| `paciente` | Nome, idade, sexo, ocupação, `peso_kg` (obrigatório se alguma dose do caso depende de peso), personalidade e avatar |
| `impressao_inicial` | Impressão esperada (`estavel`, `potencialmente-grave` ou `grave`), fala de abertura, **achados visíveis** que o usuário deveria notar e **distratores** |
| `anamnese.respostas` | Fala do paciente para cada intenção da ontologia que importa no caso. O resto usa a resposta padrão da ontologia |
| `exame_fisico` | Só os achados **alterados**; o resto usa o normal do catálogo |
| `exames` | Só os resultados **alterados** (e o tempo, se diferente do catálogo). Um exame pode ter `tracado: ptbxl-08773`: a imagem real do ECG (pasta `conteudo/tracados`, ver o LEIA-ME de lá) aparece junto do laudo. O laudo tem de ser escrito **a partir do traçado**. Se um evento muda o laudo (ex.: ECG pós-reperfusão), o novo resultado aparece só em texto |
| `contextos_dose` | Opcional: escolhe faixas de dose do catálogo que dependem da situação (ex.: `[fibrinolise]` aceita clopidogrel 300 mg; `[icp-primaria]`, 600 mg). Faixas com `contexto` só valem nos casos que o declaram |
| `escores` | Opcional: para cada escore do catálogo `escores.yaml` que o caso cobra, os pontos **aceitos** em cada item (`heart: { itens: { idade: [1], ecg: [1, 2] } }`). Todos os itens precisam de valor; mais de um valor aceito vale para o que é discutível. Ver 4.8 |
| `estado_inicial` | Sinais vitais, ritmo, dor e Glasgow no início |
| `eventos` | O que acontece com o tempo: num minuto fixo (`minuto: 40`, "a menos que" X tenha sido feito) ou X minutos depois de uma ação (`apos: "prescrever:morfina", minuto: 5`), como a resposta a um tratamento. Um evento pode trocar respostas (`anamnese`), achados (`exame_fisico`) e laudos (`exames`) a partir dali: o paciente que piora fala e examina diferente |
| `diagnostico` | Diagnóstico principal e diferenciais aceitos (ids do catálogo) |
| `rubrica` | Itens avaliados: tipo, categoria, peso, condição, feedback do preceptor e referência. Itens com prazo ganham `marco` (nome na linha do tempo, ex.: "Porta-ECG"); qualquer item pode ter `dica` (nível acadêmico) |
| `caminho_ideal` | **Obrigatório.** A sequência que tira 100, com dose nos remédios e `nota` curta nos passos importantes. O jogador robô joga e o debriefing mostra |
| `pontos_chave` | **Obrigatório.** 2 a 4 frases "para levar para casa" |
| `equipe` | Nome de quem executa as ordens (ex.: `{ enfermagem: "Enf. Carla" }`) |
| `consultas` | Opcional, só em caso com retorno (UBS). Lista de 2 ou mais consultas: `id`, `rotulo`, `dias` (a primeira tem `dias: 0`; as outras, quantos dias depois da anterior), `fala_abertura` e `triagem` (linhas que a técnica anota antes de o médico entrar). Ver 4.3 |
| `orientacoes` | Opcional: fala do paciente quando recebe cada orientação do catálogo (`reduzir-sal: "Vou tentar..."`). Sem ela, o paciente responde com uma fala genérica |
| `falas` | Opcional: momentos em que o usuário escolhe **como falar** com o paciente. Ver 4.4 |

## 3. Ações
Toda condição da rubrica e dos eventos usa ações escritas como `tipo:alvo`:

| Tipo | Alvo | Exemplo |
|---|---|---|
| `perguntar` | intenção da ontologia | `perguntar:HDA.irradiacao` |
| `examinar` | manobra do catálogo de exame físico | `examinar:cardio.ausculta` |
| `pedir-exame` | exame do catálogo | `pedir-exame:ecg-12` |
| `prescrever` | medicamento do catálogo (na unidade: ordem à equipe) | `prescrever:dipirona` |
| `receitar` | medicamento do catálogo (receita para casa, vale na hora) | `receitar:prednisona` |
| `reavaliar` | sempre `paciente`: sinais de agora e os achados de `reavaliacao` | `reavaliar:paciente` |
| `procedimento` | procedimento do catálogo | `procedimento:monitorizacao` |
| `diagnostico` | diagnóstico do catálogo | `diagnostico:resfriado-comum` |
| `destino` | alta, observação, internação, transferência… | `destino:hemodinamica` |
| `impressao` | estavel, potencialmente-grave, grave | `impressao:grave` |
| `orientar` | orientação do catálogo `orientacoes.yaml` | `orientar:reduzir-sal` |
| `falar` | `momento.opcao` de uma fala do caso | `falar:pa.confirmar` |
| `agendar` | id da próxima consulta | `agendar:retorno` |
| `escore` | escore do catálogo `escores.yaml`, preenchido item a item | `escore:heart` |

Condições podem ser combinadas: `{ todas: [...] }`, `{ alguma: [...] }`, `{ nao: ... }`, e uma ação pode ter prazo: `{ acao: "pedir-exame:ecg-12", ate_minuto: 10 }`.

Uma ação também pode ter:
- `vezes: 3`: feita pelo menos 3 vezes (doses repetidas);
- `depois_de: "prescrever:salbutamol"`: só conta se feita depois daquela ação (reavaliar depois do tratamento);
- `espera_min: 60`, junto com `depois_de`: pelo menos 60 min depois da **última** vez que a outra ação aconteceu antes (alta 1 h depois da última dose). Com a mesma ação dos dois lados, vira "repetida": `{ acao: "pedir-exame:troponina", depois_de: "pedir-exame:troponina", espera_min: 45 }` é a troponina seriada;
- `correto: true`, só em ação `escore`: conta apenas se todos os itens foram preenchidos com valores aceitos em `escores`.

Em caso com várias consultas, a ação também pode ter:
- `ate_consulta: inicial`: prazo em consultas (feito depois, vale metade, como `ate_minuto`);
- `consulta: retorno`: só conta se feito naquela consulta (filtro rígido; feito em outra, não conta).

Eventos aceitam, além de `minuto`, `apos` e `a_menos_que`:
- `se`: uma condição que precisa ser verdadeira para o evento acontecer (ex.: só melhora a PA no retorno se o sal e a atividade física foram orientados);
- `consulta`: em qual consulta o evento acontece (padrão: a primeira). O `minuto` é contado do início daquela consulta;
- `dose: 2`, junto com `apos`: conta a partir da 2ª vez que a ação aconteceu (a resposta a cada dose de broncodilatador).

E o evento pode ter `ao_longo_de: 12`: os `sinais` vão do valor de agora ao novo valor aos poucos, em 12 min, em vez de pular (melhora com o tratamento, piora sem ele). Um evento novo sobre o mesmo sinal substitui a mudança em curso, partindo do valor daquele momento.

## 4. Tipos de item da rubrica e nota
- `obrigatorio`: precisa ser feito; soma o peso.
- `desejavel`: soma pontos se feito.
- `desnecessario`: perde o peso se feito (uso irracional de exames, por exemplo).
- `erro-critico`: ação perigosa; limita a nota a 40 e aparece em destaque no debriefing.

Como a nota é calculada (`src/motor/avaliar.ts`):
- Nota = (pontos obtidos − penalidades) ÷ soma dos pesos de obrigatórios e desejáveis × 100.
- Item com prazo (`ate_minuto`) feito depois do prazo vale **metade** e aparece como "fora do tempo".
- Cada prescrição com dose ou via fora das faixas do catálogo desconta 5 pontos. Remédio sem faixa no catálogo não é conferido.

## 4.1 Tempo simulado e ordens à equipe
- O **tempo do médico** faz o relógio andar: pergunta 0,5 min, exame físico 1 min, impressão inicial 0,5 min; dar uma ordem (exame, remédio, procedimento) custa 0,25 min.
- **Ordens** são executadas pela equipe em paralelo e só entram nos registros (que valem para rubrica e eventos) quando terminam: monitorização 1 min, oxigênio 1 min, acesso venoso 3 min, regulação 5 min, administrar remédio 1 min.
- Remédio **IV** só é feito com acesso venoso pronto: sem acesso pedido, a enfermagem avisa e a ordem fica aguardando.
- O exame tem o resultado do **momento da coleta** (se um evento mudou o laudo, só o exame pedido depois mostra a mudança).
- Ao escolher o destino, a equipe conclui as ordens em andamento antes de o paciente sair.
- Nível acadêmico: por turnos, com até 3 dicas (−2 pontos cada). Padrão e plantão: o relógio corre sozinho (1 s real = 6 e 10 s simulados).
- O caso termina no destino escolhido ou aos 90 min.

## 4.2 Receita (UBS e alta)
A receita para casa é a ação `receitar`. Na UBS, "Prescrever" vira **Receita** (não existe medicação na unidade). Na UPA e na sala vermelha, a folha "Prescrever" tem três abas: **Na unidade** (`prescrever`, ordem à equipe), **Receita de alta** (`receitar`) e **Orientações** (`orientar`). A receita entra no registro na hora, não pode repetir o mesmo remédio na mesma consulta e precisa de dose, `frequencia` (`1x-dia`, `2x-dia`, `3x-dia`, `4x-dia`, `6x-dia`, `se-necessario`, `dose-unica`) e duração (dias ou `continuo`). No catálogo, o medicamento pode ter, por via: `frequencias` aceitas, `diaria_min`/`diaria_max` (dose × tomadas por dia) e `uso_continuo: true` (remédio de uso crônico receitado "por alguns dias" é alerta) e `dias_min`/`dias_max` (curso por tempo definido, ex.: corticoide oral por 5 a 7 dias). Remédios inalatórios usam as unidades `jatos` (spray) ou `inalacoes` (pó ou cápsula). No `caminho_ideal`, o passo de receita leva `dose`, `frequencia` e `duracao`.

## 4.3 Consultas e retorno
- Um relógio só para o caso inteiro; cada consulta começa em 1440 min × dias acumulados. O cabeçalho mostra o tempo da consulta atual, e o prontuário mostra "Retorno · 05:00".
- `agendar:<id>` encerra a consulta e leva à próxima: as ordens em andamento terminam, aparece o separador "Retorno — 28 dias depois", os eventos do minuto 0 do retorno acontecem e os exames pedidos antes chegam com o resultado do momento do retorno.
- Exame de laboratório na UBS leva 7 dias: pedido no retorno, o resultado não volta no mesmo dia e o item fica como atrasado.
- O limite de 90 min vale para cada consulta.
- Dicas: numa consulta que não é a última, só apontam itens daquela consulta. Feito o essencial, a dica sugere agendar o retorno.

## 4.4 Escolhas de fala
Um momento de fala (`falas[]`) tem `id`, `quando` (o mesmo gatilho dos eventos: `apos`, `minuto`, `se`, `consulta`), `texto` (o que o paciente diz), `peso` (1 a 20), `ref` e 2 a 4 `opcoes` (`id`, `texto`, `resposta` do paciente, `nota` de 0 a 1, `feedback`). Pelo menos uma opção tem nota 1. A interface embaralha as opções. Os pontos (peso × nota) entram na categoria **Comunicação** e no total possível. A escolha vira a ação `falar:momento.opcao`, que pode disparar eventos (ex.: minimizar a PA faz o paciente não fazer a MRPA).

## 4.5 Observação e reavaliação (UPA)
- `duracao_max_min` (padrão 90) aumenta o tempo máximo do caso, para quem precisa observar o paciente (a asma usa 180).
- `reavaliacao`: manobras mostradas na ação **Reavaliar** (botão no topo do exame físico, fora da UBS), junto com FR, SpO2 (em ar ambiente ou com O2), FC e PA de agora. Fora dela, o monitor só mostra a triagem até a monitorização.
- O botão **Aguardar** passa 5, 10, 20 ou 30 min.

## 4.6 Variações de um caso
Uma variação é um arquivo próprio (ex.: `iam-csst-hemodinamica.yaml`, variação do `iam-csst-anterior`) que repete paciente, anamnese, exame físico e exames, e muda o `contexto` e o que depende dele (rubrica, eventos, `contextos_dose`, caminho ideal). O teste da variação confere que a apresentação é a mesma do caso de origem, então mudar uma resposta num arquivo e esquecer do outro quebra o teste. A ficha de evidências é a mesma, com uma seção para a variação.

## 4.7 Jogador robô
O `caminho_ideal` de todo caso é jogado automaticamente nos três níveis (`testes/casos.test.ts`): precisa tirar 100, sem alertas. Cada caso também tem `testes/robo-<caso>.test.ts` com caminhos errados (erro crítico, atraso, dose errada) e as mecânicas próprias dele. Se alguém mudar o caso, o motor ou um catálogo e quebrar a lógica clínica, o teste falha.

## 4.8 Escores e escalas
O usuário abre o escore na folha **Exames** ("Escores e escalas"), marca cada item e registra no prontuário; o sistema mostra o total e a faixa de risco. O catálogo (`conteudo/catalogos/escores.yaml`) traz itens, opções com pontos, faixas e a fonte das definições; o validador confere que todo total possível cai em exatamente uma faixa. No caso, `escores` diz os pontos aceitos, a rubrica cobra `{ acao: "escore:heart", correto: true }`, e o caminho ideal registra `{ acao: "escore:heart", escore: { historia: 2, ... } }`. O debriefing compara item por item com o esperado. Escreva a anamnese de modo que cada item **possa ser descoberto** perguntando (idade, fatores de risco, tabagismo atual ou antigo) e escolha valores que não fiquem na fronteira entre versões do escore (ex.: troponina > 3 vezes o limite vale 2 nas duas versões do HEART).

**Classificações** (`tipo: classificacao`, como o estadiamento da dengue) usam o mesmo mecanismo, com um item só cujas opções valem 1, 2, 3…: a tela mostra o grupo ("Grupo B"), nunca os pontos. Se o caso pede a classificação em mais de uma consulta, a rubrica cobra cada uma com `consulta:`; o debriefing mostra a última registrada.

**Perguntas com dois sentidos.** Algumas perguntas comuns casam com duas intenções (ex.: "teve algum sangramento?" serve a `ISDA.sangramento_atual` e a `AP.sangramento`). Nesse empate, o paciente entende no sentido que o caso responde com fala própria; se o caso responde os dois, aparece "Você quis dizer…?". Ao escrever o caso, responda só a intenção que importa para ele, ou as duas com falas coerentes.

**Personagem.** Pacientes sentados usam `CenaUPA` com uma `PessoaUPA` (`src/componentes/pessoas.ts`) e `local: 'upa' | 'ubs' | 'sala-vermelha'` (a UBS troca o oxímetro por janela e cartaz; a sala vermelha deita o paciente numa maca com grades e sem a postura de apoio da dispneia). Glasgow abaixo de 15 deixa os olhos pesados; no choque, a palidez apaga o rubor da febre. `dor: 'peito' | 'barriga' | 'corpo'` decide o gesto quando a dor é ≥ 4; febre ≥ 38 °C deixa o rosto corado.

## 4.9 Infusões contínuas e doses
Remédios com `infusao: true` no catálogo (noradrenalina, dobutamina…) correm sem parar: prescrever de novo **ajusta a dose** (a equipe responde "Ajustando…" e o prontuário mostra "Infusões correndo"). Para o caso responder à dose, use `faixa_dose` no gatilho de um evento: `{ apos: "prescrever:noradrenalina", minuto: 10, faixa_dose: { min: 0.1, unidade: mcg/kg/min } }` conta só as prescrições naquela faixa. A rubrica aceita o mesmo filtro (`faixa_dose`) e também `dose_total: { min: 30, unidade: mL/kg }`, que soma as etapas de uma prescrição dentro do prazo (volume em bolus). As doses se convertem pelo peso entre unidades com e sem kg (mL ↔ mL/kg, mg ↔ mg/kg, mcg/min ↔ mcg/kg/min), então o caso precisa de `paciente.peso_kg`. Para que um evento não desfaça outro (ex.: a resposta ao volume baixar uma PA que a noradrenalina já corrigiu), use `a_menos_que` com a faixa de dose. Sem faixa no catálogo, `unidade_padrao` diz a unidade sugerida no formulário (mL para soros, g para antibióticos).

## 5. Regras de redação
- A fala do paciente é **leiga e natural**, com o jeito de falar do personagem ("16 por 10", "dorzinha na nuca").
- Achados de exame físico e laudos usam **linguagem técnica** e descrevem o achado sem dar o diagnóstico (o laudo do ECG descreve o supra; quem conclui "IAM" é o usuário).
- O feedback do preceptor explica **por que**, em 1 a 3 frases, e não apenas "faltou X".
- Doses só entram no catálogo de medicamentos com a referência e depois da revisão.
- Nada de nomes reais de pacientes, profissionais ou instituições.
