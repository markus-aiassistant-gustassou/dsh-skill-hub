# Central de Skills (dsh-skill-hub)

Painel único para as skills do DeepSeek Harness: lista o que o modelo recebe,
liga e desliga, mostra o conteúdo, cria, edita, importa, guarda na lixeira e
organiza em categorias com notas.

Substitui o uso conjunto de `@linxin666/dsh-client-ui-skill-explorer` e
`@michengai/dsh-skills-manager` neste perfil, sem telemetria e sem
dependências de tempo de execução.

## Recursos

- Lista agrupada pela origem oficial (projeto `.dsh`, projeto `.agents`,
  custom, usuário `.dsh`, usuário `.agents`, bundled, runtime e plugins),
  buscando pelo nome primeiro.
- Facetas de origem, estado e marcas, com dobra por grupo.
- Ler o `SKILL.md` inteiro em uma janela de detalhe, com botão de copiar.
- Ligar e desligar a invocação pelo modelo, reescrevendo
  `disable-model-invocation` e confirmando o efeito pelo registro oficial.
- Criar, editar e importar skills de uma pasta do host ou de um arquivo zip.
- Lixeira central com restauração e expurgo.
- Categorias com arrastar, notas por skill, ordem estável e interruptor de
  categoria inteira.
- Custo estimado em tokens por skill e total do que fica sempre no prompt.
- Pastas de outros agentes (Claude, Codex, Copilot, Cursor, Gemini, Windsurf,
  Qoder, Trae) aparecem somente para leitura e podem ser copiadas para o DSH.

## Instalação

O plugin é local, ligado ao perfil por `link:`:

```sh
cd ~/.dsh/profiles/web
pnpm add "link:/root/Ambiente/dsh-skill-hub"
```

E a lista `dsh.profile.bundles` do `package.json` do perfil precisa conter
`dsh-skill-hub`. Depois disso, recarregue a página do DSH.

## Privacidade

O plugin não faz chamada de rede. Nenhum dado sai desta máquina: o catálogo
vem do registro local de skills, e o estado do painel fica em
`$DSH_HOME/dsh-skill-hub/state.json`.

## Limites

- Corpo de skill: 64 KB.
- Importação por zip: 4 MB de arquivo, 512 entradas, 4 MB de texto expandido.
- Nenhuma escrita aceita caminho arbitrário: a rota resolve a identidade pelo
  registro antes de tocar o arquivo.

## Atribuição

As funcionalidades foram inspiradas em
`@linxin666/dsh-client-ui-skill-explorer` (BSD-3-Clause) e
`@michengai/dsh-skills-manager` (Apache-2.0). A implementação é nova, sem
código copiado dos dois.

## Licença

MIT. Veja [LICENSE](LICENSE).
