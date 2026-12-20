# Changelog

Enquanto a versão for 0.x, o formato do estado, das rotas e da interface ainda
pode mudar sem aviso. A versão 1.0 só entra quando o uso diário estiver
estável e o formato dos dados estiver congelado.

## 0.4.1

- Opção **Editar prompt** no menu da biblioteca do compositor, entre
  **Adicionar prompt** e **Remover prompt**: lista os prompts salvos, abre o
  formulário preenchido com nome e texto atuais e grava a alteração pelo novo
  op `update` do host, mantendo id e posição do prompt na lista. As mesmas
  validações do cadastro valem, com o nome do próprio prompt fora da checagem
  de duplicado.

## 0.4.0

- Biblioteca de prompts no compositor do DSH, com botão próprio na fileira
  esquerda do campo de mensagem. O menu nativo do DSH funciona em qualquer
  acesso à interface, inclusive no navegador e no app, e usa a API oficial do
  compositor para inserir texto sem enviar.
- Adicionar prompts com nome e texto de várias linhas, remover com confirmação
  e escolher quais skills aparecem no menu; escolher uma skill insere
  `/nome-da-skill ` no rascunho.
- Prompts e skills escolhidas ficam no host, em `prompts.json` separado do
  estado do painel, com gravação atômica, validação e recusa de arquivo
  corrompido sem sobrescrever.
- Três prompts iniciais gravados uma única vez no idioma ativo; remover todos
  nunca os recria.

## 0.3.0

- Interface no padrão de plugins do DSH: átomos nativos, selects com busca,
  abas nativas de categorias e de configurações, interruptor nativo, modais
  nativos, visualizador de log redimensionável e atalho de engrenagem para as
  configurações do bundle.
- Quatro dicionários de interface (`en`, `pt`, `es`, `zh`) e metadados
  localizáveis em `locale/`. A interface segue o idioma ativo do DSH; o
  seletor de idioma próprio saiu do cabeçalho.
- Página de configurações com abas Geral e Sobre; as pastas de outros agentes
  continuam num interruptor nativo.
- A descrição da skill aparece inteira na lista, sem o corte em duas linhas,
  e em telas estreitas os botões da linha passam para baixo para dar largura
  ao texto.

## 0.2.0

Primeira versão funcional completa, que substitui o skill-explorer e o
skills-manager neste perfil.

- Lista unificada a partir do registro oficial, com busca, facetas de origem,
  estado e marcas, dobra por grupo e seletor de workspace.
- Janela de detalhe com o `SKILL.md` inteiro, caminho, origem, custo em tokens
  e botão de copiar.
- Ligar e desligar com reescrita de `disable-model-invocation`, confirmação
  pelo registro e rollback quando o DSH não confirma.
- Criação em três destinos, edição em linha e importação de pasta ou zip com
  limites e recusas por entrada.
- Lixeira central com restauração e expurgo.
- Categorias com arrastar, filtro por categoria, reordenação, notas por skill
  e estado gravado em JSON atômico.
- Pastas de outros agentes somente para leitura.
- Sem telemetria e sem chamada de rede.

## 0.1.0

- Esqueleto do plugin: configuração, rota de saúde e linha na barra lateral.
