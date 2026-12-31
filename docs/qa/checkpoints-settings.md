# CAR-017 — checkpoint, preferências e navegação (pré-alpha)

- Leitura estrita de snapshots v1: prefixo canônico, checkpoint correspondente, coordenadas finitas, lenço coerente e rejeição de JSON incompatível.
- Armazenamento de preferências separado, qualidade e volume preservados; storage indisponível é tolerado.
- Checkpoints em memória para a sessão quando armazenamento é bloqueado; gravação só ao concluir missão, respawn em chão e fallback para spawn fora dos limites.
- Retomar último checkpoint no menu de pausa; o save completo abre o final em vez de reiniciar silenciosamente.
- Pausa quando a aba fica oculta; foco inicial do diálogo e contenção de Tab/Shift+Tab; espaço em botão não dispara pulo.
- HUD com progressbar sem repetir anúncios por frame.

**Validação:** lint sem erros (dois avisos preexistentes), typecheck, 30 testes Vitest, build. Smoke Chromium 158.0.8127.0, headless SwiftShader 960×540: selecionou Leve, recarregou e confirmou persistência da qualidade; começou aventura pelo menu real; avançou o tutorial, pausou com Escape, foco em Continuar e Shift+Tab no Menu principal, retomou checkpoint 1. Zero erros de console/página. Volume validado em testes unitários; hardware e leitor de tela reais ainda não verificados. O gate global de acessibilidade permanece aberto.
