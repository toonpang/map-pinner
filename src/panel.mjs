const panel = (function () {
  let root;
  let body;
  let draft;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function openLightbox(url) {
    const lb = document.getElementById('lightbox');
    lb.querySelector('img').src = url;
    lb.classList.add('open');
  }

  function swatchRow() {
    const row = el('div', 'swatches');
    PALETTE.forEach((c) => {
      const b = el('button', 'swatch');
      b.style.background = c.hex;
      b.title = c.name;
      b.dataset.hex = c.hex;
      if (c.hex === draft.color) b.classList.add('selected');
      b.addEventListener('click', () => {
        draft.color = c.hex;
        row.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('selected', s.dataset.hex === c.hex));
        if (draft.handlers.onColor) draft.handlers.onColor(c.hex);
      });
      row.appendChild(b);
    });
    return row;
  }

  function gallery(editable) {
    const grid = el('div', 'gallery');
    draft.items.forEach((it, idx) => {
      const fig = el('div', 'thumb');
      const img = el('img');
      img.src = it.url;
      img.addEventListener('click', () => openLightbox(it.url));
      fig.appendChild(img);
      if (editable) {
        const rm = el('button', 'thumb-remove', '×');
        rm.addEventListener('click', () => {
          if (it.kind === 'new') URL.revokeObjectURL(it.url);
          draft.items.splice(idx, 1);
          renderBody();
        });
        fig.appendChild(rm);
      }
      grid.appendChild(fig);
    });
    return grid;
  }

  async function addFiles(fileList) {
    for (const f of fileList) {
      if (!f.type.startsWith('image/')) continue;
      try {
        const blob = await resizeImageToBlob(f, CONFIG.IMAGE_MAX_EDGE, CONFIG.JPEG_QUALITY);
        draft.items.push({ kind: 'new', blob, url: URL.createObjectURL(blob) });
      } catch {
        alert('Sorry, that image could not be added (it may be corrupt or in an unsupported format).');
      }
    }
    renderBody();
  }

  function editForm() {
    body.innerHTML = '';
    const title = el('input', 'field-title');
    title.placeholder = 'Title';
    title.value = draft.title;
    title.addEventListener('input', () => { draft.title = title.value; });

    const desc = el('textarea', 'field-desc');
    desc.placeholder = 'Description';
    desc.value = draft.description;
    desc.addEventListener('input', () => { draft.description = desc.value; });

    const fileBtn = el('label', 'btn btn-ghost', 'Add photos');
    const file = el('input');
    file.type = 'file';
    file.accept = 'image/*';
    file.multiple = true;
    file.style.display = 'none';
    file.addEventListener('change', () => { addFiles(file.files); file.value = ''; });
    fileBtn.appendChild(file);

    const actions = el('div', 'panel-actions');
    const save = el('button', 'btn btn-primary', 'Save');
    const cancel = el('button', 'btn btn-ghost', 'Cancel');
    save.addEventListener('click', () => {
      draft.handlers.onSave({
        title: draft.title.trim(),
        description: draft.description.trim(),
        color: draft.color,
        keepImageIds: draft.items.filter((i) => i.kind === 'existing').map((i) => i.id),
        newBlobs: draft.items.filter((i) => i.kind === 'new').map((i) => i.blob),
      });
    });
    cancel.addEventListener('click', () => draft.handlers.onCancel());
    actions.append(save, cancel);

    body.append(
      el('div', 'panel-label', 'Title'), title,
      el('div', 'panel-label', 'Description'), desc,
      el('div', 'panel-label', 'Color'), swatchRow(),
      el('div', 'panel-label', 'Photos'), gallery(true), fileBtn,
      actions,
    );
  }

  function viewForm() {
    body.innerHTML = '';
    body.append(el('h2', 'view-title', draft.title || 'Untitled'));
    const dot = el('span', 'color-dot');
    dot.style.background = draft.color;
    const meta = el('div', 'view-meta');
    meta.append(dot);
    body.append(meta);
    if (draft.description) body.append(el('p', 'view-desc', draft.description));
    if (draft.items.length) body.append(gallery(false));

    const actions = el('div', 'panel-actions');
    const edit = el('button', 'btn btn-primary', 'Edit');
    const del = el('button', 'btn btn-danger', 'Delete');
    const close = el('button', 'btn btn-ghost', 'Close');
    edit.addEventListener('click', () => draft.handlers.onEdit());
    del.addEventListener('click', () => draft.handlers.onDelete());
    close.addEventListener('click', () => draft.handlers.onClose());
    actions.append(edit, del, close);
    body.append(actions);
  }

  function renderBody() {
    if (draft.mode === 'view') viewForm();
    else editForm();
  }

  function open() {
    root.classList.add('open');
  }

  function closePanel() {
    if (draft) {
      for (const it of draft.items) {
        if (it.kind === 'new') URL.revokeObjectURL(it.url);
      }
    }
    root.classList.remove('open');
    draft = null;
  }

  return {
    mount(panelEl) {
      root = panelEl;
      body = panelEl.querySelector('.panel-body');
      panelEl.querySelector('.panel-close').addEventListener('click', () => {
        if (draft && draft.handlers.onClose) draft.handlers.onClose();
        else if (draft && draft.handlers.onCancel) draft.handlers.onCancel();
        else closePanel();
      });
    },
    openNew(handlers) {
      draft = { mode: 'edit', title: '', description: '', color: DEFAULT_COLOR, items: [], handlers };
      renderBody();
      open();
    },
    openView(pin, images, handlers) {
      draft = {
        mode: 'view', title: pin.title, description: pin.description, color: pin.color,
        items: images.map((i) => ({ kind: 'existing', id: i.id, url: i.url })), handlers,
      };
      renderBody();
      open();
    },
    openEdit(pin, images, handlers) {
      draft = {
        mode: 'edit', title: pin.title, description: pin.description, color: pin.color,
        items: images.map((i) => ({ kind: 'existing', id: i.id, url: i.url })), handlers,
      };
      renderBody();
      open();
    },
    close() {
      closePanel();
    },
  };
})();
