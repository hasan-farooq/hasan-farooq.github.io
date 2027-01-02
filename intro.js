(() => {
  const demo = document.querySelector('.model-demo');
  if (!demo) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const play = demo.querySelector('.demo-play');
  let stage = 0, lower = false, paused = false, timer, started = false;
  function render() {
    const location = lower ? 'below' : 'above';
    const frames = [
      ['A plausible guess can ignore the image. Here, the answer contradicts the visible relationship.', lower ? '“Yes, it is above.”' : '“No, it is below.”', 'Unsupported answer'],
      ['Ground the objects first: locate the circle and the square in the image.', 'Locating both objects…', 'Visual evidence selected'],
      ['Compare the grounded positions instead of relying on a familiar answer pattern.', `The circle is ${location} the square.`, 'Spatial relationship checked'],
      ['Use that relationship to produce an answer supported by the image.', lower ? '“No, it is below.”' : '“Yes, it is above.”', 'Image-supported answer']
    ];
    demo.dataset.stage = String(stage);
    demo.dataset.lower = String(lower);
    demo.dataset.mode = stage === 0 ? 'hallucination' : 'reasoning';
    demo.dataset.paused = String(paused);
    demo.querySelector('.demo-query').textContent = '“Is the circle above the square?”';
    demo.querySelector('.synthetic-image').setAttribute('aria-label', `Circle in the ${lower ? 'lower' : 'upper'} right, square at center left.`);
    demo.querySelector('.demo-explanation').textContent = frames[stage][0];
    demo.querySelector('.answer-value').textContent = frames[stage][1];
    demo.querySelector('.answer-status').textContent = frames[stage][2];
    const labels = ['Guess', 'Ground', 'Reason'];
    demo.querySelectorAll('.process-node').forEach((node, i) => {
      node.textContent = labels[i];
      node.classList.toggle('active', i <= Math.min(stage, 2));
      node.classList.toggle('current', i === Math.min(stage, 2));
    });
    demo.querySelector('.demo-takeaway').textContent = 'From a plausible guess to a grounded spatial answer. Move the circle to try again.';
    play.textContent = stage === 3 ? 'Replay ↻' : paused ? 'Resume' : 'Pause';
  }
  function schedule() {
    clearTimeout(timer);
    if (paused || stage === 3 || demo.dataset.theme !== 'grounded') return;
    timer = setTimeout(() => { stage++; render(); schedule(); }, 2600);
  }
  function start() { stage = reduced.matches ? 3 : 0; paused = false; started = true; render(); schedule(); }
  demo.querySelector('.change-image').addEventListener('click', () => { lower = !lower; start(); });
  play.addEventListener('click', () => { if (stage === 3) start(); else { paused = !paused; render(); schedule(); } });
  demo.addEventListener('restart-grounding', start);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else if (started) schedule(); });
  reduced.addEventListener('change', () => { if (reduced.matches) { clearTimeout(timer); stage = 3; render(); } });
  render();
  if (reduced.matches) { stage = 3; render(); }
  else {
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting) && !started) { start(); observer.disconnect(); } }, {threshold:.25});
    observer.observe(demo);
  }
})();

(() => {
  const button = document.querySelector('.copy-email');
  if (!button) return;
  const label = button.querySelector('.copy-label');
  const status = document.querySelector('.copy-status');
  const link = document.querySelector('.contact-line > a');
  const email = 'hasan.farooq@lhr.nu.edu.pk';
  let field;
  button.addEventListener('click', () => {
    if (!field) {
      field = document.createElement('input');
      field.type = 'text';
      field.readOnly = true;
      field.value = email;
      field.className = 'email-copy-field';
      field.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;';
      field.tabIndex = -1;
      field.setAttribute('aria-label', 'Email address — select and copy');
      link.after(field);
    }
    field.hidden = false;
    field.focus({ preventScroll: true });
    field.select();
    field.setSelectionRange(0, email.length);
    try { document.execCommand('copy'); } catch { /* Keep selected for manual copying. */ }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).catch(() => {});
    }
    button.focus({ preventScroll: true });
    label.textContent = 'Copied';
    status.textContent = 'Email address copied.';
    status.classList.remove('copy-error');
    setTimeout(() => {
      label.textContent = 'Copy';
      status.textContent = '';
      field.hidden = true;
      link.hidden = false;
    }, 2200);
    field.addEventListener('copy', () => {
      label.textContent = 'Copied';
      status.textContent = 'Email address copied.';
    }, { once: true });
  });
})();

