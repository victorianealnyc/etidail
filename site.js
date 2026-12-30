'use strict';
(() => {
  const area = document.querySelector('[data-embed]');
  if (!area) return;
  const detail = document.body.dataset.page === 'case' || document.body.dataset.page === 'opinion';
  const pid = new URL(location.href).searchParams.get('pid');
  const validId = value => /^\d{1,12}$/.test(value || '');
  if (detail) {
    if (!validId(pid)) {
      area.hidden = true;
      document.querySelector('.missing').hidden = false;
      return;
    }

  }

  const button = document.querySelector('.filter-button');
  let open = false;
  let wrapper;
  const toggle = () => {
    if (!wrapper) return;
    wrapper.classList.toggle('dail-collapsed', !open);
    button.setAttribute('aria-expanded', String(open));
  };
  button?.addEventListener('click', () => { open = !open; toggle(); });
  const loading = document.querySelector('.loading');
  const failure = document.querySelector('.failure');
  const hasContent = () => area.querySelector('section.cbSearchSpa, .cbResultSetTable, .cbResultSetRecord, .cbFormTable');
  const ready = () => {
    if (button) {
      const current = area.querySelector('section.cbSearchSpa')?.parentElement;
      if (current) {
        if (wrapper !== current) {
          wrapper?.classList.remove('dail-filter-wrap', 'dail-collapsed');
          if (wrapper?.id === 'filters-form-region') wrapper.removeAttribute('id');
          wrapper = current;
          wrapper.id = 'filters-form-region';
          wrapper.classList.add('dail-filter-wrap');
          const search = wrapper.querySelector('.cbSearchSpa');
          const keyword = [...search.querySelectorAll(':scope > div > label')].find(label => label.textContent.trim().toLowerCase() === 'keyword');
          if (keyword?.htmlFor) {
            const input = [...search.querySelectorAll('input[type=text]')].find(field => field.id === keyword.htmlFor);
            input?.parentElement.classList.add('dail-keyword-field');
          }
          const submit = search.querySelector('input[type=submit],button[type=submit]');
          submit?.parentElement.classList.add('dail-submit-wrap');
          toggle();
        }
        button.hidden = false;
      }
    }
    if (loading && hasContent()) { loading.hidden = true; failure.hidden = true; }
  };
  const localLink = a => {
    let url;
    try { url = new URL(a.getAttribute('href'), location.href); } catch { return; }
    if (url.origin !== 'https://blogs.gwu.edu' || !url.pathname.startsWith('/law-eti/')) return;
    // Caspio writes some record links as pid=251.00.
    const id = (url.searchParams.get('pid') || '').replace(/\.0+$/, '');
    if (!validId(id)) return;
    const wpPage = url.searchParams.get('page_id');
    const path = url.pathname.replace(/\/+$/,'');
    const route = wpPage === '10' || path.endsWith('/case-detail-page') ? 'case.html'
      : wpPage === '3271' || path.endsWith('/dail-the-database-of-ai-litigation-opinion-detail') ? 'opinion.html' : '';
    if (route) a.setAttribute('href', `${route}?pid=${id}`);
  };
  area.querySelectorAll('a[href]').forEach(localLink);
  new MutationObserver(changes => {
    for (const change of changes) {
      if (change.type === 'attributes') localLink(change.target);
      for (const node of change.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches('a[href]')) localLink(node);
        node.querySelectorAll('a[href]').forEach(localLink);
      }
    }
    ready();
  }).observe(area, {childList:true, subtree:true, attributes:true, attributeFilter:['href']});
  ready();
  if (loading && !hasContent()) {
    loading.hidden = false;
    setTimeout(() => { if (!hasContent()) { loading.hidden = true; failure.hidden = false; } }, 10000);
  }
})();


(() => {
  const dialog = document.querySelector('.dail-info-dialog');
  const resources = document.querySelector('.dail-resources');
  if (!dialog?.showModal || !resources) return;
  const card = dialog.querySelector('.dail-dialog-card');
  const title = dialog.querySelector('h2');
  const scroll = dialog.querySelector('.dail-dialog-scroll');
  const close = dialog.querySelector('.dail-dialog-close');
  let opener;
  let backdropPress = false;
  for (const source of resources.querySelectorAll('details.dail-resource')) {
    const summary = source.querySelector('summary');
    const content = source.querySelector('.resource-copy');
    if (!summary || !content) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dail-resource-pill';
    button.textContent = summary.textContent.trim();
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-controls', dialog.id);
    button.addEventListener('click', () => {
      opener = button;
      title.textContent = button.textContent;
      scroll.replaceChildren(content);
      dialog.showModal();
      scroll.scrollTop = 0;
      title.focus({preventScroll:true});
    });
    source.replaceWith(button);
  }
  resources.classList.add('has-dialogs');
  close.addEventListener('click', () => dialog.close());
  const outside = event => {
    const {left,right,top,bottom} = card.getBoundingClientRect();
    return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
  };
  dialog.addEventListener('pointerdown', event => { backdropPress = event.target === dialog && outside(event); });
  dialog.addEventListener('click', event => {
    if (backdropPress && event.target === dialog && outside(event)) dialog.close();
    backdropPress = false;
  });
  dialog.addEventListener('close', () => { opener?.focus({preventScroll:true}); });
})();
