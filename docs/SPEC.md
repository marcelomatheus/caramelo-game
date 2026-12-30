# SPEC — Caramelo: O Caminho de Casa
Status: proposta v1.0, 30/12/2026. Planejamento sem implementação. Decisões criativas e técnicas sujeitas a benchmark, teste narrativo e aprovação.

## Visão e público
Aventura 3D em terceira pessoa, single-player, PT-BR, humor contextual e história original. Santa Aurora, cidade fictícia do interior mineiro. Protagonista: vira-lata caramelo, orelha caída, peito com mancha branca. Jogador começa em travessuras e termina buscando Miguel após tempestade. Expressão, câmera baixa e som diegético substituem explicações excessivas.
Referências de técnicas: DOGWALK (processo de produção), Stray (câmera animal), Untitled Goose Game (humor sistêmico). Não usar designs, músicas, personagens ou mapas desses jogos.

## Pilares
1. **Controle gostoso:** aceleração, resposta, câmera suave, animação crível.
2. **Brasil reconhecível:** padaria, praça, moto, feira, portões, campo; humor sem estereótipo ofensivo.
3. **Consequência lúdica:** NPCs reagem, reputação e rastros se alteram; falhas recuperáveis.
4. **Emoção jogável:** amizade via interação repetida; perseguição e faro retornam no clímax.
5. **Web-first:** mundo semiaberto, recursos otimizados, acesso e carregamento leves.

## Escopo
| Entrega | Inclui | Não inclui |
|---|---|---|
| Protótipo | sandbox, controller, câmera, colisores e placeholder | arte final |
| Vertical slice (G2) | ch01 + início do ch02, pequeno bairro, 15–25 min alvo, Caramelo final, NPCs, moto, roubo, faro, confronto, cinemática | campanha inteira |
| Campanha (G3) | capítulos 1–5 + epílogo, regiões, checkpoints, clima, companheiro, final, créditos; alvo 2–3h, calibrar com playtest | mundo infinito, multiplayer |
| Release (G4) | build estático, QA, desktop e perfis compatíveis, acessibilidade, créditos | promessas de suporte universal |
Não adicionar conta, backend, monetização, LLM runtime ou mundo aberto gigantesco no MVP. Mobile/touch e gamepad na onda final; perfil baixo de desktop desde o início. Ausência de hardware impede validar desempenho, não autoriza inventar métricas.

## Requisitos funcionais (FR)
- FR-01: WASD/mouse, shift sprint, espaço saltar, F latir, Q farejar, E interagir/pegar/soltar, Ctrl furtividade, Esc pause; remapeamento básico e prompts conforme dispositivo.
- FR-02: simulação com aceleração, desaceleração, trote/corrida, gravidade, grounded, rampas, obstáculo e recuperação. Câmera terceira pessoa acompanha e evita obstrução; alvo abaixo da altura humana.
- FR-03: latido e rosnado afetam NPCs próximos de acordo com estado; cooldown e feedback visual/sonoro; ações não anulam progresso.
- FR-04: faro destaca trilhas coloridas com intensidade temporal e tipo (comida, conhecido, rival, objeto), indicadores não dependem somente de cor. Pistas relevantes ficam disponíveis/recriáveis para não bloquear missão.
- FR-05: interação contextual com bola, pão, graveto, caixa/lixo, carinho, água; apenas um item pequeno carregado; item possui estado world/carried/consumed; evitar duplicação.
- FR-06: perseguir motocicleta/bicicleta em rotas seguras e territoriais. Objetivo lúdico de tempo/alcance, sem dano gráfico, desistência/timeout/retry.
- FR-07: confronto cartoon por intimidação, esquiva e recuo; sem sistema de dano gore; não exige matar animais/pessoas.
- FR-08: NPCs locais com FSM, navmesh/grafo, rotinas e reações; reputação hostil/desconfiado/neutro/amigável/protetor, persistente por ID. Trovão segue/espera/recupera durante ch04.
- FR-09: missões data-driven com objetivos e pré-condições, eventos tipados, diálogo/legenda, falha/retry, checkpoint por capítulo. Transições não duplicam consumíveis.
- FR-10: cinemáticas in-engine, câmera/atores/áudio/legenda por timeline, skip recupera controle e aciona conclusão idempotente.
- FR-11: regiões vila, praça, campo, feira, bairro comercial, terreno, ponte/córrego, abrigo; entrada/saída, colliders e spawn IDs, streaming e estado de chuva/noite.
- FR-12: menu novo jogo/continuar, pause, volume, qualidade, legendas, opção reduzir movimento, progresso local e recuperação de save incompatível/corrompido; não apagar saves sem escolha.
- FR-13: campanha cronológica completa e créditos; jogador volta ao menu após epílogo. Sem cobrança/token necessário para jogar.

## Requisitos não-funcionais (NFR)
Metas, não resultados comprovados:
- Desktop de referência: 60 FPS mediana (16,7ms), perfil baixo compatível: 30 FPS (33,3ms); registrar P95 de frame time e quedas, não só FPS. Testar WebGPU e WebGL2 se suportados; aviso claro em dispositivos incompatíveis.
- Primeira carga jogável <=10 MB transferidos (inclui JS/WASM/GLB/texturas iniciais; medir cache frio). Draw calls perfil baixo alvo 100–150; ajustar com benchmark.
- Assets GLB otimizados, max texturas típicas 1024px/props 512px, hero até 2048px se justificado, compressão Meshopt/Basis quando compatível, instancing em repetidos, LOD/chunks.
- Sem freeze sustentado, erro console crítico, listeners vazando, ou crescimento injustificado de memória em 20 min e reentradas em regiões. Registrar hardware, resolução, browser, backend gráfico e método.
- Acessibilidade: controles identificáveis, legendas PT-BR, contraste, ícones além de cor, mute, redução de camera shake; conteúdo não depende de áudio.
- Sem rede obrigatória após assets carregados; sem credenciais no cliente; progresso em armazenamento local versionado; origem/licença em manifesto.
- Código tipado, CI, testes determinísticos dos estados, teste browser do fluxo principal, documentação e build estático.

## Critérios de aceite de produto
- G1: jogador se move/salta, câmera não atravessa paredes no cenário de teste, pipeline importa GLB, cenário blockout navega.
- G2: 15–25 min alvo, ch01 + encontro com Miguel do ch02, perseguição/roubo/faro/confronto, checkpoint e cinematics skip, UI e som, aprovação visual e medição real; zero bloqueador.
- G3: cinco capítulos + epílogo, todos checkpoints, reencontro e créditos, zero fluxo sem saída; duração efetiva relatada.
- G4: release candidate aprovado, zero P0/P1, licenças, QA, build estático reproduzível, aprovação de deploy. Perfis/device não validados devem ser declarados.
