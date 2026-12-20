# Editar prompt na biblioteca do compositor: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adicionar a opção Editar prompt ao menu da biblioteca de prompts do compositor, espelhando o fluxo de Remover prompt, com formulário pré-preenchido e gravação no host.

**Architecture:** Novo op `update` em `applyPromptOp` (`lib/prompt-library.js`) valida id, exclui o próprio prompt da checagem de duplicado e preserva id e posição. No cliente (`client.js`), o formulário de adicionar vira compartilhado entre adicionar e editar, o menu ganha a tela `edit` análoga à `remove`, e a chave `promptEdit` entra nos quatro dicionários.

**Tech Stack:** JavaScript (ES modules no host, cliente via `__ModuleLoader__`), testes com `node --test`.

**Spec:** Desenho aprovado pelo usuário nesta sessão (submenu Editar prompt entre Adicionar e Remover; formulário pré-preenchido; mantém posição).

## Global Constraints

- Mesmas validações de nome e texto do `add` (vazio, tamanho, duplicado sem acento/caixa/espaços).
- Editar nunca recusa por limite de quantidade: o prompt editado já ocupa sua vaga.
- Chave nova de texto visível em `en`, `pt`, `es` e `zh`, sem placeholder.
- Versão do pacote sobe de 0.4.0 para 0.4.1, com entrada no CHANGELOG.

## Review Focus

- Editar mantendo o mesmo nome deve salvar (o próprio prompt não conta como duplicado).
- Renomear para o nome de outro prompt existente deve recusar com `duplicate`.
- Id inexistente ou vazio deve recusar sem alterar a biblioteca.
- O formulário de edição abre com nome e texto atuais, não vazios.
- Salvar edição volta à raiz do menu com a lista atualizada, como adicionar e remover.

---

### Task 1: Operação update no host

**Files:**
- Modify: `lib/prompt-library.js` (op `update` em `applyPromptOp`, perto de `remove`)
- Test: `test/prompt-library.test.mjs`

**Interfaces:**
- Consumes: `validatePrompt(name, text, existing)`, `CatalogError` com codes `bad-request`, `not-found`, `duplicate`.
- Produces: `applyPromptOp(state, { op: 'update', id, name, text })` devolve o estado com o prompt substituído no mesmo índice e mesmo id.

- [ ] **Step 1: Escrever o teste que falha**

Teste novo em `test/prompt-library.test.mjs`: após seed, `update` no id `2` com mesmo nome e texto novo mantém ids `['1','2','3']` e troca só o texto; renomear o id `2` para o nome do id `1` lança `duplicate`; id `99` lança `not-found`; id vazio lança `bad-request`.

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `node --test test/prompt-library.test.mjs`
Expected: FAIL porque `update` cai em operação desconhecida.

- [ ] **Step 3: Implementar o op `update`**

Localizar o índice pelo id normalizado como em `remove`; validar com `validatePrompt(input.name, input.text, state.prompts.filter((p) => p.id !== id))`; substituir `state.prompts[index]` por `{ id, ...valid }`.

- [ ] **Step 4: Rodar e confirmar a passagem**

Run: `node --test test/prompt-library.test.mjs`
Expected: PASS, arquivo inteiro verde.

### Task 2: Menu, formulário e textos no cliente

**Files:**
- Modify: `client.js` (dicionários, `PromptAddDialog`, `PromptLibraryEntry`)
- Test: `test/prompt-client.test.mjs`, `test/client.test.mjs` (paridade já existente)

**Interfaces:**
- Consumes: op `update` da Task 1; ícone `IconEditOutlineRegular` de `@deepseek-ai/dsh-client-ui-primitives/client`.
- Produces: item `action:edit` na raiz quando há prompts; tela `edit` com itens `edit:<id>`; formulário compartilhado com título `promptEdit` quando recebe prompt inicial.

- [ ] **Step 1: Escrever o teste que falha**

Em `test/prompt-client.test.mjs`: afirmar presença de `op: 'update'`, `action:edit`, prefixo `edit:` e titular `promptEdit` nos textos literais do cliente.

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `node --test test/prompt-client.test.mjs`
Expected: FAIL por ausência das marcas.

- [ ] **Step 3: Implementar**

Adicionar `promptEdit` nos quatro dicionários ao lado de `promptAdd`. Generalizar `PromptAddDialog` para receber prompt inicial opcional: sem prompt, título `promptAdd` e op `add`; com prompt, título `promptEdit`, campos preenchidos e op `update` com o id. Em `PromptLibraryEntry`: estado `pendingEdit`, tela `edit` no `buildMenuItems` espelhando `remove` (voltar, separador, rótulo, nomes), item `action:edit` com `IconEditOutlineRegular` entre adicionar e remover, e `handleSelect` para `action:edit` e `edit:<id>` fechando o menu e abrindo o formulário. Ao salvar, comportamento igual ao adicionar: fecha, atualiza a biblioteca e reabre o menu na raiz.

- [ ] **Step 4: Rodar a suíte inteira**

Run: `npm test`
Expected: PASS em todos os arquivos, incluindo paridade de dicionários.

### Task 3: Versão, auditoria, recarga ao vivo e publicação

**Files:**
- Modify: `package.json` (0.4.1), `CHANGELOG.md` (entrada 0.4.1)

- [ ] **Step 1: Subir versão e changelog**

- [ ] **Step 2: Auditoria do plugin**

Run: `node /root/.dsh/skills/dsh-plugin-standards/scripts/audit-plugin.mjs` sobre este plugin.
Expected: sem problemas novos atribuíveis à mudança; relatar o que restar.

- [ ] **Step 3: Recarregar ao vivo e conferir**

Desligar e religar `include:skill-hub` no `plugin_manager`, recarregar a página e conferir `/skill-hub/health` com a versão nova; abrir o menu de prompts e confirmar Editar prompt na captura.

- [ ] **Step 4: Publicar**

Commit, push para `markus-aiassistant-gustassou/dsh-skill-hub` após varredura de privacidade com código 0, e conferir hash local igual ao remoto.
