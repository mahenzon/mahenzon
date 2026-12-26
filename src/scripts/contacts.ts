const dialog = document.querySelector<HTMLDialogElement>('#links');
const trigger = document.querySelector<HTMLAnchorElement>('.all-links');
const body = dialog?.querySelector<HTMLElement>('.taplink-body');
const profileStatus = body?.querySelector('p');

if (dialog && trigger && body && profileStatus && typeof dialog.showModal === 'function') {
  trigger.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    dialog.querySelector<HTMLElement>('#links-title')?.focus({ preventScroll: true });
    const dispose = embedProfile(trigger.href, body, profileStatus);
    dialog.addEventListener('close', dispose, { once: true });
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    trigger.focus({ preventScroll: true });
  });
}

function embedProfile(profile: string, host: HTMLElement, message: HTMLElement) {
  const url = new URL(profile);
  // Taplink's widget uses this spelling for its inline frame.
  url.searchParams.set('from', 'embeded');
  const controller = new AbortController();
  const { signal } = controller;
  const frame = document.createElement('iframe');
  frame.title = 'Ссылки Сурена Хореняна в Taplink';
  frame.referrerPolicy = 'no-referrer';
  message.classList.remove('taplink-error');
  message.textContent = 'Загрузка Taplink…';

  const timeout = window.setTimeout(unavailable, 10000);
  function dispose() {
    window.clearTimeout(timeout);
    controller.abort();
    frame.remove();
  }
  function unavailable() {
    if (signal.aborted) return;
    dispose();
    message.classList.add('taplink-error');
    message.textContent = 'Не удалось загрузить ссылки. Откройте Taplink в отдельной вкладке.';
  }

  // Cross-origin frames can fire "load" on an HTTP error. Check the profile first.
  void fetch(url, { method: 'HEAD', credentials: 'omit', referrerPolicy: 'no-referrer', signal })
    .then((response) => {
      if (signal.aborted) return;
      if (!response.ok) {
        unavailable();
        return;
      }
      frame.addEventListener('load', () => {
        window.clearTimeout(timeout);
        message.textContent = '';
      }, { once: true, signal });
      frame.addEventListener('error', unavailable, { once: true, signal });
      frame.src = url.href;
      host.append(frame);
    })
    .catch(unavailable);

  return dispose;
}

for (const group of document.querySelectorAll('.email')) {
  const button = group.querySelector<HTMLButtonElement>('.copy-email');
  const address = group.querySelector<HTMLElement>('a span');
  const status = group.querySelector<HTMLElement>('.copy-status');
  if (!button || !address || !status) continue;
  let timeout: number;
  button.hidden = false;
  const copy = async () => {
    window.clearTimeout(timeout);
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      button.classList.add('copied');
      status.textContent = 'Скопировано';
    } catch {
      button.classList.remove('copied');
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      status.textContent = 'Скопируйте адрес вручную';
    }
    timeout = window.setTimeout(() => {
      button.classList.remove('copied');
      status.textContent = '';
    }, 2200);
  };
  button.addEventListener('click', () => {
    void copy();
  });
}
