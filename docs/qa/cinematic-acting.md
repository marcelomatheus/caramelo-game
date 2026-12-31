# CAR-016 — atuação no encontro com Miguel
A cena coloca Miguel e Caramelo de frente um para o outro, com atuação determinada pelo tempo da timeline: gesto de oferta, pequeno agachamento com pés no solo, lanche na mão, faro, reação feliz e lenço azul. O cue de faro aciona efeito sonoro. Ao pular ou finalizar a cena, os mesmos estados finais e checkpoint são aplicados; ao abortar, restaura os acessórios/gesto. Nenhuma animação humana final ou diálogo falado nesta etapa.

Validação: 62 Vitest, typecheck, lint e build. Chromium 158 headless/SwiftShader, percorreu seis missões reais e assistiu à cinemática até o fim (QA_NATURAL_CINEMA=1); [registro](cinematic-evidence/natural-run.json), sem erros. Após inspeção, corrigimos agachamento para evitar pés abaixo do chão e aproximamos o lanche da mão. Novo teste direcionado a partir de checkpoint fixture verificou o gesto, skip e saída complete sem erros. [Captura final corrigida](cinematic-evidence/offer.png). A cena usa proxies de personagens, não rig humano de produção.

Reprodução: script tests/e2e/vertical-slice.mjs com QA_NATURAL_CINEMA=1 (padrão preserva caminho de skip).
