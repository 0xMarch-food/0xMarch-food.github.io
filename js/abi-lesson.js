(function lesson(){
  const word = n => n.toString(16).padStart(64, '0');
  const rounded = n => 32 * Math.ceil(n / 32);
  function add(parent, tag, text = '', cls = '') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    parent.append(el);
    return el;
  }
  const box = (parent, cls) => add(parent, 'div', '', cls);
  function button(parent, name, action) {
    const btn = add(parent, 'button', name);
    btn.type = 'button';
    btn.addEventListener('click', action);
    return btn;
  }
  function choices(panel, items, render) {
    const row = box(panel, 'lesson-actions');
    const output = box(panel, 'abi-output');
    const buttons = Object.keys(items).map(name => button(row, name, () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', b.textContent === name));
      output.replaceChildren();
      render(output, items[name]);
    }));
    buttons[0].click();
  }
  function code(parent, label, value) {
    const header = box(parent, 'lesson-actions');
    add(header, 'strong', label);
    const content = add(parent, 'div', value, 'abi-code');
    const copy = button(header, '复制', async () => {
      try {
        await navigator.clipboard.writeText(value);
        copy.textContent = '已复制';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(content);
        const selected = window.getSelection();
        selected.removeAllRanges();
        selected.addRange(range);
        copy.textContent = '已选中，请手动复制';
      }
      setTimeout(() => { copy.textContent = '复制'; }, 1800);
    });
  }
  function cards(parent, entries, bar = false) {
    const grid = box(parent, 'abi-grid');
    const strip = bar && box(parent, 'abi-strip');
    for (const [title, value] of Object.entries(entries)) {
      add(add(grid, 'span', title), 'b', bar ? value + ' B' : value);
      if (bar) add(strip, 'span').style.flex = String(value);
    }
  }
  function slider(parent, title, max, initial, unit, update) {
    const label = add(parent, 'label', title);
    const out = add(label, 'strong');
    const field = add(label, 'input');
    field.type = 'range';
    field.min = 0;
    field.max = max;
    field.value = initial;
    field.setAttribute('aria-label', title);
    field.addEventListener('input', update);
    return value => {
      if (value !== undefined) field.value = value;
      out.textContent = field.value + unit;
      return field.valueAsNumber;
    };
  }
  function quiz(panel) {
    const tasks = [
      ['uint256[3]', false, '3 个整数固定占 96 字节。'],
      ['string[3]', true, '固定了个数，却没有固定各字符串的长度。'],
      ['bytes4', false, '4 字节数据右补零到一个字。'],
      ['uint32[]', true, '元素数量会变。'],
      ['(uint256,bool)', false, '两个成员共占 64 字节。'],
      ['(address,bytes)', true, 'bytes 是动态成员。'],
      ['uint8[2][3]', false, '两层长度都确定，共 6 个字。'],
      ['bytes32[]', true, '每个元素固定，但数组长度可变。']
    ];
    let count = 0, score = 0;
    const status = add(panel, 'div');
    status.setAttribute('aria-live', 'polite');
    const progress = add(panel, 'progress');
    progress.max = tasks.length;
    const update = () => {
      progress.value = count;
      status.textContent = `已完成 ${count} / ${tasks.length}　答对 ${score} 题`;
    };
    update();
    const grid = box(panel, 'abi-quiz');
    tasks.forEach(([name, dynamic, reason]) => {
      const item = box(grid, 'abi-question');
      add(item, 'strong', name);
      const actions = box(item, 'lesson-actions');
      ['静态','动态'].forEach((option, index) => button(actions, option, () => {
        const right = Boolean(index) === dynamic;
        count++;
        if (right) score++;
        actions.replaceChildren();
        add(actions, 'span', (right ? '答对了 · ' : '再想想 · ') + (dynamic ? '动态' : '静态') + '。' + reason, right ? 'abi-ok' : 'abi-wrong');
        update();
      }));
    });
    button(panel, '重新练习', () => {
      panel.replaceChildren(panel.firstElementChild);
      quiz(panel);
    });
  }
  function single(panel) {
    const address = '1234567890123456789012345678901234567890';
    choices(panel, {
      uint8: ['255','ff'], uint16: ['0x1234','1234'], bytes2: ['0x1234','1234',true],
      int8: ['−2','fe',false,'ff'], address: ['0x'+address,address], bool: ['true','01'],
      bytes4: ['0x12345678','12345678',true], fixed128x2: ['1.25 × 100 = 125','7d'],
      function: ['地址 + add 选择器',address+'771602f7',true]
    }, (out, [value, raw, right, fill = '00']) => {
      add(out, 'strong', '原始值　'+value);
      const pad = fill.repeat(32 - raw.length/2);
      const hex = right ? raw+pad : pad+raw;
      const cells = box(out, 'abi-cells');
      hex.match(/../g).forEach((byte,i) => {
        const data = right ? i < raw.length/2 : i >= pad.length/2;
        add(cells, 'span', byte, data ? 'abi-data' : '');
      });
      const key = box(out, 'lesson-actions');
      add(key,'span','原始数据 '+raw.length/2+' B','abi-data');
      add(key,'span',(right ? '右' : '左')+'侧填充 '+pad.length/2+' B');
      code(out, '编码结果 · 32 字节', '0x'+hex);
    });
  }
  function bytes(panel) {
    const size = slider(panel,'原始数据长度',160,5,' B',update);
    const presets = box(panel, 'lesson-actions');
    [0, 31, 32, 33, 64, 96, 160].forEach(n => button(presets,n+' B',()=>{size(n);update();}));
    const out = box(panel,'abi-output');
    function update() {
      const m = size();
      out.replaceChildren();
      cards(out, {'长度字段':32,'实际数据':m,'补零':rounded(m)-m}, true);
      add(out,'strong',`bytes 自身编码长度　${32+rounded(m)} 字节`,'abi-total');
      add(out,'span',`32 + 32 × ⌈${m} / 32⌉ = ${32+rounded(m)} B`);
    }
    update();
  }
  function dynamic(panel) {
    const array = slider(panel,'uint32[] 元素数量',8,2,' 个',update);
    const payload = slider(panel,'bytes 字节数量',128,5,' B',update);
    const presets = box(panel, 'lesson-actions');
    [5,80].forEach((m,i) => button(presets,'PPT 第'+(21+i)+'页',()=>{array(2);payload(m);update();}));
    const out = box(panel,'abi-output');
    const details = add(panel,'details');
    add(details,'summary','展开完整 Calldata');
    add(details,'small','数组从 1 递增，字节串按 12 34 ab cd ef 循环填入指定长度。');
    const full = box(details,'abi-output');
    function update() {
      const n = array(), m = payload();
      const t1 = 32*(n+1), t2 = 32+rounded(m), offset = 128+t1;
      out.replaceChildren();
      cards(out,{Head:128,'Tail 1':t1,'Tail 2':t2},true);
      const table = add(out,'table');
      const head = add(table,'tr');
      ['内容','十进制','十六进制'].forEach(title=>add(head,'th',title));
      for (const [name,value] of Object.entries({'参数 2 偏移量':128,'参数 4 偏移量':offset,'数组长度字段':n,'bytes 长度字段':m})) {
        const row = add(table,'tr');
        [name,value,'0x'+value.toString(16)].forEach(v=>add(row,'td',v));
      }
      add(out,'strong',`完整 Calldata　${4+128+t1+t2} 字节`,'abi-total');
      add(out,'span',`4 + 128 + ${t1} + ${t2}　·　末尾补 ${rounded(m)-m} 字节零`);
      const data = '1234abcdef'.repeat(Math.ceil(m/5)).slice(0,2*m).padEnd(2*rounded(m),'0');
      const words = [3,128,1,offset,n,...Array.from({length:n},(_,i)=>i+1),m];
      full.replaceChildren();
      code(full,'调用数据','0xfafc7ddd'+words.map(word).join('')+data);
    }
    update();
  }

  function json(panel) {
    const arg = (name,type='uint256')=>({name,type});
    choices(panel, {
      add:['function add(uint256 a, uint256 b) public pure returns (uint256)',{type:'function',name:'add',inputs:[arg('a'),arg('b')],outputs:[arg('')],stateMutability:'pure'}],
      constructor:['constructor(uint256 initial)',{type:'constructor',inputs:[arg('initial')],stateMutability:'nonpayable'}],
      receive:['receive() external payable',{type:'receive',stateMutability:'payable'}],
      fallback:['fallback() external',{type:'fallback',stateMutability:'nonpayable'}],
      Transfer:['event Transfer(address indexed from, address indexed to, uint256 value);',{type:'event',name:'Transfer',anonymous:false,inputs:[{...arg('from','address'),indexed:true},{...arg('to','address'),indexed:true},{...arg('value'),indexed:false}]}],
      error:['error InsufficientBalance(uint256 available, uint256 required);',{type:'error',name:'InsufficientBalance',inputs:[arg('available'),arg('required')]}],
      'Student[]':['function save(Student[] calldata students) external',{type:'function',name:'save',inputs:[{...arg('students','tuple[]'),components:[arg('age'),arg('passed','bool')]}],outputs:[],stateMutability:'nonpayable'}]
    },(out,[decl,item])=>{
      add(out,'strong','Solidity 声明');
      add(out,'div',decl,'abi-code');
      code(out,'对应 ABI JSON',JSON.stringify(item,null,2));
    });
  }
  function call(panel) {
    add(panel,'span','A 向 B 发送 5 wei，B 调用 C 时不额外转账。B 的槽 0 存 7，C 的槽 0 存 42。');
    choices(panel,{call:['C','B',0,42],delegatecall:['B','A',5,7],staticcall:['C','B',0,42,true]},(out,[context,sender,value,result,readonly])=>{
      cards(out,{'address(this)':context,'msg.sender':sender,'msg.value':value+' wei'});
      add(out,'strong',`读取 ${context} 的槽 0 → ${result}　·　${readonly?'只读':'可写'}`,'abi-total');
    });
  }
  const demos = {quiz,word:single,bytes,dynamic,json,call,static:panel=>{
    cards(panel,{'选择器':'0x6f9f9b25','uint160':'…0003','bool':'…0001'});
    code(panel,'完整 Calldata','0x6f9f9b25'+word(3)+word(1));
  }};
  document.querySelectorAll('.abi[data-abi]').forEach(panel => demos[panel.dataset.abi]?.(panel));
})();
