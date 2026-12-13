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
      headerActions: { display: 'flex', alignItems: 'center', gap: '8px' },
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
      return new Intl.NumberFormat('pt-BR').format(value);
    }

    /** Linha de uma skill. */
    function Row(props) {
      const { skill, t, onDetail, onToggle, busy } = props;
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
      const { group, skills, open, onToggle, t, onDetail, onToggleSkill, busy } = props;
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
                busy: busy[skill.name] === true,
              }),
            )
          : null,
      );
    }

    /** Janela de detalhe com o corpo da skill. */
    function Detail(props) {
      const { skill, t, onClose } = props;
      const [state, setState] = React.useState({ phase: 'loading' });
      const [copied, setCopied] = React.useState(false);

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

    /** Página principal. */
    function Panel(props) {
      const t = props.t;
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

      const toggleFold = (id) => {
        setFolds((current) => {
          const next = { ...current, [id]: !current[id] };
          writeView({ ...initialView.current, folds: next });
          return next;
        });
      };

      const data = model.data;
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

        detail === undefined
          ? null
          : h(Detail, { skill: detail, t, onClose: () => setDetail(undefined) }),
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
          { name: 'main', key: PANEL_ID, locale: NS, inject: () => ({ t }) },
          Panel,
        ),
      );
    }

    return { inject: ['slots', 'locale'], apply };
  },
});
