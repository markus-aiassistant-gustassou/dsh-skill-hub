# Central de Skills (dsh-skill-hub)

Painel único para as skills do DeepSeek Harness: lista o que o modelo recebe,
liga e desliga, mostra o conteúdo, cria, edita, importa, guarda na lixeira e
organiza em categorias com notas.

Substitui o uso conjunto de `@linxin666/dsh-client-ui-skill-explorer` e
`@michengai/dsh-skills-manager` neste perfil. Sem telemetria, sem chamada de
rede e sem dependências de tempo de execução.

## O que ele faz

- **Lista unificada pela origem oficial**: projeto `.dsh/skills`, projeto
  `.agents/skills`, pastas customizadas, usuário `~/.dsh/skills`, usuário
  `~/.agents/skills`, embutidas do DSH, runtime e skills de plugins. O nome
  duplicado segue o mesmo rank que o modelo recebe.
- **Busca e filtros**: busca por nome e descrição (nome primeiro), facetas de
  origem, estado e marcas, dobra por grupo e seletor de workspace.
- **Detalhe**: lê o `SKILL.md` inteiro, mostra caminho, origem e custo
  estimado em tokens, com botão de copiar.
- **Ligar e desligar**: reescreve `disable-model-invocation` no arquivo,
  confirma o efeito no registro oficial e desfaz quando o DSH não confirma.
- **Criar, editar e importar**: formulário de criação em três destinos,
  edição em linha que preserva nome, local e estado de invocação, importação
  de pasta do host ou de arquivo `.zip`.
- **Lixeira**: exclusão vai para uma lixeira central com restauração e
  expurgo; nada é sobrescrito.
- **Categorias e notas**: crie categorias, arraste uma skill para uma delas,
  filtre por categoria, reordene e escreva uma nota por skill.
- **Biblioteca de prompts no compositor**: um botão na fileira esquerda do
  campo de mensagem abre o mesmo menu em qualquer acesso ao DSH, no navegador
  e no app. O menu lista os prompts salvos e as skills escolhidas, sem enviar
  nada: escolher um prompt insere o texto no rascunho e escolher uma skill
  insere `/nome-da-skill `. É possível adicionar prompts com nome e texto de
  várias linhas, editar nome e texto de prompts salvos, remover com confirmação e escolher, entre as skills que o
  usuário pode invocar na sessão, quais aparecem no menu. Os três prompts
  iniciais são gravados uma vez no idioma ativo e não voltam depois de
  removidos.
- **Pastas de outros agentes**: Claude Code, Codex, GitHub Copilot, Cursor,
  Google Antigravity, Windsurf, Qoder e Trae aparecem somente para leitura.
- **Custo em tokens**: estimativa por skill (descrição mais quando usar) e
  total do que fica sempre no prompt.
- **Idioma e configurações**: a interface segue o idioma ativo do DSH (inglês,
  português, espanhol e chinês). O botão de engrenagem no canto superior direito
  do cabeçalho abre a página do plugin no painel de Plugins, com abas Geral e
  Sobre e interruptor para as pastas de outros agentes.

## Instalação

O plugin é local, ligado ao perfil por `link:`.

```sh
cd ~/.dsh/profiles/web
pnpm add "link:/root/Ambiente/dsh-skill-hub"
```

A lista `dsh.profile.bundles` do `package.json` do perfil precisa conter
`dsh-skill-hub`. Depois, recarregue a página do DSH. A linha **Central de
Skills** aparece na barra lateral.

## Configuração

| Campo | Padrão | Uso |
| --- | --- | --- |
| `language` | `pt-BR` | campo legado aceito pelas rotas; a interface segue o idioma do DSH |
| `dataDir` | vazio | estado e lixeira; vazio usa `$DSH_HOME/dsh-skill-hub` |
| `extraAgents` | `true` | listar pastas de outros agentes, somente leitura |
| `extraAgentDirs` | `[]` | raízes extras `{ id, label, path }` |
| `createTargets` | usuário DSH, usuário agentes, projeto DSH | destinos do formulário |
| `maxBodyBytes` | `65536` | limite de uma skill |
| `trashKeepDays` | `0` | reservado para expurgo automático; zero mantém |

## Rotas

Todas sob `/skill-hub`, somente loopback (socket local, Host local e mesma
origem do navegador). Nenhuma rota aceita caminho arbitrário: a identidade é o
nome, e o caminho vem de uma nova resolução no registro oficial.

| Rota | Método | Uso |
| --- | --- | --- |
| `/health` | GET | sonda |
| `/list` | GET | catálogo com workspaces e grupos |
| `/read` | GET | corpo de uma skill |
| `/toggle` | POST | ligar ou desligar |
| `/create` | POST | criar |
| `/update` | POST | editar |
| `/import` | POST | importar pasta ou zip |
| `/delete` | POST | mover para a lixeira |
| `/trash` | GET | listar a lixeira |
| `/trash/restore` | POST | restaurar |
| `/trash/purge` | POST | apagar para sempre |
| `/state` | GET, POST | categorias, ordem e notas |
| `/prompt-library` | GET, POST | prompts e skills escolhidas; POST aceita `seed`, `add`, `remove`, `import` e `setSkills` |

## Onde ficam os dados

- Estado do painel: `$DSH_HOME/dsh-skill-hub/state.json`, gravado por troca
  atômica. Documento corrompido degrada para o estado vazio.
- Biblioteca de prompts e skills escolhidas:
  `$DSH_HOME/dsh-skill-hub/prompts.json`, gravado por troca atômica. Arquivo
  corrompido gera erro e não é sobrescrito nem reinicializado.
- Lixeira: `$DSH_HOME/dsh-skill-hub/trash/<id>/`, com `meta.json` e o conteúdo
  movido.

## Limites e recusas

- Corpo de skill: 64 KB.
- Importação por zip: 4 MB de arquivo, 512 entradas, 64 KB por `SKILL.md` e
  4 MB de texto expandido. Zip64, entrada cifrada, compressão desconhecida e
  caminho que escapa são recusados com o nome da entrada.
- Importação e criação nunca sobrescrevem: skill existente é pulada.
- Prompt: nome com até 60 caracteres, texto com até 10.000, no máximo 50
  prompts e nomes repetidos recusados sem diferenciar acentos, maiúsculas e
  espaços extras. A escolha de skills aceita até 200 nomes válidos.
- Skill ligada por symlink não é excluída.
- Skill embutida ou fornecida por plugin aparece com selo e sem interruptor,
  para não fingir um controle que o DSH não obedece.

## Privacidade

O plugin não faz chamada de rede. Nada sai desta máquina: o catálogo vem do
registro local de skills, e o estado fica em `$DSH_HOME/dsh-skill-hub`.

## Desenvolvimento

```sh
node --test test/*.test.mjs
```

Depois de mudar `client.js` ou o host, desligue e religue só a entrada do
plugin no gerenciador de plugins e recarregue a página. Nesta versão do DSH o
host também é recarregado ao religar a entrada; a rota `/skill-hub/health`
devolve `loadedAt` para conferir.

## Atribuição

As funcionalidades foram inspiradas em
`@linxin666/dsh-client-ui-skill-explorer` (BSD-3-Clause) e
`@michengai/dsh-skills-manager` (Apache-2.0). A implementação é nova, sem
código copiado dos dois.

## Licença

MIT. Veja [LICENSE](LICENSE).