(() => {
  const root = document.querySelector('.model-demo');
  if (!root) return;
  const themes = [...root.querySelectorAll('.experiment-themes button')];
  themes.forEach(button => button.addEventListener('click', () => {
    root.dataset.theme = button.dataset.theme;
    themes.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    root.querySelectorAll('[data-panel]').forEach(panel => { panel.hidden = panel.dataset.panel !== button.dataset.theme; });
    if (button.dataset.theme === 'grounded') root.dispatchEvent(new Event('restart-grounding'));
  }));
  const training = root.querySelector('.training-map');
  const strategies = {
    full: ['Adapt learned representations', 'How does updating a pretrained model change the representations it has learned?', []],
    adapter: ['Change only what matters', 'Can a small set of trainable parameters introduce new capabilities while preserving existing representations?', []],
    data: ['Learn from informative examples', 'Which examples reveal something new? Diversity, relevance, and supervision can matter as much as the number of examples.', []],
    compute: ['Learn from richer signals', 'Can concepts, locations, or relationships provide a more useful learning signal than an answer alone?', []]
  };
  root.querySelectorAll('.training-policy').forEach(button => button.addEventListener('click', () => {
    const policy = button.dataset.policy;
    training.dataset.adapter = String(policy === 'adapter');
    training.dataset.strategy = policy;
    root.querySelectorAll('.training-policy').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    root.querySelector('.training-value').textContent = strategies[policy][0];
    root.querySelector('.training-copy').textContent = strategies[policy][1];
    training.setAttribute('aria-label', strategies[policy][0] + '. Conceptual view of model adaptation.');
  }));
  const environments = {
    data:['Same concept, different appearance','Lighting, viewpoint, and visual style can change while the underlying concept stays the same. Which features should a model preserve?'],
    resources:['Familiar ideas, unfamiliar contexts','A concept may appear in a setting absent from training. Can the model transfer what it knows, rather than depend on familiar surroundings?'],
    reliability:['Knowing when the evidence is insufficient','An unfamiliar or ambiguous image may not support a clear answer. Can a model recognize the limits of its evidence?']
  };
  root.querySelectorAll('[data-environment]').forEach(button => button.addEventListener('click', () => {
    root.querySelectorAll('[data-environment]').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    const content = environments[button.dataset.environment];
    root.querySelector('.generalization-sketch').dataset.view = button.dataset.environment;
    root.querySelector('.environment-title').textContent = content[0];
    root.querySelector('.environment-copy').textContent = content[1];
  }));
})();

(() => {
  const button = document.querySelector('.theme-toggle');
  if (!button) return;
  function sync() {
    const dark = document.documentElement.dataset.theme === 'dark';
    button.setAttribute('aria-pressed', String(dark));
    button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    button.querySelector('.theme-toggle-label').textContent = dark ? 'Light' : 'Dark';
    button.querySelector('[aria-hidden]').textContent = dark ? '☀' : '☾';
  }
  function toggleTheme() {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('portfolio-theme', next); } catch { /* Theme still works without persistence. */ }
    sync();
  }

  button.addEventListener('click', () => {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      toggleTheme();
      return;
    }
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(toggleTheme);
    transition.ready.then(() => {
      document.documentElement.animate({
        clipPath: [0, radius].map(r => `circle(${r}px at ${x}px ${y}px)`)
      }, { duration: 560, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' });
    }, () => { /* A second click can skip the previous transition. */ });
  });
  sync();
})();

(() => {
  const viewer = document.querySelector('.figure-viewer');
  if (!viewer?.showModal) return;
  const image = viewer.querySelector('img');
  document.querySelectorAll('.thumbnail').forEach(button => {
    button.addEventListener('click', () => {
      const thumbnail = button.querySelector('img');
      image.alt = thumbnail.alt;
      image.src = thumbnail.src;
      viewer.showModal();
    });
  });
  viewer.addEventListener('click', () => viewer.close());
})();

