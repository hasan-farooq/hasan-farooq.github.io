(() => {
  // Machado, Oliveira & Fernandes (2009), severity 100, linear RGB.
  // https://github.com/njsmith/colorspacious/blob/master/colorspacious/cvd.py
  const modes = [
    ['Original', 'No filter'],
    ['Protanopia', 'Red–green', [
      [.152286, 1.052583, -.204868],
      [.114503, .786281, .099216],
      [-.003882, -.048116, 1.051998]
    ]],
    ['Deuteranopia', 'Red–green', [
      [.367322, .860646, -.227968],
      [.280085, .672501, .047413],
      [-.011820, .042940, .968881]
    ]],
    ['Tritanopia', 'Blue–yellow', [
      [1.255528, -.076749, -.178779],
      [-.078411, .930809, .147602],
      [.004733, .691367, .303900]
    ]],
    ['Grayscale', 'No color', Array(3).fill([.2126, .7152, .0722])]
  ];
  const host = document.createElement('div');
  host.id = 'color-preview';
  host.innerHTML = `
    <style>
      #color-preview {
        position:relative; z-index:100;
        font:14px/1.4 "DM Sans",sans-serif; color:var(--ink,#102138);
        --surface:var(--panel,#fff); --stroke:var(--line,#d5dedb);
      }
      #color-preview * {box-sizing:border-box}
      #color-preview summary, #color-preview fieldset {
        background:var(--surface); border:1px solid var(--stroke);
        margin:0;
      }
      #color-preview summary {
        display:flex; align-items:center; gap:8px; cursor:pointer; list-style:none;
        font-size:13px; font-weight:550; padding:4px 10px; border-radius:7px;
        min-height:37px; color:var(--body,#445466); background:transparent; white-space:nowrap;
      }
      #color-preview summary:is(:hover,details[open] summary) {background:var(--soft,#eaf4f1)}
      .display-controls {display:flex; align-items:center; gap:8px}
      .display-controls .theme-toggle {position:static; min-height:37px}
      .display-controls.project-controls {justify-content:flex-end; margin:12px 5% 0}
      @media(max-width:860px) {
        header:has(.display-controls) .identity {display:grid; gap:6px}
      }
      @media(max-width:600px) {
        header:has(.display-controls) {flex-direction:column; align-items:flex-start}
        .display-controls:not(.project-controls) {position:relative; z-index:100}
        .display-controls:not(.project-controls) #color-preview {position:static}
        .display-controls:not(.project-controls) #color-preview fieldset {right:auto; left:0}
      }
      #color-preview fieldset {
        box-shadow:0 5px 24px #10213818;
      }
      #color-preview summary::-webkit-details-marker {display:none}
      #color-preview summary::before {
        content:""; width:17px; height:17px; border-radius:50%;
        background:conic-gradient(#e96956,#f4c653,#58b480,#3899c9,#8669cc,#e96956);
      }
      #color-preview fieldset {
        position:absolute; right:0; top:calc(100% + 9px); padding:12px;
        width:min(300px,100vw - 32px); min-width:0; max-height:calc(100dvh - 90px);
        overflow:auto; border-radius:16px;
      }
      #color-preview label {
        display:flex; align-items:center; gap:9px; padding:10px 8px;
        border-radius:8px; cursor:pointer; font:inherit; color:inherit;
      }
      #color-preview label:is(:hover,:has(:checked)) {background:var(--soft,#eaf4f1)}
      #color-preview input {margin:0; width:16px; height:16px; accent-color:var(--accent,#006d63)}
      #color-preview small {margin-left:auto; font-size:12px; opacity:.78}
      #color-preview b {display:block; margin:3px 8px 10px}
      #color-preview .strip {display:flex; height:16px; margin:0 8px 12px; overflow:hidden; border-radius:5px}
      #color-preview i {flex:1}
      #color-preview p {font:12px/1.45 "DM Sans",sans-serif; margin:10px 8px 2px; color:inherit}
    </style>
    <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      ${modes.slice(1).map(([name,,matrix]) => `<filter id="cv-${name}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="linearRGB">
        <feColorMatrix type="matrix" values="${matrix.map(row=>row.join(' ')+' 0 0').join(' ')} 0 0 0 1 0"/>
      </filter>`).join('')}
    </defs></svg>
    <details>
      <summary>Color vision</summary>
      <fieldset aria-label="Color vision simulation">
        <b>Color vision preview</b>
        <div class="strip" aria-hidden="true">${['#cc354d','#ee7529','#f4ca44','#85be43','#13996a','#21b8c8','#3876db','#784bcc','#df5a99'].map(c=>`<i style="background:${c}"></i>`).join('')}</div>
        ${modes.map(([name,desc])=>`<label><input type="radio" name="color-view" value="${name}">${name}<small>${desc}</small></label>`).join('')}
        <p>These simulations approximate how colors may appear. Individual perception varies.</p>
      </fieldset>
    </details>`;
  const controls = document.createElement('div');
  controls.className = 'display-controls';
  const theme = document.querySelector('.theme-toggle');
  if (theme) {
    theme.parentElement.append(controls);
    controls.append(theme, host);
  } else {
    controls.classList.add('project-controls');
    controls.append(host);
    document.body.prepend(controls);
  }
  const details = host.querySelector('details');
  const summary = host.querySelector('summary');
  const radios = [...host.querySelectorAll('input')];
  function apply(mode) {
    const choice = radios.find(input => input.value === mode) || radios[0];
    choice.checked = true;
    const original = choice === radios[0];
    document.documentElement.style.filter = original ? '' : 'url("#cv-' + choice.value + '")';
    summary.textContent = original ? 'Color vision' : choice.value;
    try { sessionStorage.setItem('color-preview',choice.value); } catch {}
  }
  let saved;
  try { saved = sessionStorage.getItem('color-preview'); } catch {}
  apply(saved);
  details.addEventListener('change',e=>apply(e.target.value));
  document.addEventListener('pointerdown',e=>{ if (!host.contains(e.target)) details.open = false; });
  document.addEventListener('keydown',e=>{
    if (e.key === 'Escape' && details.open) {
      details.open = false;
      summary.focus();
    }
  });
})();
