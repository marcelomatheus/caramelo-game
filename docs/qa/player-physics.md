# CAR-006 — controller de terreno, colisão e câmera

Status: melhoria da simulação de movimento sobre base `65b2b67`. A vila atual continua com plano de contato em Y=0; não foram alterados cenário, missões, controles, saves, animações ou dependências.

## Contrato para próximos cenários

`PlayerOptions.sampleGround?: GroundSampler`, sendo `GroundSampler = (x: number, z: number) => number` exportado de `gameplay/player`. Retorna a altura Y do terreno em metros nas coordenadas mundiais X/Z. Precisa ser determinístico, barato e finito. Se ausente ou a amostra for não-finita, usa a altura do **spawn original da região**, não a de um save posterior. Por exemplo, uma rampa de teste pode fornecer `sampleGround: (x) => 0.4 * x`; o mapa real deve balizar a função com sua geometria visual.

- O movimento continua cinemático em passo fixo; aceleração vetorial limita a velocidade diagonal e após mudanças de direção (1,35 m/s furtivo, 3,35 m/s padrão, 6,5 m/s sprint).
- Sobre uma rampa contínua até aproximadamente 40°, acompanha a altura amostrada em passos espaciais de até 0,10 m. Subida abrupta bloqueia, descida abrupta causa queda; trajetória aérea usa gravidade de 13,5 m/s² e velocidade inicial 4,75 m/s e aterrissa na altura local. O pause congela a subida/queda; retomar preserva a velocidade vertical.
- O sweep 2D mantém raios de 0,34 m contra caixas conservadoras e inclui os limites do mapa como planos durante a trajetória, não apenas clamp final. Respawn tenta recuperar a posição salva e, se estiver bloqueada, o spawn original; por último busca espaço livre pelas bordas dos obstáculos. Se a região não comportar sequer um ponto válido, falha explicitamente ao invés de iniciar dentro de uma parede. Coordenada Y do respawn é sempre amostrada.
- Câmera spring-arm aproxima imediatamente ante parede/terreno e afasta suavemente quando liberada; recupera foco smoothed que cortaria canto de uma parede. Braço usa raio de proxy de 0,12 m e folga de 0,16 m em altura, amostrando elevação de 0,20 em 0,20 m. A vila preserva a câmera terceira pessoa sem alterações no contrato do GameSession.

## Testes

`pnpm typecheck` passou; `pnpm test`: **52 testes** passaram, 15 novos (heightfield/bounds, câmera e PlayerController real com stubs de renderização). `pnpm lint` sem erros, dois avisos pré-existentes; `pnpm build` passou, aviso de chunk grande existente.

Casos: rampa ascendente e descendente, paredão, borda de desnível com queda, salto em rampa e aterrissagem na elevação correta, nenhum salto duplo, fallback e save aéreo, spawn obstruído e região impossível, sweep contra borda e barreira, câmera ocluída/recuo gradual, foco fora de parede, retomada de salto após pause. O teste de replay roda 20 minutos de **tempo simulado** a 60 Hz (72 mil passos por execução), duas vezes com a mesma entrada, verificando posição finita, velocidade limitada, altura, limites e ausência de penetração nos pontos amostrados a cada segundo; posição final idêntica.

Regressão em Chromium headless 158.0.8127.0 / SwiftShader, viewport 960×540, perfil baixo, build de produção servido localmente: `tests/e2e/vertical-slice.mjs` passou as seis missões, pause/resume, recuperação de save após reload, skip de cinemática e conclusão. Estado final `complete`, seis IDs no save e lenço verdadeiro; zero erros de console/página. A amostra curta de performance desse teste é sujeita à carga do host (não é benchmark de performance desta tarefa).

## Limitações e próximos passos

O replay é teste determinístico de simulação, não soak manual de 20 min em navegador nem medição de consumo de memória. Os testes de rampa/declive são sintéticos. O terreno é heightfield de uma única superfície, amostrado no centro do footprint: sem múltiplos andares, overhangs, rampas físicas dinâmicas, degraus arbitrários ou física de corpos rígidos. Caixas de colisão continuam como paredes infinitamente altas, inclusive durante salto. A câmera contra paredes também é conservadora; clearance por altura é amostrado, portanto geometrias mais finas que o espaçamento precisam de collision proxy próprio. Verificar visualmente o primeiro terreno elevado quando integrado, além do soak manual e hardware alvo.
