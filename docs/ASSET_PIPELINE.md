# Asset pipeline — criar, obter, validar
## Direção de arte
Stylized mid-poly, formas arredondadas, paleta terra/caramelo + verde tropical + azul do lenço, materiais PBR simples, golden hour/chuva contrastante. Silhueta original do cão; escala de câmera baixa, olhos expressivos sem anatomia impossível.
Kit modular: fachadas, muros, telhados, portas, portões, calçadas, pisos, poste, árvores, padaria, praça, banca, moto, bicicleta, objetos de feira, pães/bola/gravetos, terreno, ponte, abrigo. Modularidade e variantes de material evitam geração repetida. 
Personagens: Caramelo hero; Trovão e cães com rig reutilizável quando adequado; Miguel, Lourdes, Júnior e NPCs genéricos com poucos materiais.

## Estratégia por categoria
1. **Prontos/licenciados:** Quaternius (placeholder cachorro: https://poly.pizza/m/2kUk0QqpCg; pacote https://poly.pizza/bundle/Animated-Animal-Pack-ILAPXeUYiS), Poly Pizza, Kenney, Poly Haven. Verificar cada asset e licença, guardar origem e créditos; não copiar asset exclusivo de jogo. 
2. **Procedural:** ruas, calçadas, telhados, muros, variantes de casa e repetição; Blender Python ou modelagem própria.
3. **IA:** concept original (frente/lado/traseira), Meshy/Tripo para hero/itens distintivos. Não gastar sem autorização; ferramenta pode não estar disponível, usar fixture CC0/procedural. Meshy rigging quadrúpede documentado em https://docs.meshy.ai/en/api/v2/rigging; verificar API/CLI e permissões, não supor qualidade dos clips. [CLI](https://github.com/meshy-dev/meshy-cli), [case de automação](https://www.meshy.ai/blog/ai-agent-game-asset-pipeline), [Cookbook](https://github.com/meshy-dev/meshy-cookbook/blob/main/examples/13-image-to-threejs-character/README.md).

## Workflow e gates
- A: especificar prompt, conceito, silhueta, escala, necessidade de rig/colisão, orçamento; comparar opções prontas vs próprias.
- B: importar em Blender; pivô coerente, unidades em metros, UV/material, topologia, remover placas/duplicatas e corrigir normais/weights; source .blend preservado em storage adequado, não no runtime.
- C: rig quadrúpede e clips idle/walk/trot/run/jump/land/bark/sniff/carry/sit/lie/react; testar patas, poses e cauda/orelhas. Humanoide rig próprio; retarget só após compatibilidade.
- D: export GLB, validar escala e orientação, LOD e meshes proxy; reduzir texturas, atlas, meshopt/ktx2 ou alternativas suportadas; verificar decoder. glTF Transform (https://gltf-transform.dev/) com comandos registrados pelo CAR-007.
- E: manifesto valida, visualizador em engine (frente/lado/câmera jogável; animar), relatório de tamanho/materials/triângulos/clip/licença. Aprovação humana de hero e principais cenas.
- F: assets finalizados com nome estável, hash, cache e distribuição; placeholders separados/flagged; manter fontes e resultados reproduzíveis quando possível. Sem arquivos binários gigantes no Git: decidir LFS/CDN com Lead e aprovação; assets essenciais pequenos podem ser versionados.

## Budgets de triângulos (metas)
| Classe | LOD0 | Textura típica | Materiais |
|---|---:|---:|---:|
| Caramelo | 8k–15k | 1024 (até 2048 justificado) | <=3 |
| Cães NPC | 3k–8k | 512–1024 | <=2 |
| NPC humano | 4k–10k | 512–1024 | <=3 |
| Moto | 2k–5k | 512–1024 | <=2 |
| Casa modular | 1k–4k | atlas 512–1024 | <=2 |
| Árvore | 300–1500 | atlas 512 | <=2 |
| Prop pequeno | 50–500 | atlas 256–512 | 1 |
LOD1/2 meta ~50%/~20% quando visual preservar silhueta; testar. Orçamento por cena e total de texturas se mede no G1/G2, não apenas por modelo.

## Manifesto planejado (exemplo de esquema; sem representar asset adquirido)
```json
{
  "id": "character.caramelo",
  "status": "planned",
  "source": {"method": "original-or-licensed", "url": null, "license": null, "credit": null},
  "generation": {"provider": null, "model": null, "prompt": null, "taskId": null},
  "output": {"uri": null, "sha256": null, "bytes": 0, "triangles": 0, "materials": 0},
  "textures": [], "lod": [], "clips": [], "scale": "meters", "review": "pending"
}
```
Validar licença/URI/hash para status approved, ausência de segredo, compatibilidade, orçamento e animações. Rastrear alteração, custo, proveniência. Assets áudio originais ou licenciados, sem reproduzir música protegida. 
