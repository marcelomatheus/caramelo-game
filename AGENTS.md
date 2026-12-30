# AGENTS.md — Caramelo
Instruções de trabalho para o orquestrador e agentes de implementação. Leia também [SPEC](docs/SPEC.md), [arquitetura](docs/ARCHITECTURE.md), [plano](docs/IMPLEMENTATION_PLAN.md), [TODO](docs/TODO.md) e a issue atribuída antes de alterar código.

## Objetivo e limites
Produzir jogo web original, single-player, narrativo e cartoon 3D, não uma cópia de jogo existente. Não implementar trabalhos não autorizados neste turno de planejamento; quando o proprietário solicitar iniciar, seguir os gates. Código, designs, prompt, arte e áudio devem ser originais ou licenciados para o uso pretendido; nenhuma reprodução de música existente. Nada de segredos, dados pessoais ou chaves no repositório público. Não comprar créditos/serviços sem aprovação explícita. Não inventar integração externa indisponível; use fixture/local placeholder e registre bloqueio.

## Orquestração e isolamento
- Lead/orquestrador detém integração de branches, alterações a contratos compartilhados, lockfile e CI (ou delega explicitamente), priorização, revisão e gates.
- Os 9 papéis lógicos de workers (mais Lead) não são agentes permanentes. Escalar até 3 workers simultâneos + Lead; reutilizar slots. Cada worker recebe apenas uma issue por vez e um diretório de escrita explícito. Não criar subagentes aninhados sem coordenação.
- Uma issue = um branch + uma worktree + um PR. Branch padrão: feat/car-NNN-role, ou docs/test/chore quando adequado. Exemplo: `git worktree add ../caramelo-car-006 -b feat/car-006-gameplay main`. O lead revisa a base local/remota antes de criar, usa base atualizada e não força atualizações.
- Cada agente lê contratos e pode ler outras áreas, porém não escreve fora do escopo. Se faltar interface, registrar pedido de contrato e esperar ou usar mock. Não editar package.json/lockfile, workflow, shared types ou registro global sem autorização/ownership temporária.
- Não abrir branch duplicado nem trabalhar dois agentes no mesmo arquivo. Evitar alterações amplas de formatação. O lead resolve conflitos e integra PRs em ordem de dependência, não agentes concorrentes.
- Não fazer push direto de código em main, merge automático, apagar branches, publicar release ou executar efeitos externos sem autorização do lead/proprietário. Não usar force-push em branches alheias.
- Atualizar TODO/issue apenas pelo orquestrador, com evidências; issues são fonte do estado operacional. Não fechar tarefa apenas porque código foi escrito.

## Mensagem de atribuição (preenchida pelo lead)
```text
Tarefa: CAR-NNN / issue #N
Papel: <role>; base SHA: <sha>; branch/worktree: <path>
Objetivo: <resultado observável>
Dependências concluídas: <IDs e evidências>
Arquivos/diretórios permitidos: <paths>; proibidos: todos os outros
Contratos: <seções da arquitetura + IDs>
Aceite e testes: <checks da issue>
Entrega: PR, comandos executados/resultados, capturas quando aplicáveis,
limitações e próximos passos. Não mesclar nem expandir escopo.
```

## Handoff obrigatório (worker → Lead)
- CAR-ID, branch, commit/PR, status READY / BLOCKED / PARTIAL.
- O que mudou; arquivos alterados e contratos consumidos.
- Evidências de testes (comandos, resultados) e reprodução manual; métricas se aplicáveis.
- Licença/manifesto dos assets, dependências novas, custo incorrido (deve ser zero sem aprovação).
- Riscos e pendências; pedido de mudança de contrato se houver; não declarar sucesso sem testar.
- Lead revisa diff, valida escopo/DoD e dependências, roda CI, integra e atualiza issue/TODO.

## Definition of Done
- Aceite da issue e invariantes da spec demonstrados; testes unitários e/ou integração relevantes.
- Instalação reproduzível com lockfile, lint, typecheck, testes e build verdes; comandos reais registrados. Se impossível, BLOCKED com motivo.
- Nenhum console error novo no fluxo alterado, listeners/recursos liberados, nenhum dado sensível ou licença ausente.
- Mudança visual com captura/vídeo de gameplay ou teste real; performance com dispositivo/browser/perfil nomeado, sem alegações não medidas.
- PR pequeno, título com CAR-ID e descrição seguindo issue; atualização de docs quando mudar contrato; revisão do Lead e teste pós-merge.
- Não fechar issues com placeholders obrigatórios da entrega final. Placeholders só em protótipo e explicitamente registrados.

## Rotina de execução
Selecionar apenas tarefas READY (deps integradas e gate aberto), ordenar por critical path, reservar áreas de escrita, escalar workers, verificar handoffs, corrigir e fazer smoke test entre merges. Replanejar a próxima onda a partir das falhas e não do calendário. Pausar quando houver custo novo, arquitetura incompatível, risco de licença ou decisão de lançamento.
