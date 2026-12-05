# Abissais: Batalha nas Profundezas

Jogo de monstros com combate por turnos ambientado no fundo do mar. Inspirado em Summoners War e Digimon World 2/3: recrute criaturas das profundezas e leve-as para a batalha.

Feito sem engine: **TypeScript + Canvas 2D**, empacotado com **Vite**.

## Como rodar

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes do motor de combate
npm run build    # checa tipos e gera dist/
```

## Como jogar

- A **barra de ataque** (linha azul sob a vida) enche de acordo com a velocidade. Quem enche primeiro age. O topo da tela mostra os próximos turnos.
- No seu turno, escolha uma habilidade (clique ou teclas **1-3**) e clique no alvo destacado.
- Habilidades fortes têm **recarga** em turnos.
- **AUTO** deixa a IA jogar por você (tecla **A**). **VELOC.** acelera as animações.

### Elementos

| Elemento | Forte contra |
| --- | --- |
| Maré | Magma |
| Magma | Corrente |
| Corrente | Maré |
| Luz | Abismo |
| Abismo | Luz |

Com vantagem: +30% de dano e +15% de chance de crítico. Com desvantagem: −15% de dano e 50% de chance de acerto "de raspão" (−30%, sem crítico).

### Efeitos

Bônus: ATK+, DEF+, VEL+, Regeneração. Penalidades: ATK−, DEF−, Lentidão, Atordoamento, Veneno (5% da vida por turno, acumula). Efeitos nocivos podem ser resistidos (RES do alvo − PRE do atacante, mínimo de 15%).

## Arquitetura

```
src/
  core/      Regras puras, sem DOM nem Canvas (testáveis)
    types.ts     tipos de monstros, atributos, habilidades e efeitos
    battle.ts    motor: barra de ataque, turnos, dano, efeitos, vitória
    elements.ts  vantagens elementais
    effects.ts   buffs/debuffs e atributos efetivos
    ai.ts        IA dos inimigos (e do modo automático)
    rng.ts       aleatoriedade com semente (replays e testes)
  data/      Conteúdo: só dados
    monsters.ts  bestiário
    skills.ts    habilidades
  render/    Desenho em Canvas (cenário, criaturas, componentes de UI)
  game/      Cenas que ligam o motor à tela (BattleScene)
  main.ts    loop do jogo e entrada
tests/       testes do motor (Vitest)
```

O motor resolve cada ação na hora e devolve uma lista de **eventos** (`damage`, `heal`, `effectApplied`, `death`...). A cena só reproduz esses eventos com animações. Assim, regras e visual evoluem separados, e o mesmo motor serve para simulações, IA e testes.

### Como adicionar conteúdo

- **Nova habilidade:** adicione uma entrada em `src/data/skills.ts` combinando ações (`damage`, `heal`, `effect`, `attackBar`, `cleanse`).
- **Novo monstro:** adicione em `src/data/monsters.ts` com elemento, atributos, ids de habilidades e aparência (`look.shape`).
- **Nova forma visual:** adicione uma função em `SHAPES` em `src/render/monsterArt.ts`.
- **Novo efeito:** adicione o tipo em `types.ts`, as informações em `effects.ts` e, se precisar de lógica própria, trate em `battle.ts`.

## Próximos passos sugeridos

- Tela de montagem de time e coleção de monstros
- Recrutamento (invocação) e progressão: níveis, evolução, despertar
- Mapa de exploração subaquático com áreas e ondas de inimigos
- Habilidades passivas (líder e passivas de monstro)
- Salvamento local (localStorage)
