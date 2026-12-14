(() => {
  'use strict';

  const assetRoot = '/img/articles/statistics-ch3/';
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const ug = [
    ['女',164,66,64.1], ['男',162,65,71.2], ['男',186,87,90.2],
    ['女',165,67,74.9], ['男',165,69,75.6], ['男',187,89,92.1]
  ];
  const ugColumns = ['sex', 'height', 'weight', 'score'];
  const grades = [
    ['S1','M',88,85], ['S2','F',92,91], ['S3','M',76,72],
    ['S4','F',96,95], ['S5','F',82,68], ['S6','M',90,89]
  ];
  const gradeColumns = ['id', 'sex', 'daily', 'exam'];

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  const find = (card, name) => card.querySelector('[data-s="' + name + '"]');
  const field = (card, name) => card.querySelector('[data-field="' + name + '"]');
  const action = (card, name) => card.querySelector('[data-act="' + name + '"]');
  const put = (card, name, value) => { find(card, name).textContent = value; };
  const sum = values => values.reduce((total, value) => total + value, 0);
  const average = values => sum(values) / values.length;
  const is = value => value ? 'TRUE' : 'FALSE';

  function btn(text, invoke, primary = false) {
    const node = element('button', text, primary ? 'stats-primary' : '');
    node.type = 'button';
    node.addEventListener('click', invoke);
    return node;
  }

  function graphic(tag, attributes, text) {
    const node = document.createElementNS(svgNamespace, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function table(container, columns, rows, tone = () => '') {
    if (!columns.length) {
      container.replaceChildren(element('p', '当前没有选中的列。', 'stats-note'));
      return;
    }
    const scroll = element('div', undefined, 'stats-table-scroll');
    const view = element('table');
    const head = view.createTHead().insertRow();
    for (const title of columns) {
      const th = element('th');
      th.scope = 'col';
      th.append(title);
      head.append(th);
    }
    const body = view.createTBody();
    rows.forEach((row, i) => {
      const line = body.insertRow();
      row.forEach((value, j) => {
        const cell = line.insertCell();
        cell.append(value ?? 'NA');
        const mark = tone(i, j, value);
        if (mark) cell.dataset.tone = mark;
      });
    });
    if (!rows.length) {
      const empty = body.insertRow().insertCell();
      empty.colSpan = columns.length;
      empty.textContent = '没有满足条件的观测。';
    }
    scroll.append(view);
    container.replaceChildren(scroll);
  }

  function tokens(container, values, highlighted = () => false) {
    container.classList.add('stats-sequence');
    container.replaceChildren(...values.map((value, index) => {
      const token = element('span', value);
      token.dataset.active = String(highlighted(index));
      return token;
    }));
  }

  function selected(card, group = 0) {
    return card.querySelectorAll('.stats-segments')[group].querySelector('[aria-pressed="true"]').dataset.mode;
  }

  function wire(card, render) {
    card.querySelectorAll('[data-mode]').forEach(option => option.addEventListener('click', () => {
      option.parentElement.querySelectorAll('[data-mode]').forEach(other => {
        other.setAttribute('aria-pressed', String(option === other));
      });
      render();
    }));
    card.addEventListener('input', render);
    render();
  }

  function number(card, name) {
    const value = field(card, name).valueAsNumber;
    put(card, name + '-out', value);
    return value;
  }

  function add(card) {
    wire(card, () => {
      const a = number(card, 'a');
      const b = number(card, 'b');
      put(card, 'call', 'add(' + a + ', ' + b + ')');
      put(card, 'sum', a + b);
    });
  }

  function sample(card) {
    let seed = 1;
    function render() {
      const n = Number(selected(card));
      let state = seed;
      const random = () => {
        state = state * 16807 % 2147483647;
        return state / 2147483647;
      };
      const values = Array.from({length:n}, () => 5 + 2 * Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random()));
      const mean = average(values);
      const sd = Math.sqrt(sum(values.map(value => (value - mean) ** 2)) / (n - 1));
      const t = (mean - 5) / (sd / Math.sqrt(n));
      const position = value => Math.max(20, Math.min(320, 170 + (value - 5) * 18.75));
      const points = values.map((value, i) => graphic('circle', {
        cx: position(value), cy: 122 + i % 3 * 5, r: 2.25, fill: '#d97706', 'fill-opacity': .8
      }));
      find(card, 'overlay').replaceChildren(...points, graphic('line', {
        x1: position(mean), x2: position(mean), y1: 25, y2: 115, stroke: '#d97706', 'stroke-width': 1.6
      }));
      put(card, 'mean', mean.toFixed(3));
      put(card, 'sd', sd.toFixed(3));
      put(card, 't', t.toFixed(3));
    }
    action(card, 'resample').addEventListener('click', () => {
      seed++;
      render();
    });
    wire(card, render);
  }

  function loop(card) {
    const x = [1, 2, 3, 4, 5];
    let step = 0;
    function show() {
      const current = x[step - 1];
      const before = sum(x.slice(0, Math.max(step - 1, 0)));
      tokens(find(card, 'sequence'), x, i => i === step - 1);
      put(card, 'index', step || '—');
      put(card, 'calculation', step ? 's = ' + before + ' + ' + current : 's = 0');
      put(card, 'sum', before + (current || 0));
      action(card, 'back').disabled = step === 0;
      action(card, 'next').disabled = step === x.length;
    }
    for (const [name, update] of [['reset', () => 0], ['back', () => step - 1], ['next', () => step + 1]]) {
      action(card, name).addEventListener('click', () => { step = update(); show(); });
    }
    show();
  }

  function vector(card) {
    wire(card, () => {
      const absolute = selected(card) === 'abs';
      const x = absolute ? [-3, -1, 0, 2, 5] : [45, 60, 75, 59, 95];
      const flags = x.map(value => absolute ? value < 0 : value >= 60);
      const output = x.map((value, i) => absolute ? Math.abs(value) : flags[i] ? '及格' : '不及格');
      put(card, 'code', absolute ? 'ifelse(x < 0, -x, x)' : 'ifelse(score >= 60, "及格", "不及格")');
      table(find(card, 'table'), ['位置', ...x.map((_, i) => i + 1)], [
        ['输入', ...x], ['条件', ...flags.map(is)], ['输出', ...output]
      ], (i, j) => j && i === 2 ? 'pick' : '');
    });
  }

  function head(card) {
    const rows = Array.from({length:8}, (_, i) => i + 1);
    wire(card, () => {
      const amount = number(card, 'n');
      const negative = field(card, 'minus').checked;
      const mode = selected(card);
      const keep = mode === 'head' ? rows.slice(0, negative ? -amount : amount) : rows.slice(negative ? amount : -amount);
      put(card, 'code', mode + '(UG, ' + (negative ? '-' : '') + amount + ')');
      tokens(find(card, 'rows'), rows.map(row => '第 ' + row + ' 行'), i => keep.includes(i + 1));
    });
  }

  function index(card) {
    const rowIds = ug.map((_, i) => i + 1);
    const colIds = ugColumns.map((_, i) => i + 1);
    let rows = new Set([1,2,3]);
    let cols = new Set([2,3]);

    function render(focus = '') {
      const keep = selected(card) === 'include';
      const chosenRows = rowIds.filter(row => rows.has(row) === keep);
      const chosenCols = colIds.filter(col => cols.has(col) === keep);
      function toggle(label, id, values, prefix) {
        const key = prefix + id;
        const control = btn(label, () => {
          if (values.has(id)) values.delete(id);
          else values.add(id);
          render(key);
        });
        control.dataset.pick = key;
        control.setAttribute('aria-pressed', String(values.has(id)));
        control.setAttribute('aria-label', (prefix === 'r' ? '第 ' + id + ' 行' : label + ' 列'));
        return control;
      }
      table(find(card, 'source'), ['行', ...ugColumns.map((name, i) => toggle(name, i + 1, cols, 'c'))],
        ug.map((row, i) => [toggle(i + 1, i + 1, rows, 'r'), ...row]),
        (i, j) => chosenRows.includes(i + 1) && chosenCols.includes(j) ? 'pick' : '');
      const form = values => {
        if (!values.size) return keep ? 'integer(0)' : '';
        const ids = [...values].sort((a,b) => a-b).map(id => keep ? id : -id);
        return 'c(' + ids.join(', ') + ')';
      };
      put(card, 'code', 'UG_demo[' + form(rows) + ', ' + form(cols) + ', drop = FALSE]');
      put(card, 'count', chosenRows.length + ' 行 × ' + chosenCols.length + ' 列');
      table(find(card, 'target'), chosenCols.map(i => ugColumns[i - 1]),
        chosenRows.map(r => chosenCols.map(c => ug[r - 1][c - 1])));
      if (typeof focus === 'string' && focus) card.querySelector('[data-pick="' + focus + '"]')?.focus();
    }

    action(card, 'reset').addEventListener('click', () => {
      rows = new Set([1,2,3]);
      cols = new Set([2,3]);
      card.querySelector('[data-mode="include"]').click();
    });
    wire(card, render);
  }

  function filter(card) {
    wire(card, () => {
      const sex = selected(card);
      const operator = selected(card, 1);
      const weight = number(card, 'weight');
      const flags = ug.map(row => {
        const left = row[0] === sex;
        const right = row[2] > weight;
        return {left, right, pass: operator === '&' ? left && right : left || right};
      });
      put(card, 'code', 'UG_demo[UG_demo$sex == "' + sex + '" ' + operator + ' UG_demo$weight > ' + weight + ', ]');
      table(find(card, 'truth'), ['行','性别条件','体重条件','保留'],
        flags.map(({left,right,pass}, i) => [i + 1,is(left),is(right),is(pass)]),
        (i,j) => j === 3 && flags[i].pass ? 'pick' : '');
      const kept = ug.filter((_, i) => flags[i].pass);
      put(card, 'count', '保留 ' + kept.length + ' / ' + ug.length + ' 条记录');
      table(find(card, 'result'), ugColumns, kept);
    });
  }

  function brackets(card) {
    wire(card, () => {
      const mode = selected(card);
      const output = find(card, 'result');
      if (mode === 'row') {
        put(card, 'type', 'data.frame · 1 行 × 4 列');
        table(output, gradeColumns, [grades[1]]);
      } else if (mode === 'one' || mode === 'nodrop') {
        put(card, 'type', 'data.frame · 6 行 × 1 列');
        table(output, ['sex'], grades.map(row => [row[1]]));
      } else {
        put(card, 'type', 'character 向量 · 长度 6');
        tokens(output, grades.map(row => '"' + row[1] + '"'));
      }
    });
  }

  function create(card) {
    const modes = {
      independent: 'GPA <- UG$score / 10 - 5',
      dollar: 'UG$GPA <- UG$score / 10 - 5',
      transform: 'UG <- transform(UG, GPA = score / 10 - 5)'
    };
    wire(card, () => {
      const mode = selected(card);
      const separate = mode === 'independent';
      const source = ug.slice(0,3).map((row,i) => ['S'+(i+1),row[3],(row[3]/10-5).toFixed(2)]);
      put(card, 'code', modes[mode]);
      put(card, 'summary', separate ? '向量 GPA 独立存在，UG 示例表还是 2 列。' : 'GPA 成为 UG 的第 3 列。');
      table(find(card, 'result'), separate ? ['id','score'] : ['id','score','GPA'],
        source.map(row => separate ? row.slice(0,2) : row), (i,j) => j === 2 ? 'pick' : '');
      if (separate) {
        const outside = element('p', '独立 GPA 向量 · ' + source.map(row => row[2]).join('、'), 'stats-note');
        find(card, 'result').append(outside);
      }
    });
  }

  function convert(card) {
    const valueFor = {
      character: input => JSON.stringify(input),
      numeric: input => {
        const raw = input.trim();
        if (/^[+-]?(?:inf(?:inity)?|nan)$/i.test(raw)) return raw.toLowerCase().includes('nan') ? 'NaN' : raw[0] === '-' ? '-Inf' : 'Inf';
        return raw && /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) ? String(Number(raw)) : 'NA';
      },
      integer: input => {
        const normalized = valueFor.numeric(input);
        const n = Math.trunc(Number(normalized));
        return Number.isFinite(n) && n <= 2147483647 && n >= -2147483647 ? String(n) : 'NA';
      },
      logical: input => {
        if (['T','TRUE','True','true'].includes(input)) return 'TRUE';
        if (['F','FALSE','False','false'].includes(input)) return 'FALSE';
        return 'NA';
      }
    };
    wire(card, () => {
      const value = field(card, 'raw').value;
      const type = field(card, 'type').value;
      put(card, 'code', 'as.' + type + '(' + JSON.stringify(value) + ')');
      put(card, 'result', valueFor[type](value) + ' · ' + type);
    });
  }

  function income(card) {
    function render() {
      const amount = number(card, 'amount');
      const x = 20 + amount * 3;
      find(card, 'overlay').replaceChildren(
        graphic('line',{x1:x,x2:x,y1:37,y2:85,stroke:'#d97706','stroke-width':2}),
        graphic('path',{d:'M'+(x-5)+' 31 H'+(x+5)+' L'+x+' 38 Z',fill:'#d97706'})
      );
      put(card, 'result', amount <= 5 ? '低收入 · x ≤ 5' : amount <= 50 ? '中等收入 · 5 < x ≤ 50' : '高收入 · x > 50');
    }
    card.querySelectorAll('[data-act]').forEach(option => option.addEventListener('click', () => {
      field(card, 'amount').value = option.dataset.act;
      render();
    }));
    wire(card, render);
  }

  function grade(card) {
    const breaks = [0,60,70,80,90,100];
    const names = ['不及格','及格','中等','良好','优秀'];
    wire(card, () => {
      const score = number(card, 'score');
      const right = selected(card) === 'right';
      const index = breaks.slice(1).findIndex((limit,i) => right ? score <= limit : score < limit || i === names.length-1);
      const start = !right || index === 0 ? '[' : '(';
      const end = right || index === names.length-1 ? ']' : ')';
      const x = 15 + score * 3.1;
      find(card, 'overlay').replaceChildren(
        graphic('line',{x1:x,x2:x,y1:30,y2:82,stroke:'#d97706','stroke-width':2}),
        graphic('text',{x:Math.min(324,Math.max(16,x)),y:21,fill:'#d97706','text-anchor':'middle','font-size':11,'font-weight':650},score)
      );
      put(card, 'code', 'cut(score, breaks = c(0,60,70,80,90,100), right = ' + is(right) + ', include.lowest = TRUE)');
      put(card, 'result', start + breaks[index] + ', ' + breaks[index + 1] + end + ' · ' + names[index]);
    });
  }

  function order(card) {
    const raw = [80,60,95,70].map((score,i) => ({score, id:'S'+(i+1), index:i+1}));
    wire(card, () => {
      const mode = selected(card);
      const direction = mode === 'asc' ? 1 : -1;
      const sorted = [...raw].sort((a,b) => direction * (a.score-b.score));
      tokens(find(card, 'original'), raw.map(row => row.score));
      tokens(find(card, 'sorted'), sorted.map(row => row.score), () => true);
      find(card, 'image').src = assetRoot + 'order-' + mode + '.svg';
      put(card, 'code', 'order(x' + (mode === 'desc' ? ', decreasing = TRUE' : '') + ') → ' +
        sorted.map(row => row.index).join(', ') + '\nx[c(' + sorted.map(row => row.index).join(', ') + ')]');
      table(find(card, 'table'), ['id','score'], sorted.map(row => [row.id,row.score]));
    });
  }

  function merge(card) {
    const students = [['S1','小王'],['S2','小李'],['S3','小张']];
    const exams = [['S1',80],['S2',60],['S3',95]];
    const secondClass = [['S4',88],['S5',76]];
    wire(card, () => {
      const mode = selected(card);
      const shuffle = field(card, 'shuffle').checked;
      const bindRows = mode === 'rbind';
      const mismatch = mode === 'cbind' && shuffle;
      const right = bindRows ? secondClass : shuffle ? [exams[2],exams[0],exams[1]] : exams;
      field(card, 'shuffle').closest('label').hidden = bindRows;
      table(find(card, 'left'), ['id',bindRows ? 'score' : 'name'], bindRows ? exams : students);
      table(find(card, 'right'), ['id','score'], right);
      const lines = find(card, 'lines');
      lines.classList.toggle('stats-no-lines',bindRows);
      const colors = ['#3978c6','#d69e35','#168779'];
      lines.replaceChildren(...(bindRows ? [] : students.flatMap(([id],i) => {
        const y = 14 + i * 31;
        const target = 14 + (mode === 'merge' ? right.findIndex(row => row[0] === id) : i) * 31;
        return [
          graphic('text',{x:65,y:y+4,'text-anchor':'middle',fill:'currentColor','font-size':11},id),
          graphic('text',{x:275,y:y+4,'text-anchor':'middle',fill:'currentColor','font-size':11},right[i][0]),
          graphic('path',{d:'M85 '+y+' C145 '+y+' 195 '+target+' 255 '+target,fill:'none',stroke:mismatch?'#d44c4c':colors[i],'stroke-width':1.6})
        ];
      })));
      const cols = bindRows ? ['id','score'] : mode === 'merge' ? ['id','name','score'] : ['id.A','name','id.B','score'];
      const rows = bindRows ? [...exams,...right] : mode === 'merge'
        ? students.map(row => [...row, right.find(exam => exam[0] === row[0])[1]])
        : students.map((row,i) => [...row,...right[i]]);
      table(find(card, 'result'), cols, rows, () => mismatch ? 'warn' : 'pick');
      put(card, 'code', mode === 'merge' ? 'merge(A, B, by = "id")' : mode + '(A, B)');
      put(card, 'note', mismatch ? '位置拼接使学号错配，例如 S1 的小王拿到了 S3 的 95 分。' : bindRows ? '两张表共享 id、score，3 行加 2 行得到 5 行。' : '本例的姓名与成绩正确对应。');
    });
  }

  function join(card) {
    const names = {S1:'小王',S2:'小李',S3:'小张'};
    const scores = {S2:60,S3:95,S4:88};
    const modes = {
      inner: [['S2','S3'],'','内连接保留两表共同键'],
      left: [['S1','S2','S3'],', all.x = TRUE','左连接保留左表键'],
      right: [['S2','S3','S4'],', all.y = TRUE','右连接保留右表键'],
      full: [['S1','S2','S3','S4'],', all = TRUE','全连接保留两表键的并集']
    };
    wire(card, () => {
      const mode = selected(card);
      const [keys, option, alt] = modes[mode];
      const image = find(card, 'image');
      image.src = assetRoot + 'join-' + mode + '.svg';
      image.alt = alt;
      put(card, 'code', 'merge(A, B, by = "id"' + option + ')');
      table(find(card, 'result'), ['id','name','score'], keys.map(key => [key,names[key],scores[key]]),
        (i,j,value) => value === undefined ? 'warn' : '');
    });
  }

  function missing(card) {
    const rows = [
      ['S1',16.6,66,64.1], ['S2',null,65,71.2], ['S3',4.1,87,90.2],
      ['S4',78.8,null,74.9], ['S5',3.8,69,75.6], ['S6',14.8,89,92.1]
    ];
    const means = [1,2,3].map(column => average(rows.map(row => row[column]).filter(value => value !== null)).toFixed(2));
    const code = {
      original:'UG_demo', detect:'is.na(UG_demo)', omit:'na.omit(UG_demo)',
      fill:'UG_demo$income[is.na(UG_demo$income)] <- mean(UG_demo$income, na.rm = TRUE)\nUG_demo$weight[is.na(UG_demo$weight)] <- mean(UG_demo$weight, na.rm = TRUE)',
      flag:'UG_demo$missing <- !complete.cases(UG_demo)'
    };
    wire(card, () => {
      const mode = selected(card);
      const data = mode === 'omit' ? rows.filter(row => !row.includes(null)) : mode === 'fill'
        ? rows.map(row => row.map((value,j) => value ?? Number(means[j - 1])))
        : rows;
      const columns = ['id','income','weight','score'];
      if (mode === 'flag') columns.push('缺失');
      const shown = data.map(row => {
        if (mode === 'detect') return [row[0],...row.slice(1).map(value => is(value === null))];
        if (mode === 'flag') return [...row,is(row.includes(null))];
        return row;
      });
      put(card, 'rows', data.length + ' / ' + rows.length);
      put(card, 'na', data.flat().filter(value => value === null).length);
      put(card, 'code', code[mode]);
      table(find(card, 'table'), columns, shown, (i,j,value) => {
        if (mode === 'fill' && rows[i][j] === null) return 'pass';
        return value === null || value === 'TRUE' ? 'warn' : '';
      });
    });
  }


  let dataRequest;
  function lessonData() {
    dataRequest ??= fetch('/lesson-data/statistics-ch3.json').then(response => {
      if (!response.ok) throw Error('Lesson data unavailable');
      return response.json();
    }).catch(error => {
      dataRequest = undefined;
      throw error;
    });
    return dataRequest;
  }

  function populate(card, key, selectData, init) {
    const container = find(card, key);
    function load() {
      container.textContent = '正在加载…';
      lessonData().then(data => {
        container.replaceChildren();
        init(selectData(data));
      }).catch(() => {
        container.replaceChildren(element('p', '题目暂时无法加载。'), btn('重试加载', load));
      });
    }
    load();
  }

  function practice(card) {
    populate(card, 'prompt', data => data.practice, exercises => {
      let cursor = 0;
      const saved = new Map();
      const answer = field(card, 'answer');
      const hint = find(card, 'hint');
      const solution = find(card, 'solution');
      const hintButton = action(card, 'hint');
      const showButton = action(card, 'answer');

      function render() {
        const problem = exercises[cursor];
        put(card, 'counter', '第 ' + (cursor + 1) + ' / ' + exercises.length + ' 题');
        put(card, 'prompt', problem.q);
        put(card, 'hint', problem.hint);
        put(card, 'code', problem.ans);
        table(find(card, 'table'), problem.h, problem.r);
        answer.value = saved.get(cursor) || '';
        hint.hidden = solution.hidden = true;
        hintButton.textContent = '显示提示';
        showButton.textContent = '查看参考答案';
        action(card, 'back').disabled = cursor === 0;
        action(card, 'next').disabled = cursor === exercises.length - 1;
      }

      answer.addEventListener('input', () => saved.set(cursor, answer.value));
      hintButton.addEventListener('click', () => {
        hint.hidden = !hint.hidden;
        hintButton.textContent = hint.hidden ? '显示提示' : '收起提示';
      });
      showButton.addEventListener('click', () => {
        solution.hidden = !solution.hidden;
        showButton.textContent = solution.hidden ? '查看参考答案' : '收起参考答案';
      });
      action(card, 'back').addEventListener('click', () => { cursor--; render(); });
      action(card, 'next').addEventListener('click', () => { cursor++; render(); });
      render();
    });
  }

  function quiz(card) {
    populate(card, 'question', data => data.quiz, questions => {
      let order = questions.map((_, index) => index);
      let cursor = 0;
      const responses = new Map();
      const screen = find(card, 'question');
      const summary = find(card, 'summary');
      const meter = find(card, 'meter');
      const points = () => sum(order.map(index => questions[index].points));
      const score = () => sum(order.filter(index => responses.get(index)?.pass).map(index => questions[index].points));
      const labels = (options, indices) => indices.map(i => 'ABCD'[i] + '. ' + options[i]).join('、');

      function updateScore() {
        put(card, 'progress', responses.size + ' / ' + order.length);
        put(card, 'correct', [...responses.values()].filter(response => response.pass).length);
        put(card, 'score', score() + ' / ' + points());
        meter.max = order.length;
        meter.value = responses.size;
      }

      function restart(indices) {
        order = indices;
        cursor = 0;
        responses.clear();
        summary.replaceChildren();
        render();
      }

      function finish() {
        screen.replaceChildren();
        const incorrect = order.filter(index => !responses.get(index)?.pass);
        const percent = Math.round(score() / points() * 100);
        const mark = element('div', percent + '%', 'stats-score-ring');
        mark.style.setProperty('--stats-score', percent + '%');
        const actions = element('div', undefined, 'stats-actions');
        actions.append(btn('重新做全部', () => restart(questions.map((_,i) => i))));
        summary.replaceChildren(mark, element('p', '得分 ' + score() + ' / ' + points() + '，错题 ' + incorrect.length + ' 道。'));
        if (incorrect.length) {
          actions.append(btn('只重练错题', () => restart(incorrect), true));
          const review = element('details');
          review.append(element('summary', '查看错题解析'));
          for (const index of incorrect) {
            const question = questions[index];
            review.append(element('p', '第 ' + (index + 1) + ' 题。' + question.q));
            review.append(element('p', '正确答案 ' + labels(question.options, question.answer) + '。' + question.reason, 'stats-note'));
          }
          summary.append(review);
        }
        summary.append(actions);
      }

      function render() {
        updateScore();
        const index = order[cursor];
        const q = questions[index];
        const prior = responses.get(index);
        const form = element('form', undefined, 'stats-question');
        const fieldset = element('fieldset');
        fieldset.append(element('legend', (index + 1) + '. ' + q.q));
        const inputs = q.options.map((choice, i) => {
          const input = element('input');
          input.name = 'stats-' + index;
          input.type = q.points > 1 ? 'checkbox' : 'radio';
          input.value = i;
          input.disabled = Boolean(prior);
          input.checked = Boolean(prior?.chosen.includes(i));
          const label = element('label', undefined, 'stats-option');
          label.append(input, 'ABCD'[i] + '. ' + choice);
          fieldset.append(label);
          return input;
        });
        form.append(element('small', (q.points > 1 ? '多选题' : '单选题') + ' · ' + q.points + ' 分 · 第 ' + (cursor + 1) + ' / ' + order.length + ' 题'), fieldset);
        const footer = element('div', undefined, 'stats-actions');
        const back = btn('上一题', () => { cursor--; render(); });
        back.disabled = cursor === 0;
        footer.append(back);

        if (prior) {
          const feedback = element('div', undefined, 'stats-result');
          feedback.dataset.tone = prior.pass ? 'pass' : 'warn';
          feedback.setAttribute('role', 'status');
          feedback.append(element('strong', prior.pass ? '回答正确' : '正确答案 · ' + labels(q.options, q.answer)), element('p', q.reason));
          form.append(feedback);
          footer.append(btn(cursor === order.length - 1 ? '查看成绩' : '下一题', () => {
            if (cursor === order.length - 1) finish();
            else { cursor++; render(); }
          }, true));
        } else {
          const submit = element('button', '提交本题', 'stats-primary');
          submit.type = 'submit';
          submit.disabled = true;
          const choices = () => inputs.filter(input => input.checked).map(input => Number(input.value));
          form.addEventListener('input', () => { submit.disabled = choices().length === 0; });
          form.addEventListener('submit', event => {
            event.preventDefault();
            const chosen = choices();
            if (!chosen.length) return;
            responses.set(index, {chosen, pass:chosen.join(',') === q.answer.join(',')});
            render();
          });
          footer.append(submit);
        }
        form.append(footer);
        screen.replaceChildren(form);
      }

      render();
    });
  }

  const panels = {add,sample,loop,vector,head,index,filter,brackets,create,convert,income,grade,order,merge,join,missing,practice,quiz};
  document.querySelectorAll('[data-statistics]').forEach(card => panels[card.dataset.statistics]?.(card));
})();
