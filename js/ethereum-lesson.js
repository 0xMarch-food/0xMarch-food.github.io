(() => {
  'use strict';

  const format = new Intl.NumberFormat('zh-CN');
  const make = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };

  function initStack(widget) {
    const steps = [
      { instruction: '初始状态', values: [], explanation: '执行指令前，栈为空。' },
      { instruction: 'PUSH1 10', values: [10], explanation: '把 10 压入栈顶。' },
      { instruction: 'PUSH1 20', values: [20, 10], explanation: '把 20 压到 10 的上方。' },
      { instruction: 'ADD', values: [30], explanation: '弹出 20 和 10，相加后把 30 压回栈顶。' }
    ];
    const items = widget.querySelector('[data-stack-items]');
    const progress = widget.querySelector('[data-stack-progress]');
    const instruction = widget.querySelector('[data-stack-instruction]');
    const explanation = widget.querySelector('[data-stack-explanation]');
    const previous = widget.querySelector('[data-stack-move="-1"]');
    const next = widget.querySelector('[data-stack-move="1"]');
    let index = 0;

    const show = () => {
      const step = steps[index];
      progress.textContent = `${index + 1} / ${steps.length}`;
      instruction.textContent = step.instruction;
      explanation.textContent = step.explanation;
      items.replaceChildren(...(step.values.length ? step.values : ['空栈']).map(value => make('li', value)));
      previous.disabled = index === 0;
      next.disabled = index === steps.length - 1;
    };
    previous.addEventListener('click', () => { index--; show(); });
    next.addEventListener('click', () => { index++; show(); });
    widget.querySelector('[data-stack-reset]').addEventListener('click', () => { index = 0; show(); });
    show();
  }

  function initGas(widget) {
    const form = widget.querySelector('form');
    const fields = [...form.querySelectorAll('input[type="range"]')];
    const total = widget.querySelector('[data-gas-total]');
    const breakdown = widget.querySelector('[data-gas-breakdown]');
    const status = widget.querySelector('[data-gas-status]');

    const update = () => {
      const { required, limit, base, priority, cap } = Object.fromEntries(
        fields.map(field => [field.name, field.valueAsNumber])
      );
      for (const field of fields) {
        field.parentElement.querySelector('output').value = format.format(field.valueAsNumber);
      }
      if (cap < base || priority > cap) {
        total.textContent = '当前参数下无法纳入区块';
        breakdown.textContent = '';
        status.textContent = cap < base ? '最高总价无法覆盖当前基础费。' : '最高优先费不能超过最高总价。';
        return;
      }

      const tip = Math.min(priority, cap - base);
      const price = base + tip;
      const used = Math.min(required, limit);
      const fee = used * price;
      const ether = (fee / 1e9).toFixed(9).replace(/\.?0+$/, '');
      total.textContent = `${format.format(fee)} Gwei · ${ether} ETH`;
      breakdown.textContent = `实际单价 ${price} Gwei · 基础费 ${format.format(used * base)} Gwei · 优先费 ${format.format(used * tip)} Gwei`;
      status.textContent = required > limit
        ? `顶层执行耗尽 ${format.format(limit)} Gas，状态回滚，已消耗的 Gas 计费。`
        : `Gas 预算充足 · 实际小费 ${tip} Gwei/每单位 Gas · 剩余单价预算 ${cap - price} Gwei/每单位 Gas。`;
    };

    form.addEventListener('input', update);
    form.addEventListener('reset', () => queueMicrotask(update));
    update();
  }

  function initVending(widget) {
    const price = Number(widget.dataset.price);
    const capacity = Number(widget.dataset.stock);
    const creditOutput = widget.querySelector('[data-vend-credit]');
    const stockOutput = widget.querySelector('[data-vend-stock]');
    const result = widget.querySelector('[data-vend-result]');
    let credit = 0;
    let stock = capacity;

    const show = message => {
      creditOutput.textContent = '¥' + credit;
      stockOutput.textContent = stock + ' 瓶';
      result.textContent = message;
    };

    for (const coin of widget.querySelectorAll('[data-vend-coin]')) {
      coin.addEventListener('click', () => {
        const amount = Number(coin.dataset.vendCoin);
        credit += amount;
        show('已投入 ¥' + amount + '。');
      });
    }
    widget.querySelector('[data-vend-purchase]').addEventListener('click', () => {
      if (stock === 0) {
        const refund = credit;
        credit = 0;
        show(refund ? '库存已售完，退回 ¥' + refund + '。' : '库存已售完。');
        return;
      }
      if (credit < price) {
        show('还差 ¥' + (price - credit) + '，已投入金额保留。');
        return;
      }
      const change = credit - price;
      stock--;
      credit = 0;
      show(change ? '已出货 1 瓶，找零 ¥' + change + '。' : '已出货 1 瓶。');
    });
    widget.querySelector('[data-vend-reset]').addEventListener('click', () => {
      credit = 0;
      stock = capacity;
      show('已重置，可以重新投币。');
    });
  }

  function initContractLifecycle(widget) {
    const stages = widget.querySelectorAll('.ethereum-stage-list li');
    const abi = widget.querySelector('[data-life-abi]');
    const bytecode = widget.querySelector('[data-life-bytecode]');
    const account = widget.querySelector('[data-life-account]');
    const storage = widget.querySelector('[data-life-storage]');
    const compile = widget.querySelector('[data-life-compile]');
    const deploy = widget.querySelector('[data-life-deploy]');
    const increment = widget.querySelector('[data-life-increment]');
    const read = widget.querySelector('[data-life-read]');
    const result = widget.querySelector('[data-life-result]');
    let stage = 0;
    let count = 0;

    const show = message => {
      for (const [index, item] of stages.entries()) {
        if (index === stage) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
      }
      const compiled = stage >= 1;
      const deployed = stage >= 2;
      compile.disabled = compiled;
      deploy.disabled = !compiled || deployed;
      increment.disabled = !deployed;
      read.disabled = !deployed;
      abi.textContent = compiled ? '已生成 JSON ABI' : '尚未生成';
      bytecode.textContent = deployed ? '运行时代码已上链' : compiled ? '已生成部署字节码' : '尚未生成';
      account.textContent = deployed ? '已部署（模拟）' : '未部署';
      storage.textContent = deployed ? 'count = ' + count : '尚无链上状态';
      result.textContent = message;
    };

    compile.addEventListener('click', () => {
      stage = 1;
      show('生成 ABI 与部署字节码，链上还没有这个实例。');
    });
    deploy.addEventListener('click', () => {
      stage = 2;
      show('构造函数以 0 初始化 count，运行时代码与初始状态已写入链上。');
    });
    increment.addEventListener('click', () => {
      stage = 3;
      count++;
      show('写入完成，count 增加到 ' + count + '。');
    });
    read.addEventListener('click', () => {
      stage = 3;
      show('getCount() 返回 ' + count + '，Storage 保持原值。');
    });
    widget.querySelector('[data-life-reset]').addEventListener('click', () => {
      stage = 0;
      count = 0;
      show('等待编译 Counter.sol。');
    });
    show(result.textContent);
  }

  const normalizeAnswer = value => value.normalize('NFKC').toLowerCase().replace(/[\s,]+/g, '');

  function renderQuizGroup(group, offset, onScore) {
    const panel = document.createElement('details');
    panel.className = 'ethereum-quiz-group';
    panel.append(make('summary', `${group.title} · ${group.questions.length * group.points} 分`));

    const form = document.createElement('form');
    const result = make('p', '');
    result.setAttribute('role', 'status');
    const submit = make('button', '提交本组');
    submit.type = 'submit';
    const reset = make('button', '重做');
    reset.type = 'reset';

    const questions = group.questions.map((question, index) => {
      const fieldset = document.createElement('fieldset');
      fieldset.append(make('legend', `${offset + index + 1}. ${question.prompt}`));
      const textEntry = group.kind === 'text';
      const options = question.options || group.options || [];
      const inputType = textEntry ? 'text' : group.kind === 'multiple' ? 'checkbox' : 'radio';
      const inputs = (textEntry ? [''] : options).map((label, option) => {
        const input = document.createElement('input');
        input.type = inputType;
        input.name = `question-${index}`;
        const row = document.createElement('label');
        if (textEntry) {
          input.autocomplete = 'off';
          input.setAttribute('aria-label', '填写答案');
        } else {
          input.value = String(option);
        }
        row.append(input, label);
        fieldset.append(row);
        return input;
      });
      const feedback = make('p', '');
      feedback.className = 'ethereum-feedback';
      feedback.hidden = true;
      fieldset.append(feedback);
      form.append(fieldset);

      const read = () => textEntry
        ? normalizeAnswer(inputs[0].value)
        : inputs.filter(input => input.checked).map(input => Number(input.value));
      const expected = textEntry ? normalizeAnswer(question.answer) : [].concat(question.answer).join(',');
      const correctText = textEntry ? question.answer : [].concat(question.answer).map(index => options[index]).join('、');
      return { read, expected, correctText, feedback, explanation: question.reason };
    });

    const actions = document.createElement('div');
    actions.className = 'ethereum-widget-actions';
    actions.append(submit, reset);
    form.append(actions, result);
    panel.append(form);

    const clear = () => {
      for (const question of questions) question.feedback.hidden = true;
      const filled = questions.filter(question => question.read().length).length;
      result.textContent = `已作答 ${filled} / ${questions.length} 题`;
      submit.disabled = filled !== questions.length;
      onScore(undefined);
    };

    form.addEventListener('input', clear);
    form.addEventListener('reset', () => queueMicrotask(clear));
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (submit.disabled) return;

      let correct = 0;
      for (const question of questions) {
        const match = String(question.read()) === question.expected;
        correct += Number(match);
        const reason = question.explanation ? ` ${question.explanation}` : '';
        question.feedback.textContent = match
          ? `正确。${reason}`
          : `参考答案：${question.correctText}。${reason}`;
        question.feedback.dataset.correct = String(match);
        question.feedback.hidden = false;
      }
      const score = correct * group.points;
      result.textContent = `本组 ${score} / ${questions.length * group.points} 分，答对 ${correct} 题。`;
      onScore(score);
    });
    clear();
    return panel;
  }

  function initQuiz(widget) {
    const start = widget.querySelector('[data-quiz-load]');
    const status = widget.querySelector('[data-quiz-status]');
    const content = widget.querySelector('[data-quiz-groups]');

    start.addEventListener('click', async () => {
      start.disabled = true;
      status.textContent = '正在加载题目…';
      try {
        const response = await fetch(widget.dataset.questions);
        if (!response.ok) throw new Error('题目资源读取失败');
        const groups = await response.json();
        const scores = new Map();
        const total = groups.reduce((sum, group) => sum + group.points * group.questions.length, 0);
        let offset = 0;
        const panels = groups.map((group, index) => {
          const panel = renderQuizGroup(group, offset, score => {
            if (score === undefined) scores.delete(index);
            else scores.set(index, score);
            const earned = [...scores.values()].reduce((sum, value) => sum + value, 0);
            status.textContent = `已提交 ${scores.size} / ${groups.length} 组 · ${earned} / ${total} 分`;
          });
          offset += group.questions.length;
          return panel;
        });
        if (panels.length) panels[0].open = true;
        content.replaceChildren(...panels);
        start.hidden = true;
        panels[0]?.querySelector('summary').focus();
      } catch {
        status.textContent = '题目没有加载成功，请重试。';
        start.disabled = false;
      }
    });
  }

  function initChecklist(widget) {
    const boxes = [...widget.querySelectorAll('input[type="checkbox"]')];
    const progress = widget.querySelector('progress');
    const count = widget.querySelector('output');
    const update = () => {
      const done = boxes.filter(box => box.checked).length;
      progress.value = done;
      count.value = `${done} / ${boxes.length}`;
    };
    widget.addEventListener('change', update);
    update();
  }

  document.querySelectorAll('[data-evm-stack]').forEach(initStack);
  document.querySelectorAll('[data-evm-gas]').forEach(initGas);
  document.querySelectorAll('[data-vending]').forEach(initVending);
  document.querySelectorAll('[data-contract-lifecycle]').forEach(initContractLifecycle);
  document.querySelectorAll('[data-ethereum-quiz]').forEach(initQuiz);
  document.querySelectorAll('[data-lesson-checklist]').forEach(initChecklist);
})();
