# Caramelo — O Caminho de Casa

Aventura 3D cartoon para navegadores, ambientada em Santa Aurora, cidade fictícia do interior de Minas Gerais. Single-player, terceira pessoa, humor brasileiro e narrativa cinematográfica original.

> Estado atual: **planejamento / pré-produção**. Não há código de jogo, assets finais ou build jogável nesta etapa.

## Documentação e execução

- [SPEC.md](docs/SPEC.md) — produto, gameplay, escopo e critérios de entrega.
- [NARRATIVE.md](docs/NARRATIVE.md) — campanha, missões, beats e cinemáticas.
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — decisões técnicas, contratos e limites de módulos.
- [ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md) — arte, geração, rigging, otimização e licenças.
- [IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) — ondas de implementação, dependências e gates.
- [TODO.md](docs/TODO.md) — backlog rastreável por ID e estado.
- [AGENTS.md](AGENTS.md) — instruções operacionais para orquestrador e subagentes.
- [GitHub Issues](https://github.com/marcelomatheus/caramelo-game/issues) — tarefas individuais.

## Primeira meta

Vertical slice de 15–25 minutos: bairro, Caramelo controlável, perseguição à moto, roubo de pão, confronto cartoon, faro, amizade com Miguel e cinemática final do capítulo inicial.

## Fluxo de desenvolvimento

Um orquestrador coordena até três subagentes concorrentes (quatro slots incluindo o orquestrador), com worktrees isoladas, issues, PRs e gates de integração. O primeiro gate aprova engine/stack por benchmark; nenhum gasto com APIs ou assets pagos sem autorização.
