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
  const main = document.querySelector('main');
  const enabled = matchMedia('(min-width: 641px) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
  function createLayer(edge) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'margin-particles';
    canvas.style[edge] = '0';
    return { canvas, ctx: canvas.getContext('2d') };
  }
  const sides = ['left', 'right'].map(createLayer);
  if (!main || sides.some(side => !side.ctx)) return;

  let frame, width, height, cols, rows, cell;
  let last = 0;

  function stir(event) {
    if (event.pointerType !== 'mouse') return;
    const now = performance.now();
    for (const side of sides) {
      if (!side.canvas.isConnected) continue;
      const x = event.clientX - side.left;
      const y = event.clientY;
      const prev = side.pointer;
      side.pointer = x >= 0 && x <= width ? { x, y, now } : null;
      if (!side.pointer || !prev || now - prev.now > 160) continue;
      const dx = (x - prev.x) / cell, dy = (y - prev.y) / cell;
      const length = Math.hypot(dx, dy);
      if (!length) continue;
      const steps = Math.min(24, Math.ceil(length / 3));
      const strength = Math.min(1, 10 / length) / steps;
      for (let i = 1; i <= steps; i++) {
        const px = prev.x / cell + dx * i / steps;
        const py = prev.y / cell + dy * i / steps;
        const radius = Math.min(6, cols * .18);
        splat(side, px, py, radius, dx * strength, dy * strength, length * strength * .065);
      }
    }
  }

  function splat(side, x, y, radius, dx, dy, dye) {
    const { width: cols, height: rows } = side.pixels;
    const reach = Math.ceil(radius * 2);
    for (let j = Math.max(1, Math.floor(y) - reach); j <= Math.min(rows - 2, y + reach); j++) {
      for (let i = Math.max(1, Math.floor(x) - reach); i <= Math.min(cols - 2, x + reach); i++) {
        const k = j * cols + i;
        const weight = Math.exp(-((x - i) ** 2 + (y - j) ** 2) / (radius * radius));
        const curl = dye * 5 * Math.sin(y * .25 + x * .18) / radius;
        side.u[k] += (dx - (j - y) * curl) * weight;
        side.v[k] += (dy + (i - x) * curl) * weight;
        side.dye[k] = Math.min(2, side.dye[k] + dye * weight);
      }
    }
  }

  function sample(field, k, x, y) {
    return (1 - y) * ((1 - x) * field[k] + x * field[k + 1])
      + y * ((1 - x) * field[k + cols] + x * field[k + cols + 1]);
  }

  function simulate(side, time, index, dark) {
    const { u, v, dye, pressure, divergence, pixels } = side;
    const { width: cols, height: rows } = pixels;
    const [red, green, blue] = dark ? [134, 221, 205] : [0, 109, 99]; // Theme accent
    // Stagger the idle currents so each margin keeps a few wisps in motion.
    const phase = time + index * 13;
    for (let n = 0; n < 5; n++) {
      const angle = phase * .52 + n * 2.4;
      const orbit = Math.min(cols * .22, rows * .075);
      const x = cols * .45 + orbit * Math.sin(angle);
      const y = rows * (n + .5) / 5 + orbit * Math.cos(angle);
      const ink = (.017 + .006 * Math.sin(phase * .8 + n * 3)) * (cols < 32 ? 2 : 1);
      splat(side, x, y, Math.min(cols * .38, 16), .12 * Math.cos(angle), -.12 * Math.sin(angle), ink);
    }

    // Remove divergence so displaced fluid curls around the stroke.
    for (let j = 1; j < rows - 1; j++) {
      for (let k = j * cols + 1; k < (j + 1) * cols - 1; k++) {
        divergence[k] = (u[k+1] - u[k-1] + v[k+cols] - v[k-cols]) * .5;
        pressure[k] *= .7;
      }
    }
    for (let pass = 0; pass < 10; pass++) {
      for (let j = 1; j < rows - 1; j++) {
        for (let k = j * cols + 1; k < (j + 1) * cols - 1; k++) {
          pressure[k] = (pressure[k-1] + pressure[k+1] + pressure[k-cols] + pressure[k+cols] - divergence[k]) * .25;
        }
      }
    }
    for (let j = 1; j < rows - 1; j++) {
      for (let k = j * cols + 1; k < (j + 1) * cols - 1; k++) {
        u[k] -= (pressure[k+1] - pressure[k-1]) * .5;
        v[k] -= (pressure[k+cols] - pressure[k-cols]) * .5;
      }
    }

    // Trace each cell back through the flow to transport momentum and color.
    const data = pixels.data;
    for (let j = 1; j < rows - 1; j++) {
      for (let i = 1; i < cols - 1; i++) {
        const k = j * cols + i;
        const x = Math.max(0, Math.min(cols - 1.001, i - u[k]));
        const y = Math.max(0, Math.min(rows - 1.001, j - v[k]));
        const src = Math.floor(y) * cols + Math.floor(x);
        const fx = x % 1, fy = y % 1;
        side.nextU[k] = sample(u, src, fx, fy) * .965;
        side.nextV[k] = sample(v, src, fx, fy) * .965;
        const ink = side.nextDye[k] = sample(dye, src, fx, fy) * .966;
        const edge = Math.min(1, (index ? i : cols - 1 - i) / (cols * .28));
        data[4*k] = red;
        data[4*k+1] = green;
        data[4*k+2] = blue;
        data[4*k+3] = edge * 74 * ink / (.55 + ink);
      }
    }
    side.u = side.nextU; side.nextU = u;
    side.v = side.nextV; side.nextV = v;
    side.dye = side.nextDye; side.nextDye = dye;
    side.ctx.putImageData(pixels, 0, 0);
  }

  function initialize(side, cssWidth, cols, rows) {
    const { canvas, ctx } = side;
    canvas.style.width = cssWidth;
    canvas.width = cols;
    canvas.height = rows;
    side.pixels = ctx.createImageData(cols, rows);
    for (const key of ['u','v','dye','nextU','nextV','nextDye','pressure','divergence']) {
      side[key] = new Float32Array(cols * rows);
    }
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < 32) return;
    last = now;
    const dark = document.documentElement.dataset.theme === 'dark';
    sides.forEach((side, index) => simulate(side, now / 1000, index, dark));
  }

  function configure() {
    cancelAnimationFrame(frame);
    // Keep the inner quarter of each margin clear of fluid.
    width = Math.floor(main.getBoundingClientRect().left * 3 / 4);
    height = window.innerHeight;
    cell = Math.max(2, width / 110, height / 400);
    cols = Math.ceil(width / cell);
    rows = Math.ceil(height / cell);
    const active = enabled.matches && cols >= 8 && rows >= 8 && !document.hidden;
    for (const side of sides) {
      const { canvas, ctx } = side;
      side.pointer = null;
      if (!active) {
        canvas.remove();
        continue;
      }
      initialize(side, width + 'px', cols, rows);
      document.body.append(canvas);
      side.left = canvas.getBoundingClientRect().left;
    }
    if (active) frame = requestAnimationFrame(draw);
  }
  window.addEventListener('pointermove', stir, { passive: true });
  enabled.addEventListener('change', configure);
  document.addEventListener('visibilitychange', configure);
  window.addEventListener('resize', configure);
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
