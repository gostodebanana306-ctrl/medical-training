# Traçados de ECG

Traçados **reais** usados nos laudos dos casos (campo `tracado:` em `exames` do caso).

| Arquivo | Registro PTB-XL | Achado | Usado em |
|---|---|---|---|
| `ptbxl-08773.json` | 08773 (500 Hz) | Ritmo sinusal ~92 bpm, supra de ST V1–V4 (≈2/4/3/1 mm), laudo original: "ST elevation antero-septally consistent with transmural ischaemia" | `sala-vermelha/iam-csst-anterior` (e a variação) |
| `ptbxl-00304.json` | 00304 (500 Hz) | Ritmo sinusal ~79 bpm, ECG normal (Sokolow 16 mm, Cornell 8 mm) | `ubs/has-diagnostico` |
| `ptbxl-02101.json` | 02101 (500 Hz) | Ritmo sinusal ~77 bpm, infra de ST em DI, DII, aVF e V4–V6 (≈1–2 mm) com supra de ≈1,5 mm em aVR; laudo original: "st segments are depressed in i, ii, avl, avf, v4,5,6. this may be due to lv strain or ischaemia" (validado por humano) | `upa/scassst-troponina` |

## Fonte e licença

Wagner P, Strodthoff N, Bousseljot R, Samek W, Schaeffter T. *PTB-XL, a large publicly available
electrocardiography dataset* (versão 1.0.3). PhysioNet, 2022. https://doi.org/10.13026/kfzx-aw45 —
licença **Creative Commons Attribution 4.0** (CC BY 4.0). Goldberger AL et al. *PhysioBank, PhysioToolkit,
and PhysioNet.* Circulation 2000;101(23):e215–e220.

Alterações feitas (exigência da CC BY 4.0: indicar mudanças): remoção da linha de base (mediana móvel
de 200 ms e 600 ms), média móvel de 5 amostras (passa-baixa leve) e reamostragem de 500 para 250 Hz,
valores em microvolts. Script: `ferramentas/ptbxl-para-json.py`. Os traçados são de pacientes reais
anonimizados e são exibidos em casos **fictícios**: idade e sexo do registro não são os do personagem.
A tela do resultado mostra o crédito junto da imagem.

## Como acrescentar um traçado

1. Escolha o registro em `ptbxl_database.csv` (códigos SCP, `validated_by_human`, sem ruído).
2. Baixe `records500/<pasta>/<id>_hr.hea` e `.dat` do PhysioNet.
3. `python3 ferramentas/ptbxl-para-json.py <pasta-dos-arquivos> <id> conteudo/tracados/ptbxl-<id>.json`
4. Meça FC e desníveis e escreva o laudo do caso **a partir do traçado** (o laudo tem de bater com a imagem).
