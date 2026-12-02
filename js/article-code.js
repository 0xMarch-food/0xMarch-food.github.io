(() => {
  'use strict';

  const aliases = {
    bash: 'Bash', c: 'C', cpp: 'C++', css: 'CSS', go: 'Go', html: 'HTML',
    java: 'Java', javascript: 'JavaScript', js: 'JavaScript', json: 'JSON',
    less: 'Less', plaintext: '纯文本', powershell: 'PowerShell', ps1: 'PowerShell',
    python: 'Python', r: 'R', rust: 'Rust', shell: 'Shell', solidity: 'Solidity',
    sql: 'SQL', text: '纯文本', ts: 'TypeScript', typescript: 'TypeScript', xml: 'XML', yul: 'Yul'
  };

  function copyText(source) {
    const lines = [...source.querySelectorAll('.line')];
    if (lines.length) return lines.map(line => line.textContent).join('\n');
    return source.innerText.replace(/\n$/, '');
  }

  function updateScroll(node) {
    if (node.scrollWidth > node.clientWidth + 1) {
      node.tabIndex = 0;
      node.setAttribute('role', 'region');
      node.setAttribute('aria-label', '可横向滚动的代码');
    } else {
      for (const attribute of ['tabindex', 'role', 'aria-label']) node.removeAttribute(attribute);
    }
  }

  const observer = new ResizeObserver(entries => {
    for (const {target} of entries) {
      if (target.isConnected) updateScroll(target);
      else observer.unobserve(target);
    }
  });

  function decorate(block) {
    const table = block.querySelector('table');
    const source = table?.querySelector('td.code pre');
    if (!source) return;

    let scroll = block.querySelector(':scope > .table-container');
    if (!scroll) {
      scroll = document.createElement('div');
      table.before(scroll);
      scroll.append(table);
    }
    scroll.classList.add('article-code-scroll');
    observer.observe(scroll);

    const identifier = (block.dataset.language || [...block.classList].find(name => name !== 'highlight') || 'plaintext').toLowerCase();
    const language = aliases[identifier] || identifier;
    const toolbar = document.createElement('div');
    toolbar.className = 'article-code-toolbar notranslate';

    const label = document.createElement('span');
    label.className = 'article-code-language';
    label.textContent = language;

    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'article-code-copy';
    copy.textContent = '复制';
    copy.setAttribute('aria-label', '复制 ' + language + ' 代码');
    const status = document.createElement('span');
    status.className = 'article-code-status';
    status.setAttribute('role', 'status');

    let timer;
    let copying = false;
    copy.addEventListener('click', async () => {
      if (copying) return;
      copying = true;
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(copyText(source));
        copy.dataset.result = 'success';
        copy.textContent = '已复制';
      } catch {
        copy.dataset.result = 'error';
        copy.textContent = '复制失败';
      } finally {
        copying = false;
        status.textContent = copy.textContent;
        timer = setTimeout(() => {
          copy.textContent = '复制';
          delete copy.dataset.result;
          status.textContent = '';
        }, 2000);
      }
    });

    toolbar.append(label, copy, status);
    block.prepend(toolbar);
    block.classList.add('article-code', 'notranslate');
  }

  function refresh() {
    document.querySelectorAll('.post-body figure.highlight:not(.article-code)').forEach(decorate);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(refresh), {once: true});
  } else {
    requestAnimationFrame(refresh);
  }
  document.addEventListener('pjax:success', () => requestAnimationFrame(refresh));
})();
