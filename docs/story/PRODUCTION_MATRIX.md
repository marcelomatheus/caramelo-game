# CAR-004 — Inventário narrativo de produção

Não são assets existentes. IDs abaixo são solicitações autorais de catálogo a Art/World/Audio ao integrar o contrato de manifestos. P0 = vertical slice sem dependência de arte de campanha; P1 = expansão; P2 = polish opcional. Sem compras/credenciais. Vozes são legendas por padrão.

## Elenco e comportamento

| ID | Descrição | P | Clips/estado mínimos |
|---|---|---|---|
| `actor.caramelo` | cachorro caramelo mancha branca e orelha caída; POV baixo; sem palavras | P0 | idle/walk/trot/run/jump/land/sniff/bark/carry/sit/lie/react; orelha/cauda em estado de curiosidade/medo/felicidade; dormir/espreguiçar opcionais em idle/lie |
| `npc.miguel` | criança de 10 anos, gentil, curiosa, roupa cotidiana própria; mochila e lenço | P0 | idle/walk/sit/kneel, estender mão/offer, pegar bola, carinho; apego/abraço substituído por pose estática se rig limitado, sem esconder problema |
| `npc.lourdes` | padeira, avental, atitudes firmes/brincalhonas | P0 | idle/walk, acenar/gesto afastar, servir/pousar item |
| `npc.junior` | motoboy, capacete original sem marca, motocicleta simples em rota | P0 | ride/stop/turn/look; sem colisão danosa obrigatória |
| `npc.trovao` | cão mais velho, aspecto firme, não monstro | P0 | idle/walk/run/bark/retreat, fear; follow/wait P1 |
| `npc.feirante` | vendedor de feira, acolhedor | P1 | idle, apontar, oferecer água |
| `npc.morador` | morador perto de portão/ponte | P1 | idle, gesto de direção |
| `npc.voluntaria` | voluntária abrigo, atende famílias | P1 | idle/walk, apontar |
| `npc.responsavel` | adulto responsável por Miguel, sem exposição extra | P1 | idle/ajoelhar, abraço opcional |
| `npc.generic` | poucas pessoas configuráveis, sem multidão cara | P2 | idle/walk |

## Regiões / objetos essenciais

| Região | Props e pontos narrativos | P |
|---|---|---|
| vila | papelão, muro baixo, portão, calçada, rua de moto, degrau, toldo, banco, vaso, canteiro | P0 |
| praça/padaria | fachada original, caixa com pão (`prop.pao`), pote água, `prop.bola.vermelha`, portão terreno; pontos de faro, motos e NPCs estáveis | P0 |
| calçada de Miguel/escola | `prop.mochila`, `prop.graveto`, lenço (`prop.lenco.azul` persistente), portão de escola, banco | P1 |
| córrego | toldo, poças, barreiras, terreno elevado, ponte/passagem seca, bloqueios visuais | P1 |
| feira/campo | barracas, caixas, frutas, pote água, portão/trava acessível de Trovão, tábua/ponte larga | P1 |
| centro/abrigo | fachada centro comunitário, colchões originais, sinalização sem IP, zonas de odor, área reencontro | P1 |
| epílogo | casa/casinha, pano seco, portão aberto, moto de Junior reutilizada, variante vila recuperada | P1 |
| P2 | pombos, objetos adicionais de feira/placas, cachorro secundário e brincadeiras opcionais | P2 |

## Áudio original ou licenciado (pedidos, não arquivos)

| Cue | Uso | P |
|---|---|---|
| `amb.vila.day`, `amb.praca.day` | pássaros/espaço urbano leve, sem faixa existente | P0 |
| `sfx.portao.open`, `sfx.vassoura`, `sfx.passos.pata`, `sfx.pulo` | feedback abertura e interações | P0 |
| `sfx.moto.loop`, `sfx.moto.start` | posição da moto; volume/distância | P0 |
| `sfx.dog.bark`, `sfx.dog.growl`, `sfx.sniff`, `sfx.tail` | feedback espacial de ações/estados | P0 |
| `sfx.pickup`, `sfx.drop`, `sfx.goal.soft` | confirmação de ação; confirmação visual paralela | P0 |
| `music.friendship.original` | sugestão de trilha acústica original sem melodia conhecida; pode manter silêncio na demo | P1 |
| `amb.rain`, `sfx.thunder.distant` | chuva, trovão distante, baixo volume e sem sustos repetidos | P1 |
| `amb.market`, `amb.shelter`, `amb.wet.street` | ambiências reutilizáveis | P1 |
| `music.reunion.original`, `music.credits.original` | clímax e créditos, música de autoria própria; ambiência sem música alternativa | P1 |

Os cues de música são somente briefing textual. Não gerar ou reproduzir obra protegida; a campanha não depende de voz/música para comunicar objetivo. Todas as interações precisam de sinal visual/textual. Registrar fonte/licença/hash no manifesto antes de distribuição.

## Gates e testes de conteúdo

- G2: cenas 1A, 2A, moto, pão, território, faro e todos os seis checkpoints. Confirmar clips essenciais com Art ou documentar placeholder.
- G3: expandir ao restante apenas após validação da demo. Chuva, companion, abrigo, lenço e final bloqueiam release completo.
- G4: créditos de assets e áudio, revisão PT-BR, legendas/skip, feedback sem cor/áudio; release não inclui placeholder necessário.
