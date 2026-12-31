# CAR-008 — Santa Aurora (blockout procedural)

Entrada em `apps/game/src/world/regions/vila/index.ts` — `createVillage(app)`.
Os marcadores oficiais estão em `layout.ts`. A região mede 62 × 52 m, ruas cruzadas de 6,4 × 6,2 m e calçada de ~1,5 m. Geometria visual de meio-fio é decorativa e a simulação continua a y=0. A colisão é um AABB planar estático por prédio/obstáculo sólido; a ponte está aberta no eixo da rua. Não há collider para pequenos detalhes sem impacto (flores/pétalas, pintura, postes aéreos) além de volumes de base quando necessário.

- Oeste norte: Padaria Pão da Aurora, casas, canal e ponte.
- Leste norte: Praça das Mangueiras, fonte, bancos e abrigo.
- Oeste sul: casas, trilha cercada e terreno do Trovão.
- Leste sul: casas e feira de rua.
- Interseção central: travessias, rota da moto e ligação entre as regiões.

Iluminação externa é responsabilidade do composition root, seguindo art bible. Não inclui personagens, UI ou props de estado de gameplay. Geometria original procedural estática agregada por material + tier de sombra, sem assets pagos, texturas externas ou dezenas de milhares de instâncias. Letreiros são CanvasTextures locais de texto original. Arte final (CAR-014) e iluminação visual final pendentes de aprovação.
