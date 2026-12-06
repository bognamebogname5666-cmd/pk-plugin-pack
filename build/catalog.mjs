import catalog from '../shared/plugins.json' with { type: 'json' };

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function renderCatalog() {
  return catalog.map(plugin => {
    const { id, name, type, summary, category } = Object.fromEntries(
      ['id', 'name', 'type', 'summary', 'category'].map(key => [key, escapeHtml(plugin[key])])
    );
    const image = plugin.image === false ? '' : `
        <span class="plugin-screen"><img src="./media/ui/${id}.webp" loading="lazy" decoding="async" alt=""></span>`;
    return `<li class="plugin-card" data-item="${id}" data-category="${category}" data-reveal>
      <button type="button" class="plugin-open" data-plugin="${id}" aria-haspopup="dialog">${image}
        <span class="plugin-body">
          <span class="plugin-title"><strong>PK ${name}</strong><span class="card-arrow" aria-hidden="true">↗</span></span>
          <span class="plugin-type">${type}</span>
          <span class="plugin-summary">${summary}</span>
        </span>
      </button>
    </li>`;
  }).join('\n');
}

export function catalogHtml() {
  return {
    name: 'pk-catalog-content',
    transformIndexHtml(html) {
      return html.replace('<!-- @catalog -->', renderCatalog());
    }
  };
}
