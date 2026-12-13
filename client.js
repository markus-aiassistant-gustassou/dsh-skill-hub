/**
 * Central de Skills: uma linha na barra lateral e uma página própria.
 *
 * A página lista as skills que o modelo realmente recebe, agrupadas pela origem
 * oficial, com busca, filtros, detalhe, criação, edição, importação e lixeira.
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

    const en = {
      panel: 'Central de Skills',
      title: 'Central de Skills',
      subtitle: 'The skills the model receives, by source, with the controls to manage them.',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      loading: 'Loading…',
      emptyTitle: 'No skill loaded yet',
      emptyHint: 'Create a skill under ~/.dsh/skills or .dsh/skills and it appears here.',
      errorTitle: 'Could not load the skill list',
      retry: 'Try again',
      version: 'Version {value}',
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
      errorTitle: 'Não foi possível carregar a lista de skills',
      retry: 'Tentar de novo',
      version: 'Versão {value}',
    };

    const styles = {
      page: {
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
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
        maxWidth: '62ch',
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
        marginTop: 'auto',
        fontSize: '12px',
        color: 'var(--dsw-alias-label-tertiary)',
      },
    };

    /** Ícone da barra lateral. */
    function Icon() {
      return h(
        'svg',
        {
          width: 16,
          height: 16,
          viewBox: '0 0 16 16',
          fill: 'none',
          'aria-hidden': 'true',
        },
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

    /** Página principal. */
    function Panel(props) {
      const t = props.t;
      const [status, setStatus] = React.useState({ phase: 'loading', version: '' });

      const load = React.useCallback(async () => {
        setStatus((current) => ({ ...current, phase: 'loading' }));
        try {
          const health = await request('/health');
          setStatus({ phase: 'ready', version: health?.version ?? '' });
        } catch (error) {
          setStatus({ phase: 'error', version: '', message: error?.message ?? String(error) });
        }
      }, []);

      React.useEffect(() => {
        load();
      }, [load]);

      const refreshing = status.phase === 'loading';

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
            'button',
            {
              type: 'button',
              style: { ...styles.button, opacity: refreshing ? 0.6 : 1 },
              onClick: refreshing ? undefined : load,
              disabled: refreshing,
              'aria-label': t(refreshing ? 'refreshing' : 'refresh'),
            },
            t(refreshing ? 'refreshing' : 'refresh'),
          ),
        ),
        h(
          'section',
          { style: styles.card },
          status.phase === 'error'
            ? h(
                'div',
                null,
                h('p', { style: styles.emptyTitle }, t('errorTitle')),
                h('p', { style: styles.emptyHint }, status.message ?? ''),
                h(
                  'button',
                  { type: 'button', style: { ...styles.button, marginTop: '12px' }, onClick: load },
                  t('retry'),
                ),
              )
            : h(
                'div',
                null,
                h(
                  'p',
                  { style: styles.emptyTitle },
                  status.phase === 'loading' ? t('loading') : t('emptyTitle'),
                ),
                status.phase === 'loading' ? null : h('p', { style: styles.emptyHint }, t('emptyHint')),
              ),
        ),
        h(
          'footer',
          { style: styles.footer },
          t('version').replace('{value}', status.version === '' ? '…' : status.version),
        ),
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
