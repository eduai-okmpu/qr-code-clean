// A single keyboard-accessible control for short lists of mutually exclusive options.
export function choices(node, entries, onChange, iconFor) {
  node.setAttribute('role','radiogroup');
  const items = entries.map(([key, label, title])=>{
    const button = document.createElement('button');
    button.type='button';
    button.dataset.key=String(key);
    button.setAttribute('role','radio');
    if(title)button.title=title;
    if(iconFor)button.append(iconFor(key));
    const text=document.createElement('span');
    text.textContent=label;
    button.append(text);
    button.addEventListener('click',()=>{
      if(node.value===button.dataset.key)return;
      select(button.dataset.key);
      onChange(node.value);
    });
    node.append(button);
    return button;
  });
  function select(value){
    node.value=String(value);
    items.forEach(b=>{
      const active=b.dataset.key===node.value;
      b.setAttribute('aria-checked',String(active));
      b.tabIndex=active?0:-1;
    });
  }
  node.onkeydown=e=>{
    const i=items.indexOf(e.target);
    if(i<0)return;
    const next={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-1,ArrowDown:i+1,Home:0,End:items.length-1}[e.key];
    if(next===undefined)return;
    e.preventDefault();
    const target=items[(next+items.length)%items.length];
    target.focus();
    target.click();
  };
  select(entries[0][0]);
  return select;
}

export function colorPicker(container, palette, onChange) {
  const name=container.getAttribute('aria-label');
  const strip=document.createElement('div');
  strip.className='palette';
  const custom=document.createElement('label');
  custom.className='hex';
  const chip=document.createElement('span');
  const input=document.createElement('input');
  input.maxLength=7;
  input.spellcheck=false;
  input.autocomplete='off';
  input.setAttribute('aria-label',name+' hex color');
  custom.append(chip,input);
  container.append(strip,custom);
  for(const [value,label] of palette){
    const swatch=document.createElement('button');
    swatch.type='button';swatch.title=label;
    swatch.setAttribute('aria-label',name+' · '+label);
    swatch.dataset.hex=value;
    swatch.style.setProperty('--swatch',value);
    swatch.onclick=()=>onChange(value);
    strip.append(swatch);
  }
  function set(value){
    chip.style.background=value;
    input.value=value.toUpperCase();
    for(const swatch of strip.children)swatch.setAttribute('aria-pressed',String(value===swatch.dataset.hex));
    input.setAttribute('aria-invalid','false');
  }
  input.oninput=()=>{
    const value=input.value.trim().replace(/^#/,'');
    if(/^[a-f0-9]{6}$/i.test(value))onChange('#'+value.toLowerCase());
    else input.setAttribute('aria-invalid','true');
  };
  input.onblur=()=>{
    const value=input.value.trim().replace(/^#/,'');
    if(/^[a-f0-9]{3}$/i.test(value))onChange('#'+[...value].map(v=>v+v).join('').toLowerCase());
    else if(input.getAttribute('aria-invalid')==='true')onChange(null);
  };
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}};
  return set;
}
