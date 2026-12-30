'use strict';
// Caspio renders each part of a record with its own layout. Read the values out
// of those embeds and show them in one consistent format. Parts with no data
// (including Caspio's lone "." message) stay hidden.
(() => {
  const area = document.querySelector('.detail-content');
  if (!area || area.hidden) return;
  const heading = document.querySelector('.detail-page h1');
  const frames = [...area.querySelectorAll('.detail-frame[data-kind]')];
  const clean = text => (text || '').replace(/\s+/g, ' ').trim();
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  // Copy text, line breaks, emphasis and links. Caspio's inline styles are dropped.
  const copy = (source, target) => {
    for (const child of source.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) { target.append(child.textContent); continue; }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      const tag = child.tagName.toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      let next = target;
      if (tag === 'a' && /^https?:|^(case|opinion)\.html/i.test(child.getAttribute('href') || '')) {
        next = el('a');
        next.setAttribute('href', child.getAttribute('href'));
        target.append(next);
      } else if (['br','p','ul','ol','li','em','i','strong','b'].includes(tag)) {
        next = el(tag);
        target.append(next);
      }
      copy(child, next);
    }
    return target;
  };

  // A web address as link text is unreadable, so name the site instead.
  const tidyLinks = node => {
    for (const a of node.querySelectorAll('a')) {
      const text = clean(a.textContent);
      if (!/^https?:\/\/\S+$/i.test(text)) continue;
      try { a.textContent = `${new URL(text).hostname.replace(/^www\./, '')} ↗`; } catch { /* keep the address */ }
    }
  };
  const field = (label, source) => {
    if (!source || (!clean(source.textContent) && !source.querySelector('a'))) return null;
    const value = copy(source, el('dd'));
    tidyLinks(value);
    return {label: clean(label).replace(/:$/, ''), value};
  };
  const factList = fields => {
    const list = el('dl', 'record-facts');
    for (const {label, value} of fields) {
      const pair = el('div');
      pair.append(el('dt', '', label), value);
      list.append(pair);
    }
    return list;
  };

  const readSummary = frame => {
    const prose = [], facts = [];
    let label = '';
    for (const node of frame.querySelectorAll('.cbFormLabelCell,.cbFormDataCell,.cbFormDataCellNumberDate,.cbHTMLBlockContainer')) {
      if (node.classList.contains('cbFormLabelCell')) { label = node.textContent; continue; }
      let item;
      if (node.classList.contains('cbHTMLBlockContainer')) {
        item = field(node.querySelector('.cbFormLabel')?.textContent, node.querySelector('.cbFormData'));
      } else {
        item = field(label, node);
        label = '';
      }
      if (!item || !item.label) continue;
      (/^summary/i.test(item.label) ? prose : facts).push(item);
    }
    if (!prose.length && !facts.length) return null;
    const card = el('div', 'record-card');
    for (const {label: title, value} of prose) {
      const block = el('section', 'record-prose');
      const body = el('div');
      body.append(...value.childNodes);
      block.append(el('h2', '', title), body);
      card.append(block);
    }
    if (facts.length) card.append(factList(facts));
    return card;
  };

  const readList = (frame, kind) => {
    const cards = [];
    for (const item of frame.querySelectorAll('.cbResultSetPanelDataContainer')) {
      let label = '', title = null;
      const facts = [];
      for (const node of item.children) {
        if (node.tagName === 'DT') { label = node.textContent; continue; }
        const link = node.querySelector('a');
        let name = label, source = node;
        const inline = !label && node.firstElementChild?.tagName === 'SPAN' && /:\s*$/.test(node.firstElementChild.textContent);
        if (inline) {
          name = node.firstElementChild.textContent;
          source = node.cloneNode(true);
          source.firstElementChild.remove();
        }
        label = '';
        const entry = field(name, source);
        if (!entry) continue;
        if (!title && (/^(document|type|court)$/i.test(entry.label) || (!entry.label && link && kind === 'secondary'))) {
          title = entry.value;
          continue;
        }
        if (!entry.label) entry.label = kind === 'opinions' ? 'Details' : 'Link';
        facts.push(entry);
      }
      if (!title && !facts.length) continue;
      const card = el('article', 'record-card record-item');
      if (title) {
        const head = el('h3');
        head.append(...title.childNodes);
        card.append(head);
      }
      if (facts.length) card.append(factList(facts));
      cards.push(card);
    }
    if (!cards.length) return null;
    const list = el('div', 'record-list');
    list.append(...cards);
    return list;
  };

  const states = frames.map(frame => {
    const holder = el('div', 'record-view');
    const section = frame.closest('.detail-section');
    frame.after(holder);
    frame.classList.add('record-source');
    if (section) section.hidden = true;
    return {frame, holder, section, kind: frame.dataset.kind, seen: ''};
  });

  const render = state => {
    const {frame, holder, section, kind} = state;
    if (!frame.querySelector('[class*="cbFormSection"],.cbFormDataCell,.cbColumnarReport,.cbResultSetRecordMessage,table')) return;
    const signature = frame.innerHTML;
    if (signature === state.seen) return;
    state.seen = signature;
    if (kind === 'name') {
      const name = clean(frame.querySelector('.cbFormData')?.textContent);
      if (name) { heading.textContent = name; document.title = `${name} | DAIL`; }
      return;
    }
    const view = kind === 'summary' ? readSummary(frame) : readList(frame, kind);
    holder.replaceChildren(...(view ? [view] : []));
    // Keep Caspio's own version if it has more pages, or a layout this cannot read.
    const paged = frame.querySelector('[class*="cbResultSetNavigation"] a');
    const unread = !view && !frame.querySelector('.cbResultSetRecordMessage,.cbColumnarReport,[class*="cbFormSection"]');
    frame.classList.toggle('record-source', !(paged || unread));
    holder.hidden = !!paged;
    if (section) section.hidden = !(view || paged || unread);
  };

  const update = () => states.forEach(render);
  new MutationObserver(update).observe(area, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['href']});
  update();
  setTimeout(() => {
    if (area.querySelector('[class*="cbFormSection"],.cbFormDataCell,.cbColumnarReport')) return;
    const note = el('p', 'notice', 'This record could not be loaded. Refresh the page, or go back and select it again.');
    area.before(note);
  }, 12000);
})();
