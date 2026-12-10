# Ficha de evidências — IAM com supradesnível do ST (atendimento inicial, serviço sem hemodinâmica)

**Status:** rascunho · aguardando revisão médica
**Usada por:** `conteudo/casos/sala-vermelha/iam-csst-anterior.yaml` e a variação `iam-csst-hemodinamica.yaml` (seção E12–E15)
**Última pesquisa:** 10/12/2026

## Fontes lidas

| id | Documento | Ano | Como foi lido |
|---|---|---|---|
| `ms-sca` | Ministério da Saúde. Linha de Cuidado do IAM e Protocolo Clínico de Síndromes Coronarianas Agudas (Portaria GM/MS nº 2.994, de 13/12/2011). PDF oficial do gov.br (página de PCDT, arquivo de 2022) | 2011 | Texto completo (citado por seção do Protocolo Clínico) |
| `sbc-iamcsst` | V Diretriz da Sociedade Brasileira de Cardiologia sobre Tratamento do IAM com Supradesnível do Segmento ST. Arq Bras Cardiol 2015;105(2 Supl 1) | 2015 | Texto completo (SciELO) |
| `acc-aha-2025` | 2025 ACC/AHA/ACEP/NAEMSP/SCAI Guideline for the Management of Patients With Acute Coronary Syndromes. Circulation 2025;151:e771–e862 | 2025 | **Não lido**: o site bloqueou o acesso automatizado (HTTP 403). Pendente |

> As duas fontes brasileiras são antigas (2011 e 2015). Os pontos usados no caso foram escolhidos por serem **consistentes entre elas** e estáveis na prática. A conferência com a diretriz americana de 2025 fica pendente antes da aprovação.

## Recomendações usadas no caso

As recomendações abaixo foram reescritas com palavras próprias. As citações literais são curtas e servem só para os números.

### E1. ECG em até 10 minutos
- **ms-sca**, Protocolo Clínico, "Destaques ECG": o ECG deve ser feito em todo paciente com suspeita de SCA "em até 10 minutos da admissão hospitalar". Se o primeiro ECG não for diagnóstico, repetir em 5 a 10 min.
- **sbc-iamcsst**, metas da rede: "Contato médico (dor)-ECG = 10 minutos" (classe I, nível B).
- O resultado de marcadores de necrose **não deve atrasar** a reperfusão no IAMCSST (**ms-sca**, seção 5, marcadores de necrose).

### E2. Critério eletrocardiográfico
- **ms-sca**, seção 4.1: supradesnivelamento do ST > 1 mm em pelo menos duas derivações periféricas contíguas, ou > 2 mm em pelo menos duas precordiais contíguas, ou BRE novo/presumivelmente novo.
- Parede anterior: duas ou mais derivações entre V1 e V6; ântero-septal: V1 a V3.

### E3. Medidas gerais
- **ms-sca**, seção 2.1: acesso venoso calibroso, monitorização eletrocardiográfica contínua.
- **Oxigênio**: só com congestão pulmonar, dispneia, cianose ou saturação baixa. Os limiares divergem: **ms-sca** usa SatO2 < 90%; **sbc-iamcsst** usa < 94% (classe I, nível C).
  → **No caso, a SpO2 é 96%**: pelos dois documentos, oxigênio de rotina **não** está indicado. O item fica como "desnecessário".
- **Morfina**: só se a dor não aliviar com nitrato, 2 a 4 mg IV a cada 5 a 15 min (**ms-sca**, 2.1).

### E4. Nitrato
- **ms-sca**, seção 2.2: dinitrato de isossorbida 5 mg sublingual, podendo repetir até 3 vezes a cada 5 min se a dor persistir.
- **Contraindicações** (ms-sca): FC < 50 bpm, PAS < 90 mmHg, IAM de VD, uso de inibidor da fosfodiesterase (sildenafil nas últimas 24 h, tadalafil nas últimas 48 h).
  → No caso, o usuário deveria **perguntar sobre esses remédios** antes de usar nitrato.

### E5. AAS
- **ms-sca**, seção 2.3: 160 a 325 mg, mastigado, no primeiro atendimento, antes mesmo do ECG. No Brasil, a dose comum é 200 mg.
- **sbc-iamcsst**: 162 a 300 mg de ataque, independentemente da terapia de reperfusão.
  → **Faixa aceita no caso: 160 a 325 mg.** A interseção das duas faixas (162 a 300 mg) também cabe dentro dela.

