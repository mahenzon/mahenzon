// Use the catalogue simulator's 73% field of view and normalized pan/tilt limits.
function frame(x: number, y: number, zoom: number) {
  const scale = zoom / 0.73;
  const travel = (scale - 1) * 50;
  return `translate(${String(-x * travel)}%, ${String(-y * travel)}%) scale(${String(scale)})`;
}

function bindCamera(panel: HTMLElement) {
  const view = panel.querySelector<HTMLElement>('.camera-main > .camera-view');
  const presets = panel.querySelectorAll<HTMLButtonElement>('[data-zoom]');
  const night = panel.querySelector<HTMLButtonElement>('.camera-night');
  const level = panel.querySelector('output');
  const zoomOut = panel.querySelector<HTMLButtonElement>('[data-step="-1"]');
  const zoomIn = panel.querySelector<HTMLButtonElement>('[data-step="1"]');
  const studio = presets[0];
  if (!view || !level || !night || !zoomOut || !zoomIn || !studio) return;

  let x = 0;
  let y = 0;
  let zoom = 1;

  const render = (active?: HTMLButtonElement) => {
    view.style.setProperty('--frame', frame(x, y, zoom));
    view.setAttribute('aria-label', active?.textContent.trim() ?? 'Ручное наведение камеры');
    for (const preset of presets) preset.setAttribute('aria-pressed', String(preset === active));
    level.value = zoom.toFixed(1).replace('.', ',') + '×';
    zoomOut.disabled = zoom <= 1;
    zoomIn.disabled = zoom >= 4;
  };

  for (const preset of presets) {
    const pose = [Number(preset.dataset.x), Number(preset.dataset.y), Number(preset.dataset.zoom)] as const;
    preset.style.setProperty('--frame', frame(...pose));
    preset.addEventListener('click', () => {
      [x, y, zoom] = pose;
      render(preset);
    });
  }

  night.addEventListener('click', () => {
    night.setAttribute('aria-pressed', String(panel.classList.toggle('night')));
  });

  for (const button of panel.querySelectorAll<HTMLButtonElement>('[data-move], [data-step]')) {
    button.addEventListener('click', () => {
      switch (button.dataset.move) {
        case 'center': studio.click(); return;
        case 'left': x = Math.max(-1, x - 0.2); break;
        case 'right': x = Math.min(1, x + 0.2); break;
        case 'up': y = Math.max(-1, y - 0.2); break;
        case 'down': y = Math.min(1, y + 0.2); break;
        default: zoom = (Math.round(zoom * 10) + Number(button.dataset.step)) / 10;
      }
      render();
    });
  }

  render(studio);
  panel.hidden = false;
}

for (const panel of document.querySelectorAll<HTMLElement>('.camera-demo')) bindCamera(panel);
