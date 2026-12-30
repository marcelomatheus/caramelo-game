# CAR-004 — Storyboard técnico e lista de planos (cinemáticas in-engine)

Proposta data-driven para CAR-016. Âncoras seguem IDs a confirmar no world marker registry; transform em espaço local de âncora de cena. Coordenadas em metros, **+Y para cima**, X lateral, Z profundidade; câmera usa lookAt de alvo indicado, não rotação opaca. Valores são posições relativas iniciais, não coordenadas mundiais verificadas. Resolver posição/direção em CAR-008/016; se âncora ausente ou bloqueada, usar posição predefinida sem clipping ou skip seguro, registrar fallback. Não usar vídeos externos.

## Convenções

- Cada linha descreve `id`, duração, `camera position → target`, ator/clip, cue e legenda. Curvas lineares ou ease-in-out; nenhum efeito caro obrigatório. Evitar câmera atravessando parede; FOV padrão 58–65 graus, close 45–50, aberto 65. Duração em segundos é estimativa de edição.
- Cenas `cin.opening` e `cin.meet` são P0/G2; as demais P1/G3. Áudio pode permanecer silêncio/ambiente, não exige música para avançar. PT-BR text-only na demo; áudio cues em [matriz](../story/PRODUCTION_MATRIX.md).
- Todos os planos permitem **Esc/skip por comando explícito** (não confundir com pausa; se menu, opção “Pular cena”), exceto fade de segurança ≤0,5s; fim natural e skip emitem exatamente `cinematic.finished` para mesmo ID. Eventos que alteram estado (lenço, avanço, companion, reencontro) são aplicados por ação de finalização única, não no frame de um shot.
- Clock cinematográfico independe do input; engine pausa ações jogáveis e conserva estado, não congela timeline durante execução normal; pausa manual pausa timeline. Restaurar áudio/clock/input/câmera no finally. Legendas aparecem dentro da janela do shot, cue contextual sem som.
- Atores/props iniciam em âncoras, ficam disponíveis antes de cena. Não reproduzir clipes preexistentes de obra/jogo; animação original/reuso de rig nosso. Quando a animação específica faltar, substitute pose idle/kneel para protótipo com status placeholder.

## cin.opening · 20 s · P0 · ch01.wake
Âncora `anchor.vila.wake`, alvo do gameplay final `actor.caramelo`, preview de rua/padaria. Cues progressivos, luz manhã. Skip/fim → player em spawn.wake, câmera follow.

| Shot | s | Câmera relativa → alvo / movimento | Ator / cue | Legenda |
|---|---:|---|---|---|
| open.01 | 4 | (-5, 3, -7) → (0, 1, 1), dolly curto para (−3,2.5,−5) | praça e rua; amb.vila.day; portão abre | [Manhã em Santa Aurora] |
| open.02 | 4 | (3, 1.5, -4) → npc.lourdes, fixa | Lourdes no balcão, gesture/idle; vassoura | Lourdes: Bom dia, Santa Aurora! |
| open.03 | 5 | (1.6, 0.9, −2.4) → (0, 0.3, 0), aproxima + ease | Caramelo lie no papelão, cauda sutil; ambiência | — |
| open.04 | 4 | (−1.1, 0.6, −2.3) → (0,0.6,0), rotação leve conforme moto | Caramelo react/levanta, moto fora de quadro; moto.loop | [Motor ao longe] |
| open.05 | 3 | interpolar posição ao spring-arm follow real | Caramelo idle olhando rua; som ambiente | Explore a rua (HUD ao devolver controle, não sobreposto ao fade) |

## cin.meet · 24 s · P0 · ch02.meet
Âncora `anchor.praca.miguel`; início após aproximação validada, bola reencontrada ou disponível no canteiro, lanche como prop. Skip/fim → aplicar flag amizade, checkpoint `cp.ch02.meet` e restaurar follow; G2 mostra fim da demo.

