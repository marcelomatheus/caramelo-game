# Microbenchmark CAR-001

Fixture original procedural, não é asset final. Sem custos externos.

```sh
npm ci
# Opcional: regen GLB com Blender >=4.3:
# blender -b -t 1 --python make_fixture.py 
npm run build
npm run benchmark 
# Para browser próprio: CHROMIUM_PATH=/path/to/chromium npm run benchmark
```

O script abre Vite preview em 127.0.0.1:4174, roda 4 casos headless em contextos distintos, registra captura PNG e resultados JSON. Por padrão, @sparticuz/chromium extrai Chromium em /tmp sem baixar browser adicional. Em Linux com GPU real, adaptar a seleção de flags (SwiftShader força software). Não reproduzir as métricas como garantia de dispositivo real. A sessão WebGPU é contabilizada apenas se backend real for WebGPU. 
```sh
grep '^{"features"' /tmp/caramelo-benchmark.log > results.jsonl
```

O GLB foi gerado no Blender com geometria e rig próprios do projeto. O código, fixture e screenshots são criações deste projeto e não dependem de modelos de terceiros. Não carregar nenhuma dessas dependências no bundle do jogo.
