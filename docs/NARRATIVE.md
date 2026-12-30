# Narrative — campanha original
## Elenco e tema
Caramelo: travesso, curioso, leal, medo de trovão; orelha caída, mancha branca, lenço azul após ch02. Miguel, 10 anos, criança recém-chegada e solitária; Dona Lourdes, padaria e cuidado disfarçado; Trovão, cão mais velho e territorial, companheiro após resgate; Júnior, motoboy que aprende a reconhecer o cachorro. Tema central: ter alguém esperando por você. Cidade Santa Aurora, inspirada no interior mineiro sem reproduzir endereço real.

## Estrutura de campanha
| Capítulo | Região / tempo alvo | Missões obrigatórias / arco |
|---|---|---|
| 1 O dono da rua | vila–praça, 15–20 min | despertar, perseguir moto, pão da padaria, território, rastrear bola |
| 2 Uma amizade improvável | vila–escola, 20–30 min | lanche dividido, acompanhar Miguel, buscar bola, brincar, lenço e promessa |
| 3 A noite em que tudo mudou | vila–córrego, 20–30 min | procurar abrigo, chuva, ausência de Miguel, bolinha vermelha e rastro, travessia |
| 4 Do outro lado da cidade | feira–campo–ponte, 30–45 min | pistas, travessia, encontro/resgate de Trovão, cooperação, indicar caminho |
| 5 Existe alguém esperando por você | centro–abrigo, 20–30 min | reconhecer Júnior, seguir e farejar, latir, reencontro |
| Epílogo O caminho de casa | vila reconstruída, 5–10 min | acordar na casinha, abrir portão, callback à moto, créditos |
Duração é estimativa; playtests determinarão tempo. Não esticar missões artificialmente. Fluxo linear principal com exploração opcional e alterações de reputação; não criar finais alternativos caros no MVP.

## Beats e condições
| Mission ID | Entrada/objetivo | Sucesso/checkpoint | Recuperação |
|---|---|---|---|
| ch01.wake | início, mover/olhar | player atravessa portão da praça | respawn seguro |
| ch01.chase | moto passa, perseguir | alcançar raio-alvo sem colisão grave | retry após cooldown |
| ch01.bread | fome narrativa, roubar pão | pickup + sair da zona, reputação | despawn/respawn item se perdido |
| ch01.territory | Trovão protege terreno | intimidar/recuar | abandonar área e voltar |
| ch01.scent | achar bola por faro | item descoberto | trilha recriável |
| ch02.meet | fuga termina perto de Miguel | cena lanche, primeira amizade | skip idempotente |
| ch02.routine | passagem de dias | acompanhar/bola/brincar | checkpoint após cada objetivo |
| ch02.scarf | despedida na calçada | lenço azul e promessa | item narrativo restaurado |
| ch03.shelter | tempestade | alcançar local seguro | respawn no trecho anterior |
| ch03.missing | amanhecer, Miguel não aparece | rastro bolinha vermelha | pista persistente |
| ch03.cross | interdição/obstáculos | atravessar para feira | checkpoint seco |
| ch04.market | seguir pistas no comércio | reconhecer lenço | pista alternativa local |
| ch04.rescue | Trovão preso, ajudar | resgate; companheiro (trecho controlado) | caminho/assistência simples sem bloqueio |
| ch04.bridge | cooperar e atravessar | chegar setor central | companion recover |
| ch05.rider | Júnior reconhece lenço | seguir rota até abrigo | reativar Júnior no checkpoint |
| ch05.find | multidão e faro | reconhecer latido/cheiro | pista sempre recuperável |
| ch05.reunion | Miguel reconhece latido | cinemática final | skip finaliza capítulo |
| epilogue.home | casa nova | sair ao portão, moto | menu/créditos |

## Storyboard essencial (produção de cinemáticas)
- Abertura (15–25s): rua manhã, bicicleta/moto distante, padaria abre, plano baixo aproxima cão dormindo; moto ativa orelhas; controlar player sem corte abrupto.
- Lanche (20–30s): Caramelo corre e para; Miguel abaixa-se; plano dos olhos e mão dividindo lanche; voltar player para interagir.
- Lenço (15–25s): close lenço azul, menino diz “Amanhã eu volto, tá? Não vai embora.” cão abana o rabo; fade de passagem do tempo.
- Tempestade (20–35s): luzes apagam, chuva e trovão, cão busca abrigo; transição ao objetivo, sem violência gráfica.
- Ausência (15–20s): plano do lugar vazio, brinquedo vermelho, câmera baixa segue rastro; silêncio/ambiente.
- Resgate (20–30s): Trovão encurralado, hesitação e auxílio; animações curtas integradas ao gameplay.
- Reencontro (30–45s): multidão em planos médios; silêncio breve, latido familiar, Miguel chama; câmera alterna reação, corrida e abraço; fade.
- Epílogo (20–30s): casinha, portão abre, moto passa; pausa cômica e corrida, créditos. 
Cada shot deve conter ID, duração, transform/target, atores/clips, cue original, legenda, ponto de skip e restauração do estado. CAR-004 aprofunda shot-by-shot antes de produção. Evitar dublagem não autorizada e trilha protegida.