| Shot | s | Câmera relativa → alvo / movimento | Ator / cue | Legenda |
|---|---:|---|---|---|
| meet.01 | 4 | (−2.5,0.8,−3) → (0,0.65,0), fixa | Caramelo desacelera idle perto de Miguel; pássaros | Miguel: Ei! Foi você que achou? |
| meet.02 | 5 | (1.7,1.1,−2) → npc.miguel, plano médio | Miguel kneel/offer, mostra bola/lanche | Miguel: Tô guardando metade pra mim, tá? |
| meet.03 | 6 | (−0.9,0.6,−1.5) → objeto/mãos, close | cachorro sniff, orelha inclina, movimento cuidadoso | [Caramelo fareja o lanche] |
| meet.04 | 5 | (1.9,0.85,−2.6) → (0,0.8,0), aproxima | Miguel sorri, cachorro tail/idle | Miguel: Você vem sempre aqui? |
| meet.05 | 4 | (0,1.05,−3) → player, ease a câmera follow | aproximação livre; retomada | — |

## cin.scarf · 21 s · P1 · ch02.scarf
Âncora `anchor.vila.portaoMiguel`. Lenço azul permanece em ch03–epílogo. Skip/fim → flag scarf.attached, garantir acessório em Caramelo, checkpoint.

| Shot | s | Câmera → alvo | Ator / cue | Legenda |
|---|---:|---|---|---|
| scarf.01 | 5 | (−2,1.2,−3) → Miguel e cão | Miguel kneel | Miguel: Agora ninguém vai confundir você comigo, tá? |
| scarf.02 | 4 | (0.8,0.9,−1.3) → lenço no pescoço | Miguel offer; lenço visual | Miguel: Quer dizer… com outro cachorro. |
| scarf.03 | 7 | (1.8,1.05,−2.5) → dupla | Miguel aponta portão; cão idle/tail | Miguel: Amanhã eu volto, tá? Não vai embora. |
| scarf.04 | 5 | (0,1.1,−3.2) → player e portão | Caramelo observa Miguel afastar-se | [O portão se fecha] |

## cin.storm · 27 s · P1 · ch03.shelter
Âncora `anchor.vila.storm`, luz e chuva moderadas, sem clarão repetitivo. Skip/fim → estado weather.rain, abrir objetivo de abrigo, spawn seguro.

| Shot | s | Câmera → alvo | Ator / cue | Legenda |
|---|---:|---|---|---|
| storm.01 | 6 | (−4,2.4,−6) → rua e telhados | chuvas, gotas, iluminação varia suavemente | [A chuva começa a apertar] |
| storm.02 | 6 | (1.2,0.75,−1.8) → cachorro | Caramelo react/ears low, sulco de água ao fundo | [Um trovão distante] |
| storm.03 | 7 | (−2,1.4,−3) → janela padaria/toldo | Lourdes gesture | Lourdes: Caramelo! Pra baixo do toldo, depressa! |
| storm.04 | 8 | (0,1.2,−2.8) → rota/toldo, ease follow | Caramelo hesita; chuva segue, controle volta | Encontre abrigo (HUD ao fim) |

## cin.absence · 17 s · P1 · ch03.missing
Âncora `anchor.vila.portaoMiguel`, amanhecer úmido. Skip/fim → ativa rastro, nenhuma perda física de bola impede objetivo.

| Shot | s | Câmera → alvo | Ator / cue | Legenda |
|---|---:|---|---|---|
| absence.01 | 5 | (0,0.7,−3.5) → portão fechado | praça silenciosa; Caramelo idle | — |
| absence.02 | 5 | (1.3,0.55,−1.8) → pista bolinha | Caramelo sniff / orelhas baixas | [Caramelo encontra a bola vermelha] |
| absence.03 | 7 | (−2,1.2,−2.5) → Lourdes e cão | Lourdes aponta rua alta | Lourdes: O menino foi pra um lugar seguro. As ruas de lá encheram de água. |

## cin.rescue · 23 s · P1 · ch04.rescue
Âncora `anchor.terreno.resgate`; começa somente após interagir com portão validado. Skip/fim → Trovão em chão seco, companion ativo, flag salvo e checkpoint.