### E6. Clopidogrel
- **ms-sca**, seção 2.4: com trombolítico, ataque de **300 mg**; em pacientes com **75 anos ou mais**, sem dose de ataque (75 mg). Com ICP primária, 600 mg.
- **sbc-iamcsst**: 300 mg de ataque em adição ao AAS nos pacientes trombolisados há menos de 24 h.
  → No caso (58 anos, fibrinólise): **300 mg**.

### E7. Anticoagulação junto com a fibrinólise
- **ms-sca**, seção 2.6.1: enoxaparina como adjuvante. Com **< 75 anos**: 30 mg IV em bolo, depois 1 mg/kg SC a cada 12 h. Com **≥ 75 anos**: sem bolo, 0,75 mg/kg SC a cada 12 h (I/A). Alternativa: HNF ajustada pelo TTPa.
- **sbc-iamcsst**: mesmo esquema de idade (≥ 75 anos: sem bolo, 0,75 mg/kg a cada 12 h).

### E8. Escolha da reperfusão num serviço sem hemodinâmica
- **ms-sca**, seção 3.1: IAMCSST com **menos de 12 h** de sintomas deve receber trombolítico **imediatamente (em até 30 min)** quando a ICP primária não puder ser feita em até 90 min da admissão.
- **ms-sca**, seção 3.5: quem chega **até 3 h** do início da dor deve receber o trombolítico no local, sem contraindicações, se não houver ICP primária no local.
- **sbc-iamcsst**: fibrinólise quando o tempo esperado entre o primeiro contato médico e o balão for **> 120 min** (classe I). Metas: "Contato médico (dor)-fibrinólise = 30 minutos".
  → No caso: sintomas há ~40 min, hospital com hemodinâmica a mais de 2 h. As duas fontes indicam **fibrinólise no local, com porta-agulha ≤ 30 min**.

### E9. Escolha do fibrinolítico e dose
- **ms-sca**, seção 3.1.1: "O TNK é o trombolítico de escolha nas UPAs e no SAMU".
- Dose de **tenecteplase** em bolo único por peso (**ms-sca**, tabela de doses): 30 mg se < 60 kg; 35 mg de 60 a < 70 kg; 40 mg de 70 a < 80 kg; **45 mg de 80 a < 90 kg**; 50 mg se ≥ 90 kg (máximo de 50 mg).
  → No caso (82 kg): **45 mg**. O usuário precisa saber o **peso**.
- **Divergência a decidir:** o **ms-sca** (2011) diz que a estreptoquinase "deve ser preferida em maiores que 75 anos". Isso não afeta este caso (58 anos), mas vai importar na variação com paciente idoso. Antes de criar essa variação, conferir na diretriz de 2025.

### E10. Contraindicações à fibrinólise (checar antes de trombolisar)
- **ms-sca**, seção 3.1.2. As **absolutas** são:
  - qualquer sangramento intracraniano prévio;
  - AVC isquêmico nos últimos 3 meses;
  - lesão ou neoplasia do SNC;
  - trauma significativo de cabeça ou face nos últimos 3 meses;
  - sangramento ativo ou diátese hemorrágica (exceto menstruação);
  - lesão vascular cerebral conhecida (malformação arteriovenosa);
  - suspeita de dissecção de aorta.
- As **relativas** incluem:
  - AVC isquêmico há mais de 3 meses;
  - gravidez;
  - uso de antagonista da vitamina K;
  - sangramento interno recente (2 a 4 semanas);
  - RCP traumática ou prolongada (> 10 min) ou cirurgia há menos de 3 semanas;
  - PAS > 180 ou PAD > 110 mmHg;
  - punções não compressíveis;
  - úlcera péptica ativa;
  - exposição prévia à estreptoquinase.
  → No caso: o usuário deve **perguntar** sobre AVC, sangramentos, cirurgia ou trauma recentes e anticoagulantes, e **checar pulsos e dor nas costas** (dissecção). O paciente não tem nenhuma contraindicação. A variação "AVC há 2 meses" torna a fibrinólise **erro crítico**.

