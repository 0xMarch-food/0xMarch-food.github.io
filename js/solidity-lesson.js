(() => {
  'use strict';

  const diagrams = '/img/articles/solidity-basics/';
  const action = (card, name) => card.querySelector('[data-action="' + name + '"]');
  const write = (root, selector, value) => {
    root.querySelector(selector).textContent = value;
  };

  function bindModes(card, render) {
    const modes = [...card.querySelectorAll('[data-choice]')];
    function select(button) {
      for (const mode of modes) mode.setAttribute('aria-pressed', String(mode === button));
      render(button.dataset.choice);
    }
    for (const mode of modes) mode.addEventListener('click', () => select(mode));
    select(modes.find(mode => mode.getAttribute('aria-pressed') === 'true') || modes[0]);
  }

  function stepper(card, max, render) {
    const prev = action(card, 'prev');
    const next = action(card, 'next');
    let step = 0;
    function set(value) {
      step = Math.max(0, Math.min(max, value));
      if (prev) prev.disabled = step === 0;
      next.disabled = step === max;
      render(step);
    }
    prev?.addEventListener('click', () => set(step - 1));
    next.addEventListener('click', () => set(step + 1));
    action(card, 'reset').addEventListener('click', () => set(0));
    set(0);
    return set;
  }

  function swapDiagram(card, name, alt) {
    const image = card.querySelector('[data-diagram]');
    image.setAttribute('src', diagrams + name + '.svg');
    image.alt = alt;
  }

  function result(card, value, detail) {
    write(card, '[data-value]', value);
    if (detail !== undefined) write(card, '[data-detail]', detail);
  }

  function pragma(card) {
    const rules = {
      caret: {
        ok: ['0.8.16', '0.8.21'],
        description: '^ 允许从 0.8.16 到 0.9.0 之前的兼容版本。'
      },
      gte: {
        ok: ['0.8.16', '0.8.21', '0.9.0'],
        description: '>= 规定了最低版本，允许更高版本。'
      },
      eq: {
        ok: ['0.8.16'],
        description: '= 要求编译器版本完全一致。'
      }
    };
    bindModes(card, mode => {
      for (const tile of card.querySelectorAll('[data-version]')) {
        const pass = rules[mode].ok.includes(tile.dataset.version);
        tile.dataset.pass = String(pass);
        write(tile, '.solidity-sign', pass ? '✓' : '×');
        write(tile, 'small', pass ? '符合' : '不符合');
      }
      write(card, '[data-message]', rules[mode].description);
    });
  }

  function variables(card) {
    let calls = 0;
    function update() {
      const x = 10 + calls;
      write(card, '[data-x]', x);
      write(card, '[data-y]', calls ? 11 : '—');
      write(card, '[data-count]', '已调用 ' + calls + ' 次');
      result(card, calls ? '返回值（' + x + ', 11）' : '等待调用 test()');
    }
    action(card, 'run').addEventListener('click', () => {
      calls++;
      update();
    });
    action(card, 'reset').addEventListener('click', () => {
      calls = 0;
      update();
    });
  }

  function modifier(card) {
    const items = [...card.querySelectorAll('.solidity-step-list li')];
    const values = [0, 10, 11, 22];
    stepper(card, items.length, step => {
      write(card, '[data-step-label]', step + ' / ' + items.length + ' 步');
      write(card, '.solidity-result small', step ? items[step - 1].querySelector('code').textContent : '等待调用');
      result(card, 'x = ' + values[step]);
      for (const [index, item] of items.entries()) {
        item.dataset.done = String(index < step);
        if (index === step - 1) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
      }
    });
  }

  function overflow(card) {
    const slider = card.querySelector('input[type="range"]');
    const bits = [...card.querySelectorAll('.solidity-bits strong')];
    let mode = 'checked';
    function update() {
      const value = slider.valueAsNumber;
      const binary = value.toString(2).padStart(8, '0');
      const panic = value === 255 && mode === 'checked';
      write(card, '[data-input-value]', value);
      for (const [index, bit] of bits.entries()) {
        bit.textContent = binary[index];
        bit.dataset.on = String(binary[index] === '1');
      }
      card.querySelector('.solidity-result').dataset.pass = String(!panic);
      if (panic) result(card, 'Panic(0x11)', '超过 uint8 最大值，执行回滚。');
      else result(card, (value + 1) % 256, value === 255 ? '溢出回绕，255 + 1 → 0。' : '运算未超过类型范围。');
    }
    bindModes(card, selection => {
      mode = selection;
      update();
    });
    slider.addEventListener('input', update);
    action(card, 'max').addEventListener('click', () => {
      slider.value = slider.max;
      update();
    });
  }

  function calls(card) {
    const descriptions = {
      call: 'call 在被调用合约的上下文中执行，可以在规则允许时写入状态、转入 ETH。',
      delegatecall: 'delegatecall 执行 B 的代码，使用 A 的存储，并保留 A 收到的 msg.sender 和 msg.value。',
      staticcall: 'staticcall 允许读取 B 的状态，若执行到禁止的写入操作，调用将失败。'
    };
    bindModes(card, mode => {
      const delegate = mode === 'delegatecall';
      swapDiagram(card, 'call-' + mode, descriptions[mode]);
      write(card, '[data-storage]', delegate ? '合约 A' : '合约 B');
      write(card, '[data-sender]', delegate ? 'Alice' : '合约 A');
      write(card, '[data-this]', delegate ? '合约 A' : '合约 B');
      write(card, '[data-message]', descriptions[mode]);
    });
  }

  function array(card) {
    const initial = [10, 20, 30];
    const list = card.querySelector('[data-array]');
    const push = action(card, 'push');
    const zero = action(card, 'zero');
    const remove = action(card, 'delete');
    let values = [...initial];
    function update(message) {
      const cells = values.map((value, index) => {
        const cell = document.createElement('li');
        const label = document.createElement('small');
        label.textContent = '[' + index + ']';
        const number = document.createElement('strong');
        number.textContent = value;
        cell.append(label, number);
        return cell;
      });
      if (!cells.length) {
        const empty = document.createElement('li');
        empty.textContent = '当前数组为空';
        empty.className = 'solidity-array-empty';
        cells.push(empty);
      }
      list.replaceChildren(...cells);
      write(card, '[data-length]', values.length);
      write(card, '[data-message]', message);
      push.disabled = zero.disabled = values.length >= 10;
      remove.disabled = values.length === 0;
    }
    push.addEventListener('click', () => {
      values.push(40);
      update('push(40) 在末尾追加元素 40。');
    });
    zero.addEventListener('click', () => {
      values.push(0);
      update('push() 在末尾追加默认值 0。');
    });
    action(card, 'pop').addEventListener('click', () => {
      if (!values.length) {
        update('Panic(0x31)，空数组不能 pop()。');
        return;
      }
      values.pop();
      update('pop() 移除末尾元素，长度减 1。');
    });
    remove.addEventListener('click', () => {
      values[0] = 0;
      update('delete arr[0] 把第一项归零，长度保持。');
    });
    action(card, 'reset').addEventListener('click', () => {
      values = [...initial];
      update('初始数组 [10, 20, 30]。');
    });
  }

  function increment(card) {
    const steps = {
      prefix: [[5, '—', '初始状态 a = 5，尚未给 b 赋值。'], [6, '—', '先将 a 自增为 6。'], [6, 6, '再将自增后的值 6 赋给 b。']],
      postfix: [[5, '—', '初始状态 a = 5，尚未给 b 赋值。'], [5, 5, '先使用 a 的原值 5 赋给 b。'], [6, 5, '然后将 a 自增为 6。']]
    };
    let mode = 'prefix';
    const goTo = stepper(card, 2, step => {
      const [a, b, message] = steps[mode][step];
      write(card, '[data-code]', 'uint a = 5;\nuint b = ' + (mode === 'prefix' ? '++a;' : 'a++;'));
      write(card, '[data-a]', a);
      write(card, '[data-b]', b);
      write(card, '[data-message]', message);
    });
    bindModes(card, selection => {
      mode = selection;
      goTo(0);
    });
  }

  function reference(card) {
    const steps = [
      'Storage 数组刚初始化，所有元素均为 0。',
      '将原数组复制到 Memory，出现两份独立数据。',
      '修改 Memory 副本的下标 4 为 8，原始 Storage 不变。',
      'Memory 函数结束。新的 storage 参数引用原数组。',
      '通过 storage 引用将原数组的下标 5 改为 10。',
      '读取原 Storage 数组，最终返回 (0, 10)。'
    ];
    stepper(card, steps.length - 1, step => {
      write(card, '[data-step-label]', step + ' / ' + (steps.length - 1));
      swapDiagram(card, 'assignment-' + step, steps[step]);
      result(card, steps[step]);
    });
  }

  function override(card) {
    const base = card.querySelector('[data-base]');
    const derived = card.querySelector('[data-derived]');
    const allowed = {
      nonpayable: ['nonpayable', 'view', 'pure'],
      view: ['view', 'pure'],
      pure: ['pure'],
      payable: ['payable']
    };
    function update() {
      const pass = allowed[base.value].includes(derived.value);
      card.querySelector('.solidity-judgment').dataset.pass = String(pass);
      write(card, '.solidity-sign', pass ? '✓' : '×');
      result(card, pass ? '允许覆盖' : '不允许覆盖', base.value + ' → ' + derived.value);
    }
    base.addEventListener('change', update);
    derived.addEventListener('change', update);
    update();
  }

  function c3(card) {
    const steps = [
      ['D', '等待 super.f() 返回后加 1000。'],
      ['C', '进入 C.f()，等待返回后加 100。'],
      ['B', '接着进入 B.f()，等待返回后加 10。'],
      ['A', 'A.f() 返回 1。', 1],
      ['B', 'B 得到 1，返回 11。', 11],
      ['C', 'C 得到 11，返回 111。', 111],
      ['D', 'D 得到 111，返回 1111。', 1111]
    ];
    const row = card.querySelector('[data-return]');
    stepper(card, steps.length - 1, step => {
      const [name, description, returned] = steps[step];
      write(card, '[data-step-label]', (step + 1) + ' / ' + steps.length);
      swapDiagram(card, 'linearization-' + step, '当前执行 ' + name + '.f()。' + description);
      result(card, name + '.f()', description);
      row.hidden = returned === undefined;
      write(row, 'output', returned ?? '');
    });
  }

  function panic(card) {
    const cases = {
      overflow: ['uint8 a = 255;\na++;', 'Panic(0x11)', '超过 uint8 能表示的最大值。'],
      divide: ['uint a = 10;\nuint b = 0;\nuint c = a / b;', 'Panic(0x12)', '运行时除数为 0。'],
      bounds: ['uint[] memory arr = new uint[](3);\nuint i = 3;\nuint x = arr[i];', 'Panic(0x32)', '长度为 3 的数组合法索引是 0、1、2。'],
      assert: ['assert(false);', 'Panic(0x01)', '内部断言条件未成立。'],
      require: ['require(false, "Not owner");', 'Error("Not owner")', '业务条件或权限检查失败。']
    };
    const selector = card.querySelector('[data-case]');
    card.querySelector('.solidity-result').dataset.pass = 'false';
    selector.addEventListener('change', () => {
      const [code, value, description] = cases[selector.value];
      write(card, '[data-code]', code);
      result(card, value, description);
    });
  }

  function rollback(card) {
    let mode = 'none';
    const run = action(card, 'run');
    function reset() {
      run.disabled = false;
      swapDiagram(card, 'rollback-initial', '初始状态，合约 A 的 x 为 0，合约 B 的 y 为 0。');
      write(card, '[data-message]', '等待执行交易。');
    }
    bindModes(card, selection => {
      mode = selection;
      reset();
    });
    run.addEventListener('click', () => {
      run.disabled = true;
      const message = mode === 'catch'
        ? 'B 回滚，A 捕获异常并正常结束。最终 x = 1，y = 0。'
        : '异常传到顶层，A 与 B 的修改均被撤销。最终 x = 0，y = 0。';
      swapDiagram(card, 'rollback-' + mode, message);
      write(card, '[data-message]', message);
    });
    action(card, 'reset').addEventListener('click', reset);
  }

  const normalize = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g, '');

  function quiz(card) {
    const form = card.querySelector('form');
    const points = Number(form.dataset.points);
    const score = form.querySelector('[data-score]');
    const submit = form.querySelector('[type="submit"]');
    const progress = form.querySelector('progress');
    const questions = [...form.querySelectorAll('fieldset')].map(field => {
      const inputs = [...field.querySelectorAll('input')];
      const blank = inputs[0].type === 'text';
      const expected = field.dataset.answers.split(blank ? '|' : ',');
      const answers = blank
        ? expected[0]
        : expected.map(index => inputs[index].closest('label').textContent.trim()).join('、');
      const read = () => blank
        ? normalize(inputs[0].value)
        : inputs.filter(input => input.checked).map(input => input.value).join(',');
      const check = response => blank
        ? expected.some(answer => normalize(answer) === response)
        : expected.join(',') === response;
      return {read, check, answers, feedback: field.querySelector('[data-feedback]'), reason: field.dataset.reason};
    });

    function update() {
      const done = questions.filter(question => question.read()).length;
      progress.value = done;
      write(form, '[data-progress]', '已完成 ' + done + ' / ' + questions.length);
      submit.disabled = done < questions.length;
      score.hidden = true;
      for (const question of questions) question.feedback.hidden = true;
    }

    form.addEventListener('input', update);
    form.addEventListener('reset', () => queueMicrotask(update));
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (submit.disabled) return;
      let correct = 0;
      for (const {read, check, answers, feedback, reason} of questions) {
        const pass = check(read());
        correct += Number(pass);
        feedback.hidden = false;
        feedback.dataset.pass = String(pass);
        feedback.textContent = (pass ? '正确。' : '参考答案 ' + answers + '。') + (reason || '');
      }
      score.textContent = '得分 ' + (correct * points) + ' / ' + (questions.length * points) + ' 分。';
      score.hidden = false;
    });
    update();
  }

  function written(card) {
    const details = [...card.querySelectorAll('details')];
    const toggle = card.querySelector('[data-reveal]');
    toggle.addEventListener('click', () => {
      const open = details.some(answer => !answer.open);
      for (const answer of details) answer.open = open;
      toggle.textContent = open ? '收起参考解析' : '展开参考解析';
    });
  }

  function mastery(card) {
    const boxes = [...card.querySelectorAll('[type="checkbox"]')];
    const meter = card.querySelector('progress');
    function update() {
      const done = boxes.filter(box => box.checked).length;
      meter.value = done;
      write(card, 'output', Math.round(done / boxes.length * 100) + '%');
    }
    card.addEventListener('change', update);
    update();
  }

  const panels = {pragma, variables, modifier, overflow, calls, array, increment, reference, override, c3, panic, rollback, quiz, fill: quiz, written, mastery};
  for (const card of document.querySelectorAll('[data-solidity]')) panels[card.dataset.solidity]?.(card);
})();