| Shot | s | Câmera → alvo | Ator / cue | Legenda |
|---|---:|---|---|---|
| rescue.01 | 5 | (−2.2,1.0,−3.5) → portão | portão aberto, Trovão react | [Trovão rosna, assustado] |
| rescue.02 | 6 | (0.8,0.65,−2.1) → Caramelo | Caramelo recua + gesto, Trovão desacelera | — |
| rescue.03 | 6 | (2.4,1.0,−3.4) → ambos | Trovão walk sai e aproxima | Morador: Ei, cachorro! Achei que não tinha mais ninguém aí. |
| rescue.04 | 6 | (0.4,0.9,−3.3) → saída de rota | dois cães idle/cauda, follow alvo | [Trovão começa a seguir Caramelo] |

## cin.reunion · 38 s · P1 · ch05.reunion
Âncora `anchor.abrigo.reunion`. Antes da cena, jogador já farejou e latiu em raio seguro. Skip/fim → flag reunido, checkpoint, epílogo carregável. Evitar multidão animada.

| Shot | s | Câmera → alvo | Ator / cue | Legenda |
|---|---:|---|---|---|
| reunion.01 | 6 | (−4,1.6,−5) → corredor, ambient crowd | poucos moradores idle, Caramelo abaixa cabeça | [Caramelo olha ao redor] |
| reunion.02 | 5 | (1.2,1.0,−2.5) → Miguel ao longe | Miguel reconhece lenço | Miguel: Caramelo? |
| reunion.03 | 7 | (0.9,0.75,−2.2) → cão e menino, dolly lateral | Caramelo corre e é recebido, sem colisão | Miguel: Caramelo! |
| reunion.04 | 8 | (−1.6,1.15,−2.2) → dupla | Miguel kneel/abraço original; cão tail | Miguel: Você veio mesmo. |
| reunion.05 | 7 | (2,1.4,−3) → Júnior e responsável | Júnior aponta cão, sorriso | Júnior: Ele é ligeiro. Eu fui foi escoltado. |
| reunion.06 | 5 | (−3,1.6,−4.5) → dupla, afastar/fade | família junta | Responsável: Ele pode ir com a gente. |

## cin.homeOpening · 13 s · P1 · epilogue.home
Âncora `anchor.vila.home`, replica enquadramento de open.03, agora casinha e pano seco. Skip/fim → controle no quintal e objetivo de portão.

| Shot | s | Câmera → alvo | Ator / cue | Legenda |
|---|---:|---|---|---|
| home.01 | 5 | (1.6,0.9,−2.4) → cão deitado, ease | Caramelo lie/idle, amb.vila.day | — |
| home.02 | 5 | (−2,1.3,−3) → Miguel no portão | Miguel abre portão | Miguel: Bom dia, dorminhoco! |
| home.03 | 3 | spring-arm follow a partir de posição atual | Caramelo idle | — |

## cin.homeFinal · 21 s · P1 · epilogue.home
Âncora `anchor.vila.portaoFinal`, moto mesma rota segura da abertura, controle não necessário durante cena. Skip/fim → créditos/menu, progress completed persistido.

| Shot | s | Câmera → alvo | Ator / cue | Legenda |
|---|---:|---|---|---|
| final.01 | 6 | (−2,1.0,−3.5) → rua | moto.loop; Caramelo alert | Lourdes: Agora sim, esse cachorro tem casa! |
| final.02 | 5 | (1.8,0.8,−2.2) → cão/Miguel | Caramelo olha menino e depois a moto; pausa cômica | Júnior: Nem com dono ele sossega! |
| final.03 | 6 | (−3,0.9,−4) → rota/moto, pan curto | Caramelo corre lateral em área protegida; Miguel acena | Miguel: Volta pro almoço, seu maluco! |
| final.04 | 4 | fade suave para créditos | [Latido feliz], trilha original se disponível | — |

## Testes de entrega CAR-016

- Validar IDs únicos e durations; para todo shot verificar marker, actor, clip ou fallback aprovado e cue; rejeitar nome ausente.
- G2: opening 20 s e meet 24 s com controles bloqueados só durante timeline; skip no primeiro/meio/último shot, pause/resume funcional, finish sem duplicação, câmera sem clipping e legenda legível.
- Campanha: todos os estados obrigatórios são aplicados também no skip e após restore/continue; teste de reentrada e falha por asset ausente.
- Se a cena ainda não renderiza com arte final, marcar placeholder e manter documentação/teste de câmera; não fechar G2/G3 por mera presença de timeline JSON.
