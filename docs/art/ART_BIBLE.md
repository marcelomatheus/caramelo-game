# Direção de arte — Caramelo: O Caminho de Casa

Versão 0.1 · CAR-003 · referência original de pré-produção. Aprovação visual do proprietário pendente. O documentado é **alvo de produção**, não afirmação de que os modelos finais existem.

## 1. Visão estética

Santa Aurora, interior mineiro contemporâneo: volumes arredondados, silhuetas facilmente reconhecíveis de longe, materiais foscos como maquetes de madeira pintada, iluminação solar quente e sombras de cor fria. Manter a brasileiridade em situações familiares (pão francês, mesa de bar, portão metálico, calçada irregular, motos urbanas) sem reproduzir marcas, logotipos, pessoas ou cidades reais.

**Regra de composição:** Caramelo deve ser o objeto de mais alto contraste local; casas são planos de repouso visual. Objetos interativos usam formas/contorno e ícones além da cor. Nada de ruído fotográfico, vegetação hiper-realista ou dezenas de detalhes diminutos que o jogador a 0,68 m do chão não consegue ler. A cidade precisa parecer habitada, e não uma maquete de caixas multicoloridas.

| Elemento | Intenção |
|---|---|
| Formas | Telhados de duas águas, paredes levemente chanfradas, calçadas retangulares regulares, árvores de copas orgânicas |
| Silhueta | Caramelo magro, peito claro, cintura fina, focinho alongado, uma orelha caída, cauda curva; evitar focinho achatado |
| Textura | Grandes manchas de cor, imperfeições discretas, sem detalhes pintados menores que 2–4 cm no mundo |
| Iluminação | Uma direção principal, AO estático/baked quando possível, pouca intensidade de bloom, sombra simples em perfil baixo |
| Cor | Terracotas, mostarda, verdes e céu azul; evitar saturação uniforme de todos os objetos |
| Humor | Poses, reações, timing e objetos do cotidiano; nunca ridicularizar raça, classe social ou comunidade |

## 2. Paleta — cores sRGB

As cores são bases PBR (delta sob luz). Renderizar material diffuse, sem metal salvo portões, ferragens e moto. Evitar branco puro e preto integral.

| Token | Hex | Uso | Roughness |
|---|---|---|---:|
| hero.coat | `#B96C35` | dorso e lateral | 0,86 |
| hero.light | `#D89449` | cabeça e focinho, luz | 0,83 |
| hero.chest | `#F2D8A9` | peito, ponta curta de patas | 0,90 |
| hero.dark | `#68402E` | orelhas, nariz em tom escuro | 0,85 |
| hero.nose | `#352B28` | nariz e contorno dos olhos | 0,55 |
| hero.eye | `#4A3224` | íris | 0,42 |
| accent.scarf | `#467C9E` | lenço de Miguel; reservado para motivo narrativo | 0,87 |
| city.asphalt | `#555D66` | asfalto | 0,95 |
| city.concrete | `#B6B2A5` | calçada e meio-fio | 0,92 |
| city.stuccoSand | `#E7D4AC` | reboco base | 0,94 |
| city.stuccoGreen | `#A6B69A` | casas em tom mineral | 0,95 |
| city.stuccoRose | `#D6998A` | casas secundárias | 0,95 |
| city.stuccoBlue | `#94B2C4` | casas secundárias | 0,95 |
| city.roof | `#95563D` | cerâmica | 0,90 |
| city.iron | `#596665` | grades/portões | 0,70 |
| foliage.sun | `#91AD5F` | folhagem ao sol | 0,92 |
| foliage.shadow | `#53754B` | parte sombreada de copa | 0,92 |
| soil.dust | `#C7A36E` | terreno e campo | 0,94 |
| atmosphere.sky | `#B5D9E5` | céu de manhã | — |
| atmosphere.storm | `#617D94` | céu ch03 | — |
| path.food | `#E8AE44` | trilha olfativa comida (ícone pão) | — |
| path.friend | `#5C9DBD` | trilha conhecida (ícone coração/pata) | — |
| path.rival | `#B9554C` | trilha territorial (ícone contorno de rosnado) | — |
| path.object | `#7CBA84` | trilha de objeto (ícone losango) | — |

## 3. Escala, convenções e leitura de gameplay

