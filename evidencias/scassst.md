# Ficha de evidências — SCA sem supradesnível do ST (IAM sem supra) na UPA

**Status:** rascunho · aguardando revisão médica
**Usada por:** `conteudo/casos/upa/scassst-troponina.yaml`
**Última pesquisa:** 10/12/2026

## Fontes lidas

| id | Documento | Ano | Como foi lido |
|---|---|---|---|
| `sbc-scassst` | Nicolau JC, Feitosa Filho GS, Petriz JL et al. Diretrizes da Sociedade Brasileira de Cardiologia sobre Angina Instável e Infarto Agudo do Miocárdio sem Supradesnível do Segmento ST – 2021. Arq Bras Cardiol 2021;117(1):181–264 | 2021 | Texto completo (SciELO) |
| `ms-sca` | Ministério da Saúde. Linha de Cuidado do IAM e Protocolo Clínico de Síndromes Coronarianas Agudas (Portaria GM/MS nº 2.994/2011) | 2011 | Texto completo (já usado no caso do IAM com supra) |
| `heart-six-2008` | Six AJ, Backus BE, Kelder JC. Chest pain in the emergency room: value of the HEART score. Neth Heart J 2008;16(6):191–6 | 2008 | Texto completo (PMC), tabela 1 e métodos |

> A diretriz brasileira de 2021 é a fonte principal. O protocolo do MS de 2011 entra para o ECG em 10 minutos
> e para a definição de SCA sem supra; o artigo original do HEART, para as definições de cada item.

## Recomendações usadas no caso

As recomendações abaixo foram reescritas com palavras próprias. As citações literais são curtas e servem só para os números.

### S1. ECG em até 10 minutos
- **sbc-scassst**, Parte 1, seção 2 (Definições): o ECG deve ser feito e interpretado nos primeiros 10 min do contato médico na suspeita de SCA; ele separa SCA com supra (reperfusão imediata) de SCA sem supra.
- **ms-sca**, "Destaques ECG": o mesmo prazo de 10 minutos; se o primeiro ECG não for diagnóstico, repetir em 5 a 10 min.

### S2. O que caracteriza o ECG de SCA sem supra
- **ms-sca**, seção 4.2: alterações de maior gravidade são infradesnivelamento do ST ≥ 0,5 mm em 2 ou mais derivações contíguas e inversão de T ≥ 2 mm.
- **sbc-scassst**, seção 2: SCA sem supra é a dor torácica sem supradesnível persistente do ST; o grupo se divide em angina instável (troponina normal) e IAM sem supra (troponina elevada).
  → **No caso:** traçado real PTB-XL 02101 com infra de ST de 1 a 2 mm em DI, DII, aVF e V4–V6 e supra de ≈1,5 mm em aVR. Não há supra em derivações contíguas: **não é IAM com supra**.

### S3. Troponina na admissão e repetida
- **sbc-scassst**, Marcadores bioquímicos (I/B): com troponina ultrassensível disponível, dosar **na admissão** e idealmente **repetir em 1 h ou até 2 h**.
- **ms-sca**, seção 5: em IAM com supra o marcador não pode atrasar a reperfusão; na SCA sem supra é ele que separa angina instável de IAM.
  → **No caso:** 1ª troponina T ultrassensível de 48 ng/L (percentil 99: 14 ng/L; ≈3,4 vezes). A 2ª, pedida ≥ 45 min depois, vem em 112 ng/L (curva ascendente). Na rubrica, a 1ª é obrigatória e a seriada é desejável.

### S4. HEART para estratificar
- **sbc-scassst**, seção 5.3/5.4 (I/B): o escore HEART deve ser usado para estratificar o risco e ajudar na decisão de alta; HEART ≤ 3 com troponina negativa, ECG sem isquemia e sem DAC conhecida permite alta para reavaliação ambulatorial. HEART 7 a 10: eventos em mais de 50% em 6 semanas.
- **heart-six-2008**, tabela 1: definições usadas no catálogo `escores.yaml`.
  → **No caso:** História altamente suspeita (2) + ECG com desvio significativo do ST (2) + 64 anos (1) + HAS, DM2 e dislipidemia, ou seja, 3 fatores (2) + troponina > 2 vezes o limite (2) = **9, alto risco**. Ex-tabagismo de 10 anos não conta (o artigo conta tabagismo atual ou parado há menos de 1 mês).

