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
| `objetivos` | O que o usuário deve aprender |
| `referencias` | Documentos usados (id, documento, ano, seção, url). Todo item da rubrica aponta para um deles |
| `paciente` | Nome, idade, sexo, ocupação, personalidade e avatar |
| `impressao_inicial` | Impressão esperada (`estavel`, `potencialmente-grave` ou `grave`), fala de abertura, **achados visíveis** que o usuário deveria notar e **distratores** |
| `anamnese.respostas` | Fala do paciente para cada intenção da ontologia que importa no caso. O resto usa a resposta padrão da ontologia |
| `exame_fisico` | Só os achados **alterados**; o resto usa o normal do catálogo |
| `exames` | Só os resultados **alterados** (e o tempo, se diferente do catálogo) |
| `estado_inicial` | Sinais vitais, ritmo, dor e Glasgow no início |
| `eventos` | O que acontece com o tempo (ex.: aos 25 min, a menos que X tenha sido feito) |
| `diagnostico` | Diagnóstico principal e diferenciais aceitos (ids do catálogo) |
| `rubrica` | Itens avaliados: tipo, categoria, peso, condição, feedback do preceptor e referência |

## 3. Ações
Toda condição da rubrica e dos eventos usa ações escritas como `tipo:alvo`:

| Tipo | Alvo | Exemplo |
|---|---|---|
| `perguntar` | intenção da ontologia | `perguntar:HDA.irradiacao` |
| `examinar` | manobra do catálogo de exame físico | `examinar:cardio.ausculta` |
| `pedir-exame` | exame do catálogo | `pedir-exame:ecg-12` |
| `prescrever` | medicamento do catálogo | `prescrever:dipirona` |
| `procedimento` | procedimento do catálogo | `procedimento:monitorizacao` |
| `diagnostico` | diagnóstico do catálogo | `diagnostico:resfriado-comum` |
| `destino` | alta, observação, internação, transferência… | `destino:hemodinamica` |
| `impressao` | estavel, potencialmente-grave, grave | `impressao:grave` |

Condições podem ser combinadas: `{ todas: [...] }`, `{ alguma: [...] }`, `{ nao: ... }`, e uma ação pode ter prazo: `{ acao: "pedir-exame:ecg-12", ate_minuto: 10 }`.

## 4. Tipos de item da rubrica
- `obrigatorio`: precisa ser feito; soma o peso.
- `desejavel`: soma pontos se feito.
- `desnecessario`: perde um pouco se feito (uso irracional de exames, por exemplo).
- `erro-critico`: ação perigosa; reprova o caso e aparece em destaque no debriefing.

## 5. Regras de redação
- A fala do paciente é **leiga e natural**, com o jeito de falar do personagem ("16 por 10", "dorzinha na nuca").
- Achados de exame físico e laudos usam **linguagem técnica**.
- O feedback do preceptor explica **por que**, em 1 a 3 frases, e não apenas "faltou X".
- Doses só entram no catálogo de medicamentos com a referência e depois da revisão.
- Nada de nomes reais de pacientes, profissionais ou instituições.