- Unidade: metros. Blender Z-up; GLB runtime Y-up, frente do personagem +Z; root grounded em (0,0,0), sem rotação extra; pivô da casa e poste no chão. Aplicar transform antes de exportar. Verificar conversão em viewer.
- Cão: altura no ombro 0,48 m, cabeça ~0,65 m, comprimento focinho–garupa 0,95 m e até cauda 1,27 m; largura do tronco 0,30 m. O volume do collider não deve incluir ponta das orelhas, focinho ou cauda; usar proxy apropriado definido em CAR-006. NPC caninos variam ±15%. Miguel ~1,35 m; adultos ~1,65–1,82 m.
- Câmera jogável de referência: alvo ~0,55–0,70 m acima do solo, posição mais alta ~1,8–2,4 m na distância ~3,4 m, FOV vertical ~60°. Ajustes de conforto e colisão pertencem ao agente Gameplay; sem motion blur como requisito.
- Carriageway 6 m, calçada 1,50 m de cada lado, meio-fio 0,12 m; faixas de passagem caminhável mín. 0,80 m; portal, beco estreito e corredores de faro precisam ser legíveis e não exigir saltos pixel-perfect.
- Malha modular: snap principal 1 m, submódulo 0,5 m; vagas 2,5 × 5 m; casas pequenas ~6 × 8 m, pé-direito 2,8 m e altura total 4,3 m. Portões 2,0–3,2 m; janelas 1,2 × 1,0 m; bancos 1,6 m; toldo 2,3 m. Props com bounds simples e hit proxy separado.
- Protagonista visível em corrida: mobília nunca bloqueia a leitura central; objetos menores que cabeça do cão precisam de ícone/halo por proximidade. Faro: linhas segmentadas/pequenos ícones em espaço de mundo, opacidade e tamanho por intensidade; nenhuma pista necessária pode ficar invisível por filtro.

## 4. Folha do protagonista (conceito original)

A silhueta é de um vira-lata esguio, amigável e esperto, pelagem cobre dourado sem pelagem volumosa. Corpo oblongado, dorso ligeiramente inclinado para a garupa, peito em cunha clara, olhos castanhos em expressão curiosa. Orelha esquerda levantada e dobrada na ponta; direita permanece flácida. Cabeça ~28% do comprimento corporal, patas compridas relativas ao tronco, marca irregular em gota clara no peito. Cauda sempre afunilada e curva para cima — não em espiral. O lenço azul entra em ch02 e permanece no arco principal; não usar coleira azul em ch01. Caminhada estável com quadris e escápulas acompanhando as patas, boca fechada em idle, respiração e cauda suaves. Durante bark, focinho abre e orelhas reagem; expressão evita antropomorfismo extremo.

- **Frente:** peito claro em gota assimétrica, nariz escuro no centro, olhar observador, diferença entre orelhas.
- **Perfil:** focinho discretamente longo, abdome recolhido, pescoço de largura média, escápula e garupa distintas; cauda curva.
- **Traseira:** coxas, raiz da cauda, dorsal levemente mais escuro.
- **Expressões:** curioso (cabeça inclinada), medo (orelhas baixas e cauda recolhida), alerta (peso adiantado), amizade (cauda abanando e boca entreaberta).
- **Rig hero:** osso raiz, pelvis/spine/chest/neck/head/jaw, patas anteriores/posteriores com 3 segmentos e foot control, tail 3–4 segmentos, ear L/R, olhos independentes opcionais. Clips nomeados idle/walk/trot/run/jump/land/bark/sniff/carry/sit/lie/react. Loop com contato estável e curvas suaves, sem root motion; transições e blend no CAR-010.
- **Referência procedural:** `assets/reference/caramelo-concept.py` gera uma maquete geométrica de volumes (sem textura, sem rig, não final, não utilizar como mesh aprovada). `caramelo-concept.jpg` quando render disponível demonstra proporção/cores. A aprovação depende de comparação com a silhueta e de iteração do proprietário.

![Maquete de volumes original — frente, 3/4 com lenço e perfil](../../assets/reference/caramelo-concept.jpg)

