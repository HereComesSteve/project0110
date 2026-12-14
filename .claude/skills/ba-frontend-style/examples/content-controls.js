/* Product behavior for the illustrative workspace collection, not part of the
   style contract. Keep an existing app's own filtering/selection logic. */
(() => {
  'use strict';
  function init() {
    const byId = (id) => document.getElementById(id),
      list = byId('batch-content-list'),
      dialog = byId('content-filter-dialog');
    const rows = [...list.children],
      selected = new Set(),
      master = byId('select-visible'),
      copies = byId('export-copies');
    let category = 'all',
      descending = false,
      filters = { categories: ['note', 'component'], states: ['ready', 'review', 'locked'] },
      saved = null;
    const categoryButtons = [...document.querySelectorAll('[data-content-category]')];
    function sync() {
      const visible = rows.filter((r) => !r.hidden),
        eligible = visible.filter((r) => !r.querySelector('input').disabled),
        chosen = eligible.filter((r) => selected.has(r.dataset.contentId));
      master.disabled = eligible.length === 0;
      master.checked = eligible.length > 0 && chosen.length === eligible.length;
      master.indeterminate = chosen.length > 0 && chosen.length < eligible.length;
      rows.forEach((r) => (r.querySelector('input').checked = selected.has(r.dataset.contentId)));
      byId('selected-content-count').textContent = selected.size;
      const hidden = rows.filter((r) => r.hidden && selected.has(r.dataset.contentId)).length;
      byId('content-selection-note').textContent = selected.size
        ? `${visible.length} 项可见${hidden ? `，另有 ${hidden} 项已选资料被筛选隐藏` : ''}`
        : '选择需要处理的资料。';
      byId('content-empty').hidden = visible.length > 0;
      byId('run-content-batch').disabled =
        selected.size === 0 || !copies.validity.valid || copies.value === '';
      byId('save-content-config').disabled = !copies.validity.valid || copies.value === '';
    }
    function render() {
      rows.forEach(
        (r) =>
          (r.hidden =
            (category !== 'all' && r.dataset.category !== category) ||
            !filters.categories.includes(r.dataset.category) ||
            !filters.states.includes(r.dataset.state))
      );
      [...rows]
        .sort(
          (a, b) => a.dataset.contentId.localeCompare(b.dataset.contentId) * (descending ? -1 : 1)
        )
        .forEach((r) => list.append(r));
      const active = filters.categories.length !== 2 || filters.states.length !== 3;
      byId('content-filter-label').textContent = active ? '筛选已应用' : '筛选';
      sync();
    }
    list.addEventListener('change', (e) => {
      const input = e.target.closest('[data-content-select]');
      if (!input || input.disabled) return;
      input.checked
        ? selected.add(input.dataset.contentSelect)
        : selected.delete(input.dataset.contentSelect);
      sync();
    });
    master.onchange = () => {
      rows
        .filter((r) => !r.hidden && !r.querySelector('input').disabled)
        .forEach((r) =>
          master.checked ? selected.add(r.dataset.contentId) : selected.delete(r.dataset.contentId)
        );
      sync();
    };
    byId('clear-content-selection').onclick = () => {
      selected.clear();
      sync();
    };
    function selectCategory(button) {
      category = button.dataset.contentCategory;
      categoryButtons.forEach((b) => b.setAttribute('aria-pressed', b === button));
      render();
    }
    categoryButtons.forEach((button, index) => {
      button.onclick = () => selectCategory(button);
      button.onkeydown = (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const next =
          categoryButtons[
            (index + (e.key === 'ArrowRight' ? 1 : -1) + categoryButtons.length) %
              categoryButtons.length
          ];
        selectCategory(next);
        next.focus();
      };
    });
    byId('content-sort').onclick = (e) => {
      descending = !descending;
      e.currentTarget.setAttribute('aria-pressed', descending);
      byId('content-sort-label').textContent = descending ? '降序' : '升序';
      render();
    };
    byId('open-content-filter').onclick = () => {
      dialog
        .querySelectorAll('[data-filter-category]')
        .forEach((i) => (i.checked = filters.categories.includes(i.dataset.filterCategory)));
      dialog
        .querySelectorAll('[data-filter-state]')
        .forEach((i) => (i.checked = filters.states.includes(i.dataset.filterState)));
      dialog.showModal();
    };
    byId('reset-content-filter').onclick = () =>
      dialog.querySelectorAll('input[type=checkbox]').forEach((i) => (i.checked = true));
    byId('apply-content-filter').onclick = () => {
      filters = {
        categories: [...dialog.querySelectorAll('[data-filter-category]:checked')].map(
          (i) => i.dataset.filterCategory
        ),
        states: [...dialog.querySelectorAll('[data-filter-state]:checked')].map(
          (i) => i.dataset.filterState
        )
      };
      render();
      dialog.close();
    };
    BAControls.installStepper(byId('export-stepper'));
    copies.addEventListener('input', sync);
    copies.addEventListener('change', sync);
    byId('save-content-config').onclick = () => {
      saved = {
        category,
        descending,
        filters: { categories: [...filters.categories], states: [...filters.states] },
        selected: [...selected],
        copies: copies.value
      };
      byId('content-action-status').textContent =
        `已保存本页配置：${saved.selected.length} 项资料，每项 ${saved.copies} 份。`;
    };
    byId('run-content-batch').onclick = () => {
      sync();
      if (byId('run-content-batch').disabled) return;
      const names = rows
        .filter((r) => selected.has(r.dataset.contentId))
        .map((r) => r.querySelector('h3').textContent);
      byId('content-action-status').textContent =
        `处理清单已生成：${names.join('、')}，共 ${selected.size * Number(copies.value)} 份。示例保存在本页内存中。`;
    };
    document
      .querySelectorAll('[data-content-open]')
      .forEach(
        (b) =>
          (b.onclick = () =>
            (byId('content-action-status').textContent = `已查看「${b.dataset.contentOpen}」。`))
      );
    render();
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
