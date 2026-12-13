/**
 * Central de Skills: uma linha na barra lateral e uma página própria.
 *
 * A página lista as skills que o modelo realmente recebe, agrupadas pela origem
 * oficial, com busca, filtros, dobra por grupo, detalhe e custo estimado em
 * tokens. Criar, editar, importar, lixeira e categorias entram nas próximas
 * etapas deste arquivo.
 *
 * A renderização usa apenas os tokens de tema do host (`--dsw-alias-*`), então
 * claro e escuro seguem a interface. Nenhum pacote de cliente é importado:
 * React vem da tabela de módulos do navegador.
 *
 * @module dsh-skill-hub/client
 */

window.__ModuleLoader__.load({
  id: 'dsh-skill-hub',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    /** Namespace de tradução deste plugin. */
    const NS = 'skill-hub';
    /** Identificador da linha e da página. */
    const PANEL_ID = 'skill-hub';
    /** Prefixo das rotas do host. */
    const BASE = '/skill-hub';
    /** Chave das preferências de visualização no navegador. */
    const VIEW_KEY = 'dsh-skill-hub:view';
    /** Preferência de idioma do painel, por navegador. */
    const LANG_KEY = 'dsh-skill-hub:language';
    /** Nome do pacote no perfil; o botão de configurações abre a página dele. */
    const PACKAGE_NAME = 'dsh-skill-hub';

    const en = {
      panel: 'Central de Skills',
      title: 'Central de Skills',
      subtitle: 'The skills the model receives, by source, with the controls to manage them.',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      loading: 'Loading…',
      emptyTitle: 'No skill loaded yet',
      emptyHint: 'Create a skill under ~/.dsh/skills or .dsh/skills and it appears here.',
      emptyFiltered: 'No skill matches these filters.',
      clearFilters: 'Clear filters',
      errorTitle: 'Could not load the skill list',
      retry: 'Try again',
      version: 'Version {value}',
      versionLabel: 'Version',
      search: 'Search skills',
      searchPlaceholder: 'Name or description',
      clearSearch: 'Clear search',
      filters: 'Filters',
      filtersActive: '{count} active',
      workspace: 'Workspace',
      source: 'Source',
      state: 'State',
      stateAll: 'All',
      stateOn: 'On',
      stateOff: 'Off',
      marks: 'Marks',
      markPlugin: 'Provided by plugin',
      markNoFile: 'No local file',
      markLinked: 'Symlinked',
      markReadonly: 'Read-only',
      markExtra: 'Other agent',
      skillsCount: '{count} skills',
      skillsCountOne: '1 skill',
      tokensTotal: '≈ {value} tokens always loaded',
      tokensBadge: '≈ {value} tok',
      disabled: 'Off',
      detail: 'Details',
      close: 'Close',
      copyBody: 'Copy content',
      copied: 'Copied',
      path: 'Path',
      group: 'Group',
      noPath: 'No file on disk',
      detailError: 'Could not read this skill',
      bodyEmpty: 'This skill has no body.',
      groupProjectDsh: 'Project .dsh/skills',
      groupProjectAgents: 'Project .agents/skills',
      groupCustom: 'Custom folders',
      groupUserDsh: 'User ~/.dsh/skills',
      groupUserAgents: 'User ~/.agents/skills',
      groupRuntime: 'Runtime',
      groupBundled: 'Bundled with DSH',
      groupPlugin: 'Provided by plugin',
      groupOther: 'Other sources',
      groupExtra: '{agent} (read-only)',
      workspaceLabel: 'Workspace {value}',
      allWorkspaces: 'All workspaces',
      incomplete: 'Part of the catalog could not be read; the list may be missing skills.',
      newSkill: 'New skill',
      importSkill: 'Import',
      edit: 'Edit',
      createTitle: 'New skill',
      editTitle: 'Edit skill',
      importTitle: 'Import skills',
      fieldName: 'Name',
      fieldDescription: 'Description',
      fieldWhenToUse: 'When to use',
      fieldBody: 'Content',
      fieldTarget: 'Create in',
      nameHint: 'lowercase, numbers and hyphen',
      cancel: 'Cancel',
      save: 'Save',
      saving: 'Saving…',
      importing: 'Importing…',
      importDir: 'A folder on this computer',
      importZip: 'A .zip file',
      importDirPath: 'Folder path',
      importZipFile: 'Archive',
      chooseFile: 'Choose file',
      noFile: 'No file selected',
      resultCreated: 'Created',
      resultSkipped: 'Skipped',
      resultRefused: 'Refused',
      importSummary: '{created} created, {skipped} skipped, {refused} refused',
      targetUserDsh: 'User ~/.dsh/skills',
      targetUserAgents: 'User ~/.agents/skills',
      targetProjectDsh: 'Project .dsh/skills',
      reasonNoFrontmatter: 'no frontmatter',
      reasonBadName: 'invalid name',
      reasonNoDescription: 'no description',
      reasonBadInvocation: 'invalid invocation value',
      reasonTooLarge: 'over the size limit',
      reasonExists: 'already exists',
      reasonDuplicate: 'duplicated in the import',
      reasonUnsafePath: 'unsafe path',
      reasonZip64: 'zip64 is not supported',
      reasonEncrypted: 'encrypted entry',
      reasonUnsupportedMethod: 'unsupported compression',
      reasonInvalid: 'invalid content',
      saved: 'Saved',
      importDone: 'Import finished',
      requiredFields: 'Name and description are required.',
      settings: 'Settings',
      language: 'Language',
      settingsMissing: 'The plugin panel is not available here. Open Plugins in the sidebar and choose Central de Skills.',
      settingsTitle: 'Central de Skills settings',
      settingsLanguage: 'Default language',
      settingsExtraAgents: 'Show skills from other agents (read-only)',
      settingsExtraHint: 'Claude Code, Codex, GitHub Copilot, Cursor, Google Antigravity, Windsurf, Qoder and Trae.',
      settingsDataDir: 'Data folder',
      settingsLimit: 'Limit per skill',
      settingsNote: 'Custom folders and creation targets are set in the profile patch.',
      settingsSaved: 'Saved',
      settingsError: 'Could not save',
      trash: 'Trash',
      deleteSkill: 'Delete',
      deleteTitle: 'Delete skill',
      deleteConfirm: 'Move "{name}" to the trash? You can restore it later.',
      confirm: 'Confirm',
      restore: 'Restore',
      purge: 'Delete forever',
      purgeAgain: 'Click again to confirm',
      restored: 'Restored',
      purged: 'Deleted forever',
      emptyTrash: 'The trash is empty.',
      trashHint: 'Deleted skills stay here until you delete them forever.',
      categories: 'Categories',
      newCategory: 'New category',
      categoryName: 'Category name',
      allSkills: 'All',
      uncategorized: 'Uncategorized',
      manageCategories: 'Manage categories',
      moveUp: 'Move up',
      moveDown: 'Move down',
      deleteCategory: 'Delete category',
      deleteCategoryConfirm: 'Delete this category? The skills stay, without a category.',
      category: 'Category',
      note: 'Note',
      saveNote: 'Save note',
      noteSaved: 'Note saved',
      dragHint: 'Drag a skill onto a category to file it.',
      createCategory: 'Create',
    };

    const ptBR = {
      panel: 'Central de Skills',
      title: 'Central de Skills',
      subtitle: 'As skills que o modelo recebe, por origem, com os controles para gerenciá-las.',
      refresh: 'Atualizar',
      refreshing: 'Atualizando…',
      loading: 'Carregando…',
      emptyTitle: 'Nenhuma skill carregada ainda',
      emptyHint: 'Crie uma skill em ~/.dsh/skills ou em .dsh/skills e ela aparece aqui.',
      emptyFiltered: 'Nenhuma skill combina com esses filtros.',
      clearFilters: 'Limpar filtros',
      errorTitle: 'Não foi possível carregar a lista de skills',
      retry: 'Tentar de novo',
      version: 'Versão {value}',
      versionLabel: 'Versão',
      search: 'Buscar skills',
      searchPlaceholder: 'Nome ou descrição',
      clearSearch: 'Limpar busca',
      filters: 'Filtros',
      filtersActive: '{count} ativos',
      workspace: 'Workspace',
      source: 'Origem',
      state: 'Estado',
      stateAll: 'Todas',
      stateOn: 'Ligadas',
      stateOff: 'Desligadas',
      marks: 'Marcas',
      markPlugin: 'Fornecida por plugin',
      markNoFile: 'Sem arquivo local',
      markLinked: 'Link simbólico',
      markReadonly: 'Somente leitura',
      markExtra: 'Outro agente',
      skillsCount: '{count} skills',
      skillsCountOne: '1 skill',
      tokensTotal: '≈ {value} tokens sempre carregados',
      tokensBadge: '≈ {value} tok',
      disabled: 'Desligada',
      detail: 'Detalhes',
      close: 'Fechar',
      copyBody: 'Copiar conteúdo',
      copied: 'Copiado',
      path: 'Caminho',
      group: 'Grupo',
      noPath: 'Sem arquivo no disco',
      detailError: 'Não foi possível ler esta skill',
      bodyEmpty: 'Esta skill não tem corpo.',
      groupProjectDsh: 'Projeto .dsh/skills',
      groupProjectAgents: 'Projeto .agents/skills',
      groupCustom: 'Pastas customizadas',
      groupUserDsh: 'Usuário ~/.dsh/skills',
      groupUserAgents: 'Usuário ~/.agents/skills',
      groupRuntime: 'Runtime',
      groupBundled: 'Embutidas no DSH',
      groupPlugin: 'Fornecidas por plugin',
      groupOther: 'Outras origens',
      groupExtra: '{agent} (somente leitura)',
      workspaceLabel: 'Workspace {value}',
      allWorkspaces: 'Todos os workspaces',
      incomplete: 'Parte do catálogo não pôde ser lida; a lista pode estar incompleta.',
      newSkill: 'Nova skill',
      importSkill: 'Importar',
      edit: 'Editar',
      createTitle: 'Nova skill',
      editTitle: 'Editar skill',
      importTitle: 'Importar skills',
      fieldName: 'Nome',
      fieldDescription: 'Descrição',
      fieldWhenToUse: 'Quando usar',
      fieldBody: 'Conteúdo',
      fieldTarget: 'Criar em',
      nameHint: 'minúsculas, números e hífen',
      cancel: 'Cancelar',
      save: 'Salvar',
      saving: 'Salvando…',
      importing: 'Importando…',
      importDir: 'Uma pasta neste computador',
      importZip: 'Um arquivo .zip',
      importDirPath: 'Caminho da pasta',
      importZipFile: 'Arquivo',
      chooseFile: 'Escolher arquivo',
      noFile: 'Nenhum arquivo escolhido',
      resultCreated: 'Criadas',
      resultSkipped: 'Puladas',
      resultRefused: 'Recusadas',
      importSummary: '{created} criadas, {skipped} puladas, {refused} recusadas',
      targetUserDsh: 'Usuário ~/.dsh/skills',
      targetUserAgents: 'Usuário ~/.agents/skills',
      targetProjectDsh: 'Projeto .dsh/skills',
      reasonNoFrontmatter: 'sem frontmatter',
      reasonBadName: 'nome inválido',
      reasonNoDescription: 'sem descrição',
      reasonBadInvocation: 'valor de invocação inválido',
      reasonTooLarge: 'acima do limite de tamanho',
      reasonExists: 'já existe',
      reasonDuplicate: 'duplicada na importação',
      reasonUnsafePath: 'caminho inseguro',
      reasonZip64: 'zip64 não é suportado',
      reasonEncrypted: 'entrada cifrada',
      reasonUnsupportedMethod: 'compressão não suportada',
      reasonInvalid: 'conteúdo inválido',
      saved: 'Salvo',
      importDone: 'Importação concluída',
      requiredFields: 'Nome e descrição são obrigatórios.',
      settings: 'Configurações',
      language: 'Idioma',
      settingsMissing: 'O painel de plugins não está disponível aqui. Abra Plugins na barra lateral e escolha Central de Skills.',
      settingsTitle: 'Configurações da Central de Skills',
      settingsLanguage: 'Idioma padrão',
      settingsExtraAgents: 'Mostrar skills de outros agentes (somente leitura)',
      settingsExtraHint: 'Claude Code, Codex, GitHub Copilot, Cursor, Google Antigravity, Windsurf, Qoder e Trae.',
      settingsDataDir: 'Pasta de dados',
      settingsLimit: 'Limite por skill',
      settingsNote: 'Pastas customizadas e destinos de criação ficam no patch do perfil.',
      settingsSaved: 'Salvo',
      settingsError: 'Não foi possível salvar',
      trash: 'Lixeira',
      deleteSkill: 'Excluir',
      deleteTitle: 'Excluir skill',
      deleteConfirm: 'Mover "{name}" para a lixeira? Dá para restaurar depois.',
      confirm: 'Confirmar',
      restore: 'Restaurar',
      purge: 'Apagar para sempre',
      purgeAgain: 'Clique de novo para confirmar',
      restored: 'Restaurada',
      purged: 'Apagada para sempre',
      emptyTrash: 'A lixeira está vazia.',
      trashHint: 'Skills excluídas ficam aqui até você apagar para sempre.',
      categories: 'Categorias',
      newCategory: 'Nova categoria',
      categoryName: 'Nome da categoria',
      allSkills: 'Todas',
      uncategorized: 'Sem categoria',
      manageCategories: 'Gerenciar categorias',
      moveUp: 'Subir',
      moveDown: 'Descer',
      deleteCategory: 'Excluir categoria',
      deleteCategoryConfirm: 'Excluir esta categoria? As skills continuam, sem categoria.',
      category: 'Categoria',
      note: 'Nota',
      saveNote: 'Salvar nota',
      noteSaved: 'Nota salva',
      dragHint: 'Arraste uma skill para uma categoria para guardá-la.',
      createCategory: 'Criar',
    };

    const GROUP_KEYS = {
      'project-dsh': 'groupProjectDsh',
      'project-agents': 'groupProjectAgents',
      custom: 'groupCustom',
      'user-dsh': 'groupUserDsh',
      'user-agents': 'groupUserAgents',
      runtime: 'groupRuntime',
      bundled: 'groupBundled',
      'other:plugin': 'groupPlugin',
    };

    const EXTRA_LABELS = {
      claude: 'Claude Code',
      codex: 'Codex',
      copilot: 'GitHub Copilot',
      cursor: 'Cursor',
      gemini: 'Google Antigravity',
      windsurf: 'Windsurf',
      qoder: 'Qoder',
      trae: 'Trae',
    };

    /** Grupos que já nascem abertos na primeira visita. */
    const OPEN_BY_DEFAULT = new Set(['project-dsh', 'project-agents', 'custom', 'user-dsh', 'user-agents']);

    /** Idioma escolhido neste navegador, quando válido. */
    function storedLanguage() {
      try {
        const value = localStorage.getItem(LANG_KEY);
        return value === 'en' || value === 'pt-BR' ? value : undefined;
      } catch {
        return undefined;
      }
    }

    /** Traduz uma chave no idioma escolhido, com português como reserva. */
    function translate(language, key) {
      const dict = language === 'en' ? en : ptBR;
      const value = dict[key];
      return value === undefined ? ptBR[key] ?? key : value;
    }

    const styles = {
      page: {
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        minHeight: '100%',
        padding: '20px 24px 28px',
        color: 'var(--dsw-alias-label-primary)',
        background: 'var(--dsw-alias-bg-base)',
        boxSizing: 'border-box',
        overflow: 'auto',
      },
      header: {
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: '16px',
      },
      title: { margin: 0, fontSize: '20px', fontWeight: 600 },
      subtitle: {
        margin: '6px 0 0',
        fontSize: '13px',
        lineHeight: 1.5,
        color: 'var(--dsw-alias-label-secondary)',
        maxWidth: '66ch',
      },
      headerActions: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' },
      buttonIcon: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        color: 'var(--dsw-alias-label-primary)',
        borderRadius: '8px',
        padding: '6px 12px',
        fontSize: '13px',
        cursor: 'pointer',
      },
      button: {
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        color: 'var(--dsw-alias-label-primary)',
        borderRadius: '8px',
        padding: '6px 12px',
        fontSize: '13px',
        cursor: 'pointer',
      },
      buttonSmall: {
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'transparent',
        color: 'var(--dsw-alias-label-secondary)',
        borderRadius: '6px',
        padding: '2px 8px',
        fontSize: '12px',
        cursor: 'pointer',
      },
      toolbar: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        flexWrap: 'wrap',
      },
      input: {
        flex: '1 1 240px',
        minWidth: '200px',
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        color: 'var(--dsw-alias-label-primary)',
        borderRadius: '8px',
        padding: '7px 10px',
        fontSize: '13px',
      },
      select: {
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        color: 'var(--dsw-alias-label-primary)',
        borderRadius: '8px',
        padding: '7px 10px',
        fontSize: '13px',
        maxWidth: '260px',
      },
      facetBar: {
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        borderRadius: '10px',
        padding: '10px 12px',
        fontSize: '12px',
        color: 'var(--dsw-alias-label-secondary)',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      },
      facetRow: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' },
      facetLabel: { minWidth: '64px', fontWeight: 600, color: 'var(--dsw-alias-label-secondary)' },
      facetOption: { display: 'inline-flex', alignItems: 'center', gap: '5px' },
      summary: {
        cursor: 'pointer',
        fontWeight: 600,
        color: 'var(--dsw-alias-label-secondary)',
      },
      list: { display: 'flex', flexDirection: 'column', gap: '16px' },
      group: {
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        borderRadius: '12px',
        overflow: 'hidden',
      },
      groupHeader: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '10px 14px',
        background: 'var(--dsw-alias-bg-layer-2)',
      },
      groupTitle: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        border: 'none',
        background: 'transparent',
        color: 'var(--dsw-alias-label-primary)',
        fontSize: '13px',
        fontWeight: 600,
        cursor: 'pointer',
        padding: 0,
      },
      groupCount: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)' },
      row: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: '12px',
        padding: '10px 14px',
        borderTop: '1px solid var(--dsw-alias-border-l1)',
      },
      rowOff: { opacity: 0.62 },
      rowMain: { flex: 1, minWidth: 0 },
      rowName: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        flexWrap: 'wrap',
        fontSize: '13px',
        fontWeight: 600,
      },
      rowDescription: {
        margin: '4px 0 0',
        fontSize: '12.5px',
        lineHeight: 1.5,
        color: 'var(--dsw-alias-label-secondary)',
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      },
      badge: {
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '999px',
        padding: '1px 7px',
        fontSize: '11px',
        color: 'var(--dsw-alias-label-secondary)',
        background: 'var(--dsw-alias-bg-base)',
        whiteSpace: 'nowrap',
      },
      badgeOff: {
        border: '1px solid var(--dsw-alias-state-error-primary)',
        color: 'var(--dsw-alias-state-error-primary)',
        borderRadius: '999px',
        padding: '1px 7px',
        fontSize: '11px',
        whiteSpace: 'nowrap',
      },
      rowActions: { display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 },
      switchTrack: {
        position: 'relative',
        width: '34px',
        height: '18px',
        borderRadius: '999px',
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-border-l2)',
        cursor: 'pointer',
        padding: 0,
        flexShrink: 0,
      },
      switchTrackOn: { background: 'var(--dsw-alias-brand-primary)' },
      switchKnob: {
        position: 'absolute',
        top: '2px',
        left: '2px',
        width: '12px',
        height: '12px',
        borderRadius: '50%',
        background: 'var(--dsw-alias-bg-layer-1)',
        transition: 'left 120ms',
      },
      switchKnobOn: { left: '18px' },
      notice: {
        border: '1px solid var(--dsw-alias-state-error-primary)',
        color: 'var(--dsw-alias-state-error-primary)',
        borderRadius: '8px',
        padding: '8px 10px',
        fontSize: '12px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '8px',
      },
      card: {
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        borderRadius: '12px',
        padding: '20px',
      },
      emptyTitle: { margin: 0, fontSize: '15px', fontWeight: 600 },
      emptyHint: {
        margin: '6px 0 0',
        fontSize: '13px',
        color: 'var(--dsw-alias-label-secondary)',
      },
      footer: {
        fontSize: '12px',
        color: 'var(--dsw-alias-label-tertiary)',
        display: 'flex',
        gap: '12px',
        flexWrap: 'wrap',
      },
      warning: {
        border: '1px solid var(--dsw-alias-border-l2)',
        background: 'var(--dsw-alias-bg-layer-2)',
        color: 'var(--dsw-alias-label-secondary)',
        borderRadius: '8px',
        padding: '8px 10px',
        fontSize: '12px',
      },
      overlay: {
        position: 'fixed',
        inset: 0,
        background: 'var(--dsw-alias-bg-base)',
        opacity: 0.72,
        zIndex: 40,
      },
      dialog: {
        position: 'fixed',
        top: '6vh',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(920px, 92vw)',
        maxHeight: '86vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--dsw-alias-bg-layer-1)',
        color: 'var(--dsw-alias-label-primary)',
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '14px',
        zIndex: 41,
        boxShadow: '0 18px 50px var(--dsw-alias-border-l2)',
        overflow: 'hidden',
      },
      dialogHeader: {
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '16px 18px',
        borderBottom: '1px solid var(--dsw-alias-border-l1)',
      },
      dialogMeta: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        fontSize: '12px',
        color: 'var(--dsw-alias-label-secondary)',
        wordBreak: 'break-all',
      },
      dialogBody: {
        margin: 0,
        padding: '16px 18px',
        overflow: 'auto',
        fontSize: '12.5px',
        lineHeight: 1.55,
        whiteSpace: 'pre-wrap',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        color: 'var(--dsw-alias-label-primary)',
      },
      dialogFooter: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '8px',
        padding: '12px 18px',
        borderTop: '1px solid var(--dsw-alias-border-l1)',
      },
      form: { display: 'flex', flexDirection: 'column', gap: '12px' },
      formRow: { display: 'flex', flexDirection: 'column', gap: '4px' },
      formLabel: {
        fontSize: '12px',
        fontWeight: 600,
        color: 'var(--dsw-alias-label-secondary)',
      },
      formInput: {
        width: '100%',
        boxSizing: 'border-box',
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        borderRadius: '8px',
        padding: '7px 10px',
        fontSize: '13px',
      },
      formTextarea: {
        width: '100%',
        boxSizing: 'border-box',
        minHeight: '84px',
        resize: 'vertical',
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        borderRadius: '8px',
        padding: '7px 10px',
        fontSize: '13px',
        lineHeight: 1.5,
        fontFamily: 'inherit',
      },
      formCode: {
        width: '100%',
        boxSizing: 'border-box',
        minHeight: '150px',
        resize: 'vertical',
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        borderRadius: '8px',
        padding: '8px 10px',
        fontSize: '12.5px',
        lineHeight: 1.5,
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      },
      formBody: { padding: '16px 18px', overflow: 'auto' },
      formError: { color: 'var(--dsw-alias-state-error-primary)', fontSize: '12px', margin: 0 },
      hint: { fontSize: '11.5px', color: 'var(--dsw-alias-label-tertiary)' },
      resultList: { margin: '4px 0 0', paddingLeft: '18px', fontSize: '12px', lineHeight: 1.5 },
      resultBlock: {
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '8px',
        padding: '10px 12px',
        background: 'var(--dsw-alias-bg-layer-2)',
      },
      chips: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' },
      chip: {
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        color: 'var(--dsw-alias-label-secondary)',
        borderRadius: '999px',
        padding: '4px 10px',
        fontSize: '12px',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
      },
      chipActive: {
        border: '1px solid var(--dsw-alias-brand-primary)',
        color: 'var(--dsw-alias-label-primary)',
        background: 'var(--dsw-alias-bg-layer-2)',
      },
      chipOver: {
        border: '1px dashed var(--dsw-alias-brand-primary)',
        background: 'var(--dsw-alias-interactive-bg-hover)',
        color: 'var(--dsw-alias-label-primary)',
      },
      chipCount: { fontSize: '11px', color: 'var(--dsw-alias-label-tertiary)' },
      categoryRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 0',
        borderTop: '1px solid var(--dsw-alias-border-l1)',
      },
      srOnly: {
        position: 'absolute',
        width: '1px',
        height: '1px',
        padding: 0,
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
        whiteSpace: 'nowrap',
        border: 0,
      },
    };

    /** Ícone da barra lateral. */
    function Icon() {
      return h(
        'svg',
        { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', {
          d: 'M3.2 3.4h6.2M3.2 6.6h4.4M3.2 9.8h3.2',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M11.4 4.2l.7 1.5 1.5.7-1.5.7-.7 1.5-.7-1.5-1.5-.7 1.5-.7.7-1.5z',
          fill: 'currentColor',
        }),
        h('path', {
          d: 'M11.9 9.6v3.2M10.3 11.2h3.2',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinecap: 'round',
        }),
      );
    }

    /** Engrenagem do botão de configurações. */
    function GearIcon() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('circle', { cx: 8, cy: 8, r: 2.1, stroke: 'currentColor', strokeWidth: 1.3 }),
        h('path', {
          d: 'M8 1.6v1.8M8 12.6v1.8M1.6 8h1.8M12.6 8h1.8M3.5 3.5l1.3 1.3M11.2 11.2l1.3 1.3M12.5 3.5l-1.3 1.3M4.8 11.2l-1.3 1.3',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinecap: 'round',
        }),
      );
    }

    /** Busca uma rota do host respeitando o prefixo de publicação da página. */
    function endpoint(path, query) {
      const url = new URL(`skill-hub${path}`, document.baseURI);
      if (query !== undefined) {
        for (const [key, value] of Object.entries(query)) {
          if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
        }
      }
      return url.toString();
    }

    /** Erro de API com a mensagem do host. */
    class ApiError extends Error {}

    /** @param {string} path @param {{method?: string, body?: unknown, query?: object}} options */
    async function request(path, options = {}) {
      const method = options.method ?? 'GET';
      const init = {
        method,
        headers: { accept: 'application/json' },
        credentials: 'same-origin',
      };
      if (options.body !== undefined) {
        init.headers['content-type'] = 'application/json';
        init.body = JSON.stringify(options.body);
      }
      const response = await fetch(endpoint(path, options.query), init);
      let payload;
      try {
        payload = await response.json();
      } catch {
        payload = undefined;
      }
      if (!response.ok) {
        throw new ApiError(payload?.error?.message ?? `HTTP ${response.status}`);
      }
      return payload;
    }

    /** Preferências de visualização, tolerantes a armazenamento indisponível. */
    function readView() {
      try {
        const raw = localStorage.getItem(VIEW_KEY);
        if (raw === null) return {};
        const parsed = JSON.parse(raw);
        return parsed !== null && typeof parsed === 'object' ? parsed : {};
      } catch {
        return {};
      }
    }

    /** @param {object} view */
    function writeView(view) {
      try {
        localStorage.setItem(VIEW_KEY, JSON.stringify(view));
      } catch {
        /* navegador sem armazenamento: a preferência vale só nesta visita */
      }
    }

    /** @param {string} id @param {(key: string) => string} t */
    function groupLabel(id, t) {
      if (id.startsWith('extra:')) {
        const agent = EXTRA_LABELS[id.slice(6)] ?? id.slice(6);
        return t('groupExtra').replace('{agent}', agent);
      }
      const key = GROUP_KEYS[id];
      return key === undefined ? t('groupOther') : t(key);
    }

    /** @param {number} value */
    function formatNumber(value) {
      return new Intl.NumberFormat().format(value);
    }

    /** Linha de uma skill. */
    function Row(props) {
      const { skill, t, onDetail, onToggle, onEdit, onDelete, busy } = props;
      const badges = [];
      if (!skill.modelInvocable) badges.push(h('span', { key: 'off', style: styles.badgeOff }, t('disabled')));
      if (skill.fileState === 'virtual') badges.push(h('span', { key: 'nofile', style: styles.badge }, t('markNoFile')));
      else if (skill.fileState === 'provider-file') {
        badges.push(h('span', { key: 'plugin', style: styles.badge }, t('markPlugin')));
      }
      if (skill.fileState === 'readonly') {
        badges.push(h('span', { key: 'ro', style: styles.badge }, t('markReadonly')));
        badges.push(h('span', { key: 'ex', style: styles.badge }, t('markExtra')));
      }
      if (skill.linked) badges.push(h('span', { key: 'link', style: styles.badge }, t('markLinked')));

      return h(
        'div',
        {
          style: skill.modelInvocable ? styles.row : { ...styles.row, ...styles.rowOff },
          'data-skill-hub-row': skill.name,
          draggable: true,
          onDragStart: (event) => {
            event.dataTransfer.setData('text/plain', skill.name);
            event.dataTransfer.effectAllowed = 'move';
          },
        },
        h(
          'div',
          { style: styles.rowMain },
          h(
            'div',
            { style: styles.rowName },
            h('span', null, skill.name),
            ...badges,
            h('span', { style: styles.badge }, t('tokensBadge').replace('{value}', formatNumber(skill.summaryTokens))),
          ),
          h('p', { style: styles.rowDescription }, skill.description),
        ),
        h(
          'div',
          { style: styles.rowActions },
          skill.fileState === 'editable'
            ? h(
                'button',
                {
                  type: 'button',
                  role: 'switch',
                  'aria-checked': skill.modelInvocable,
                  'aria-label': `${skill.name}: ${skill.modelInvocable ? t('stateOn') : t('stateOff')}`,
                  'data-skill-hub-toggle': skill.name,
                  style: {
                    ...styles.switchTrack,
                    ...(skill.modelInvocable ? styles.switchTrackOn : {}),
                    opacity: busy ? 0.5 : 1,
                  },
                  disabled: busy === true,
                  onClick: () => onToggle(skill),
                },
                h('span', {
                  style: {
                    ...styles.switchKnob,
                    ...(skill.modelInvocable ? styles.switchKnobOn : {}),
                  },
                }),
              )
            : null,
          skill.fileState === 'editable'
            ? h(
                'button',
                {
                  type: 'button',
                  style: styles.buttonSmall,
                  onClick: () => onEdit(skill),
                  'aria-label': `${t('edit')}: ${skill.name}`,
                },
                t('edit'),
              )
            : null,
          skill.fileState === 'editable' && !skill.linked
            ? h(
                'button',
                {
                  type: 'button',
                  style: styles.buttonSmall,
                  onClick: () => onDelete(skill),
                  'aria-label': `${t('deleteSkill')}: ${skill.name}`,
                },
                t('deleteSkill'),
              )
            : null,
          h(
            'button',
            {
              type: 'button',
              style: styles.buttonSmall,
              onClick: () => onDetail(skill),
              'aria-label': `${t('detail')}: ${skill.name}`,
            },
            t('detail'),
          ),
        ),
      );
    }

    /** Grupo de origem, dobrável. */
    function Group(props) {
      const { group, skills, open, onToggle, t, onDetail, onToggleSkill, onEdit, onDelete, busy } = props;
      const label = groupLabel(group.id, t);
      return h(
        'section',
        { style: styles.group, 'data-skill-hub-group': group.id },
        h(
          'div',
          { style: styles.groupHeader },
          h(
            'button',
            {
              type: 'button',
              style: styles.groupTitle,
              onClick: onToggle,
              'aria-expanded': open,
            },
            h('span', { 'aria-hidden': 'true' }, open ? '▾' : '▸'),
            h('span', null, label),
          ),
          h('span', { style: styles.groupCount }, `${group.count}`),
        ),
        open
          ? skills.map((skill) =>
              h(Row, {
                key: skill.name,
                skill,
                t,
                onDetail,
                onToggle: onToggleSkill,
                onEdit,
                onDelete,
                busy: busy[skill.name] === true,
              }),
            )
          : null,
      );
    }

    /** Janela de detalhe com o corpo da skill. */
    function Detail(props) {
      const { skill, t, onClose, categories, assignment, onAssign, onNote } = props;
      const [state, setState] = React.useState({ phase: 'loading' });
      const [copied, setCopied] = React.useState(false);
      const [note, setNote] = React.useState(assignment?.note ?? '');
      const [notePhase, setNotePhase] = React.useState('idle');

      React.useEffect(() => {
        setNote(assignment?.note ?? '');
      }, [assignment?.note]);

      const saveNote = async () => {
        setNotePhase('saving');
        try {
          await onNote(skill, note);
          setNotePhase('saved');
          setTimeout(() => setNotePhase('idle'), 1500);
        } catch {
          setNotePhase('error');
        }
      };

      React.useEffect(() => {
        let alive = true;
        request('/read', { query: { name: skill.name, cwd: skill.workspaceRoot } })
          .then((payload) => {
            if (alive) setState({ phase: 'ready', payload });
          })
          .catch((error) => {
            if (alive) setState({ phase: 'error', message: error?.message ?? String(error) });
          });
        return () => {
          alive = false;
        };
      }, [skill.name, skill.workspaceRoot]);

      React.useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [onClose]);

      const copy = () => {
        const body = state.payload?.body ?? '';
        if (navigator.clipboard === undefined) return;
        navigator.clipboard.writeText(body).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      };

      return h(
        React.Fragment,
        null,
        h('div', { style: styles.overlay, onClick: onClose, 'aria-hidden': 'true' }),
        h(
          'div',
          {
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': `${t('detail')}: ${skill.name}`,
            style: styles.dialog,
            'data-skill-hub-detail': skill.name,
          },
          h(
            'div',
            { style: styles.dialogHeader },
            h(
              'div',
              null,
              h('h2', { style: { margin: 0, fontSize: '16px' } }, skill.name),
              h(
                'div',
                { style: styles.dialogMeta },
                h('span', null, `${t('group')}: ${groupLabel(skill.level, t)}`),
                h('span', null, `${t('path')}: ${skill.path ?? t('noPath')}`),
              ),
            ),
            h(
              'button',
              { type: 'button', style: styles.buttonSmall, onClick: onClose, 'aria-label': t('close') },
              t('close'),
            ),
          ),
          h(
            'div',
            { style: { ...styles.formBody, display: 'flex', flexDirection: 'column', gap: '10px' } },
            h(
              'label',
              { style: styles.formRow },
              h('span', { style: styles.formLabel }, t('category')),
              h(
                'select',
                {
                  style: styles.formInput,
                  value: assignment?.category ?? '',
                  onChange: (event) => onAssign(skill, event.target.value === '' ? undefined : event.target.value),
                  'data-skill-hub-field': 'detail-category',
                },
                h('option', { value: '' }, t('uncategorized')),
                ...categories.map((category) =>
                  h('option', { key: category.id, value: category.id }, category.name),
                ),
              ),
            ),
            h(
              'label',
              { style: styles.formRow },
              h('span', { style: styles.formLabel }, t('note')),
              h('textarea', {
                style: styles.formTextarea,
                value: note,
                onChange: (event) => setNote(event.target.value),
                'data-skill-hub-field': 'detail-note',
              }),
            ),
            h(
              'div',
              null,
              h(
                'button',
                {
                  type: 'button',
                  style: styles.buttonSmall,
                  onClick: saveNote,
                  disabled: notePhase === 'saving',
                },
                notePhase === 'saved' ? t('noteSaved') : t('saveNote'),
              ),
            ),
          ),
          h(
            'pre',
            { style: styles.dialogBody },
            state.phase === 'loading'
              ? t('loading')
              : state.phase === 'error'
                ? `${t('detailError')}: ${state.message}`
                : state.payload?.body === '' || state.payload?.body === undefined
                  ? t('bodyEmpty')
                  : state.payload.body,
          ),
          h(
            'div',
            { style: styles.dialogFooter },
            h(
              'button',
              {
                type: 'button',
                style: styles.button,
                onClick: copy,
                disabled: state.phase !== 'ready',
              },
              copied ? t('copied') : t('copyBody'),
            ),
          ),
        ),
      );
    }

    /** Nome mostrado para um destino de criação. */
    function targetLabel(id, t) {
      if (id === 'user-dsh') return t('targetUserDsh');
      if (id === 'user-agents') return t('targetUserAgents');
      if (id === 'project-dsh') return t('targetProjectDsh');
      return id;
    }

    const REASON_KEYS = {
      'no-frontmatter': 'reasonNoFrontmatter',
      'bad-name': 'reasonBadName',
      'no-description': 'reasonNoDescription',
      'bad-invocation': 'reasonBadInvocation',
      'too-large': 'reasonTooLarge',
      exists: 'reasonExists',
      duplicate: 'reasonDuplicate',
      'unsafe-path': 'reasonUnsafePath',
      zip64: 'reasonZip64',
      encrypted: 'reasonEncrypted',
      'unsupported-method': 'reasonUnsupportedMethod',
    };

    /** @param {string|undefined} reason @param {(key: string) => string} t */
    function reasonLabel(reason, t) {
      const key = REASON_KEYS[reason];
      return key === undefined ? t('reasonInvalid') : t(key);
    }

    /** Converte bytes para base64 sem estourar a pilha. */
    function toBase64(buffer) {
      const bytes = new Uint8Array(buffer);
      let binary = '';
      const chunk = 0x8000;
      for (let index = 0; index < bytes.length; index += chunk) {
        binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunk));
      }
      return btoa(binary);
    }

    /** Moldura de diálogo com Escape e clique fora. */
    function Modal(props) {
      const { title, t, onClose, children, footer } = props;
      React.useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [onClose]);
      return h(
        React.Fragment,
        null,
        h('div', { style: styles.overlay, onClick: onClose, 'aria-hidden': 'true' }),
        h(
          'div',
          {
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': title,
            style: styles.dialog,
            'data-skill-hub-dialog': title,
          },
          h(
            'div',
            { style: styles.dialogHeader },
            h('h2', { style: { margin: 0, fontSize: '16px' } }, title),
            h(
              'button',
              { type: 'button', style: styles.buttonSmall, onClick: onClose, 'aria-label': t('close') },
              t('close'),
            ),
          ),
          h('div', { style: styles.formBody }, children),
          footer === undefined ? null : h('div', { style: styles.dialogFooter }, footer),
        ),
      );
    }

    /** Formulário de criação e edição. */
    function SkillForm(props) {
      const { mode, skill, t, targets, cwd, onClose, onSaved } = props;
      const [name, setName] = React.useState(mode === 'edit' ? skill.name : '');
      const [description, setDescription] = React.useState(mode === 'edit' ? skill.description : '');
      const [whenToUse, setWhenToUse] = React.useState(
        mode === 'edit' ? skill.whenToUse ?? '' : '',
      );
      const [body, setBody] = React.useState('');
      const [target, setTarget] = React.useState(targets.length > 0 ? targets[0] : 'user-dsh');
      const [phase, setPhase] = React.useState(mode === 'edit' ? 'loading' : 'idle');
      const [error, setError] = React.useState(undefined);

      React.useEffect(() => {
        if (mode !== 'edit') return undefined;
        let alive = true;
        request('/read', { query: { name: skill.name, cwd: skill.workspaceRoot ?? cwd } })
          .then((payload) => {
            if (alive) {
              setBody(payload?.body ?? '');
              setPhase('idle');
            }
          })
          .catch((problem) => {
            if (alive) {
              setError(problem?.message ?? String(problem));
              setPhase('idle');
            }
          });
        return () => {
          alive = false;
        };
      }, [mode, skill?.name, skill?.workspaceRoot, cwd]);

      const submit = async (event) => {
        event.preventDefault();
        if (name.trim() === '' || description.trim() === '') {
          setError(t('requiredFields'));
          return;
        }
        setPhase('saving');
        setError(undefined);
        try {
          const payload =
            mode === 'create'
              ? await request('/create', {
                  method: 'POST',
                  body: {
                    name: name.trim(),
                    description,
                    whenToUse,
                    body,
                    target,
                    cwd,
                  },
                })
              : await request('/update', {
                  method: 'POST',
                  body: { name: skill.name, description, whenToUse, body, cwd },
                });
          onSaved(payload);
        } catch (problem) {
          setError(problem?.message ?? String(problem));
          setPhase('idle');
        }
      };

      return h(
        Modal,
        {
          title: t(mode === 'create' ? 'createTitle' : 'editTitle'),
          t,
          onClose,
          footer: h(
            React.Fragment,
            null,
            h('button', { type: 'button', style: styles.button, onClick: onClose }, t('cancel')),
            h(
              'button',
              {
                type: 'submit',
                form: 'skill-hub-form',
                style: styles.button,
                disabled: phase !== 'idle',
              },
              phase === 'saving' ? t('saving') : t('save'),
            ),
          ),
        },
        h(
          'form',
          { id: 'skill-hub-form', style: styles.form, onSubmit: submit },
          h(
            'label',
            { style: styles.formRow },
            h('span', { style: styles.formLabel }, t('fieldName')),
            h('input', {
              style: styles.formInput,
              value: name,
              readOnly: mode === 'edit',
              required: true,
              onChange: (event) => setName(event.target.value),
              'data-skill-hub-field': 'name',
            }),
            mode === 'create' ? h('span', { style: styles.hint }, t('nameHint')) : null,
          ),
          mode === 'create'
            ? h(
                'label',
                { style: styles.formRow },
                h('span', { style: styles.formLabel }, t('fieldTarget')),
                h(
                  'select',
                  {
                    style: styles.formInput,
                    value: target,
                    onChange: (event) => setTarget(event.target.value),
                    'data-skill-hub-field': 'target',
                  },
                  ...targets.map((id) => h('option', { key: id, value: id }, targetLabel(id, t))),
                ),
              )
            : null,
          h(
            'label',
            { style: styles.formRow },
            h('span', { style: styles.formLabel }, t('fieldDescription')),
            h('textarea', {
              style: styles.formTextarea,
              value: description,
              required: true,
              onChange: (event) => setDescription(event.target.value),
              'data-skill-hub-field': 'description',
            }),
          ),
          h(
            'label',
            { style: styles.formRow },
            h('span', { style: styles.formLabel }, t('fieldWhenToUse')),
            h('input', {
              style: styles.formInput,
              value: whenToUse,
              onChange: (event) => setWhenToUse(event.target.value),
              'data-skill-hub-field': 'whenToUse',
            }),
          ),
          h(
            'label',
            { style: styles.formRow },
            h('span', { style: styles.formLabel }, t('fieldBody')),
            h('textarea', {
              style: styles.formCode,
              value: body,
              onChange: (event) => setBody(event.target.value),
              'data-skill-hub-field': 'body',
            }),
          ),
          error === undefined ? null : h('p', { style: styles.formError, role: 'alert' }, error),
        ),
      );
    }

    /** Formulário de importação por pasta ou zip. */
    function ImportForm(props) {
      const { t, targets, cwd, onClose, onDone } = props;
      const [mode, setMode] = React.useState('dir');
      const [dir, setDir] = React.useState('');
      const [file, setFile] = React.useState(undefined);
      const [target, setTarget] = React.useState(targets.length > 0 ? targets[0] : 'user-dsh');
      const [phase, setPhase] = React.useState('idle');
      const [result, setResult] = React.useState(undefined);
      const [error, setError] = React.useState(undefined);

      const submit = async (event) => {
        event.preventDefault();
        setPhase('running');
        setError(undefined);
        setResult(undefined);
        try {
          let body;
          if (mode === 'dir') {
            body = { mode: 'dir', dir, target, cwd };
          } else {
            if (file === undefined) {
              setError(t('noFile'));
              setPhase('idle');
              return;
            }
            body = { mode: 'zip', archiveBase64: toBase64(await file.arrayBuffer()), target, cwd };
          }
          const payload = await request('/import', { method: 'POST', body });
          setResult(payload);
          setPhase('idle');
          onDone(payload);
        } catch (problem) {
          setError(problem?.message ?? String(problem));
          setPhase('idle');
        }
      };

      return h(
        Modal,
        {
          title: t('importTitle'),
          t,
          onClose,
          footer: h(
            React.Fragment,
            null,
            h('button', { type: 'button', style: styles.button, onClick: onClose }, t('close')),
            h(
              'button',
              {
                type: 'submit',
                form: 'skill-hub-import',
                style: styles.button,
                disabled: phase !== 'idle',
              },
              phase === 'running' ? t('importing') : t('importSkill'),
            ),
          ),
        },
        h(
          'form',
          { id: 'skill-hub-import', style: styles.form, onSubmit: submit },
          h(
            'div',
            { style: styles.facetRow },
            h(
              'label',
              { style: styles.facetOption },
              h('input', {
                type: 'radio',
                name: 'hub-import-mode',
                checked: mode === 'dir',
                onChange: () => setMode('dir'),
              }),
              t('importDir'),
            ),
            h(
              'label',
              { style: styles.facetOption },
              h('input', {
                type: 'radio',
                name: 'hub-import-mode',
                checked: mode === 'zip',
                onChange: () => setMode('zip'),
              }),
              t('importZip'),
            ),
          ),
          mode === 'dir'
            ? h(
                'label',
                { style: styles.formRow },
                h('span', { style: styles.formLabel }, t('importDirPath')),
                h('input', {
                  style: styles.formInput,
                  value: dir,
                  placeholder: '/caminho/da/pasta',
                  onChange: (event) => setDir(event.target.value),
                  'data-skill-hub-field': 'dir',
                }),
              )
            : h(
                'div',
                { style: styles.formRow },
                h('span', { style: styles.formLabel }, t('importZipFile')),
                h('input', {
                  type: 'file',
                  accept: '.zip',
                  onChange: (event) => setFile(event.target.files?.[0]),
                  'data-skill-hub-field': 'zip',
                }),
                h('span', { style: styles.hint }, file === undefined ? t('noFile') : file.name),
              ),
          h(
            'label',
            { style: styles.formRow },
            h('span', { style: styles.formLabel }, t('fieldTarget')),
            h(
              'select',
              {
                style: styles.formInput,
                value: target,
                onChange: (event) => setTarget(event.target.value),
                'data-skill-hub-field': 'target',
              },
              ...targets.map((id) => h('option', { key: id, value: id }, targetLabel(id, t))),
            ),
          ),
          error === undefined ? null : h('p', { style: styles.formError, role: 'alert' }, error),
          result === undefined
            ? null
            : h(
                'div',
                { style: styles.resultBlock },
                h(
                  'strong',
                  null,
                  t('importSummary')
                    .replace('{created}', String(result.created?.length ?? 0))
                    .replace('{skipped}', String(result.skipped?.length ?? 0))
                    .replace('{refused}', String(result.refused?.length ?? 0)),
                ),
                (result.created?.length ?? 0) > 0
                  ? h(
                      'div',
                      null,
                      h('span', { style: styles.formLabel }, t('resultCreated')),
                      h(
                        'ul',
                        { style: styles.resultList },
                        ...result.created.map((item) => h('li', { key: item.name }, item.name)),
                      ),
                    )
                  : null,
                (result.skipped?.length ?? 0) > 0
                  ? h(
                      'div',
                      null,
                      h('span', { style: styles.formLabel }, t('resultSkipped')),
                      h(
                        'ul',
                        { style: styles.resultList },
                        ...result.skipped.map((item) => h('li', { key: item.name }, `${item.name}: ${reasonLabel(item.reason, t)}`)),
                      ),
                    )
                  : null,
                (result.refused?.length ?? 0) > 0
                  ? h(
                      'div',
                      null,
                      h('span', { style: styles.formLabel }, t('resultRefused')),
                      h(
                        'ul',
                        { style: styles.resultList },
                        ...result.refused.map((item, index) =>
                          h(
                            'li',
                            { key: `${item.source}-${index}` },
                            `${item.source}: ${reasonLabel(item.reason, t)}`,
                          ),
                        ),
                      ),
                    )
                  : null,
              ),
        ),
      );
    }

    /** Confirmação simples. */
    function ConfirmDialog(props) {
      const { title, message, confirmLabel, t, onClose, onConfirm, busy } = props;
      return h(
        Modal,
        {
          title,
          t,
          onClose,
          footer: h(
            React.Fragment,
            null,
            h('button', { type: 'button', style: styles.button, onClick: onClose }, t('cancel')),
            h(
              'button',
              { type: 'button', style: styles.button, onClick: onConfirm, disabled: busy === true },
              busy === true ? t('saving') : confirmLabel,
            ),
          ),
        },
        h('p', { style: { margin: 0, fontSize: '13px', lineHeight: 1.6 } }, message),
      );
    }

    /** Lista da lixeira com restaurar e expurgar. */
    function TrashDialog(props) {
      const { t, onClose, onChanged } = props;
      const [state, setState] = React.useState({ phase: 'loading', entries: [], error: undefined });
      const [busy, setBusy] = React.useState({});
      const [confirming, setConfirming] = React.useState(undefined);

      const load = React.useCallback(async () => {
        try {
          const data = await request('/trash');
          setState({ phase: 'ready', entries: Array.isArray(data?.entries) ? data.entries : [] });
        } catch (problem) {
          setState({ phase: 'error', entries: [], error: problem?.message ?? String(problem) });
        }
      }, []);

      React.useEffect(() => {
        load();
      }, [load]);

      const act = async (kind, id) => {
        setBusy((current) => ({ ...current, [id]: true }));
        try {
          await request(`/trash/${kind}`, { method: 'POST', body: { id } });
          setConfirming(undefined);
          await load();
          onChanged();
        } catch (problem) {
          setState((current) => ({ ...current, error: problem?.message ?? String(problem) }));
        } finally {
          setBusy((current) => {
            const next = { ...current };
            delete next[id];
            return next;
          });
        }
      };

      const formatDate = (value) => {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
      };

      return h(
        Modal,
        { title: t('trash'), t, onClose, footer: null },
        state.error === undefined ? null : h('p', { style: styles.formError }, state.error),
        h('p', { style: styles.hint }, t('trashHint')),
        state.phase === 'loading'
          ? h('p', { style: styles.emptyHint }, t('loading'))
          : state.entries.length === 0
            ? h('p', { style: styles.emptyHint }, t('emptyTrash'))
            : h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
                ...state.entries.map((entry) =>
                  h(
                    'div',
                    {
                      key: entry.id,
                      style: {
                        ...styles.resultBlock,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                      },
                      'data-skill-hub-trash-entry': entry.id,
                    },
                    h(
                      'div',
                      { style: { minWidth: 0 } },
                      h('strong', { style: { fontSize: '13px' } }, entry.name),
                      h(
                        'div',
                        { style: { ...styles.hint, wordBreak: 'break-all' } },
                        `${entry.originalPath} · ${formatDate(entry.trashedAt)}`,
                      ),
                    ),
                    h(
                      'div',
                      { style: { display: 'flex', gap: '6px', flexShrink: 0 } },
                      h(
                        'button',
                        {
                          type: 'button',
                          style: styles.buttonSmall,
                          disabled: busy[entry.id] === true,
                          onClick: () => act('restore', entry.id),
                        },
                        t('restore'),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          style: styles.buttonSmall,
                          disabled: busy[entry.id] === true,
                          onClick: () => {
                            if (confirming === entry.id) act('purge', entry.id);
                            else setConfirming(entry.id);
                          },
                        },
                        confirming === entry.id ? t('purgeAgain') : t('purge'),
                      ),
                    ),
                  ),
                ),
              ),
      );
    }

    /** Barra de categorias, com alvo de soltar e filtro por clique. */
    function CategoryBar(props) {
      const { t, categories, counts, current, over, onOver, onFilter, onAssignName, onManage } = props;
      const chips = [
        h(
          'button',
          {
            key: 'all',
            type: 'button',
            style: { ...styles.chip, ...(current === 'all' ? styles.chipActive : {}) },
            onClick: () => onFilter('all'),
          },
          t('allSkills'),
          h('span', { style: styles.chipCount }, String(counts.total ?? 0)),
        ),
        h(
          'button',
          {
            key: 'none',
            type: 'button',
            style: { ...styles.chip, ...(current === 'none' ? styles.chipActive : {}), ...(over === 'none' ? styles.chipOver : {}) },
            onClick: () => onFilter('none'),
            onDragOver: (event) => {
              event.preventDefault();
              onOver('none');
            },
            onDragLeave: () => onOver(undefined),
            onDrop: (event) => {
              event.preventDefault();
              onOver(undefined);
              const name = event.dataTransfer.getData('text/plain');
              if (name !== '') onAssignName(name, undefined);
            },
          },
          t('uncategorized'),
          h('span', { style: styles.chipCount }, String(counts.none ?? 0)),
        ),
        ...categories.map((category) =>
          h(
            'button',
            {
              key: category.id,
              type: 'button',
              style: {
                ...styles.chip,
                ...(current === category.id ? styles.chipActive : {}),
                ...(over === category.id ? styles.chipOver : {}),
              },
              onClick: () => onFilter(category.id),
              onDragOver: (event) => {
                event.preventDefault();
                onOver(category.id);
              },
              onDragLeave: () => onOver(undefined),
              onDrop: (event) => {
                event.preventDefault();
                onOver(undefined);
                const name = event.dataTransfer.getData('text/plain');
                if (name !== '') onAssignName(name, category.id);
              },
            },
            category.name,
            h('span', { style: styles.chipCount }, String(counts.byCategory.get(category.id) ?? 0)),
          ),
        ),
        h(
          'button',
          {
            type: 'button',
            style: styles.buttonSmall,
            onClick: onManage,
            'data-skill-hub-action': 'categories',
          },
          `${t('manageCategories')} (${categories.length})`,
        ),
      ];
      return h(
        'div',
        { style: styles.chips, 'data-skill-hub-categories': true, title: t('dragHint') },
        ...chips,
      );
    }

    /** Gerenciar categorias: criar, renomear, ordenar e excluir. */
    function CategoryManager(props) {
      const { t, categories, onClose, onOp } = props;
      const [draft, setDraft] = React.useState('');
      const [names, setNames] = React.useState(() => {
        const out = {};
        for (const category of categories) out[category.id] = category.name;
        return out;
      });
      const [confirming, setConfirming] = React.useState(undefined);
      const [error, setError] = React.useState(undefined);

      const run = async (body) => {
        setError(undefined);
        try {
          await onOp(body);
        } catch (problem) {
          setError(problem?.message ?? String(problem));
        }
      };

      const move = async (index, delta) => {
        const ids = categories.map((category) => category.id);
        const target = index + delta;
        if (target < 0 || target >= ids.length) return;
        const swapped = [...ids];
        [swapped[index], swapped[target]] = [swapped[target], swapped[index]];
        await run({ op: 'category.order', ids: swapped });
      };

      return h(
        Modal,
        { title: t('manageCategories'), t, onClose, footer: null },
        error === undefined ? null : h('p', { style: styles.formError, role: 'alert' }, error),
        h(
          'div',
          { style: styles.facetRow },
          h('input', {
            style: { ...styles.formInput, flex: '1 1 200px' },
            value: draft,
            placeholder: t('categoryName'),
            'aria-label': t('categoryName'),
            onChange: (event) => setDraft(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Enter' && draft.trim() !== '') {
                run({ op: 'category.create', name: draft.trim() }).then(() => setDraft(''));
              }
            },
            'data-skill-hub-field': 'new-category',
          }),
          h(
            'button',
            {
              type: 'button',
              style: styles.button,
              disabled: draft.trim() === '',
              onClick: () => run({ op: 'category.create', name: draft.trim() }).then(() => setDraft('')),
            },
            t('createCategory'),
          ),
        ),
        categories.length === 0
          ? h('p', { style: styles.emptyHint }, t('newCategory'))
          : h(
              'div',
              null,
              ...categories.map((category, index) =>
                h(
                  'div',
                  { key: category.id, style: styles.categoryRow, 'data-skill-hub-category': category.id },
                  h('input', {
                    style: { ...styles.formInput, flex: '1 1 160px' },
                    value: names[category.id] ?? category.name,
                    'aria-label': t('categoryName'),
                    onChange: (event) => setNames((current) => ({ ...current, [category.id]: event.target.value })),
                  }),
                  h(
                    'button',
                    {
                      type: 'button',
                      style: styles.buttonSmall,
                      disabled: (names[category.id] ?? '').trim() === '',
                      onClick: () => run({ op: 'category.rename', id: category.id, name: names[category.id] }),
                    },
                    t('save'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      style: styles.buttonSmall,
                      onClick: () => move(index, -1),
                      'aria-label': t('moveUp'),
                    },
                    '↑',
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      style: styles.buttonSmall,
                      onClick: () => move(index, 1),
                      'aria-label': t('moveDown'),
                    },
                    '↓',
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      style: styles.buttonSmall,
                      onClick: () => {
                        if (confirming === category.id) {
                          run({ op: 'category.delete', id: category.id }).then(() => setConfirming(undefined));
                        } else {
                          setConfirming(category.id);
                        }
                      },
                      title: t('deleteCategoryConfirm'),
                    },
                    confirming === category.id ? t('deleteCategoryConfirm') : t('deleteCategory'),
                  ),
                ),
              ),
            ),
      );
    }

    /** Seção de configurações deste bundle no painel de Plugins. */
    function BundleSettings(props) {
      const appCtx = props.ctx;
      const initialLanguage = storedLanguage();
      const [language, setLanguage] = React.useState(initialLanguage ?? 'pt-BR');
      const [info, setInfo] = React.useState(undefined);
      const [phase, setPhase] = React.useState('loading');
      const [error, setError] = React.useState(undefined);
      const t = React.useCallback((key) => translate(language, key), [language]);

      React.useEffect(() => {
        let alive = true;
        request('/config')
          .then((data) => {
            if (!alive) return;
            setInfo(data);
            setPhase('ready');
            if (initialLanguage === undefined && (data?.language === 'en' || data?.language === 'pt-BR')) {
              setLanguage(data.language);
            }
          })
          .catch((problem) => {
            if (!alive) return;
            setError(problem?.message ?? String(problem));
            setPhase('ready');
          });
        return () => {
          alive = false;
        };
      }, [initialLanguage]);

      const saveLanguage = async (next) => {
        setLanguage(next);
        try {
          localStorage.setItem(LANG_KEY, next);
        } catch {
          /* sem armazenamento: vale nesta visita */
        }
        setError(undefined);
        try {
          await request('/state', { method: 'POST', body: { op: 'language', language: next } });
        } catch (problem) {
          setError(problem?.message ?? String(problem));
        }
      };

      const saveExtraAgents = async (checked) => {
        setError(undefined);
        setPhase('saving');
        try {
          await request('/state', { method: 'POST', body: { op: 'options', extraAgents: checked } });
          setInfo((current) => (current === undefined ? current : { ...current, extraAgents: checked }));
          setPhase('saved');
          setTimeout(() => setPhase('ready'), 2200);
        } catch (problem) {
          setError(problem?.message ?? String(problem));
          setPhase('ready');
        }
      };

      return h(
        'section',
        { style: { padding: '4px 0 12px', maxWidth: '720px' }, 'data-skill-hub-settings': true },
        h('h2', { style: { margin: '0 0 10px', fontSize: '16px' } }, t('settingsTitle')),
        error === undefined ? null : h('p', { style: styles.formError, role: 'alert' }, error),
        h(
          'label',
          { style: styles.formRow },
          h('span', { style: styles.formLabel }, t('settingsLanguage')),
          h(
            'select',
            {
              style: styles.formInput,
              value: language,
              onChange: (event) => saveLanguage(event.target.value),
              'data-skill-hub-setting': 'language',
            },
            h('option', { value: 'pt-BR' }, 'Português'),
            h('option', { value: 'en' }, 'English'),
          ),
        ),
        h(
          'label',
          { style: { ...styles.formRow, flexDirection: 'row', alignItems: 'center', gap: '8px', marginTop: '10px' } },
          h('input', {
            type: 'checkbox',
            checked: info?.extraAgents !== false,
            disabled: phase === 'loading' || phase === 'saving',
            onChange: (event) => saveExtraAgents(event.target.checked),
            'data-skill-hub-setting': 'extraAgents',
          }),
          h('span', { style: styles.formLabel }, t('settingsExtraAgents')),
        ),
        h('p', { style: { ...styles.hint, margin: '4px 0 12px' } }, t('settingsExtraHint')),
        h(
          'dl',
          { style: { display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '4px 14px', fontSize: '12px', margin: 0 } },
          h('dt', { style: styles.formLabel }, t('versionLabel')),
          h('dd', { style: { margin: 0 } }, info?.version ?? '…'),
          h('dt', { style: styles.formLabel }, t('settingsDataDir')),
          h('dd', { style: { margin: 0, wordBreak: 'break-all' } }, info?.dataDir ?? '…'),
          h('dt', { style: styles.formLabel }, t('settingsLimit')),
          h('dd', { style: { margin: 0 } }, `${info?.maxBodyBytes ?? 65536} bytes`),
        ),
        h('p', { style: { ...styles.hint, marginTop: '12px' } }, t('settingsNote')),
        phase === 'saved' ? h('p', { style: { ...styles.hint, color: 'var(--dsw-alias-label-primary)' } }, t('settingsSaved')) : null,
      );
    }

    /** Página principal. */
    function Panel(props) {
      const appCtx = props.appCtx;
      const initialLanguage = storedLanguage();
      const [language, setLanguage] = React.useState(initialLanguage ?? 'pt-BR');
      const t = React.useCallback((key) => translate(language, key), [language]);
      const initialView = React.useRef(readView());
      const [cwd, setCwd] = React.useState('');
      const [search, setSearch] = React.useState('');
      const [stateFilter, setStateFilter] = React.useState('all');
      const [sourceFilter, setSourceFilter] = React.useState(null);
      const [markFilter, setMarkFilter] = React.useState(null);
      const [folds, setFolds] = React.useState(() => {
        const stored = initialView.current.folds;
        if (stored !== null && typeof stored === 'object') {
          const out = {};
          for (const [key, value] of Object.entries(stored)) out[key] = value === true;
          return out;
        }
        const out = {};
        for (const id of OPEN_BY_DEFAULT) out[id] = true;
        return out;
      });
      const [model, setModel] = React.useState({ phase: 'loading', data: undefined, error: undefined });
      const [detail, setDetail] = React.useState(undefined);
      const [busy, setBusy] = React.useState({});
      const [notice, setNotice] = React.useState(undefined);
      const [dialog, setDialog] = React.useState(undefined);
      const [store, setStore] = React.useState({ categories: [], assignments: {} });
      const [categoryFilter, setCategoryFilter] = React.useState('all');
      const [overCategory, setOverCategory] = React.useState(undefined);

      const load = React.useCallback(
        async (workspace) => {
          setModel((current) => ({ ...current, phase: 'loading', error: undefined }));
          try {
            const data = await request('/list', { query: { cwd: workspace } });
            setModel({ phase: 'ready', data, error: undefined });
          } catch (error) {
            setModel({ phase: 'error', data: undefined, error: error?.message ?? String(error) });
          }
        },
        [],
      );

      React.useEffect(() => {
        load(cwd);
      }, [load, cwd]);

      React.useEffect(() => {
        let alive = true;
        request('/state')
          .then((data) => {
            if (alive) {
              setStore({
                categories: Array.isArray(data?.categories) ? data.categories : [],
                assignments: data?.assignments ?? {},
              });
              if (initialLanguage === undefined && (data?.language === 'en' || data?.language === 'pt-BR')) {
                setLanguage(data.language);
              }
            }
          })
          .catch(() => undefined);
        return () => {
          alive = false;
        };
      }, []);

      React.useEffect(() => {
        if (categoryFilter === 'all' || categoryFilter === 'none') return;
        if (!store.categories.some((category) => category.id === categoryFilter)) setCategoryFilter('all');
      }, [store.categories, categoryFilter]);

      const changeLanguage = (next) => {
        setLanguage(next);
        try {
          localStorage.setItem(LANG_KEY, next);
        } catch {
          /* navegador sem armazenamento: vale só nesta visita */
        }
        request('/state', { method: 'POST', body: { op: 'language', language: next } }).catch(
          () => undefined,
        );
      };

      const openSettings = () => {
        const navigation =
          appCtx && typeof appCtx.get === 'function' ? appCtx.get('pluginNavigation') : null;
        if (navigation && typeof navigation.openBundle === 'function') {
          navigation.openBundle(PACKAGE_NAME);
          return;
        }
        setNotice(t('settingsMissing'));
      };

      const applyOp = async (body) => {
        const next = await request('/state', { method: 'POST', body });
        setStore({
          categories: Array.isArray(next?.categories) ? next.categories : [],
          assignments: next?.assignments ?? {},
        });
        return next;
      };

      const toggleFold = (id) => {
        setFolds((current) => {
          const next = { ...current, [id]: !current[id] };
          writeView({ ...initialView.current, folds: next });
          return next;
        });
      };

      const data = model.data;
      const targets = data?.targets ?? [];
      const workspaces = data?.workspaces ?? [];
      const skills = data?.skills ?? [];

      const needle = search.trim().toLowerCase();
      const sourceSet = sourceFilter === null ? null : new Set(sourceFilter);
      const markSet = markFilter === null ? null : new Set(markFilter);

      const filtered = skills.filter((skill) => {
        if (needle !== '') {
          const haystack = `${skill.name} ${skill.description} ${skill.whenToUse ?? ''}`.toLowerCase();
          if (!haystack.includes(needle)) return false;
        }
        if (stateFilter === 'on' && !skill.modelInvocable) return false;
        if (stateFilter === 'off' && skill.modelInvocable) return false;
        if (sourceSet !== null && !sourceSet.has(skill.level)) return false;
        if (categoryFilter !== 'all') {
          const category = store.assignments[skill.name]?.category;
          if (categoryFilter === 'none') {
            if (category !== undefined) return false;
          } else if (category !== categoryFilter) {
            return false;
          }
        }
        if (markSet !== null && markSet.size > 0) {
          const marks = new Set();
          if (skill.fileState === 'provider-file') marks.add('plugin');
          if (skill.fileState === 'virtual') marks.add('nofile');
          if (skill.fileState === 'readonly') marks.add('readonly');
          if (skill.linked) marks.add('linked');
          for (const mark of markSet) if (!marks.has(mark)) return false;
        }
        return true;
      });

      // Nome primeiro: quem casa pelo nome fica antes de quem casa só pela descrição.
      filtered.sort((left, right) => {
        const leftName = needle !== '' && left.name.toLowerCase().includes(needle) ? 0 : 1;
        const rightName = needle !== '' && right.name.toLowerCase().includes(needle) ? 0 : 1;
        if (leftName !== rightName) return leftName - rightName;
        return left.name.localeCompare(right.name, 'pt-BR');
      });

      const grouped = new Map();
      for (const skill of filtered) {
        const list = grouped.get(skill.level) ?? [];
        list.push(skill);
        grouped.set(skill.level, list);
      }
      const groupList = (data?.groups ?? []).filter((group) => grouped.has(group.id));

      const totalTokens = filtered
        .filter((skill) => skill.modelInvocable)
        .reduce((sum, skill) => sum + skill.summaryTokens, 0);

      const categoryCounts = { total: skills.length, none: 0, byCategory: new Map() };
      for (const skill of skills) {
        const category = store.assignments[skill.name]?.category;
        if (category === undefined) categoryCounts.none += 1;
        else categoryCounts.byCategory.set(category, (categoryCounts.byCategory.get(category) ?? 0) + 1);
      }

      const assignName = async (name, categoryId) => {
        try {
          await applyOp({ op: 'assign', name, categoryId });
        } catch (problem) {
          setNotice(problem?.message ?? String(problem));
        }
      };

      const activeFilters =
        (sourceFilter !== null ? 1 : 0) + (markFilter !== null ? 1 : 0) + (stateFilter !== 'all' ? 1 : 0);

      const clearFilters = () => {
        setSourceFilter(null);
        setMarkFilter(null);
        setStateFilter('all');
      };

      const toggleSource = (id) => {
        setSourceFilter((current) => {
          const next = current === null ? new Set() : new Set(current);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next.size === 0 ? null : [...next];
        });
      };

      const toggleMark = (mark) => {
        setMarkFilter((current) => {
          const next = current === null ? new Set() : new Set(current);
          if (next.has(mark)) next.delete(mark);
          else next.add(mark);
          return next.size === 0 ? null : [...next];
        });
      };

      const refreshing = model.phase === 'loading';

      const onToggle = async (skill) => {
        if (busy[skill.name] === true) return;
        setBusy((current) => ({ ...current, [skill.name]: true }));
        setNotice(undefined);
        try {
          const result = await request('/toggle', {
            method: 'POST',
            body: { name: skill.name, cwd: skill.workspaceRoot, enabled: !skill.modelInvocable },
          });
          setModel((current) =>
            current.data === undefined
              ? current
              : {
                  ...current,
                  data: {
                    ...current.data,
                    skills: current.data.skills.map((candidate) =>
                      candidate.name === skill.name
                        ? { ...candidate, modelInvocable: result.modelInvocable }
                        : candidate,
                    ),
                  },
                },
          );
        } catch (error) {
          setNotice(error?.message ?? String(error));
        } finally {
          setBusy((current) => {
            const next = { ...current };
            delete next[skill.name];
            return next;
          });
        }
      };

      return h(
        'div',
        { style: styles.page, 'data-skill-hub-panel': true },
        h(
          'header',
          { style: styles.header },
          h(
            'div',
            null,
            h('h1', { style: styles.title }, t('title')),
            h('p', { style: styles.subtitle }, t('subtitle')),
          ),
          h(
            'div',
            { style: styles.headerActions },
            h(
              'select',
              {
                value: language,
                style: { ...styles.select, maxWidth: '150px' },
                'aria-label': t('language'),
                onChange: (event) => changeLanguage(event.target.value),
                'data-skill-hub-language': true,
              },
              h('option', { value: 'pt-BR' }, 'Português'),
              h('option', { value: 'en' }, 'English'),
            ),
            h(
              'button',
              {
                type: 'button',
                style: styles.buttonIcon,
                onClick: openSettings,
                title: t('settings'),
                'aria-label': t('settings'),
                'data-skill-hub-action': 'settings',
              },
              h(GearIcon),
              t('settings'),
            ),
            h(
              'button',
              {
                type: 'button',
                style: styles.button,
                onClick: () => setDialog({ kind: 'create' }),
                'data-skill-hub-action': 'create',
              },
              t('newSkill'),
            ),
            h(
              'button',
              {
                type: 'button',
                style: styles.button,
                onClick: () => setDialog({ kind: 'import' }),
                'data-skill-hub-action': 'import',
              },
              t('importSkill'),
            ),
            h(
              'button',
              {
                type: 'button',
                style: styles.button,
                onClick: () => setDialog({ kind: 'trash' }),
                'data-skill-hub-action': 'trash',
              },
              t('trash'),
            ),
            h(
              'button',
              {
                type: 'button',
                style: { ...styles.button, opacity: refreshing ? 0.6 : 1 },
                onClick: refreshing ? undefined : () => load(cwd),
                disabled: refreshing,
                'aria-label': t(refreshing ? 'refreshing' : 'refresh'),
              },
              t(refreshing ? 'refreshing' : 'refresh'),
            ),
          ),
        ),

        h(
          'div',
          { style: styles.toolbar },
          h('input', {
            type: 'search',
            value: search,
            placeholder: t('searchPlaceholder'),
            'aria-label': t('search'),
            style: styles.input,
            onChange: (event) => setSearch(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Escape') setSearch('');
            },
          }),
          workspaces.length > 1
            ? h(
                'select',
                {
                  value: cwd,
                  style: styles.select,
                  'aria-label': t('workspace'),
                  onChange: (event) => setCwd(event.target.value),
                },
                h('option', { value: '' }, t('allWorkspaces')),
                ...workspaces.map((workspace) =>
                  h('option', { key: workspace.root, value: workspace.root }, workspace.name),
                ),
              )
            : null,
        ),

        h(
          'details',
          { style: styles.facetBar, 'data-skill-hub-facets': true },
          h(
            'summary',
            { style: styles.summary },
            activeFilters === 0
              ? t('filters')
              : `${t('filters')} (${t('filtersActive').replace('{count}', String(activeFilters))})`,
          ),
          h(
            'div',
            { style: styles.facetRow },
            h('span', { style: styles.facetLabel }, t('state')),
            ...['all', 'on', 'off'].map((value) =>
              h(
                'label',
                { key: value, style: styles.facetOption },
                h('input', {
                  type: 'radio',
                  name: 'skill-hub-state',
                  checked: stateFilter === value,
                  onChange: () => setStateFilter(value),
                }),
                value === 'all' ? t('stateAll') : value === 'on' ? t('stateOn') : t('stateOff'),
              ),
            ),
          ),
          (data?.groups ?? []).length > 0
            ? h(
                'div',
                { style: styles.facetRow },
                h('span', { style: styles.facetLabel }, t('source')),
                ...(data?.groups ?? []).map((group) =>
                  h(
                    'label',
                    { key: group.id, style: styles.facetOption },
                    h('input', {
                      type: 'checkbox',
                      checked: sourceFilter !== null && sourceFilter.includes(group.id),
                      onChange: () => toggleSource(group.id),
                    }),
                    `${groupLabel(group.id, t)} (${group.count})`,
                  ),
                ),
              )
            : null,
          h(
            'div',
            { style: styles.facetRow },
            h('span', { style: styles.facetLabel }, t('marks')),
            ...[
              ['plugin', 'markPlugin'],
              ['nofile', 'markNoFile'],
              ['linked', 'markLinked'],
              ['readonly', 'markReadonly'],
            ].map(([mark, key]) =>
              h(
                'label',
                { key: mark, style: styles.facetOption },
                h('input', {
                  type: 'checkbox',
                  checked: markFilter !== null && markFilter.includes(mark),
                  onChange: () => toggleMark(mark),
                }),
                t(key),
              ),
            ),
          ),
          activeFilters > 0
            ? h(
                'button',
                { type: 'button', style: styles.buttonSmall, onClick: clearFilters },
                t('clearFilters'),
              )
            : null,
        ),

        h(CategoryBar, {
          t,
          categories: store.categories,
          counts: categoryCounts,
          current: categoryFilter,
          over: overCategory,
          onOver: setOverCategory,
          onFilter: setCategoryFilter,
          onAssignName: assignName,
          onManage: () => setDialog({ kind: 'categories' }),
        }),

        notice === undefined
          ? null
          : h(
              'div',
              { style: styles.notice, role: 'status' },
              h('span', null, notice),
              h(
                'button',
                { type: 'button', style: styles.buttonSmall, onClick: () => setNotice(undefined) },
                t('close'),
              ),
            ),

        model.phase === 'error'
          ? h(
              'section',
              { style: styles.card },
              h('p', { style: styles.emptyTitle }, t('errorTitle')),
              h('p', { style: styles.emptyHint }, model.error ?? ''),
              h(
                'button',
                { type: 'button', style: { ...styles.button, marginTop: '12px' }, onClick: () => load(cwd) },
                t('retry'),
              ),
            )
          : model.phase === 'loading'
            ? h('section', { style: styles.card }, h('p', { style: styles.emptyTitle }, t('loading')))
            : filtered.length === 0
              ? h(
                  'section',
                  { style: styles.card },
                  h('p', { style: styles.emptyTitle }, skills.length === 0 ? t('emptyTitle') : t('emptyFiltered')),
                  h(
                    'p',
                    { style: styles.emptyHint },
                    skills.length === 0 ? t('emptyHint') : t('clearFilters'),
                  ),
                )
              : h(
                  'div',
                  { style: styles.list },
                  ...groupList.map((group) =>
                    h(Group, {
                      key: group.id,
                      group,
                      skills: grouped.get(group.id) ?? [],
                      open: folds[group.id] !== false,
                      onToggle: () => toggleFold(group.id),
                      t,
                      onDetail: setDetail,
                      onToggleSkill: onToggle,
                      onEdit: (skill) => setDialog({ kind: 'edit', skill }),
                      onDelete: (skill) => setDialog({ kind: 'delete', skill }),
                      busy,
                    }),
                  ),
                ),

        data?.complete === false ? h('div', { style: styles.warning }, t('incomplete')) : null,

        h(
          'footer',
          { style: styles.footer },
          h('span', null, filtered.length === 1 ? t('skillsCountOne') : t('skillsCount').replace('{count}', String(filtered.length))),
          h('span', null, t('tokensTotal').replace('{value}', formatNumber(totalTokens))),
        ),

        dialog === undefined
          ? null
          : dialog.kind === 'create'
            ? h(SkillForm, {
                mode: 'create',
                t,
                targets,
                cwd,
                onClose: () => setDialog(undefined),
                onSaved: () => {
                  setDialog(undefined);
                  load(cwd);
                },
              })
            : dialog.kind === 'edit'
              ? h(SkillForm, {
                  mode: 'edit',
                  skill: dialog.skill,
                  t,
                  targets,
                  cwd,
                  onClose: () => setDialog(undefined),
                  onSaved: () => {
                    setDialog(undefined);
                    load(cwd);
                  },
                })
              : dialog.kind === 'delete'
                ? h(ConfirmDialog, {
                    title: t('deleteTitle'),
                    message: t('deleteConfirm').replace('{name}', dialog.skill.name),
                    confirmLabel: t('deleteSkill'),
                    t,
                    onClose: () => setDialog(undefined),
                    onConfirm: async () => {
                      try {
                        await request('/delete', {
                          method: 'POST',
                          body: { name: dialog.skill.name, cwd: dialog.skill.workspaceRoot },
                        });
                        setDialog(undefined);
                        setNotice(undefined);
                        await load(cwd);
                      } catch (problem) {
                        setDialog(undefined);
                        setNotice(problem?.message ?? String(problem));
                      }
                    },
                  })
                : dialog.kind === 'categories'
                  ? h(CategoryManager, {
                      t,
                      categories: store.categories,
                      onClose: () => setDialog(undefined),
                      onOp: applyOp,
                    })
                : dialog.kind === 'trash'
                  ? h(TrashDialog, {
                      t,
                      onClose: () => setDialog(undefined),
                      onChanged: () => load(cwd),
                    })
                  : h(ImportForm, {
                      t,
                      targets,
                      cwd,
                      onClose: () => setDialog(undefined),
                      onDone: () => load(cwd),
                    }),

        detail === undefined
          ? null
          : h(Detail, {
              skill: detail,
              t,
              onClose: () => setDetail(undefined),
              categories: store.categories,
              assignment: store.assignments[detail.name],
              onAssign: (skill, categoryId) => assignName(skill.name, categoryId),
              onNote: async (skill, note) => {
                await applyOp({ op: 'note', name: skill.name, note });
              },
            }),
      );
    }

    /** @param {object} ctx raiz do cliente */
    function apply(ctx) {
      const t = ctx.locale.bind(NS);
      ctx.effect(() => ctx.locale.register(NS, { en, 'pt-BR': ptBR }), 'skill-hub: dicionários');
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL_ID, order: 26, locale: NS, label: () => t('panel') },
          Icon,
        ),
      );
      ctx.slots.inject('main', () =>
        ctx.slots.register(
          { name: 'main', key: PANEL_ID, locale: NS, inject: () => ({ t, appCtx: ctx }) },
          Panel,
        ),
      );
      ctx.slots.inject('plugins.bundle.config', () =>
        ctx.slots.register(
          { name: 'plugins.bundle.config', key: PACKAGE_NAME, locale: NS },
          (props) => h(BundleSettings, { ...(props || {}), ctx }),
        ),
      );
    }

    return { inject: ['slots', 'locale'], apply };
  },
});