(() => {
  const enabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const points = [];
  const lifetime = 310;
  const inkLifetime = 450;
  let distance = 0;
  let frame = 0;

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    points.length = 0;
    distance = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function resize() {
    clear();
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * scale;
    canvas.height = canvas.clientHeight * scale;
    ctx.scale(scale, scale);
    ctx.lineCap = 'round';
  }

  // A single wisp curls around the stroke as the ink disperses.
  function drawInk(now) {
    let x, y, lastX, lastY;
    for (const point of points) {
      const age = (now - point.time) / inkLifetime;
      const curl = point.phase + age * 4;
      const spread = point.width * age * age;
      const dx = spread * Math.sin(curl);
      const dy = spread * Math.cos(curl);
      const px = point.x - point.ty * dx + point.tx * dy;
      const py = point.y + point.tx * dx + point.ty * dy;
      if (x === undefined || point.start) {
        x = lastX = px;
        y = lastY = py;
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(x, y);
      x = (lastX + px) / 2;
      y = (lastY + py) / 2;
      const fade = Math.sin(Math.PI * age) * (1 - age);
      ctx.quadraticCurveTo(lastX, lastY, x, y);
      lastX = px;
      lastY = py;
      ctx.lineWidth = 2 + point.width * age * .75;
      ctx.globalAlpha = .085 * fade;
      ctx.stroke();
      ctx.lineWidth *= .38;
      ctx.globalAlpha = .14 * fade;
      ctx.stroke();
    }
  }

  function draw() {
    const now = performance.now();
    while (points.length && now - points[0].time >= inkLifetime) points.shift();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = document.documentElement.dataset.theme === 'dark' ? '#86ddcd' : '#006d63';
    drawInk(now);
    const first = points.findIndex(point => now - point.time < lifetime);
    if (first >= 0) {
      let x = points[first].x, y = points[first].y;
      for (let i = first + 1; i < points.length; i++) {
        const point = points[i];
        if (point.start) {
          x = point.x;
          y = point.y;
          continue;
        }
        const next = points[i + 1] || point;
        const strength = 1 - (now - point.time) / lifetime;
        ctx.beginPath();
        ctx.moveTo(x, y);
        x = (point.x + next.x) / 2;
        y = (point.y + next.y) / 2;
        ctx.quadraticCurveTo(point.x, point.y, x, y);
        ctx.lineWidth = 4.5 * strength;
        ctx.globalAlpha = 0.85 * strength;
        ctx.stroke();
      }
    }
    frame = points.length ? requestAnimationFrame(draw) : 0;
  }

  function move(event) {
    if (event.pointerType !== 'mouse') return;
    // Both arrow SVGs place the rear notch 10px right and 12px below the hotspot.
    const x = event.clientX + 10, y = event.clientY + 12, time = performance.now();
    const prev = points.at(-1);
    if (!prev || time - prev.time > 120) {
      points.push({ x, y, time, start: true, width: 0, tx: 0, ty: 0, phase: 0 });
    } else {
      const dx = x - prev.x, dy = y - prev.y;
      const length = Math.hypot(dx, dy);
      if (!length) return;
      const speed = length / Math.max(1, time - prev.time);
      const width = 8 + Math.min(16, speed * 7);
      const steps = Math.min(48, Math.ceil(length / 6));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        distance += length / steps;
        points.push({
          x: prev.x + dx * t, y: prev.y + dy * t,
          time: prev.time + (time - prev.time) * t,
          tx: dx / length, ty: dy / length, width, phase: distance / 24
        });
      }
    }
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function configure() {
    if (enabled.matches) {
      document.body.append(canvas);
      resize();
      window.addEventListener('resize', resize);
      window.addEventListener('pointermove', move);
    } else {
      clear();
      canvas.remove();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move);
    }
  }

  window.addEventListener('blur', clear);
  document.documentElement.addEventListener('pointerleave', clear);
  enabled.addEventListener('change', configure);
  configure();
})();

(() => {
  const bar = document.querySelector('#progress');
  if (!bar) return;
  function updateProgress(){
    const range = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX('+(range > 0 ? Math.min(1,Math.max(0,scrollY/range)) : 0)+')';
  }
  window.addEventListener('scroll',updateProgress,{passive:true});
  new ResizeObserver(updateProgress).observe(document.body);
  updateProgress();
})();

(() => {
  const demo = document.querySelector('#gradcam');
  if (!demo) return;
  const slider = demo.querySelector('input');
  function updateComparison() {
    const original = slider.valueAsNumber;
    demo.style.setProperty('--split', original + '%');
    slider.setAttribute('aria-valuetext', original + '% original, ' + (100 - original) + '% Grad-CAM');
  }
  slider.addEventListener('input', updateComparison);
  updateComparison();
})();