### Elenco
| Personagem | Forma/ícone | Paleta e traço exclusivo |
|---|---|---|
| Miguel | criança, 1,35 m, cabelo curto ondulado e mochila simples | camiseta lavanda apagada, shorts azul neutro, tênis claro; lenço liso azul como vínculo |
| Dona Lourdes | adulto mais velho, silhueta triangular e avental | turquesa apagado e creme, cabelo preso, postura firme e gesto de cuidado |
| Trovão | cão forte ligeiramente maior, envelhecido, focinho grisalho | pelagem cinza-chumbo e peito claro, cicatriz pequena NÃO gráfica; orelhas baixas |
| Júnior | jovem adulto, capacete arredondado e bolsa térmica genérica | colete vinho queimado e capacete areia, sem marca comercial |
| Figurantes | silhuetas variadas, escala 1,65–1,82 m | 4 cores de roupa reutilizadas, variação de pele/cabelo, acessórios próprios sem logos |

## 5. Cenário por região

| Região | Marcos visuais/props | Paleta |
|---|---|---|
| Vila | casas com muros baixos, portões de lâminas, caixas d'água, telhas, cachorro na calçada | reboco areia/menta, terra |
| Praça e padaria | padaria fictícia “Pão da Aurora”, balcão visível, pães e caixas de plástico, bancos, árvore de copa larga | creme, telhas quentes, sombra verde |
| Escola | fachada azul acinzentada e mural geométrico próprio | azul, areia |
| Feira | barracas com toldos, caixa de tomate, pastel e frutas, corredores legíveis | vermelho queimado, ocre, verde |
| Campo | terra batida, traves brancas e arquibancada baixa | ocre e verde |
| Córrego | ponte em concreto e guarda-corpo, margens de capim, água simples | verde fechado, cinza e água azul |
| Abrigo | galpão comunitário, cadeiras, cobertores, caixas de água | cinza azulado e detalhes quentes |

Iluminação dos capítulos: ch01 sol dourado; ch02 tarde solar com sombras longas; ch03 trovoada com céu frio e luz de janelas âmbar, poças sem simulação de reflexo caro; ch04 variabilidade e recolhimento; ch05 luz de abrigo quente e céu após chuva; epílogo amanhecer com contraste suave. No perfil baixo, desativar chuva massiva, reflexo e bloom; manter narrativa via cor e áudio original.

## 6. Kit modular e aquisição

Manifesto de planejamento: [`assets/manifests/art-catalog.json`](../../assets/manifests/art-catalog.json). Cada ID é único, tem dimensões, origem planejada, limite de triângulos, tipo de colisão e prioridade. **Todos os assets finais ainda são planned**; não apresentar exploração de referência como arquivo importado/licenciado.
- P0/protótipo: primitives procedural próprias (terreno, casa, moldura, porta, barraca, rua, árvore, cão-placeholder, NPC-placeholder). Sem aquisição externa; não cobrar créditos.
- P1/vertical slice: Caramelo definitivo e Miguel, Lourdes, Júnior, Trovão, moto genérica, pão, bola vermelha, rua, praça. Reutilizar materiais e geometria fora do eixo narrativo.
- P2/campanha: kits feira/escola/campo/ponte/abrigo; variações de clima e civil, não mundos novos sem reaproveitamento.
- Fonte externa elegível para validar mais tarde: modelos CC0 no [Poly Pizza/Quaternius](https://poly.pizza/m/2kUk0QqpCg), packs Kenney com licença conferida por versão, materiais de Poly Haven. Antes de download e commit, CAR-007 deve registrar licença, URL, autor, arquivo/hash e origem. Não há asset de terceiros adquirido neste trabalho.
- IA: quando autorizado, gerar conceito original multiview; guardar prompt/model/version/seed ou ID e termos de licença. Meshy/Tripo não são necessários para protótipo. Sem gastar crédito, token ou serviço pago.
- Ferramenta de produção local: Blender e script de automação; GLB com material compartilhado e baixo material count. Texturas da mesma família em atlas, LOD1 ~50% e LOD2 ~20% da referência; comparar visibilidade/silhueta e custo real no QA.

### Critérios de avaliação
1. Front/perfil/traseira preservam orelhas assimétricas, peito claro, cintura e cauda.
2. A câmera em movimento contínuo distingue personagem de asfalto e chão quente.
3. Bounds reais/LOD, número de materiais e tamanho de GLB são medidos pelo pipeline e não deduzidos de render.
4. Kit permite pelo menos três variações de casa com mesmas peças/materiais.
5. Acessibilidade: texto/ícone quando houver cheiro; palco de cinemática sem câmera tremendo; noite/chuva sem pistas ilegíveis.
6. O proprietário aprova a expressão, silhueta e paleta antes da finalização de CAR-009. Referência visual/proxy nunca é aprovação do modelo final.