### E11. Depois da fibrinólise
- **ms-sca**, seção 3.3: fazer novo ECG 60 a 90 min após o trombolítico. Sem critérios de reperfusão (dor persistente, redução do supra < 50%), indicar ICP de resgate, idealmente em < 180 min.
- **sbc-iamcsst**: transferência para centro com ICP é recomendada **a todos** os pacientes após fibrinólise (I/A). A cinecoronariografia deve ser feita entre 6 e 24 h nos estáveis (IIa/B), mas não antes de 2 a 3 h, salvo resgate.
  → No caso: **destino = transferência** (via regulação) para centro com hemodinâmica.

## Variação com hemodinâmica (caso `iam-csst-hemodinamica`)

Mesmo paciente e mesmo ECG; o hospital tem hemodinâmica 24 h. A equipe leva cerca de 45 min do acionamento ao balão (premissa do caso, dita no contexto).

### E12. Escolha da reperfusão com hemodinâmica no local
- **ms-sca**, seção 3.2: a ICP primária "constitui-se na melhor opção" para a reperfusão "se iniciada até 90 min após admissão do paciente (tempo porta-balão)"; quadro: "Pacientes com IAMCSST devem ser tratados imediatamente com ICP primária (dentro de 90 min desde a sua admissão)".
- **sbc-iamcsst**, metas: "Contato médico (dor)-ICP primária = 90 minutos (hospital com hemodinâmica)"; seção da ICP primária: opção preferencial "se iniciada até 90 minutos após a confirmação do diagnóstico".
  → No caso: **destino = hemodinâmica até o minuto 45** (45 + ~45 min até o balão = porta-balão ≤ 90 min).

### E13. Sem fibrinólise antes da ICP primária
- **sbc-iamcsst**, seção 5.2.3 (ICP facilitada): o ASSENT-4 PCI (TNK antes da ICP, com ICP primária disponível a tempo) foi interrompido por mais oclusão aguda, reinfarto e mortalidade; metanálise com efeitos deletérios. "A ICP facilitada com fibrinolíticos deve ser evitada."
- **ms-sca**, seção 3.4: os estudos não mostraram benefício da ICP facilitada.
  → No caso: **fibrinolítico = erro crítico**.

### E14. Inibidor P2Y12 na ICP primária
- **ms-sca**, seção 2.4 (clopidogrel): "Tratamento com ICP primária: 600mg (considerar 300mg em pacientes com risco de sangramento aumentado)"; 75 anos ou mais, sem dose de ataque.
- **sbc-iamcsst**, tabela de antiplaquetários: clopidogrel 600 mg na ICP primária (I/C); ticagrelor 180 mg de ataque e 90 mg 12/12 h (I/B); prasugrel 60 mg só com anatomia conhecida (I/B).
  → No caso: **clopidogrel 600 mg ou ticagrelor 180 mg**. Prasugrel fica de fora (exige anatomia coronária conhecida). As faixas do catálogo usam `contexto: icp-primaria`, para o V1 (fibrinólise) continuar exigindo 300 mg.

### E15. Anticoagulação
- **sbc-iamcsst**, tabela de anticoagulantes: "HNF ajustada pelo TCA durante a ICP primária" (I/C); enoxaparina 0,5 mg/kg IV como alternativa (IIa/B); fondaparinux contraindicado na ICP primária.
  → No caso: a anticoagulação é feita **na sala de hemodinâmica**, ajustada pelo TCA. Não pontua na sala vermelha e não é penalizada.

## Pontos em aberto para a revisão médica
1. Conferir E3 a E11 com a diretriz ACC/AHA 2025, quando o acesso ao texto for possível (ou alguém enviar o PDF).
2. Limiar de oxigênio (90% ou 94%): não afeta este caso, mas precisa de uma decisão para os próximos.
3. Escolha do fibrinolítico em ≥ 75 anos (estreptoquinase ou TNK com dose ajustada): decidir antes da variação com paciente idoso.
4. Confirmar se a SBC publicou diretriz de IAMCSST mais nova que a de 2015.
5. Variação com hemodinâmica: a premissa de 45 min do acionamento ao balão e o limite de acionamento no minuto 45 são razoáveis para o hospital-modelo?
6. Variação: ticagrelor está disponível na sala vermelha do hospital-modelo (SUS)? Se não, deixar só o clopidogrel.
7. ECG do caso: o traçado real (PTB-XL 08773) é de outro paciente, anonimizado (registro de mulher idosa, usado num personagem de 58 anos). Conferir se o laudo escrito bate com a imagem.
