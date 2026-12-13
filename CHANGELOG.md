# Changelog

Enquanto a versão for 0.x, o formato do estado, das rotas e da interface ainda
pode mudar sem aviso. A versão 1.0 só entra quando o uso diário estiver
estável e o formato dos dados estiver congelado.

## 0.3.0

- Seletor de idioma no cabeçalho do painel (Português e English), com a
  escolha guardada no estado do host e no navegador.
- Botão de configurações que abre a página deste bundle no painel de Plugins
  do DSH, com seção própria para o idioma padrão e para as pastas de outros
  agentes.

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
