# CAR-007 — Pipeline GLB local, sem API paga

Requisitos: Node 24+ (Node 24 LTS no desenvolvimento). Inspeção, manifesto, validação e testes são implementados usando módulos nativos do Node: **não requerem instalação adicional nem rede**. Para otimizar, instalar uma vez a ferramenta opcional abaixo; ela mantém dependências e lockfile próprios fora dos globs do workspace e não é carregada pelo jogo.

## Fluxo

1. Exportar GLB autocontido do Blender em metros, eixo vertical +Y, frente +Z, clips com nomes únicos, verificar pivôs e skin manualmente. A geração original do proxy pode ser reproduzida em `benchmarks/renderers/make_fixture.py`.
2. Inspecionar arquivo e registrar SHA256, bytes, triângulos de topologias TRIANGLES/STRIP/FAN, vértices por primitiva, materiais, skins, nomes de clips, extensões obrigatórias, texturas embutidas PNG/JPEG/KTX2/WebP e dimensões reconhecidas:

```sh
node packages/asset-pipeline/cli.mjs inspect benchmarks/renderers/public/dog-proxy.glb
```

3. Gerar o manifesto de um GLB original como **prototype**, numa pasta já existente, sem sobrescrever manifesto anterior:

```sh
node packages/asset-pipeline/cli.mjs manifest benchmarks/renderers/public/dog-proxy.glb fixture.exemplo 'Original project material; no third-party inputs' 'Caramelo project' original-procedural assets/manifests/fixtures/exemplo.json
```

Para licença externa, usar manifesto manual com `source.method` não original, URL HTTPS de origem, licença verificada, créditos e metadados; conferir termos comerciais/redistribuição antes de aprovar. A ferramenta não é um parecer de direitos/licença e não adquire arquivos. Metadados desconhecidos/não resolvidos e assets sem licença são rejeitados.

4. Opcional: editar manifesto para especificar budgets reais (`maxBytes`, `maxTriangles`, `maxMaterials`, `maxTextureSize`, `requiredClips`, `requireSkin`, `allowedExtensions`). Validar o Manifesto GLB:

```sh
node packages/asset-pipeline/cli.mjs validate assets/manifests/fixtures/dog-proxy.json
node --test packages/asset-pipeline/pipeline.node-check.mjs
```

A validação retorna 1 e diagnóstico para licença/origem/créditos ausentes ou indefinidos, arquivo ausente, traversal/symlink externo, GLB corrompido, bytes/hash/triângulos/materiais/clips/texturas divergentes, extensão proibida ou budget violado. `planned` e `reference-only` são estados válidos no catálogo de arte, **não** assets GLB utilizáveis. `approved` requer aprovação humana e metadados coerentes, não é emitido automaticamente. LODs são opcionais, cada LOD contém `output`, `budget`, `clips` validados; geração de LOD para skinned mesh deve ser revisada por artista para não perder pesos.

5. Otimização opcional, preservando fonte. Instalar ferramentas com npm e lockfile próprio:

```sh
cd tools/validation/asset-optimizer && npm ci && cd ../../..
node packages/asset-pipeline/cli.mjs optimize benchmarks/renderers/public/dog-proxy.glb /tmp/dog-proxy-optimized.glb
node packages/asset-pipeline/cli.mjs optimize benchmarks/renderers/public/dog-proxy.glb /tmp/dog-proxy-meshopt.glb --meshopt
```

Default executa dedup, weld, resample e prune por glTF Transform 4.5.1; recusa otimização in-place e verifica contagem de skins e os nomes de clips. Opt-in Meshopt (Meshoptimizer 1.3.0) quantiza/comprime geometria com extensões EXT_meshopt_compression e KHR_mesh_quantization. **Não publicar GLB Meshopt no runtime antes de configurar/validar decoder e suporte na engine**; não remover GLB base. Compressão KTX2 ainda não é executada: dimensões são inspecionadas, encoder ausente nesta implementação. Não prometer um tamanho ou render de asset final pelo fixture.

Medida real do proxy original: 146336 bytes, 1176 triângulos, 1 skin/clip run. GlTF Transform default: 124164 bytes (15.15% a menos); Meshopt: 31220 bytes (78.66% a menos), com 1176 triângulos/skin e clip preservados. Os resultados não equivalem à qualidade visual de uma animação final.

Limites: parser estrutural e orçamentos (não Khronos glTF Validator completo, não testa todos acessores/skin weights, não infere unidades/pivôs ou licença), sem IA/API paga, sem geração automática de LOD, sem encoder KTX2. A checagem de triângulos conta geometria de cada mesh uma vez, não instâncias na cena. Antes de aprovar hero, revisar todas as poses/LOD e testar import e animação no jogo.  