### S5. Medidas iniciais
- **Oxigênio** (sbc-scassst, 6.2.1): só com SaO2 < 90% ou desconforto respiratório; em SaO2 ≥ 90% não reduziu mortalidade. → **SpO2 97%: oxigênio fica como "desnecessário".**
- **Nitrato** (sbc-scassst, Nitratos): nitrato sublingual para aliviar a angina; venoso se a angina persistir, houver hipertensão ou congestão. Contraindicações como no IAM com supra (ms-sca 2.2: PAS < 90, FC < 50, inibidor de PDE5 recente).
- **Glicemia** (sbc-scassst, Controle glicêmico, I/C): medir a glicemia na admissão de todos com suspeita de IAM. → A paciente é diabética: **glicemia capilar desejável**.
- **AINE** não deve ser usado para a dor (exceto o AAS).

### S6. AAS
- **sbc-scassst**, Terapia antiplaquetária: AAS o mais cedo possível, ataque de **150 a 300 mg** (sem uso prévio) e manutenção de 75 a 100 mg; em outro trecho, 162 a 300 mg. A faixa do catálogo (150–300 mg) cobre as duas.

### S7. Anticoagulação
- **sbc-scassst**, Anticoagulantes (I/A): HBPM em todos; **enoxaparina 1 mg/kg SC de 12/12 h** (0,75 mg/kg se ≥ 75 anos; 1 mg/kg 1×/dia se clearance 15–30; máximo 150 mg por dose), até a revascularização, por 8 dias ou até a alta.
- Alternativa: **fondaparinux 2,5 mg SC 1×/dia** (I/B), sobretudo com alto risco de sangramento; se for ao cateterismo, recebe HNF na sala.
- HNF preferida só no muito alto risco com cateterismo imediato (< 2 h) (IIa/C).
  → **No caso:** 72 kg → **enoxaparina 72 mg SC**. O catálogo ganhou faixas com `contexto: sca-sem-supra`; o fondaparinux ainda não está no catálogo (ponto em aberto 3).

### S8. Inibidor P2Y12: sem pré-tratamento de rotina
- **sbc-scassst** (I/B): não há indicação rotineira de pré-tratamento com inibidor P2Y12 em quem vai para estratégia invasiva precoce (< 24 h); no muito alto risco com cateterismo imediato, dar na sala de hemodinâmica, com a anatomia conhecida.
- Exceção (IIa/C): clopidogrel de ataque, qualquer que seja a estratégia, em muito alto risco de sangramento ou necessidade de anticoagulação oral.
  → **No caso:** o clopidogrel fica **neutro** (nem ponto, nem penalidade); a conduta final do P2Y12 é do serviço que fará o cateterismo. O feedback explica.

### S9. Estratégia invasiva e transferência
- **sbc-scassst**, Estudo hemodinâmico (I/A): muito alto risco → cateterismo **imediato** (< 2 h); alto risco (troponina elevada, alteração dinâmica do ST) → **precoce, em até 24 h**; intermediário → até 72 h.
- Seção 6.1: no muito alto risco, sem hemodinâmica no local, o paciente deve ser **transferido**.
  → **No caso:** a UPA não tem hemodinâmica nem leito de internação. Paciente de alto risco (troponina positiva, infra de ST, HEART 9): **contato com a regulação e transferência** para hospital com hemodinâmica. Dar alta é erro crítico.

### S10. Fibrinólise não é tratamento da SCA sem supra
- **ms-sca**, seção 3.1: o trombolítico é indicado no **IAM com supra** de até 12 h quando a ICP primária não sai em 90 minutos. Na SCA sem supra, o trombo não ocluiu totalmente a artéria (ms-sca, fisiopatologia), e não há indicação de fibrinólise.
  → **No caso:** tenecteplase, alteplase ou estreptoquinase é **erro crítico**.

## Pontos em aberto para a revisão médica

1. **HEART com troponina ultrassensível.** O artigo original usa "1 a 2 vezes" e "mais de 2 vezes" o limite; algumas versões usam "1 a 3" e "mais de 3". O caso usa 48 ng/L (≈3,4 vezes), que vale 2 pontos nas duas versões, para não depender dessa escolha. Confirmar qual versão o app deve ensinar.
2. **Fibrinólise contraindicada na SCA sem supra**: nenhuma das duas fontes brasileiras traz a frase explícita (o MS só indica fibrinólise para o IAM com supra). Confirmar se basta ou se devemos citar outra fonte (por exemplo a diretriz ACC/AHA 2025).
3. **Fondaparinux** como alternativa à enoxaparina (I/B): acrescentar ao catálogo e aceitar na rubrica?
4. **Troponina seriada antes da transferência**: com a 1ª já muito elevada e infra de ST, a repetição em 1 h ainda muda conduta? Deixamos como desejável (peso baixo), sem atrasar a transferência.
5. **Clopidogrel na UPA antes de transferir**: neutro no caso (S8). Na vida real, a regulação às vezes pede o ataque antes do transporte longo. Confirmar.
