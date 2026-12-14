(() => {
  'use strict';

  const groups = ['u', 'g', 'o'];
  const permissionBits = [[4, 'r'], [2, 'w'], [1, 'x']];

  function output(root, name, value) {
    const target = root.querySelector('[data-out="' + name + '"]');
    (target.querySelector(':scope > code') || target).textContent = value;
  }

  function terminal(root, command, lines = '') {
    output(root, 'terminal', '$ ' + command + (lines ? '\n' + lines : ''));
  }

  function onOption(root, update) {
    const buttons = [...root.querySelectorAll('[data-option]')];
    for (const button of buttons) {
      button.addEventListener('click', () => {
        for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
        update(button.dataset.option);
      });
    }
  }

  function flags(mode) {
    return [...mode].map(digit => permissionBits.map(([bit, flag]) => digit & bit ? flag : '-').join('')).join('');
  }

  function checkedBits(root) {
    return [...root.querySelectorAll('input[type="checkbox"]:checked')]
      .reduce((sum, checkbox) => sum + Number(checkbox.value), 0);
  }

  const demos = {
    paths(root) {
      const home = '/home/student';
      const directories = new Map([
        ['/', 'etc  home'],
        ['/etc', 'hosts  profile'],
        ['/home', 'student'],
        [home, 'work'],
        [home + '/work', 'hello.c']
      ]);
      let cwd = home;
      let previous = '';

      function update(command, result) {
        terminal(root, command, result);
        output(root, 'cwd', cwd);
        output(root, 'previous', previous || '—');
      }

      function run(command) {
        if (command === 'pwd') return update(command, cwd);
        if (command === 'ls') return update(command, directories.get(cwd));
        const argument = command.slice(3);
        const target = {
          '~': home,
          '-': previous,
          '..': cwd.slice(0, cwd.lastIndexOf('/')) || '/'
        }[argument] ?? (argument.startsWith('/') ? argument : (cwd === '/' ? '' : cwd) + '/' + argument);
        if (!target) return update(command, 'bash: cd: OLDPWD not set');
        if (!directories.has(target)) return update(command, 'bash: cd: ' + argument + ': No such file or directory');
        [previous, cwd] = [cwd, target];
        update(command, argument === '-' ? cwd : '');
      }

      for (const button of root.querySelectorAll('[data-command]')) {
        button.addEventListener('click', () => run(button.dataset.command));
      }
      root.querySelector('[data-action="reset"]').addEventListener('click', () => {
        cwd = home;
        previous = '';
        update('pwd', cwd);
      });
    },

    list(root) {
      const standard = 'hello.c  notes  program  shortcut';
      const listings = {
        '': [standard, '默认列出非隐藏项。'],
        '-a': ['.  ..  .bashrc  ' + standard, '连同隐藏项，以及 . 和 .. 一起显示。'],
        '-A': ['.bashrc  ' + standard, '显示隐藏项，但省略 . 和 ..。'],
        '-l': [
          '-rw-r--r-- 1 student student   96 Dec  6 09:30 hello.c\n' +
          'drwxr-xr-x 2 student student 4096 Dec  6 09:40 notes\n' +
          '-rwxr-xr-x 1 student student 7219 Dec  6 09:45 program\n' +
          'lrwxrwxrwx 1 student student    7 Dec  6 10:00 shortcut -> hello.c',
          '看类型、权限、链接数、所有者、组、大小和修改时间。'
        ],
        '-i': ['1071282 hello.c  1071283 notes  1071284 program  1071285 shortcut', '文件名前增加 inode 编号。'],
        '-F': ['hello.c  notes/  program*  shortcut@', '类型标记分别提示目录、可执行文件和符号链接。'],
        '-R': ['.:\n' + standard + '\n\n./notes:\nreview.txt', '递归列出子目录的内容。']
      };
      onOption(root, option => {
        const [lines, hint] = listings[option];
        terminal(root, ['ls', option].filter(Boolean).join(' '), lines);
        output(root, 'hint', hint);
      });
    },

    attributes(root) {
      const fields = {
        inode: ['inode 编号', '该文件在所在文件系统里的内部编号为 1071284。'],
        mode: ['类型与权限', '第一位 - 表示普通文件。随后三个用户组的权限是 rwx、r-x、r-x，即 755。'],
        links: ['硬链接计数', '当前有一个目录项指向该 inode。'],
        owner: ['文件所有者', '第一个 can 是用户名。'],
        group: ['文件所属组', '第二个 can 是组名。用户名和组名可以相同。'],
        size: ['文件大小', '这是普通文件，大小是 7219 字节。'],
        time: ['最后修改时间', '示例中的内容修改时间是 2014-03-28 22:02。'],
        name: ['文件名', '该目录项的名字是 program。']
      };
      onOption(root, option => {
        const [label, hint] = fields[option];
        output(root, 'label', label);
        output(root, 'hint', hint);
      });
    },

    files(root) {
      onOption(root, option => {
        output(root, 'left', option === 'cp' ? 'a.txt' : '空目录');
        output(root, 'right', option === 'rm' ? '空目录' : 'a.txt');
        terminal(root, option + ' dir1/a.txt' + (option === 'rm' ? '' : ' dir2/'));
      });
    },

    links(root) {
      const toggle = root.querySelector('[data-action="toggle"]');
      toggle.addEventListener('click', () => {
        const removed = toggle.getAttribute('aria-pressed') === 'false';
        toggle.setAttribute('aria-pressed', String(removed));
        toggle.textContent = removed ? '恢复 original.txt' : '移除 original.txt';
        output(root, 'soft', removed ? '目标路径不存在，链接悬空' : '目标存在，可以读取');
        output(root, 'hint', removed ? 'hard.txt 仍指向同一个 inode，文件数据仍在。' : '两个文件名目前都可以用来读取原来的内容。');
      });
    },

    read(root) {
      const lines = ['alpha', 'beta', 'gamma', 'delta', 'epsilon'];
      const pager = root.querySelector('[data-out="pager"]');
      const previous = pager.querySelector('[data-action="prev"]');
      const next = pager.querySelector('[data-action="next"]');
      const pages = [lines.slice(0, 3), lines.slice(3)];
      const byteLines = new TextEncoder().encode(lines.join('\n') + '\n');
      const odLines = [0, 16].map(offset => {
        const characters = [...byteLines.slice(offset, offset + 16)].map(byte => byte === 10 ? '\\n' : String.fromCharCode(byte));
        return offset.toString(8).padStart(7, '0') + characters.map(char => char.padStart(4)).join('');
      });
      odLines.push(byteLines.length.toString(8).padStart(7, '0'));
      const outputs = {
        cat: ['cat', lines],
        tac: ['tac', [...lines].reverse()],
        head: ['head -n 2', lines.slice(0, 2)],
        tail: ['tail -n 2', lines.slice(-2)],
        od: ['od -c', odLines]
      };
      let selected = 'cat';
      let page = 0;

      function update() {
        const paginated = selected === 'more' || selected === 'less';
        pager.hidden = !paginated;
        if (!paginated) {
          const [command, result] = outputs[selected];
          return terminal(root, command + ' data.txt', result.join('\n'));
        }
        previous.disabled = page === 0 || selected === 'more';
        next.disabled = page === pages.length - 1;
        terminal(root, selected + ' data.txt', pages[page].join('\n') + '\n\n第 ' + (page + 1) + ' / ' + pages.length + ' 页');
      }

      onOption(root, option => {
        selected = option;
        page = 0;
        update();
      });
      previous.addEventListener('click', () => { page -= 1; update(); });
      next.addEventListener('click', () => { page += 1; update(); });
    },

    dd(root) {
      const size = root.querySelector('[data-field="bs"]');
      const count = root.querySelector('[data-field="count"]');
      const format = new Intl.NumberFormat('zh-CN', {maximumFractionDigits: 4});

      function update() {
        if ([size, count].some(input => !input.value || !input.validity.valid)) {
          output(root, 'bytes', '—');
          output(root, 'mib', '（请输入范围内的整数）');
          terminal(root, 'dd if=/dev/zero of=testdd count=<块数> bs=<每块字节>');
          return;
        }
        const bytes = BigInt(size.valueAsNumber) * BigInt(count.valueAsNumber);
        output(root, 'bytes', format.format(bytes));
        output(root, 'mib', '（' + format.format(Number(bytes) / (1024 * 1024)) + ' MiB）');
        terminal(root, 'dd if=/dev/zero of=testdd count=' + count.valueAsNumber + ' bs=' + size.valueAsNumber);
      }

      size.addEventListener('input', update);
      count.addEventListener('input', update);
    },

    permissions(root) {
      const rows = [...root.querySelectorAll('[data-group]')];
      const presets = [...root.querySelectorAll('[data-mode]')];
      function update() {
        const digits = rows.map(row => {
          const digit = checkedBits(row);
          output(row, 'digit', digit);
          return digit;
        }).join('');
        output(root, 'characters', flags(digits));
        output(root, 'octal', digits);
        terminal(root, 'chmod ' + digits + ' file.txt');
        for (const button of presets) button.setAttribute('aria-pressed', String(button.dataset.mode === digits));
      }
      function apply(digits) {
        rows.forEach((row, index) => {
          for (const input of row.querySelectorAll('input')) input.checked = Boolean(digits[index] & Number(input.value));
        });
        update();
      }
      for (const input of root.querySelectorAll('input')) input.addEventListener('change', update);
      for (const button of presets) button.addEventListener('click', () => apply(button.dataset.mode));
      root.querySelector('[data-action="reset"]').addEventListener('click', () => apply('754'));
      update();
    },

    symbolic(root) {
      const who = root.querySelector('[data-field="who"]');
      const operator = root.querySelector('[data-field="operator"]');
      const apply = root.querySelector('[data-action="apply"]');
      const options = [...root.querySelectorAll('input[type="checkbox"]')];
      let mode = [6, 4, 4];

      function updateCommand() {
        const mask = checkedBits(root);
        const selected = permissionBits.filter(([bit]) => mask & bit).map(([, flag]) => flag).join('');
        terminal(root, 'chmod ' + who.value + operator.value + selected + ' file.txt');
        apply.disabled = !mask && operator.value !== '=';
        return mask;
      }
      function display() {
        const digits = mode.join('');
        output(root, 'current', flags(digits) + ' (' + digits + ')');
      }

      root.addEventListener('change', updateCommand);
      apply.addEventListener('click', () => {
        const before = mode.join('');
        const mask = updateCommand();
        const operation = {
          '+': value => value | mask,
          '-': value => value & ~mask,
          '=': () => mask
        }[operator.value];
        mode = mode.map((value, index) => who.value === 'a' || who.value === groups[index] ? operation(value) : value);
        display();
        const after = mode.join('');
        output(root, 'change', before === after ? '· 权限位没有变化' : '· ' + before + ' → ' + after);
      });
      root.querySelector('[data-action="reset"]').addEventListener('click', () => {
        mode = [6, 4, 4];
        who.value = 'u';
        operator.value = '+';
        for (const input of options) input.checked = input.defaultChecked;
        updateCommand();
        display();
        output(root, 'change', '');
      });
    },

    glob(root) {
      const results = {
        'f?': 'f1\nf2',
        'f*': 'f1\nf10\nf2',
        '*.txt': 'notes.txt',
        '.f?': '.f3'
      };
      onOption(root, pattern => terminal(root, "printf '%s\\n' " + pattern, results[pattern]));
    }
  };

  function initialize() {
    for (const root of document.querySelectorAll('.linux-lab[data-linux]:not([data-linux-ready])')) {
      demos[root.dataset.linux](root);
      root.dataset.linuxReady = 'true';
    }
  }

  initialize();
  document.addEventListener('pjax:success', initialize);
})();
