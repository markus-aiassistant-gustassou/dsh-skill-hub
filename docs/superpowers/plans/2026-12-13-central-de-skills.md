# Central de Skills: plano de implementação

> **Para quem for mexer depois:** este documento registra as decisões do
> projeto. O código é a fonte da verdade; aqui ficam o porquê e a ordem das
> tarefas. Marque `[x]` ao concluir.

**Objetivo:** substituir o skill-explorer e o skills-manager por um plugin
local, próprio, que reúne o uso diário dos dois sem telemetria.

**Arquitetura:** host em JavaScript puro que publica rotas sob `/skill-hub`,
resolve o catálogo no registro oficial (`ctx.skills`), grava estado em JSON
atômico e move arquivos para uma lixeira central. Cliente em um único módulo
de UI, registrado em `sidebar.panellist` e `main`, usando React da tabela do
navegador e apenas tokens de tema.

**Tecnologia:** Node 22, ESM, `node:test`, nenhuma dependência de tempo de
execução (só `@deepseek-ai/schemastery` como peer).

## Constraints globais

- DSH 0.2.2-rc.5; Node maior ou igual a 22.
- Sem chamada de rede em tempo de execução.
- Toda escrita re-resolve a identidade no registro antes de tocar o arquivo.
- Limites: corpo 64 KB; zip 4 MB, 512 entradas, 64 KB por arquivo, 4 MB
  expandido.
- Texto visível via `t()`; pt-BR e inglês.
- Nenhuma cor fixa no cliente.

## Focos de revisão

1. Descrição em bloco literal (`description: |`) não pode ser achatada na
   edição. Coberto em `test/frontmatter.test.mjs`.
2. Interruptor que o provedor ignora precisa de rollback. Coberto em
   `test/mutations.test.mjs`.
3. Zip com `../`, zip64 ou entrada cifrada não pode criar arquivo. Coberto em
   `test/import.test.mjs`.
4. Restaurar com destino ocupado não pode sobrescrever. Coberto em
   `test/trash.test.mjs`.
5. Ações simultâneas na mesma skill não podem corromper o frontmatter. Coberto
   em `test/mutations.test.mjs`.

## Tarefas

- [x] **1. Esqueleto instalável.** `package.json`, `cordis.patch.yml`,
  `lib/config.js`, `/skill-hub/health`, painel vazio, instalação por
  `plugin_manager install_bundle` com `link:`.
- [x] **2. Frontmatter.** `lib/frontmatter.js`: leitura tolerante, reescrita
  que preserva o resto, validação da gramática oficial.
- [x] **3. Catálogo.** `lib/catalog.js`: `ctx.skills.list` por workspace, rank
  oficial, marcas, pastas de outros agentes e estimativa de tokens.
- [x] **4. Rotas de leitura.** `/list` e `/read`, barreira de loopback.
- [x] **5. Lista na interface.** Busca, facetas, dobra, detalhe e rodapé de
  tokens.
- [x] **6. Ligar e desligar.** `/toggle`, confirmação e rollback.
- [x] **7. Criar, editar e importar.** `/create`, `/update`, `/import` e
  `lib/zip.js` com limites.
- [x] **8. Lixeira.** `lib/trash.js`, `/delete`, `/trash*`, restauração e
  expurgo.
- [x] **9. Estado.** `lib/state.js`, `/state`, categorias, ordem e notas.
- [x] **10. Interface de organização.** Barra de categorias com arrastar,
  gerenciador, nota no detalhe e lixeira na interface.
- [x] **11. Acabamento.** README, CHANGELOG, versão 0.2.0, testes estáticos de
  i18n e de ausência de HTML injetado.
- [x] **12. Verificação ao vivo.** Suíte completa, Playwright pelo proxy,
  capturas de criar, editar, importar, ligar, excluir, restaurar e categorias.
- [x] **13. Remoção das referências.** Desinstalar o skill-explorer, conferir
  que o skills-manager continua fora e que nenhum resíduo ficou.
- [x] **14. Publicação.** Varredura de privacidade, repositório público e
  conferência de hashes.

## Decisões de projeto

- **Registro em vez de varredura própria.** O catálogo sai de
  `ctx.skills.list({ cwd })`, que é o que o modelo recebe. A varredura própria
  fica só para pastas de outros agentes.
- **Interruptor só para skill editável.** Skill embutida ou de plugin não tem
  arquivo do DSH para reescrever; mostrar um interruptor ali seria mentira.
- **Ausência de `disable-model-invocation` é "ligada".** Religar remove a
  chave, então desligar e religar devolve os bytes originais.
- **Lixeira central em `$DSH_HOME`.** Não polui as raízes de skill e permite
  restaurar com metadados completos.
- **Estado separado do catálogo.** Categorias e notas não tocam nos arquivos
  das skills; se o estado quebrar, as skills continuam intactas.

## Evidência de aceitação

- `node --test test/*.test.mjs`: 107 testes, 107 passando, código de saída 0.
- Painel com 31 skills, 4 grupos e total de 1.749 tokens sempre carregados.
- Criar, editar, importar, ligar e desligar, excluir, restaurar, expurgar,
  criar categoria, arrastar e anotar verificados na interface pelo proxy.
- Desligar e religar uma skill devolveu os bytes originais do arquivo.
- Remoção do skill-explorer: dependência e bundle ausentes, `node_modules`
  limpo, rota antiga 404 e nenhuma linha "Skill Center" na barra.
- `@michengai/dsh-skills-manager`: ausente do perfil, do lockfile e do
  `node_modules`; cache de metadados do pnpm removido.
- Varredura de privacidade: 0 achados, código de saída 0.
- Push para `main` com hashes local e remoto idênticos.

## Extensão 0.3.0

- Seletor de idioma no cabeçalho, com a escolha gravada no estado do host e no
  navegador. O padrão vem de `language` na configuração do plugin.
- Botão de configurações que abre a página do bundle no painel de Plugins
  (`pluginNavigation.openBundle`) e registra uma seção em
  `plugins.bundle.config` com idioma padrão e o interruptor das pastas de
  outros agentes. O interruptor vira um override no estado, lido pelo
  catálogo, para não exigir reinício.
