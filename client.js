/**
 * Central de Skills: uma linha na barra lateral e uma página própria.
 *
 * A página lista as skills que o modelo realmente recebe, agrupadas pela origem
 * oficial, com busca, filtros, dobra por grupo, detalhe e custo estimado em
 * tokens. Criar, editar, importar, lixeira e categorias vivem no mesmo painel.
 *
 * A renderização usa apenas os tokens de tema do host (`--dsw-alias-*`) e os
 * componentes nativos de `@deepseek-ai/dsh-client-ui-primitives/client`, então
 * claro, escuro e o idioma ativo do host valem em toda a interface.
 *
 * @module dsh-skill-hub/client
 */

window.__ModuleLoader__.load({
  id: 'dsh-skill-hub',
  factory(require) {
    const React = require('react');
    const {
      Button,
      Tooltip,
      Switch,
      Checkbox,
      Input,
      Menu,
      SegmentedTabs,
      SegmentedControl,
      Modal,
      Toast,
      IconSettingsOutlineRegular,
      IconListPenOutlineRegular,
      IconPlusOutlineRegular,
      IconTrashOutlineRegular,
      IconSkillOutlineRegular,
      IconChevronLeftOutlineRegular,
      IconWarningOutlineRegular,
      IconEditOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives/client');
    const h = React.createElement;

    /** Namespace de tradução deste plugin. */
    const NS = 'skill-hub';
    /** Identificador da linha e da página. */
    const PANEL_ID = 'skill-hub';
    /** Identificador do botão da biblioteca no compositor. */
    const PROMPT_MENU_ID = 'prompt-library';
    /** Chave das preferências de visualização no navegador. */
    const VIEW_KEY = 'dsh-skill-hub:view';
    /** Nome do pacote no perfil; o botão de configurações abre a página dele. */
    const PACKAGE_NAME = 'dsh-skill-hub';
    /** Prefixos de id das abas de categoria e dos painéis que elas controlam. */
    const CATEGORY_TAB_PREFIX = 'skill-hub-category-tab-';
    const CATEGORY_PANEL_PREFIX = 'skill-hub-category-panel-';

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
      errorGeneric: 'Something went wrong',
      errorBadRequest: 'Invalid request.',
      errorBadJson: 'Invalid request body.',
      errorForbidden: 'Request refused.',
      errorNotFound: 'Not found.',
      errorNotEditable: 'This skill cannot be changed here.',
      errorNotDeletable: 'This skill cannot be deleted here.',
      errorConflict: 'The skill changed in the meantime. Refresh the list and try again.',
      errorExists: 'A skill with this name or file already exists.',
      errorTooLarge: 'The content exceeds the size limit.',
      errorUnavailable: 'This action is not available right now.',
      errorBadName: 'The name must be lowercase letters, numbers, and hyphens.',
      errorBadTarget: 'Unknown destination folder.',
      errorBadDirectory: 'The folder could not be read.',
      errorNoChange: 'Nothing changed in the file.',
      errorInvalidFrontmatter: 'The skill frontmatter is invalid.',
      errorNotEffective: 'The change was not confirmed by DSH.',
      errorInternal: 'Internal plugin error.',
      errorHttp: 'Request failed ({status}).',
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
      importMode: 'Import source',
      importDir: 'A folder on this computer',
      importZip: 'A .zip file',
      importDirPath: 'Folder path',
      importDirPlaceholder: '/path/to/folder',
      importZipFile: 'Archive',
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
      requiredFields: 'Name and description are required.',
      openSettings: 'Open settings',
      settingsMissing: 'The plugin panel is not available here. Open Plugins in the sidebar and choose Central de Skills.',
      settingsTitle: 'Central de Skills settings',
      settingsExtraAgents: 'Show skills from other agents (read-only)',
      settingsExtraHint: 'Claude Code, Codex, GitHub Copilot, Cursor, Google Antigravity, Windsurf, Qoder and Trae.',
      settingsDataDir: 'Data folder',
      settingsLimit: 'Limit per skill',
      settingsNote: 'Custom folders and creation targets are set in the profile patch.',
      settingsSaved: 'Saved',
      bytesValue: '{value} bytes',
      tabGeneral: 'General',
      tabAbout: 'About',
      settingsTabs: 'Settings categories',
      trash: 'Trash',
      deleteSkill: 'Delete',
      deleteTitle: 'Delete skill',
      deleteConfirm: 'Move "{name}" to the trash? You can restore it later.',
      restore: 'Restore',
      purge: 'Delete forever',
      purgeAgain: 'Click again to confirm',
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
      searchOptions: 'Search options',
      noMatches: 'No matching options',
      clearSelection: 'Clear selection',
      selectedCount: '{count} selected',
      allSources: 'All sources',
      allMarks: 'All marks',
      growLog: 'Increase height',
      shrinkLog: 'Decrease height',
      promptButton: 'Prompt library',
      promptSectionPrompts: 'Prompts',
      promptSectionSkills: 'Skills',
      promptEmpty: 'No prompts saved',
      promptAdd: 'Add prompt',
      promptEdit: 'Edit prompt',
      promptRemove: 'Remove prompt',
      promptChooseSkills: 'Choose skills',
      promptBack: 'Back',
      promptRemoveMessage: 'Remove "{name}"?',
      promptRemoveConfirm: 'Remove',
      promptDone: 'Done',
      promptTextLabel: 'Prompt',
      promptInsertFailed: 'Could not insert into the message field. Try again.',
      promptSkillsHint: 'Choose the skills that should appear in the message menu. Only skills you can invoke in this session are offered.',
      promptSkillsEmpty: 'No skills available to invoke in this workspace.',
      promptSeed1: 'Run the tests and fix failures',
      promptSeed2: 'Summarize the diff',
      promptSeed3: 'Explain before changing',
      errorNameEmpty: 'Enter a name.',
      errorNameTooLong: 'The name is too long.',
      errorTextEmpty: 'Enter the prompt text.',
      errorTextTooLong: 'The prompt text is too long.',
      errorDuplicate: 'A prompt with this name already exists.',
      errorLimit: 'The prompt library is full.',
      errorPromptStoreCorrupt: 'Could not read the prompt library file.',
    };

    const pt = {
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
      errorGeneric: 'Algo deu errado',
      errorBadRequest: 'Requisição inválida.',
      errorBadJson: 'Corpo da requisição inválido.',
      errorForbidden: 'Requisição recusada.',
      errorNotFound: 'Não encontrado.',
      errorNotEditable: 'Esta skill não pode ser alterada aqui.',
      errorNotDeletable: 'Esta skill não pode ser excluída aqui.',
      errorConflict: 'A skill mudou nesse meio-tempo. Atualize a lista e tente de novo.',
      errorExists: 'Já existe uma skill com esse nome ou arquivo.',
      errorTooLarge: 'O conteúdo passa do limite de tamanho.',
      errorUnavailable: 'Esta ação não está disponível agora.',
      errorBadName: 'O nome precisa estar em kebab-case: minúsculas, números e hífen.',
      errorBadTarget: 'Destino desconhecido.',
      errorBadDirectory: 'Não foi possível ler a pasta.',
      errorNoChange: 'Nada mudou no arquivo.',
      errorInvalidFrontmatter: 'O frontmatter da skill é inválido.',
      errorNotEffective: 'A mudança não foi confirmada pelo DSH.',
      errorInternal: 'Falha interna do plugin.',
      errorHttp: 'Falha na requisição ({status}).',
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
      importMode: 'Origem da importação',
      importDir: 'Uma pasta neste computador',
      importZip: 'Um arquivo .zip',
      importDirPath: 'Caminho da pasta',
      importDirPlaceholder: '/caminho/da/pasta',
      importZipFile: 'Arquivo',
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
      requiredFields: 'Nome e descrição são obrigatórios.',
      openSettings: 'Abrir configurações',
      settingsMissing: 'O painel de plugins não está disponível aqui. Abra Plugins na barra lateral e escolha Central de Skills.',
      settingsTitle: 'Configurações da Central de Skills',
      settingsExtraAgents: 'Mostrar skills de outros agentes (somente leitura)',
      settingsExtraHint: 'Claude Code, Codex, GitHub Copilot, Cursor, Google Antigravity, Windsurf, Qoder e Trae.',
      settingsDataDir: 'Pasta de dados',
      settingsLimit: 'Limite por skill',
      settingsNote: 'Pastas customizadas e destinos de criação ficam no patch do perfil.',
      settingsSaved: 'Salvo',
      bytesValue: '{value} bytes',
      tabGeneral: 'Geral',
      tabAbout: 'Sobre',
      settingsTabs: 'Seções de configurações',
      trash: 'Lixeira',
      deleteSkill: 'Excluir',
      deleteTitle: 'Excluir skill',
      deleteConfirm: 'Mover "{name}" para a lixeira? Dá para restaurar depois.',
      restore: 'Restaurar',
      purge: 'Apagar para sempre',
      purgeAgain: 'Clique de novo para confirmar',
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
      searchOptions: 'Buscar opções',
      noMatches: 'Nenhuma opção corresponde',
      clearSelection: 'Limpar seleção',
      selectedCount: '{count} selecionadas',
      allSources: 'Todas as origens',
      allMarks: 'Todas as marcas',
      growLog: 'Aumentar altura',
      shrinkLog: 'Diminuir altura',
      promptButton: 'Biblioteca de prompts',
      promptSectionPrompts: 'Prompts',
      promptSectionSkills: 'Skills',
      promptEmpty: 'Nenhum prompt salvo',
      promptAdd: 'Adicionar prompt',
      promptEdit: 'Editar prompt',
      promptRemove: 'Remover prompt',
      promptChooseSkills: 'Escolher skills',
      promptBack: 'Voltar',
      promptRemoveMessage: 'Remover "{name}"?',
      promptRemoveConfirm: 'Remover',
      promptDone: 'Concluir',
      promptTextLabel: 'Prompt',
      promptInsertFailed: 'Não foi possível inserir no campo de mensagem. Tente de novo.',
      promptSkillsHint: 'Escolha as skills que devem aparecer no menu da mensagem. Só são oferecidas as skills que você pode invocar nesta sessão.',
      promptSkillsEmpty: 'Nenhuma skill disponível para invocar neste workspace.',
      promptSeed1: 'Rode os testes e corrija',
      promptSeed2: 'Resuma o diff',
      promptSeed3: 'Explique antes de mudar',
      errorNameEmpty: 'Digite um nome.',
      errorNameTooLong: 'O nome é longo demais.',
      errorTextEmpty: 'Digite o texto do prompt.',
      errorTextTooLong: 'O texto do prompt é longo demais.',
      errorDuplicate: 'Já existe um prompt com este nome.',
      errorLimit: 'A biblioteca de prompts está cheia.',
      errorPromptStoreCorrupt: 'Não foi possível ler o arquivo da biblioteca de prompts.',
    };

    const es = {
      panel: 'Central de Skills',
      title: 'Central de Skills',
      subtitle: 'Las skills que recibe el modelo, por origen, con los controles para gestionarlas.',
      refresh: 'Actualizar',
      refreshing: 'Actualizando…',
      loading: 'Cargando…',
      emptyTitle: 'Aún no hay ninguna skill cargada',
      emptyHint: 'Crea una skill en ~/.dsh/skills o en .dsh/skills y aparecerá aquí.',
      emptyFiltered: 'Ninguna skill coincide con estos filtros.',
      clearFilters: 'Limpiar filtros',
      errorTitle: 'No se pudo cargar la lista de skills',
      retry: 'Reintentar',
      errorGeneric: 'Algo salió mal',
      errorBadRequest: 'Solicitud no válida.',
      errorBadJson: 'Cuerpo de la solicitud no válido.',
      errorForbidden: 'Solicitud rechazada.',
      errorNotFound: 'No encontrado.',
      errorNotEditable: 'Esta skill no se puede modificar aquí.',
      errorNotDeletable: 'Esta skill no se puede eliminar aquí.',
      errorConflict: 'La skill cambió mientras tanto. Actualiza la lista e inténtalo de nuevo.',
      errorExists: 'Ya existe una skill con ese nombre o archivo.',
      errorTooLarge: 'El contenido supera el límite de tamaño.',
      errorUnavailable: 'Esta acción no está disponible ahora.',
      errorBadName: 'El nombre debe usar minúsculas, números y guiones.',
      errorBadTarget: 'Destino desconocido.',
      errorBadDirectory: 'No se pudo leer la carpeta.',
      errorNoChange: 'Nada cambió en el archivo.',
      errorInvalidFrontmatter: 'El frontmatter de la skill no es válido.',
      errorNotEffective: 'DSH no confirmó el cambio.',
      errorInternal: 'Error interno del plugin.',
      errorHttp: 'Falló la solicitud ({status}).',
      versionLabel: 'Versión',
      search: 'Buscar skills',
      searchPlaceholder: 'Nombre o descripción',
      clearSearch: 'Limpiar búsqueda',
      filters: 'Filtros',
      filtersActive: '{count} activos',
      workspace: 'Espacio de trabajo',
      source: 'Origen',
      state: 'Estado',
      stateAll: 'Todas',
      stateOn: 'Activadas',
      stateOff: 'Desactivadas',
      marks: 'Marcas',
      markPlugin: 'Aportada por un plugin',
      markNoFile: 'Sin archivo local',
      markLinked: 'Enlace simbólico',
      markReadonly: 'Solo lectura',
      markExtra: 'Otro agente',
      skillsCount: '{count} skills',
      skillsCountOne: '1 skill',
      tokensTotal: '≈ {value} tokens siempre cargados',
      tokensBadge: '≈ {value} tok',
      disabled: 'Desactivada',
      detail: 'Detalles',
      close: 'Cerrar',
      copyBody: 'Copiar contenido',
      copied: 'Copiado',
      path: 'Ruta',
      group: 'Grupo',
      noPath: 'Sin archivo en disco',
      detailError: 'No se pudo leer esta skill',
      bodyEmpty: 'Esta skill no tiene cuerpo.',
      groupProjectDsh: 'Proyecto .dsh/skills',
      groupProjectAgents: 'Proyecto .agents/skills',
      groupCustom: 'Carpetas personalizadas',
      groupUserDsh: 'Usuario ~/.dsh/skills',
      groupUserAgents: 'Usuario ~/.agents/skills',
      groupRuntime: 'Runtime',
      groupBundled: 'Incluidas en DSH',
      groupPlugin: 'Aportadas por plugin',
      groupOther: 'Otras fuentes',
      groupExtra: '{agent} (solo lectura)',
      allWorkspaces: 'Todos los espacios de trabajo',
      incomplete: 'Parte del catálogo no se pudo leer; puede faltar alguna skill.',
      newSkill: 'Nueva skill',
      importSkill: 'Importar',
      edit: 'Editar',
      createTitle: 'Nueva skill',
      editTitle: 'Editar skill',
      importTitle: 'Importar skills',
      fieldName: 'Nombre',
      fieldDescription: 'Descripción',
      fieldWhenToUse: 'Cuándo usarla',
      fieldBody: 'Contenido',
      fieldTarget: 'Crear en',
      nameHint: 'minúsculas, números y guion',
      cancel: 'Cancelar',
      save: 'Guardar',
      saving: 'Guardando…',
      importing: 'Importando…',
      importMode: 'Origen de la importación',
      importDir: 'Una carpeta en este equipo',
      importZip: 'Un archivo .zip',
      importDirPath: 'Ruta de la carpeta',
      importDirPlaceholder: '/ruta/de/la/carpeta',
      importZipFile: 'Archivo',
      noFile: 'Ningún archivo seleccionado',
      resultCreated: 'Creadas',
      resultSkipped: 'Omitidas',
      resultRefused: 'Rechazadas',
      importSummary: '{created} creadas, {skipped} omitidas, {refused} rechazadas',
      targetUserDsh: 'Usuario ~/.dsh/skills',
      targetUserAgents: 'Usuario ~/.agents/skills',
      targetProjectDsh: 'Proyecto .dsh/skills',
      reasonNoFrontmatter: 'sin frontmatter',
      reasonBadName: 'nombre no válido',
      reasonNoDescription: 'sin descripción',
      reasonBadInvocation: 'valor de invocación no válido',
      reasonTooLarge: 'supera el límite de tamaño',
      reasonExists: 'ya existe',
      reasonDuplicate: 'duplicada en la importación',
      reasonUnsafePath: 'ruta insegura',
      reasonZip64: 'zip64 no es compatible',
      reasonEncrypted: 'entrada cifrada',
      reasonUnsupportedMethod: 'compresión no compatible',
      reasonInvalid: 'contenido no válido',
      requiredFields: 'El nombre y la descripción son obligatorios.',
      openSettings: 'Abrir configuración',
      settingsMissing: 'El panel de plugins no está disponible aquí. Abre Plugins en la barra lateral y elige Central de Skills.',
      settingsTitle: 'Configuración de Central de Skills',
      settingsExtraAgents: 'Mostrar skills de otros agentes (solo lectura)',
      settingsExtraHint: 'Claude Code, Codex, GitHub Copilot, Cursor, Google Antigravity, Windsurf, Qoder y Trae.',
      settingsDataDir: 'Carpeta de datos',
      settingsLimit: 'Límite por skill',
      settingsNote: 'Las carpetas personalizadas y los destinos de creación se configuran en el parche del perfil.',
      settingsSaved: 'Guardado',
      bytesValue: '{value} bytes',
      tabGeneral: 'General',
      tabAbout: 'Acerca de',
      settingsTabs: 'Secciones de configuración',
      trash: 'Papelera',
      deleteSkill: 'Eliminar',
      deleteTitle: 'Eliminar skill',
      deleteConfirm: '¿Mover "{name}" a la papelera? Puedes restaurarla después.',
      restore: 'Restaurar',
      purge: 'Eliminar para siempre',
      purgeAgain: 'Haz clic de nuevo para confirmar',
      emptyTrash: 'La papelera está vacía.',
      trashHint: 'Las skills eliminadas se quedan aquí hasta que las borres para siempre.',
      categories: 'Categorías',
      newCategory: 'Nueva categoría',
      categoryName: 'Nombre de la categoría',
      allSkills: 'Todas',
      uncategorized: 'Sin categoría',
      manageCategories: 'Gestionar categorías',
      moveUp: 'Subir',
      moveDown: 'Bajar',
      deleteCategory: 'Eliminar categoría',
      deleteCategoryConfirm: '¿Eliminar esta categoría? Las skills siguen sin categoría.',
      category: 'Categoría',
      note: 'Nota',
      saveNote: 'Guardar nota',
      noteSaved: 'Nota guardada',
      dragHint: 'Arrastra una skill a una categoría para guardarla.',
      createCategory: 'Crear',
      searchOptions: 'Buscar opciones',
      noMatches: 'No hay opciones que coincidan',
      clearSelection: 'Limpiar selección',
      selectedCount: '{count} seleccionadas',
      allSources: 'Todos los orígenes',
      allMarks: 'Todas las marcas',
      growLog: 'Aumentar altura',
      shrinkLog: 'Disminuir altura',
      promptButton: 'Biblioteca de prompts',
      promptSectionPrompts: 'Prompts',
      promptSectionSkills: 'Skills',
      promptEmpty: 'No hay prompts guardados',
      promptAdd: 'Añadir prompt',
      promptEdit: 'Editar prompt',
      promptRemove: 'Quitar prompt',
      promptChooseSkills: 'Elegir skills',
      promptBack: 'Volver',
      promptRemoveMessage: '¿Quitar "{name}"?',
      promptRemoveConfirm: 'Quitar',
      promptDone: 'Listo',
      promptTextLabel: 'Prompt',
      promptInsertFailed: 'No se pudo insertar en el campo de mensaje. Inténtalo de nuevo.',
      promptSkillsHint: 'Elige las skills que deben aparecer en el menú del mensaje. Solo se ofrecen las skills que puedes invocar en esta sesión.',
      promptSkillsEmpty: 'No hay skills disponibles para invocar en este espacio de trabajo.',
      promptSeed1: 'Ejecuta las pruebas y corrige',
      promptSeed2: 'Resume el diff',
      promptSeed3: 'Explica antes de cambiar',
      errorNameEmpty: 'Escribe un nombre.',
      errorNameTooLong: 'El nombre es demasiado largo.',
      errorTextEmpty: 'Escribe el texto del prompt.',
      errorTextTooLong: 'El texto del prompt es demasiado largo.',
      errorDuplicate: 'Ya existe un prompt con este nombre.',
      errorLimit: 'La biblioteca de prompts está llena.',
      errorPromptStoreCorrupt: 'No se pudo leer el archivo de la biblioteca de prompts.',
    };

    const zh = {
      panel: 'Central de Skills',
      title: 'Central de Skills',
      subtitle: '模型接收的技能，按来源分组，并提供管理控件。',
      refresh: '刷新',
      refreshing: '正在刷新…',
      loading: '正在加载…',
      emptyTitle: '尚未加载任何技能',
      emptyHint: '在 ~/.dsh/skills 或 .dsh/skills 下创建技能，就会显示在这里。',
      emptyFiltered: '没有技能匹配这些筛选条件。',
      clearFilters: '清除筛选',
      errorTitle: '无法加载技能列表',
      retry: '重试',
      errorGeneric: '出现错误',
      errorBadRequest: '请求无效。',
      errorBadJson: '请求正文无效。',
      errorForbidden: '请求被拒绝。',
      errorNotFound: '未找到。',
      errorNotEditable: '无法在此修改此技能。',
      errorNotDeletable: '无法在此删除此技能。',
      errorConflict: '技能在此期间发生了变化。请刷新列表后重试。',
      errorExists: '已存在同名技能或文件。',
      errorTooLarge: '内容超过大小限制。',
      errorUnavailable: '此操作当前不可用。',
      errorBadName: '名称必须使用小写字母、数字和连字符。',
      errorBadTarget: '目标位置未知。',
      errorBadDirectory: '无法读取该文件夹。',
      errorNoChange: '文件没有任何变化。',
      errorInvalidFrontmatter: '技能 frontmatter 无效。',
      errorNotEffective: 'DSH 未确认此更改。',
      errorInternal: '插件内部错误。',
      errorHttp: '请求失败（{status}）。',
      versionLabel: '版本',
      search: '搜索技能',
      searchPlaceholder: '名称或描述',
      clearSearch: '清除搜索',
      filters: '筛选',
      filtersActive: '已启用 {count} 项',
      workspace: '工作区',
      source: '来源',
      state: '状态',
      stateAll: '全部',
      stateOn: '已开启',
      stateOff: '已关闭',
      marks: '标记',
      markPlugin: '由插件提供',
      markNoFile: '无本地文件',
      markLinked: '符号链接',
      markReadonly: '只读',
      markExtra: '其他代理',
      skillsCount: '{count} 个技能',
      skillsCountOne: '1 个技能',
      tokensTotal: '≈ {value} 个 token 常驻加载',
      tokensBadge: '≈ {value} tok',
      disabled: '已关闭',
      detail: '详情',
      close: '关闭',
      copyBody: '复制内容',
      copied: '已复制',
      path: '路径',
      group: '分组',
      noPath: '磁盘上没有文件',
      detailError: '无法读取此技能',
      bodyEmpty: '此技能没有正文。',
      groupProjectDsh: '项目 .dsh/skills',
      groupProjectAgents: '项目 .agents/skills',
      groupCustom: '自定义文件夹',
      groupUserDsh: '用户 ~/.dsh/skills',
      groupUserAgents: '用户 ~/.agents/skills',
      groupRuntime: '运行时',
      groupBundled: 'DSH 内置',
      groupPlugin: '由插件提供',
      groupOther: '其他来源',
      groupExtra: '{agent}（只读）',
      allWorkspaces: '所有工作区',
      incomplete: '部分目录无法读取；列表可能缺少技能。',
      newSkill: '新建技能',
      importSkill: '导入',
      edit: '编辑',
      createTitle: '新建技能',
      editTitle: '编辑技能',
      importTitle: '导入技能',
      fieldName: '名称',
      fieldDescription: '描述',
      fieldWhenToUse: '使用时机',
      fieldBody: '内容',
      fieldTarget: '创建位置',
      nameHint: '小写字母、数字和连字符',
      cancel: '取消',
      save: '保存',
      saving: '正在保存…',
      importing: '正在导入…',
      importMode: '导入来源',
      importDir: '此电脑上的文件夹',
      importZip: '一个 .zip 文件',
      importDirPath: '文件夹路径',
      importDirPlaceholder: '/文件夹/路径',
      importZipFile: '归档文件',
      noFile: '未选择文件',
      resultCreated: '已创建',
      resultSkipped: '已跳过',
      resultRefused: '已拒绝',
      importSummary: '已创建 {created} 个，已跳过 {skipped} 个，已拒绝 {refused} 个',
      targetUserDsh: '用户 ~/.dsh/skills',
      targetUserAgents: '用户 ~/.agents/skills',
      targetProjectDsh: '项目 .dsh/skills',
      reasonNoFrontmatter: '没有 frontmatter',
      reasonBadName: '名称无效',
      reasonNoDescription: '没有描述',
      reasonBadInvocation: '调用值无效',
      reasonTooLarge: '超过大小限制',
      reasonExists: '已存在',
      reasonDuplicate: '导入中重复',
      reasonUnsafePath: '路径不安全',
      reasonZip64: '不支持 zip64',
      reasonEncrypted: '加密条目',
      reasonUnsupportedMethod: '不支持的压缩方式',
      reasonInvalid: '内容无效',
      requiredFields: '名称和描述为必填项。',
      openSettings: '打开设置',
      settingsMissing: '此处无法使用插件面板。请在侧边栏打开插件，然后选择 Central de Skills。',
      settingsTitle: 'Central de Skills 设置',
      settingsExtraAgents: '显示其他代理的技能（只读）',
      settingsExtraHint: 'Claude Code、Codex、GitHub Copilot、Cursor、Google Antigravity、Windsurf、Qoder 和 Trae。',
      settingsDataDir: '数据文件夹',
      settingsLimit: '单个技能上限',
      settingsNote: '自定义文件夹和创建目标在配置文件的补丁中设置。',
      settingsSaved: '已保存',
      bytesValue: '{value} 字节',
      tabGeneral: '常规',
      tabAbout: '关于',
      settingsTabs: '设置分类',
      trash: '回收站',
      deleteSkill: '删除',
      deleteTitle: '删除技能',
      deleteConfirm: '将“{name}”移到回收站？之后可以恢复。',
      restore: '恢复',
      purge: '永久删除',
      purgeAgain: '再次点击以确认',
      emptyTrash: '回收站是空的。',
      trashHint: '已删除的技能会保留在这里，直到你永久删除它们。',
      categories: '分类',
      newCategory: '新分类',
      categoryName: '分类名称',
      allSkills: '全部',
      uncategorized: '未分类',
      manageCategories: '管理分类',
      moveUp: '上移',
      moveDown: '下移',
      deleteCategory: '删除分类',
      deleteCategoryConfirm: '删除此分类？技能会保留，但不再分类。',
      category: '分类',
      note: '备注',
      saveNote: '保存备注',
      noteSaved: '备注已保存',
      dragHint: '将技能拖到分类上即可归档。',
      createCategory: '创建',
      searchOptions: '搜索选项',
      noMatches: '没有匹配的选项',
      clearSelection: '清除选择',
      selectedCount: '已选择 {count} 项',
      allSources: '所有来源',
      allMarks: '所有标记',
      growLog: '增加高度',
      shrinkLog: '减少高度',
      promptButton: '提示词库',
      promptSectionPrompts: '提示词',
      promptSectionSkills: '技能',
      promptEmpty: '尚未保存提示词',
      promptAdd: '添加提示词',
      promptEdit: '编辑提示词',
      promptRemove: '移除提示词',
      promptChooseSkills: '选择技能',
      promptBack: '返回',
      promptRemoveMessage: '移除“{name}”？',
      promptRemoveConfirm: '移除',
      promptDone: '完成',
      promptTextLabel: '提示词',
      promptInsertFailed: '无法插入到消息输入框。请再试一次。',
      promptSkillsHint: '选择要显示在消息菜单中的技能。这里只提供当前会话中可以调用的技能。',
      promptSkillsEmpty: '此工作区没有可调用的技能。',
      promptSeed1: '运行测试并修复',
      promptSeed2: '总结 diff',
      promptSeed3: '修改前先解释',
      errorNameEmpty: '请输入名称。',
      errorNameTooLong: '名称过长。',
      errorTextEmpty: '请输入提示词文本。',
      errorTextTooLong: '提示词文本过长。',
      errorDuplicate: '已存在同名提示词。',
      errorLimit: '提示词库已满。',
      errorPromptStoreCorrupt: '无法读取提示词库文件。',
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

    const ERROR_KEYS = {
      'bad-request': 'errorBadRequest',
      'bad-json': 'errorBadJson',
      'method-not-allowed': 'errorBadRequest',
      forbidden: 'errorForbidden',
      'not-found': 'errorNotFound',
      'not-editable': 'errorNotEditable',
      'not-deletable': 'errorNotDeletable',
      conflict: 'errorConflict',
      exists: 'errorExists',
      'too-large': 'errorTooLarge',
      unavailable: 'errorUnavailable',
      'bad-name': 'errorBadName',
      'bad-target': 'errorBadTarget',
      'bad-directory': 'errorBadDirectory',
      'no-change': 'errorNoChange',
      'invalid-frontmatter': 'errorInvalidFrontmatter',
      'not-effective': 'errorNotEffective',
      'name-empty': 'errorNameEmpty',
      'name-too-long': 'errorNameTooLong',
      'text-empty': 'errorTextEmpty',
      'text-too-long': 'errorTextTooLong',
      duplicate: 'errorDuplicate',
      limit: 'errorLimit',
      'prompt-store-corrupt': 'errorPromptStoreCorrupt',
      internal: 'errorInternal',
    };

    /** Grupos que já nascem abertos na primeira visita. */
    const OPEN_BY_DEFAULT = new Set(['project-dsh', 'project-agents', 'custom', 'user-dsh', 'user-agents']);

    // -------------------------------------------------------------------------
    // Componentes locais adaptados dos assets do padrão DSH (lazy-CJS sem ESM).
    // -------------------------------------------------------------------------

    function normalizeOptionText(value) {
      return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase();
    }

    /** Filtro de opções sem acento e sem caixa, usado pelos dois selects. */
    function filterOptions(options, query) {
      const needle = normalizeOptionText(query);
      if (needle === '') return options;
      return options.filter((option) => normalizeOptionText(option.label).includes(needle));
    }

    /** Select único com busca e menu nativo ancorado. */
    function createSearchableSelect({ React, Menu }) {
      const h = React.createElement;
      const fieldStyle = { display: 'flex', flexDirection: 'column', gap: 4 };
      const labelStyle = { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' };
      const triggerStyle = {
        minWidth: 160,
        width: '100%',
        minHeight: 32,
        padding: '6px 10px',
        textAlign: 'left',
        color: 'var(--dsw-alias-label-primary)',
        background: 'var(--dsw-alias-bg-layer-1)',
        border: '1px solid var(--dsw-alias-border-l4)',
        borderRadius: 'var(--dsw-radius-md)',
        cursor: 'pointer',
      };

      function SearchableSelect({
        label,
        value,
        options,
        onChange,
        placeholder,
        searchLabel,
        emptyMessage,
        clearLabel,
        disabled = false,
        portal = false,
      }) {
        const [open, setOpen] = React.useState(false);
        const [query, setQuery] = React.useState('');
        const selected = options.find((option) => option.value === value);
        const visible = filterOptions(options, query);
        const items = visible.map((option) => ({
          id: String(option.value),
          label: option.label,
          disabled: option.disabled === true,
        }));

        function close() {
          setOpen(false);
          setQuery('');
        }

        const anchor = h(
          'button',
          {
            type: 'button',
            'aria-label': label,
            'aria-haspopup': 'menu',
            'aria-expanded': open,
            disabled,
            onClick: () => {
              if (open) close();
              else {
                setQuery('');
                setOpen(true);
              }
            },
            style: triggerStyle,
          },
          selected === undefined ? placeholder : selected.label,
        );

        return h(
          'div',
          { style: fieldStyle, 'data-searchable-select': true },
          h('span', { style: labelStyle }, label),
          h(Menu, {
            open,
            anchor,
            items,
            selectedId: selected === undefined ? undefined : String(selected.value),
            onSelect: (id) => {
              const next = options.find((option) => String(option.value) === id);
              if (next !== undefined) onChange(next.value);
              close();
            },
            onClose: close,
            search: {
              label: searchLabel,
              value: query,
              onChange: setQuery,
              clearLabel,
              emptyMessage,
            },
            maxVisibleRows: 10,
            portal,
            align: 'start',
            side: 'bottom',
          }),
        );
      }

      return SearchableSelect;
    }

    /** Multi-select com busca, checkboxes nativos e estado de seleção visível. */
    function createSearchableMultiSelect({ React, Input, Checkbox }) {
      const h = React.createElement;
      const fieldStyle = { position: 'relative', display: 'flex', flexDirection: 'column', gap: 4 };
      const labelStyle = { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' };
      const triggerStyle = {
        minWidth: 160,
        width: '100%',
        minHeight: 32,
        padding: '6px 10px',
        textAlign: 'left',
        color: 'var(--dsw-alias-label-primary)',
        background: 'var(--dsw-alias-bg-layer-1)',
        border: '1px solid var(--dsw-alias-border-l4)',
        borderRadius: 'var(--dsw-radius-md)',
        cursor: 'pointer',
      };
      const panelStyle = {
        position: 'absolute',
        top: 'calc(100% + 4px)',
        left: 0,
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        width: 'min(360px, calc(100vw - 24px))',
        maxHeight: 320,
        overflow: 'auto',
        padding: 8,
        background: 'var(--dsw-alias-bg-layer-3)',
        border: '1px solid var(--dsw-alias-border-l2)',
        borderRadius: 'var(--dsw-radius-md)',
        boxShadow: 'var(--dsw-elevation-prominent)',
      };
      const optionsStyle = { display: 'flex', flexDirection: 'column', gap: 6, padding: '2px 0' };
      const emptyStyle = { margin: 0, padding: '8px 2px', color: 'var(--dsw-alias-label-tertiary)', fontSize: 12.5 };
      const footerStyle = { display: 'flex', justifyContent: 'flex-end', paddingTop: 2 };
      const clearStyle = {
        border: 0,
        background: 'transparent',
        color: 'var(--dsw-alias-state-business-primary)',
        cursor: 'pointer',
        fontSize: 12.5,
      };

      function SearchableMultiSelect({
        label,
        values,
        options,
        onChange,
        summary,
        placeholder,
        searchLabel,
        emptyMessage,
        clearLabel,
        disabled = false,
        inline = false,
      }) {
        const [open, setOpen] = React.useState(false);
        const [query, setQuery] = React.useState('');
        const rootRef = React.useRef(null);
        const inputRef = React.useRef(null);
        const selectedSet = new Set(values);
        const selectedOptions = options.filter((option) => selectedSet.has(option.value));
        const visible = filterOptions(options, query);

        function close() {
          setOpen(false);
          setQuery('');
        }

        React.useEffect(() => {
          if (!open || inline) return undefined;
          function onPointerDown(event) {
            if (rootRef.current !== null && event.target instanceof Node && !rootRef.current.contains(event.target)) {
              close();
            }
          }
          function onKeyDown(event) {
            if (event.key === 'Escape') close();
          }
          document.addEventListener('pointerdown', onPointerDown);
          document.addEventListener('keydown', onKeyDown);
          inputRef.current?.focus();
          return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
          };
        }, [inline, open]);

        function toggle(optionValue) {
          const next = selectedSet.has(optionValue)
            ? values.filter((item) => item !== optionValue)
            : [...values, optionValue];
          onChange(next);
        }

        const trigger = h(
          'button',
          {
            type: 'button',
            'aria-label': label,
            'aria-haspopup': 'true',
            'aria-expanded': open,
            disabled,
            onClick: () => {
              if (open) close();
              else setOpen(true);
            },
            style: triggerStyle,
          },
          selectedOptions.length === 0 ? placeholder : summary(selectedOptions),
        );

        const panel = open || inline
          ? h(
              'div',
              {
                role: 'group',
                'aria-label': label,
                style: inline
                  ? { ...panelStyle, position: 'static', width: '100%', maxHeight: 260, zIndex: undefined }
                  : panelStyle,
              },
              h(Input, {
                ref: inputRef,
                value: query,
                onChange: (event) => setQuery(event.target.value),
                placeholder: searchLabel,
                'aria-label': searchLabel,
              }),
              visible.length === 0
                ? h('p', { role: 'status', style: emptyStyle }, emptyMessage)
                : h(
                    'div',
                    { style: optionsStyle },
                    visible.map((option) =>
                      h(Checkbox, {
                        key: String(option.value),
                        label: option.label,
                        checked: selectedSet.has(option.value),
                        disabled: option.disabled === true,
                        onChange: () => toggle(option.value),
                      }),
                    ),
                  ),
              h(
                'div',
                { style: footerStyle },
                h(
                  'button',
                  {
                    type: 'button',
                    disabled: disabled || values.length === 0,
                    onClick: () => onChange([]),
                    style: clearStyle,
                  },
                  clearLabel,
                ),
              ),
            )
          : null;

        return h(
          'div',
          {
            ref: rootRef,
            style: fieldStyle,
            'data-searchable-multi-select': true,
          },
          h('span', { style: labelStyle }, label),
          inline ? null : trigger,
          panel,
        );
      }

      return SearchableMultiSelect;
    }

    /** Visualizador de log somente leitura com redimensionamento vertical. */
    function createResizableLog({ React }) {
      const h = React.createElement;
      const rootStyle = { display: 'flex', flexDirection: 'column', gap: 4 };
      const headerStyle = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 };
      const labelStyle = { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' };
      const actionsStyle = { display: 'inline-flex', gap: 4 };
      const resizeButtonStyle = {
        minWidth: 24,
        minHeight: 24,
        padding: 0,
        color: 'var(--dsw-alias-label-secondary)',
        background: 'transparent',
        border: '1px solid var(--dsw-alias-border-l4)',
        borderRadius: 'var(--dsw-radius-sm, 4px)',
        cursor: 'pointer',
        lineHeight: 1,
      };

      function ResizableLog({
        text,
        label,
        growLabel,
        shrinkLabel,
        initialHeight = 240,
        minHeight = 120,
        maxHeight = 600,
      }) {
        const [height, setHeight] = React.useState(initialHeight);
        const clamp = (next) => Math.min(maxHeight, Math.max(minHeight, next));

        return h(
          'div',
          { style: rootStyle, 'data-resizable-log': true },
          h(
            'div',
            { style: headerStyle },
            h('span', { style: labelStyle }, label),
            h(
              'span',
              { style: actionsStyle },
              h(
                'button',
                {
                  type: 'button',
                  'aria-label': shrinkLabel,
                  title: shrinkLabel,
                  disabled: height <= minHeight,
                  onClick: () => setHeight((current) => clamp(current - 40)),
                  style: resizeButtonStyle,
                },
                '−',
              ),
              h(
                'button',
                {
                  type: 'button',
                  'aria-label': growLabel,
                  title: growLabel,
                  disabled: height >= maxHeight,
                  onClick: () => setHeight((current) => clamp(current + 40)),
                  style: resizeButtonStyle,
                },
                '+',
              ),
            ),
          ),
          h('textarea', {
            readOnly: true,
            value: text ?? '',
            'aria-label': label,
            spellCheck: false,
            wrap: 'off',
            style: {
              width: '100%',
              height,
              minHeight,
              maxHeight,
              resize: 'vertical',
              overflow: 'auto',
              boxSizing: 'border-box',
              padding: 10,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
              fontSize: 12.5,
              lineHeight: 1.5,
              whiteSpace: 'pre',
              color: 'var(--dsw-alias-label-primary)',
              background: 'var(--dsw-alias-bg-layer-1)',
              border: '1px solid var(--dsw-alias-border-l4)',
              borderRadius: 'var(--dsw-radius-md)',
            },
          }),
        );
      }

      return ResizableLog;
    }

    /** Abre a página de configurações do bundle sem lançar se o serviço faltar. */
    function openPluginSettings(ctx, packageName, options = {}) {
      try {
        const navigation = ctx && typeof ctx.get === 'function' ? ctx.get('pluginNavigation') : undefined;
        if (navigation === undefined || navigation === null || typeof navigation.openBundle !== 'function') return false;
        const result = navigation.openBundle(packageName);
        if (result === false) return false;
        const documentRef = options.document ?? (typeof document === 'undefined' ? undefined : document);
        const timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs : 3000;
        scrollToSettings(documentRef, timeoutMs);
        return true;
      } catch {
        return false;
      }
    }

    function scrollToSettings(documentRef, timeoutMs) {
      if (documentRef === undefined || documentRef === null) return;
      const started = Date.now();
      const step = () => {
        const element = documentRef.querySelector('[data-plugin-settings]');
        if (element !== null) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        if (Date.now() - started < timeoutMs) setTimeout(step, 150);
      };
      setTimeout(step, 200);
    }

    const SearchableSelect = createSearchableSelect({ React, Menu });
    const SearchableMultiSelect = createSearchableMultiSelect({ React, Input, Checkbox });
    const ResizableLog = createResizableLog({ React });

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
      toolbar: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        flexWrap: 'wrap',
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
      summary: {
        cursor: 'pointer',
        fontWeight: 600,
        color: 'var(--dsw-alias-label-secondary)',
      },
      sectionStack: { display: 'flex', flexDirection: 'column', gap: '14px' },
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
        padding: '8px 14px',
        background: 'var(--dsw-alias-bg-layer-2)',
      },
      groupCount: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)' },
      row: {
        display: 'flex',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '10px 14px',
        borderTop: '1px solid var(--dsw-alias-border-l1)',
      },
      rowOff: { opacity: 0.62 },
      rowMain: { flex: '1 1 220px', minWidth: 0 },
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
        overflowWrap: 'anywhere',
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
      rowActions: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        flexWrap: 'wrap',
        flexShrink: 0,
        marginLeft: 'auto',
      },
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
      detail: { display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0, maxHeight: '72vh', overflowY: 'auto' },
      dialogMeta: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        fontSize: '12px',
        color: 'var(--dsw-alias-label-secondary)',
        wordBreak: 'break-all',
      },
      form: { display: 'flex', flexDirection: 'column', gap: '12px' },
      formRow: { display: 'flex', flexDirection: 'column', gap: '4px' },
      formActions: { display: 'flex', alignItems: 'center', gap: '8px' },
      formLabel: {
        fontSize: '12px',
        fontWeight: 600,
        color: 'var(--dsw-alias-label-secondary)',
      },
      formTextarea: {
        width: '100%',
        boxSizing: 'border-box',
        minHeight: '84px',
        resize: 'vertical',
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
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
        background: 'var(--dsw-alias-bg-layer-1)',
        color: 'var(--dsw-alias-label-primary)',
        borderRadius: '8px',
        padding: '8px 10px',
        fontSize: '12.5px',
        lineHeight: 1.5,
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      },
      formError: { color: 'var(--dsw-alias-state-error-primary)', fontSize: '12px', margin: 0 },
      hint: { fontSize: '11.5px', color: 'var(--dsw-alias-label-tertiary)', margin: 0 },
      resultList: { margin: '4px 0 0', paddingLeft: '18px', fontSize: '12px', lineHeight: 1.5 },
      resultBlock: {
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: '8px',
        padding: '10px 12px',
        background: 'var(--dsw-alias-bg-layer-2)',
      },
      categories: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        flexWrap: 'wrap',
        padding: '8px',
        borderRadius: '12px',
      },
      categoriesOver: {
        outline: '2px dashed var(--dsw-alias-brand-primary)',
        outlineOffset: '2px',
      },
      chipCount: { fontSize: '11px', color: 'var(--dsw-alias-label-tertiary)' },
      categoryRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        flexWrap: 'wrap',
        padding: '6px 0',
        borderTop: '1px solid var(--dsw-alias-border-l1)',
      },
      settings: {
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        padding: '4px 0 12px',
        maxWidth: '720px',
      },
      settingsTitle: { margin: 0, fontSize: '16px', fontWeight: 600 },
      settingsPanel: { display: 'flex', flexDirection: 'column', gap: '10px' },
      switchRow: { display: 'inline-flex', alignItems: 'center', gap: '10px' },
      infoList: {
        display: 'grid',
        gridTemplateColumns: 'max-content 1fr',
        gap: '4px 14px',
        fontSize: '12px',
        margin: 0,
      },
      infoValue: { margin: 0, wordBreak: 'break-all' },
      savedNote: { margin: 0, fontSize: '11.5px', color: 'var(--dsw-alias-label-primary)' },
      promptTrigger: { width: '28px', padding: 0, flex: 'none' },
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
    class ApiError extends Error {
      constructor(message, code, status) {
        super(message);
        this.code = code;
        this.status = status;
      }
    }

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
        throw new ApiError(payload?.error?.message ?? '', payload?.error?.code, response.status);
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

    /** @param {string} id @param {(key: string, params?: object) => string} t */
    function groupLabel(id, t) {
      if (id.startsWith('extra:')) {
        const agent = EXTRA_LABELS[id.slice(6)] ?? id.slice(6);
        return t('groupExtra', { agent });
      }
      const key = GROUP_KEYS[id];
      return key === undefined ? t('groupOther') : t(key);
    }

    /** @param {number} value */
    function formatNumber(value) {
      return new Intl.NumberFormat().format(value);
    }

    /** Rótulo localizado de um destino de criação. @param {string} id */
    function targetLabel(id, t) {
      if (id === 'user-dsh') return t('targetUserDsh');
      if (id === 'user-agents') return t('targetUserAgents');
      if (id === 'project-dsh') return t('targetProjectDsh');
      return id;
    }

    /** @param {string|undefined} reason @param {(key: string, params?: object) => string} t */
    function reasonLabel(reason, t) {
      const key = REASON_KEYS[reason];
      return key === undefined ? t('reasonInvalid') : t(key);
    }

    /** Mensagem de erro sempre localizada, a partir do código do host. */
    function errorMessage(problem, t) {
      const key = ERROR_KEYS[problem?.code];
      if (key !== undefined) return t(key);
      if (Number.isFinite(problem?.status)) return t('errorHttp', { status: problem.status });
      return t('errorGeneric');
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

    /** Texto de resumo do multi-select com base nas opções marcadas. */
    function multiSummary(selected, t) {
      return selected.length === 1
        ? selected[0].label
        : t('selectedCount', { count: selected.length });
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
            h('span', { style: styles.badge }, t('tokensBadge', { value: formatNumber(skill.summaryTokens) })),
          ),
          h('p', { style: styles.rowDescription }, skill.description),
        ),
        h(
          'div',
          { style: styles.rowActions },
          skill.fileState === 'editable'
            ? h(
                'span',
                { style: { display: 'inline-flex' }, 'data-skill-hub-toggle': skill.name },
                h(Switch, {
                  checked: skill.modelInvocable === true,
                  onChange: () => onToggle(skill),
                  label: `${skill.name}: ${skill.modelInvocable ? t('stateOn') : t('stateOff')}`,
                  disabled: busy === true,
                  title: skill.modelInvocable ? t('stateOn') : t('stateOff'),
                }),
              )
            : null,
          skill.fileState === 'editable'
            ? h(
                Button,
                {
                  size: 'sm',
                  variant: 'outline',
                  onClick: () => onEdit(skill),
                  'aria-label': `${t('edit')}: ${skill.name}`,
                },
                t('edit'),
              )
            : null,
          skill.fileState === 'editable' && !skill.linked
            ? h(
                Button,
                {
                  size: 'sm',
                  variant: 'outline',
                  onClick: () => onDelete(skill),
                  'aria-label': `${t('deleteSkill')}: ${skill.name}`,
                },
                t('deleteSkill'),
              )
            : null,
          h(
            Button,
            {
              size: 'sm',
              variant: 'outline',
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
            Button,
            {
              variant: 'ghost',
              size: 'sm',
              onClick: onToggle,
              'aria-expanded': open,
              icon: h('span', { 'aria-hidden': 'true' }, open ? '▾' : '▸'),
            },
            label,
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

    /** Janela de detalhe com o corpo da skill em visualizador redimensionável. */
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
            if (alive) {
              setState({
                phase: 'error',
                message: errorMessage(error, t),
              });
            }
          });
        return () => {
          alive = false;
        };
      }, [skill.name, skill.workspaceRoot]);

      const copy = () => {
        const body = state.payload?.body ?? '';
        if (navigator.clipboard === undefined) return;
        navigator.clipboard.writeText(body).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      };

      const bodyText =
        state.phase === 'loading'
          ? t('loading')
          : state.phase === 'error'
            ? `${t('detailError')}: ${state.message}`
            : state.payload?.body === '' || state.payload?.body === undefined
              ? t('bodyEmpty')
              : state.payload.body;

      const categoryOptions = [
        { value: '', label: t('uncategorized') },
        ...categories.map((category) => ({ value: category.id, label: category.name })),
      ];

      return h(
        Modal,
        {
          open: true,
          onClose,
          title: `${t('detail')}: ${skill.name}`,
          closeLabel: t('close'),
          footer: h(
            Button,
            {
              variant: 'primary',
              onClick: copy,
              disabled: state.phase !== 'ready',
            },
            copied ? t('copied') : t('copyBody'),
          ),
        },
        h(
          'div',
          { 'data-skill-hub-detail': skill.name, style: styles.detail },
          h(
            'div',
            { style: styles.dialogMeta },
            h('span', null, `${t('group')}: ${groupLabel(skill.level, t)}`),
            h('span', null, `${t('path')}: ${skill.path ?? t('noPath')}`),
          ),
          h(
            'div',
            { style: styles.formRow, 'data-skill-hub-field': 'detail-category' },
            h(SearchableSelect, {
              label: t('category'),
              value: assignment?.category ?? '',
              options: categoryOptions,
              onChange: (next) => onAssign(skill, next === '' ? undefined : next),
              placeholder: t('uncategorized'),
              searchLabel: t('searchOptions'),
              emptyMessage: t('noMatches'),
              clearLabel: t('clearSearch'),
              portal: true,
            }),
          ),
          h(
            'div',
            { style: styles.formRow },
            h('span', { style: styles.formLabel }, t('note')),
            h('textarea', {
              style: styles.formTextarea,
              value: note,
              'aria-label': t('note'),
              onChange: (event) => setNote(event.target.value),
              'data-skill-hub-field': 'detail-note',
            }),
          ),
          h(
            'div',
            { style: styles.formActions },
            h(
              Button,
              {
                size: 'sm',
                variant: 'outline',
                onClick: saveNote,
                disabled: notePhase === 'saving',
              },
              notePhase === 'saved' ? t('noteSaved') : t('saveNote'),
            ),
          ),
          h(ResizableLog, {
            text: bodyText,
            label: t('fieldBody'),
            growLabel: t('growLog'),
            shrinkLabel: t('shrinkLog'),
            initialHeight: 260,
          }),
        ),
      );
    }

    /** Formulário de criação e edição. */
    function SkillForm(props) {
      const { mode, skill, t, targets, cwd, onClose, onSaved } = props;
      const [name, setName] = React.useState(mode === 'edit' ? skill.name : '');
      const [description, setDescription] = React.useState(mode === 'edit' ? skill.description : '');
      const [whenToUse, setWhenToUse] = React.useState(mode === 'edit' ? skill.whenToUse ?? '' : '');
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
              setError(errorMessage(problem, t));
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
          setError(errorMessage(problem, t));
          setPhase('idle');
        }
      };

      const targetOptions = targets.map((id) => ({ value: id, label: targetLabel(id, t) }));

      return h(
        Modal,
        {
          open: true,
          onClose,
          title: t(mode === 'create' ? 'createTitle' : 'editTitle'),
          closeLabel: t('close'),
          footer: h(
            React.Fragment,
            null,
            h(Button, { variant: 'ghost', onClick: onClose }, t('cancel')),
            h(
              Button,
              {
                variant: 'primary',
                type: 'submit',
                form: 'skill-hub-form',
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
            h(Input, {
              value: name,
              readOnly: mode === 'edit',
              required: true,
              'aria-label': t('fieldName'),
              onChange: (event) => setName(event.target.value),
              'data-skill-hub-field': 'name',
            }),
            mode === 'create' ? h('span', { style: styles.hint }, t('nameHint')) : null,
          ),
          mode === 'create'
            ? h(
                'div',
                { style: styles.formRow, 'data-skill-hub-field': 'target' },
                h(SearchableSelect, {
                  label: t('fieldTarget'),
                  value: target,
                  options: targetOptions,
                  onChange: setTarget,
                  placeholder: t('fieldTarget'),
                  searchLabel: t('searchOptions'),
                  emptyMessage: t('noMatches'),
                  clearLabel: t('clearSearch'),
                  portal: true,
                }),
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
              'aria-label': t('fieldDescription'),
              onChange: (event) => setDescription(event.target.value),
              'data-skill-hub-field': 'description',
            }),
          ),
          h(
            'label',
            { style: styles.formRow },
            h('span', { style: styles.formLabel }, t('fieldWhenToUse')),
            h(Input, {
              value: whenToUse,
              'aria-label': t('fieldWhenToUse'),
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
              'aria-label': t('fieldBody'),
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
          setError(errorMessage(problem, t));
          setPhase('idle');
        }
      };

      const targetOptions = targets.map((id) => ({ value: id, label: targetLabel(id, t) }));
      const modePanelId = `skill-hub-import-mode-${mode}-panel`;
      const modeTabId = `skill-hub-import-mode-${mode}`;

      return h(
        Modal,
        {
          open: true,
          onClose,
          title: t('importTitle'),
          closeLabel: t('close'),
          footer: h(
            React.Fragment,
            null,
            h(Button, { variant: 'ghost', onClick: onClose }, t('close')),
            h(
              Button,
              {
                variant: 'primary',
                type: 'submit',
                form: 'skill-hub-import',
                disabled: phase !== 'idle',
              },
              phase === 'running' ? t('importing') : t('importSkill'),
            ),
          ),
        },
        h(
          'form',
          { id: 'skill-hub-import', style: styles.form, onSubmit: submit },
          h(SegmentedControl, {
            id: 'skill-hub-import-mode',
            value: mode,
            onChange: setMode,
            label: t('importMode'),
            options: [
              { value: 'dir', label: t('importDir') },
              { value: 'zip', label: t('importZip') },
            ],
          }),
          h(
            'div',
            {
              role: 'tabpanel',
              id: modePanelId,
              'aria-labelledby': modeTabId,
              style: styles.formRow,
            },
            mode === 'dir'
              ? h(
                  React.Fragment,
                  null,
                  h('span', { style: styles.formLabel }, t('importDirPath')),
                  h(Input, {
                    value: dir,
                    placeholder: t('importDirPlaceholder'),
                    'aria-label': t('importDirPath'),
                    onChange: (event) => setDir(event.target.value),
                    'data-skill-hub-field': 'dir',
                  }),
                )
              : h(
                  React.Fragment,
                  null,
                  h('span', { style: styles.formLabel }, t('importZipFile')),
                  h(Input, {
                    type: 'file',
                    accept: '.zip',
                    'aria-label': t('importZipFile'),
                    onChange: (event) => setFile(event.target.files?.[0]),
                    'data-skill-hub-field': 'zip',
                  }),
                  h('span', { style: styles.hint }, file === undefined ? t('noFile') : file.name),
                ),
          ),
          h(
            'div',
            { style: styles.formRow, 'data-skill-hub-field': 'target' },
            h(SearchableSelect, {
              label: t('fieldTarget'),
              value: target,
              options: targetOptions,
              onChange: setTarget,
              placeholder: t('fieldTarget'),
              searchLabel: t('searchOptions'),
              emptyMessage: t('noMatches'),
              clearLabel: t('clearSearch'),
              portal: true,
            }),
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
                  t('importSummary', {
                    created: String(result.created?.length ?? 0),
                    skipped: String(result.skipped?.length ?? 0),
                    refused: String(result.refused?.length ?? 0),
                  }),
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
                        ...result.skipped.map((item) =>
                          h('li', { key: item.name }, `${item.name}: ${reasonLabel(item.reason, t)}`),
                        ),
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
                          h('li', { key: `${item.source}-${index}` }, `${item.source}: ${reasonLabel(item.reason, t)}`),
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
          open: true,
          onClose,
          title,
          closeLabel: t('close'),
          footer: h(
            React.Fragment,
            null,
            h(Button, { variant: 'ghost', onClick: onClose }, t('cancel')),
            h(
              Button,
              {
                variant: 'primary',
                onClick: onConfirm,
                disabled: busy === true,
              },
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
          setState({ phase: 'error', entries: [], error: errorMessage(problem, t) });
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
          setState((current) => ({ ...current, error: errorMessage(problem, t) }));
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
        { open: true, onClose, title: t('trash'), closeLabel: t('close') },
        state.error === undefined ? null : h('p', { style: styles.formError, role: 'alert' }, state.error),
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
                        Button,
                        {
                          size: 'sm',
                          variant: 'outline',
                          disabled: busy[entry.id] === true,
                          onClick: () => act('restore', entry.id),
                        },
                        t('restore'),
                      ),
                      h(
                        Button,
                        {
                          size: 'sm',
                          variant: 'outline',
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

    /** Barra de categorias com abas nativas, filtro por clique e alvo de soltar. */
    function CategoryBar(props) {
      const { t, categories, counts, current, over, onOver, onFilter, onAssignName, onManage } = props;
      const tabId = (value) => `${CATEGORY_TAB_PREFIX}${value}`;
      const panelId = (value) => `${CATEGORY_PANEL_PREFIX}${value}`;
      const items = [
        {
          value: 'all',
          label: h(
            React.Fragment,
            null,
            t('allSkills'),
            h('span', { style: styles.chipCount }, String(counts.total ?? 0)),
          ),
          id: tabId('all'),
          panelId: panelId('all'),
        },
        {
          value: 'none',
          label: h(
            React.Fragment,
            null,
            t('uncategorized'),
            h('span', { style: styles.chipCount }, String(counts.none ?? 0)),
          ),
          id: tabId('none'),
          panelId: panelId('none'),
        },
        ...categories.map((category) => ({
          value: category.id,
          label: h(
            React.Fragment,
            null,
            category.name,
            h(
              'span',
              { style: styles.chipCount },
              String(counts.byCategory.get(category.id) ?? 0),
            ),
          ),
          id: tabId(category.id),
          panelId: panelId(category.id),
        })),
      ];

      const categoryFromEvent = (event) => {
        const target = event.target;
        if (typeof target?.closest !== 'function') return undefined;
        const tab = target.closest('[role="tab"]');
        if (tab === null || typeof tab.id !== 'string' || !tab.id.startsWith(CATEGORY_TAB_PREFIX)) {
          return undefined;
        }
        const value = tab.id.slice(CATEGORY_TAB_PREFIX.length);
        return value === 'all' ? undefined : value;
      };

      return h(
        'div',
        {
          style: over !== undefined ? { ...styles.categories, ...styles.categoriesOver } : styles.categories,
          'data-skill-hub-categories': true,
          title: t('dragHint'),
          onDragOver: (event) => {
            event.preventDefault();
            const value = categoryFromEvent(event);
            if (value !== undefined) onOver(value);
          },
          onDragLeave: (event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) onOver(undefined);
          },
          onDrop: (event) => {
            event.preventDefault();
            const value = categoryFromEvent(event);
            onOver(undefined);
            if (value === undefined) return;
            const name = event.dataTransfer.getData('text/plain');
            if (name !== '') onAssignName(name, value === 'none' ? undefined : value);
          },
        },
        h(SegmentedTabs, {
          items,
          value: current,
          onChange: onFilter,
          label: t('categories'),
        }),
        h(
          Button,
          {
            size: 'sm',
            variant: 'outline',
            onClick: onManage,
            'data-skill-hub-action': 'categories',
          },
          `${t('manageCategories')} (${categories.length})`,
        ),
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
          setError(errorMessage(problem, t));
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
        { open: true, onClose, title: t('manageCategories'), closeLabel: t('close') },
        error === undefined ? null : h('p', { style: styles.formError, role: 'alert' }, error),
        h(
          'div',
          { style: styles.facetRow },
          h(Input, {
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
            Button,
            {
              variant: 'primary',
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
                  h(Input, {
                    value: names[category.id] ?? category.name,
                    'aria-label': t('categoryName'),
                    onChange: (event) =>
                      setNames((current) => ({ ...current, [category.id]: event.target.value })),
                  }),
                  h(
                    Button,
                    {
                      size: 'sm',
                      variant: 'outline',
                      disabled: (names[category.id] ?? '').trim() === '',
                      onClick: () => run({ op: 'category.rename', id: category.id, name: names[category.id] }),
                    },
                    t('save'),
                  ),
                  h(
                    Button,
                    {
                      size: 'sm',
                      variant: 'outline',
                      onClick: () => move(index, -1),
                      'aria-label': t('moveUp'),
                    },
                    '↑',
                  ),
                  h(
                    Button,
                    {
                      size: 'sm',
                      variant: 'outline',
                      onClick: () => move(index, 1),
                      'aria-label': t('moveDown'),
                    },
                    '↓',
                  ),
                  h(
                    Button,
                    {
                      size: 'sm',
                      variant: 'outline',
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

    /** Prompts iniciais gravados uma única vez na primeira abertura. */
    function promptSeedEntries(t) {
      return [
        { name: 'Prompt 1', text: t('promptSeed1') },
        { name: 'Prompt 2', text: t('promptSeed2') },
        { name: 'Prompt 3', text: t('promptSeed3') },
      ];
    }

    /** Formulário de prompt: novo quando não recebe prompt, edição quando recebe. */
    function PromptAddDialog(props) {
      const { t, onClose, onSaved, prompt } = props;
      const editing = prompt !== undefined && prompt !== null;
      const [name, setName] = React.useState(editing ? prompt.name : '');
      const [text, setText] = React.useState(editing ? prompt.text : '');
      const [phase, setPhase] = React.useState('idle');
      const [error, setError] = React.useState(undefined);

      const close = () => {
        if (phase !== 'saving') onClose();
      };

      const submit = async (event) => {
        event.preventDefault();
        if (phase === 'saving') return;
        setError(undefined);
        setPhase('saving');
        try {
          const data = await request('/prompt-library', {
            method: 'POST',
            body: editing ? { op: 'update', id: prompt.id, name, text } : { op: 'add', name, text },
          });
          onSaved(data);
        } catch (problem) {
          setError(errorMessage(problem, t));
          setPhase('idle');
        }
      };

      return h(
        Modal,
        {
          open: true,
          onClose: close,
          title: editing ? t('promptEdit') : t('promptAdd'),
          closeLabel: t('close'),
          footer: h(
            React.Fragment,
            null,
            h(Button, { variant: 'ghost', onClick: close, disabled: phase === 'saving' }, t('cancel')),
            h(
              Button,
              {
                variant: 'primary',
                type: 'submit',
                form: 'skill-hub-prompt-form',
                disabled: phase === 'saving',
              },
              phase === 'saving' ? t('saving') : t('save'),
            ),
          ),
        },
        h(
          'form',
          { id: 'skill-hub-prompt-form', style: styles.form, onSubmit: submit },
          h(
            'label',
            { style: styles.formRow },
            h('span', { style: styles.formLabel }, t('fieldName')),
            h(Input, {
              value: name,
              autoComplete: 'off',
              'aria-label': t('fieldName'),
              onChange: (event) => setName(event.target.value),
              'data-skill-hub-field': 'prompt-name',
            }),
          ),
          h(
            'label',
            { style: styles.formRow },
            h('span', { style: styles.formLabel }, t('promptTextLabel')),
            h('textarea', {
              style: { ...styles.formTextarea, minHeight: '140px' },
              value: text,
              'aria-label': t('promptTextLabel'),
              onChange: (event) => setText(event.target.value),
              'data-skill-hub-field': 'prompt-text',
            }),
          ),
          error === undefined ? null : h('p', { style: styles.formError, role: 'alert' }, error),
        ),
      );
    }

    /** Seleção das skills que aparecem no menu da mensagem. */
    function PromptSkillsDialog(props) {
      const { t, catalog, selected, saving, error, onChange, onRetry, onClose } = props;
      const options = catalog.skills.map((skill) => ({
        value: skill.name,
        label: skill.name,
        disabled: saving,
      }));
      let content;
      if (catalog.phase === 'loading') {
        content = h('p', { style: styles.hint }, t('loading'));
      } else if (catalog.phase === 'error') {
        content = h(
          'div',
          { style: styles.formActions },
          h('span', { style: styles.formError, role: 'alert' }, catalog.error ?? t('errorGeneric')),
          h(Button, { variant: 'outline', size: 'sm', onClick: onRetry }, t('retry')),
        );
      } else if (options.length === 0) {
        content = h('p', { style: styles.hint }, t('promptSkillsEmpty'));
      } else {
        content = h(SearchableMultiSelect, {
          label: t('promptSectionSkills'),
          values: selected,
          options,
          onChange,
          summary: (selectedOptions) => t('selectedCount', { count: selectedOptions.length }),
          placeholder: t('promptSectionSkills'),
          searchLabel: t('searchOptions'),
          emptyMessage: t('noMatches'),
          clearLabel: t('clearSelection'),
          disabled: saving,
          inline: true,
        });
      }
      return h(
        Modal,
        {
          open: true,
          onClose: saving ? () => undefined : onClose,
          title: t('promptChooseSkills'),
          closeLabel: t('close'),
          footer: h(Button, { variant: 'primary', onClick: onClose, disabled: saving }, t('promptDone')),
        },
        h(
          'div',
          { style: styles.form },
          h('p', { style: styles.hint }, t('promptSkillsHint')),
          content,
          error === undefined ? null : h('p', { style: styles.formError, role: 'alert' }, error),
        ),
      );
    }

    /** Botão e menu da biblioteca de prompts dentro do compositor. */
    function PromptLibraryEntry(props) {
      const t = React.useMemo(
        () => props.t ?? props.appCtx.locale.bind(NS),
        [props.t, props.appCtx],
      );
      const { sessionId, inputActions } = props;
      const useSessions = typeof props.useSessions === 'function'
        ? props.useSessions
        : (selector) => selector({ byId: {} });
      const cwd = useSessions((sessions) => sessions?.byId?.[sessionId]?.cwd ?? '');
      const rootRef = React.useRef(null);
      const noticeSeq = React.useRef(0);
      const skillsBusyRef = React.useRef(false);
      const removeBusyRef = React.useRef(false);
      const [menuOpen, setMenuOpen] = React.useState(false);
      const [pane, setPane] = React.useState('root');
      const [library, setLibrary] = React.useState({
        phase: 'idle',
        data: undefined,
        error: undefined,
      });
      const [catalog, setCatalog] = React.useState({
        phase: 'loading',
        skills: [],
        error: undefined,
      });
      const [addOpen, setAddOpen] = React.useState(false);
      const [skillsOpen, setSkillsOpen] = React.useState(false);
      const [pendingEdit, setPendingEdit] = React.useState(undefined);
      const [pendingRemove, setPendingRemove] = React.useState(undefined);
      const [removeBusy, setRemoveBusy] = React.useState(false);
      const [skillsBusy, setSkillsBusy] = React.useState(false);
      const [skillsError, setSkillsError] = React.useState(undefined);
      const [notice, setNotice] = React.useState(undefined);

      const showNotice = React.useCallback((text) => {
        noticeSeq.current += 1;
        setNotice({ seq: noticeSeq.current, text });
      }, []);

      const loadLibrary = React.useCallback(async () => {
        setLibrary((current) => ({
          ...current,
          phase: current.data === undefined ? 'loading' : current.phase,
          error: undefined,
        }));
        try {
          let data = await request('/prompt-library');
          if (data?.initialized !== true) {
            data = await request('/prompt-library', {
              method: 'POST',
              body: { op: 'seed', prompts: promptSeedEntries(t) },
            });
          }
          setLibrary({ phase: 'ready', data, error: undefined });
        } catch (problem) {
          setLibrary((current) => ({
            phase: current.data === undefined ? 'error' : 'ready',
            data: current.data,
            error: errorMessage(problem, t),
          }));
        }
      }, [t]);

      const loadCatalog = React.useCallback(async () => {
        setCatalog((current) => ({ ...current, phase: 'loading', error: undefined }));
        try {
          const data = await request('/list', { query: { cwd } });
          const available = Array.isArray(data.skills)
            ? data.skills
                .filter(
                  (skill) =>
                    skill !== null &&
                    typeof skill === 'object' &&
                    skill.userInvocable !== false,
                )
                .map((skill) => ({ name: skill.name, description: skill.description }))
            : [];
          setCatalog({ phase: 'ready', skills: available, error: undefined });
        } catch (problem) {
          setCatalog({ phase: 'error', skills: [], error: errorMessage(problem, t) });
        }
      }, [cwd, t]);

      React.useEffect(() => {
        void loadCatalog();
      }, [loadCatalog]);

      const composerInput = React.useCallback(() => {
        const root = rootRef.current;
        const scope = root === null ? document : (root.closest('[data-composer-seat]') ?? document);
        return typeof scope.querySelector === 'function'
          ? scope.querySelector('[data-composer-input]')
          : null;
      }, []);

      const insertText = React.useCallback((text) => {
        if (
          inputActions === undefined ||
          typeof inputActions.captureInsertion !== 'function' ||
          typeof inputActions.insertText !== 'function'
        ) {
          showNotice(t('promptInsertFailed'));
          return;
        }
        setMenuOpen(false);
        setPane('root');
        const input = composerInput();
        const focused =
          input !== null &&
          (document.activeElement === input || input.contains(document.activeElement));
        const apply = () => {
          const span = inputActions.captureInsertion();
          if (!inputActions.insertText(text, span)) {
            showNotice(t('promptInsertFailed'));
          }
        };
        if (focused) {
          apply();
          return;
        }
        if (input !== null && typeof input.focus === 'function') input.focus();
        const coarse =
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(pointer: coarse)').matches;
        window.setTimeout(apply, coarse ? 300 : 0);
      }, [composerInput, inputActions, showNotice, t]);

      const saveSkills = React.useCallback(async (next) => {
        if (skillsBusyRef.current || library.data === undefined) return;
        skillsBusyRef.current = true;
        setSkillsBusy(true);
        setSkillsError(undefined);
        const previous = library.data.skills ?? [];
        setLibrary((current) => ({
          ...current,
          data: { ...current.data, skills: next },
        }));
        try {
          const data = await request('/prompt-library', {
            method: 'POST',
            body: { op: 'setSkills', skills: next },
          });
          setLibrary({ phase: 'ready', data, error: undefined });
        } catch (problem) {
          setLibrary((current) => ({
            ...current,
            data: { ...current.data, skills: previous },
          }));
          setSkillsError(errorMessage(problem, t));
        } finally {
          skillsBusyRef.current = false;
          setSkillsBusy(false);
        }
      }, [library.data, t]);

      const confirmRemove = React.useCallback(async () => {
        if (removeBusyRef.current || pendingRemove === undefined) return;
        removeBusyRef.current = true;
        setRemoveBusy(true);
        try {
          const data = await request('/prompt-library', {
            method: 'POST',
            body: { op: 'remove', id: pendingRemove.id },
          });
          setPendingRemove(undefined);
          setLibrary({ phase: 'ready', data, error: undefined });
          setMenuOpen(true);
          setPane('root');
        } catch (problem) {
          setPendingRemove(undefined);
          showNotice(errorMessage(problem, t));
        } finally {
          removeBusyRef.current = false;
          setRemoveBusy(false);
        }
      }, [pendingRemove, showNotice, t]);

      const toggleMenu = () => {
        if (menuOpen) {
          setMenuOpen(false);
          setPane('root');
          return;
        }
        setPane('root');
        setMenuOpen(true);
        void loadLibrary();
      };

      const handleSelect = (id) => {
        if (id === 'action:retry') {
          void loadLibrary();
          return;
        }
        if (id === 'action:add') {
          setPendingEdit(undefined);
          setMenuOpen(false);
          setAddOpen(true);
          return;
        }
        if (id === 'action:edit') {
          setPane('edit');
          return;
        }
        if (id === 'action:remove') {
          setPane('remove');
          return;
        }
        if (id === 'action:back') {
          setPane('root');
          return;
        }
        if (id === 'action:skills') {
          setMenuOpen(false);
          setSkillsError(undefined);
          setSkillsOpen(true);
          void loadCatalog();
          return;
        }
        const prompts = library.data?.prompts ?? [];
        if (id.startsWith('prompt:')) {
          const prompt = prompts.find((item) => `prompt:${item.id}` === id);
          if (prompt !== undefined) insertText(prompt.text);
          return;
        }
        if (id.startsWith('skill:')) {
          const name = id.slice('skill:'.length);
          if (name !== '') insertText(`/${name} `);
          return;
        }
        if (id.startsWith('edit:')) {
          const prompt = prompts.find((item) => `edit:${item.id}` === id);
          if (prompt !== undefined) {
            setPendingEdit(prompt);
            setMenuOpen(false);
            setAddOpen(true);
          }
          return;
        }
        if (id.startsWith('remove:')) {
          const prompt = prompts.find((item) => `remove:${item.id}` === id);
          if (prompt !== undefined) {
            setMenuOpen(false);
            setPendingRemove(prompt);
          }
        }
      };

      const buildMenuItems = () => {
        if (library.data === undefined) {
          const items = [
            {
              type: 'label',
              id: 'label:loading',
              text: library.phase === 'error'
                ? (library.error ?? t('errorGeneric'))
                : t('loading'),
            },
          ];
          if (library.phase === 'error') {
            items.push({ id: 'action:retry', label: t('retry') });
          }
          return items;
        }
        const data = library.data;
        if (pane === 'edit') {
          return [
            {
              id: 'action:back',
              label: t('promptBack'),
              icon: h(IconChevronLeftOutlineRegular, { size: 14 }),
            },
            { type: 'separator', id: 'separator:edit-top' },
            { type: 'label', id: 'label:edit', text: t('promptEdit') },
            ...data.prompts.map((prompt) => ({
              id: `edit:${prompt.id}`,
              label: prompt.name,
            })),
          ];
        }
        if (pane === 'remove') {
          return [
            {
              id: 'action:back',
              label: t('promptBack'),
              icon: h(IconChevronLeftOutlineRegular, { size: 14 }),
            },
            { type: 'separator', id: 'separator:remove-top' },
            { type: 'label', id: 'label:remove', text: t('promptRemove') },
            ...data.prompts.map((prompt) => ({
              id: `remove:${prompt.id}`,
              label: prompt.name,
              danger: true,
            })),
          ];
        }
        const items = [
          { type: 'label', id: 'label:prompts', text: t('promptSectionPrompts') },
        ];
        if (data.prompts.length === 0) {
          items.push({ type: 'label', id: 'label:empty', text: t('promptEmpty') });
        } else {
          for (const prompt of data.prompts) {
            items.push({ id: `prompt:${prompt.id}`, label: prompt.name });
          }
        }
        const selectedNames = new Set(data.skills ?? []);
        const menuSkills = catalog.skills.filter((skill) => selectedNames.has(skill.name));
        if (menuSkills.length > 0) {
          items.push({ type: 'separator', id: 'separator:skills' });
          items.push({ type: 'label', id: 'label:skills', text: t('promptSectionSkills') });
          for (const skill of menuSkills) {
            items.push({
              id: `skill:${skill.name}`,
              label: skill.name,
              icon: h(IconSkillOutlineRegular, { size: 14 }),
            });
          }
        }
        items.push({ type: 'separator', id: 'separator:actions' });
        items.push({
          id: 'action:add',
          label: t('promptAdd'),
          icon: h(IconPlusOutlineRegular, { size: 14 }),
        });
        if (data.prompts.length > 0) {
          items.push({
            id: 'action:edit',
            label: t('promptEdit'),
            icon: h(IconEditOutlineRegular, { size: 14 }),
          });
          items.push({
            id: 'action:remove',
            label: t('promptRemove'),
            icon: h(IconTrashOutlineRegular, { size: 14 }),
          });
        }
        items.push({
          id: 'action:skills',
          label: t('promptChooseSkills'),
          icon: h(IconSkillOutlineRegular, { size: 14 }),
        });
        if (library.error !== undefined) {
          items.push({ type: 'separator', id: 'separator:error' });
          items.push({ type: 'label', id: 'label:error', text: library.error });
        }
        return items;
      };

      return h(
        React.Fragment,
        null,
        h(
          'div',
          {
            ref: rootRef,
            style: { display: 'contents' },
            'data-skill-hub-prompt-menu': true,
            onMouseDownCapture: (event) => {
              if (event.button === 0) event.preventDefault();
            },
          },
          h(Menu, {
            open: menuOpen,
            onClose: () => {
              setMenuOpen(false);
              setPane('root');
            },
            items: buildMenuItems(),
            onSelect: handleSelect,
            anchor: h(
              Tooltip,
              { label: t('promptButton'), side: 'top', portal: true },
              h(
                Button,
                {
                  variant: 'ghost',
                  size: 'sm',
                  style: styles.promptTrigger,
                  'aria-label': t('promptButton'),
                  'aria-haspopup': 'menu',
                  'aria-expanded': menuOpen,
                  onClick: toggleMenu,
                },
                h(IconListPenOutlineRegular, { size: 16 }),
              ),
            ),
            align: 'start',
            side: 'top',
            portal: true,
            maxVisibleRows: 12,
          }),
        ),
        addOpen
          ? h(PromptAddDialog, {
              t,
              prompt: pendingEdit,
              onClose: () => {
                setAddOpen(false);
                setPendingEdit(undefined);
              },
              onSaved: (data) => {
                setAddOpen(false);
                setPendingEdit(undefined);
                setLibrary({ phase: 'ready', data, error: undefined });
                setMenuOpen(true);
                setPane('root');
              },
            })
          : null,
        skillsOpen
          ? h(PromptSkillsDialog, {
              t,
              catalog,
              selected: library.data?.skills ?? [],
              saving: skillsBusy,
              error: skillsError,
              onChange: saveSkills,
              onRetry: () => {
                void loadCatalog();
              },
              onClose: () => {
                setSkillsOpen(false);
                setSkillsError(undefined);
              },
            })
          : null,
        pendingRemove !== undefined
          ? h(ConfirmDialog, {
              title: t('promptRemove'),
              message: t('promptRemoveMessage', { name: pendingRemove.name }),
              confirmLabel: t('promptRemoveConfirm'),
              t,
              onClose: () => {
                if (!removeBusy) setPendingRemove(undefined);
              },
              onConfirm: () => {
                void confirmRemove();
              },
              busy: removeBusy,
            })
          : null,
        notice !== undefined
          ? h(Toast, {
              key: notice.seq,
              text: notice.text,
              icon: h(IconWarningOutlineRegular, { size: 16 }),
              onDone: () => setNotice(undefined),
            })
          : null,
      );
    }

    /** Seção de configurações deste bundle no painel de Plugins. */
    function BundleSettings(props) {
      const appCtx = props.ctx;
      const t = props.t ?? appCtx.locale.bind(NS);
      const [tab, setTab] = React.useState('general');
      const [info, setInfo] = React.useState(undefined);
      const [phase, setPhase] = React.useState('loading');
      const [error, setError] = React.useState(undefined);
      const [extraAgents, setExtraAgents] = React.useState(true);

      React.useEffect(() => {
        let alive = true;
        request('/config')
          .then((data) => {
            if (!alive) return;
            setInfo(data);
            setExtraAgents(data?.extraAgents !== false);
            setPhase('ready');
          })
          .catch((problem) => {
            if (!alive) return;
            setError(errorMessage(problem, t));
            setPhase('ready');
          });
        return () => {
          alive = false;
        };
      }, []);

      const saveExtraAgents = async (next) => {
        const previous = extraAgents;
        setExtraAgents(next);
        setError(undefined);
        setPhase('saving');
        try {
          await request('/state', { method: 'POST', body: { op: 'options', extraAgents: next } });
          setInfo((current) => (current === undefined ? current : { ...current, extraAgents: next }));
          setPhase('saved');
          setTimeout(() => setPhase('ready'), 2200);
        } catch (problem) {
          setExtraAgents(previous);
          setError(errorMessage(problem, t));
          setPhase('ready');
        }
      };

      const tabs = [
        {
          value: 'general',
          label: t('tabGeneral'),
          id: 'skill-hub-settings-tab-general',
          panelId: 'skill-hub-settings-panel-general',
        },
        {
          value: 'about',
          label: t('tabAbout'),
          id: 'skill-hub-settings-tab-about',
          panelId: 'skill-hub-settings-panel-about',
        },
      ];

      return h(
        'section',
        {
          style: styles.settings,
          'data-plugin-settings': true,
          'data-skill-hub-settings': true,
        },
        h('h2', { style: styles.settingsTitle }, t('settingsTitle')),
        error === undefined ? null : h('p', { style: styles.formError, role: 'alert' }, error),
        h(SegmentedTabs, {
          items: tabs,
          value: tab,
          onChange: setTab,
          label: t('settingsTabs'),
        }),
        tab === 'general'
          ? h(
              'div',
              {
                role: 'tabpanel',
                id: 'skill-hub-settings-panel-general',
                'aria-labelledby': 'skill-hub-settings-tab-general',
                style: styles.settingsPanel,
              },
              h(
                'div',
                { style: styles.formRow },
                h('span', { style: styles.formLabel }, t('settingsExtraAgents')),
                h(
                  'span',
                  { style: styles.switchRow, 'data-skill-hub-setting': 'extraAgents' },
                  h(Switch, {
                    checked: extraAgents,
                    onChange: saveExtraAgents,
                    label: t('settingsExtraAgents'),
                    disabled: phase === 'loading' || phase === 'saving',
                    title: t('settingsExtraHint'),
                    describedBy: 'skill-hub-extra-agents-hint',
                  }),
                ),
                h('p', { id: 'skill-hub-extra-agents-hint', style: styles.hint }, t('settingsExtraHint')),
              ),
            )
          : h(
              'div',
              {
                role: 'tabpanel',
                id: 'skill-hub-settings-panel-about',
                'aria-labelledby': 'skill-hub-settings-tab-about',
                style: styles.settingsPanel,
              },
              h(
                'dl',
                { style: styles.infoList },
                h('dt', { style: styles.formLabel }, t('versionLabel')),
                h('dd', { style: styles.infoValue }, info?.version ?? t('loading')),
                h('dt', { style: styles.formLabel }, t('settingsDataDir')),
                h('dd', { style: styles.infoValue }, info?.dataDir ?? t('loading')),
                h('dt', { style: styles.formLabel }, t('settingsLimit')),
                h(
                  'dd',
                  { style: styles.infoValue },
                  t('bytesValue', { value: info?.maxBodyBytes ?? 65536 }),
                ),
              ),
              h('p', { style: styles.hint }, t('settingsNote')),
            ),
        phase === 'saved'
          ? h('p', { style: styles.savedNote, role: 'status' }, t('settingsSaved'))
          : null,
      );
    }

    /** Página principal. */
    function Panel(props) {
      const appCtx = props.appCtx;
      const t = props.t ?? appCtx.locale.bind(NS);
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

      const load = React.useCallback(async (workspace) => {
        setModel((current) => ({ ...current, phase: 'loading', error: undefined }));
        try {
          const data = await request('/list', { query: { cwd: workspace } });
          setModel({ phase: 'ready', data, error: undefined });
        } catch (error) {
          setModel({ phase: 'error', data: undefined, error: errorMessage(error, t) });
        }
      }, []);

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

      const openSettings = () => {
        if (!openPluginSettings(appCtx, PACKAGE_NAME)) setNotice(t('settingsMissing'));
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
          setNotice(errorMessage(problem, t));
        }
      };

      const activeFilters =
        (sourceFilter !== null ? 1 : 0) + (markFilter !== null ? 1 : 0) + (stateFilter !== 'all' ? 1 : 0);

      const clearFilters = () => {
        setSourceFilter(null);
        setMarkFilter(null);
        setStateFilter('all');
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
          setNotice(errorMessage(error, t));
        } finally {
          setBusy((current) => {
            const next = { ...current };
            delete next[skill.name];
            return next;
          });
        }
      };

      const sourceOptions = (data?.groups ?? []).map((group) => ({
        value: group.id,
        label: `${groupLabel(group.id, t)} (${group.count})`,
      }));
      const markOptions = [
        { value: 'plugin', label: t('markPlugin') },
        { value: 'nofile', label: t('markNoFile') },
        { value: 'linked', label: t('markLinked') },
        { value: 'readonly', label: t('markReadonly') },
      ];

      const categoryPanelId = `${CATEGORY_PANEL_PREFIX}${categoryFilter}`;
      const categoryTabId = `${CATEGORY_TAB_PREFIX}${categoryFilter}`;
      const statePanelId = `skill-hub-state-filter-${stateFilter}-panel`;
      const stateTabId = `skill-hub-state-filter-${stateFilter}`;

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
              Button,
              {
                variant: 'primary',
                onClick: () => setDialog({ kind: 'create' }),
                'data-skill-hub-action': 'create',
              },
              t('newSkill'),
            ),
            h(
              Button,
              {
                variant: 'outline',
                onClick: () => setDialog({ kind: 'import' }),
                'data-skill-hub-action': 'import',
              },
              t('importSkill'),
            ),
            h(
              Button,
              {
                variant: 'outline',
                onClick: () => setDialog({ kind: 'trash' }),
                'data-skill-hub-action': 'trash',
              },
              t('trash'),
            ),
            h(
              Button,
              {
                variant: 'outline',
                onClick: refreshing ? undefined : () => load(cwd),
                disabled: refreshing,
                'aria-label': t(refreshing ? 'refreshing' : 'refresh'),
                'data-skill-hub-action': 'refresh',
              },
              t(refreshing ? 'refreshing' : 'refresh'),
            ),
            h(
              Tooltip,
              { label: t('openSettings'), side: 'bottom' },
              h(Button, {
                variant: 'outline',
                'aria-label': t('openSettings'),
                'data-plugin-settings-shortcut': true,
                'data-skill-hub-action': 'settings',
                icon: h(IconSettingsOutlineRegular, { size: 18 }),
                onClick: openSettings,
              }),
            ),
          ),
        ),

        h(
          'div',
          { style: styles.toolbar },
          h(Input, {
            type: 'search',
            value: search,
            placeholder: t('searchPlaceholder'),
            'aria-label': t('search'),
            onChange: (event) => setSearch(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Escape') setSearch('');
            },
          }),
          workspaces.length > 1
            ? h(SearchableSelect, {
                label: t('workspace'),
                value: cwd,
                options: [
                  { value: '', label: t('allWorkspaces') },
                  ...workspaces.map((workspace) => ({ value: workspace.root, label: workspace.name })),
                ],
                onChange: setCwd,
                placeholder: t('allWorkspaces'),
                searchLabel: t('searchOptions'),
                emptyMessage: t('noMatches'),
                clearLabel: t('clearSearch'),
                portal: true,
              })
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
              : `${t('filters')} (${t('filtersActive', { count: activeFilters })})`,
          ),
          h(
            'div',
            { style: styles.facetRow },
            h('span', { style: styles.facetLabel }, t('state')),
            h(SegmentedControl, {
              id: 'skill-hub-state-filter',
              value: stateFilter,
              onChange: setStateFilter,
              label: t('state'),
              options: [
                { value: 'all', label: t('stateAll') },
                { value: 'on', label: t('stateOn') },
                { value: 'off', label: t('stateOff') },
              ],
            }),
          ),
          (data?.groups ?? []).length > 0
            ? h(
                'div',
                { style: styles.facetRow },
                h(SearchableMultiSelect, {
                  label: t('source'),
                  values: sourceFilter ?? [],
                  options: sourceOptions,
                  onChange: (values) => setSourceFilter(values.length === 0 ? null : values),
                  summary: (selected) => multiSummary(selected, t),
                  placeholder: t('allSources'),
                  searchLabel: t('searchOptions'),
                  emptyMessage: t('noMatches'),
                  clearLabel: t('clearSelection'),
                }),
              )
            : null,
          h(
            'div',
            { style: styles.facetRow },
            h(SearchableMultiSelect, {
              label: t('marks'),
              values: markFilter ?? [],
              options: markOptions,
              onChange: (values) => setMarkFilter(values.length === 0 ? null : values),
              summary: (selected) => multiSummary(selected, t),
              placeholder: t('allMarks'),
              searchLabel: t('searchOptions'),
              emptyMessage: t('noMatches'),
              clearLabel: t('clearSelection'),
            }),
          ),
          activeFilters > 0
            ? h(Button, { size: 'sm', variant: 'outline', onClick: clearFilters }, t('clearFilters'))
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
                Button,
                { size: 'sm', variant: 'outline', onClick: () => setNotice(undefined) },
                t('close'),
              ),
            ),

        h(
          'div',
          {
            role: 'tabpanel',
            id: categoryPanelId,
            'aria-labelledby': categoryTabId,
            style: styles.sectionStack,
          },
          h(
            'div',
            {
              role: 'tabpanel',
              id: statePanelId,
              'aria-labelledby': stateTabId,
              style: styles.sectionStack,
            },
            model.phase === 'error'
              ? h(
                  'section',
                  { style: styles.card },
                  h('p', { style: styles.emptyTitle }, t('errorTitle')),
                  h('p', { style: styles.emptyHint }, model.error ?? ''),
                  h(
                    Button,
                    {
                      variant: 'outline',
                      style: { marginTop: '12px' },
                      onClick: () => load(cwd),
                    },
                    t('retry'),
                  ),
                )
              : model.phase === 'loading'
                ? h(
                    'section',
                    { style: styles.card },
                    h('p', { style: styles.emptyTitle }, t('loading')),
                  )
                : filtered.length === 0
                  ? h(
                      'section',
                      { style: styles.card },
                      h(
                        'p',
                        { style: styles.emptyTitle },
                        skills.length === 0 ? t('emptyTitle') : t('emptyFiltered'),
                      ),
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

            data?.complete === false
              ? h('div', { style: styles.warning }, t('incomplete'))
              : null,

            h(
              'footer',
              { style: styles.footer },
              h(
                'span',
                null,
                filtered.length === 1
                  ? t('skillsCountOne')
                  : t('skillsCount', { count: filtered.length }),
              ),
              h('span', null, t('tokensTotal', { value: formatNumber(totalTokens) })),
            ),
          ),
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
                    message: t('deleteConfirm', { name: dialog.skill.name }),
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
                        setNotice(errorMessage(problem, t));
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
      ctx.effect(() => ctx.locale.register(NS, { en, pt, es, zh }), 'skill-hub: dicionários');
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL_ID, order: 26, locale: NS, label: () => t('panel') },
          Icon,
        ),
      );
      ctx.slots.inject('main', () =>
        ctx.slots.register(
          { name: 'main', key: PANEL_ID, locale: NS, inject: () => ({ appCtx: ctx }) },
          Panel,
        ),
      );
      ctx.slots.inject('plugins.bundle.config', () =>
        ctx.slots.register(
          { name: 'plugins.bundle.config', key: PACKAGE_NAME, locale: NS },
          (props) => h(BundleSettings, { ...(props || {}), ctx }),
        ),
      );
      ctx.slots.inject('conversation.input.left', () =>
        ctx.slots.register(
          {
            name: 'conversation.input.left',
            id: PROMPT_MENU_ID,
            order: 10,
            locale: NS,
            inject: () => ({ appCtx: ctx }),
          },
          PromptLibraryEntry,
        ),
      );
    }

    return { inject: ['slots', 'locale'], apply };
  },
});
