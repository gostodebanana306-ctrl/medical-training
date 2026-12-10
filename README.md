# Medical Training (nome provisório)

Simulador de atendimentos médicos para treino de acadêmicos e médicos, com cenários de **UBS**, **UPA** e **sala vermelha**.
Todos os casos são fictícios e servem apenas para treino; não são orientação para pacientes reais.

- Planejamento completo: [`docs/PLANEJAMENTO.md`](docs/PLANEJAMENTO.md)
- Como escrever um caso: [`docs/PADRAO-DE-CASOS.md`](docs/PADRAO-DE-CASOS.md)
- Direção visual: A + B (interface leve e arredondada + personagens semi-realistas), com tela de **impressão inicial** do paciente.

## Princípio técnico
O app **não usa IA paga nem chave de API**. Tudo roda no aparelho do usuário: os casos são arquivos de dados
escritos a partir das diretrizes e validados automaticamente.

## Estrutura
```
conteudo/
  ontologia/anamnese.yaml   perguntas padronizadas de anamnese (reaproveitadas por todos os casos)
  catalogos/                exames, exame físico, medicamentos, procedimentos, diagnósticos
  casos/<cenário>/          um arquivo .yaml por caso
evidencias/                 fichas de evidências (uma por tema), com as fontes de cada recomendação
src/motor/                  esquemas, validação e (em breve) o motor da simulação
src/                        interface (React)
testes/                     testes automáticos
```

## Comandos
```
npm install        # instalar dependências
npm run dev        # rodar em modo desenvolvimento
npm test           # rodar todos os testes
npm run validar    # validar só o conteúdo (casos, catálogos, ontologia)
npm run build      # gerar a versão de produção (PWA)
```
