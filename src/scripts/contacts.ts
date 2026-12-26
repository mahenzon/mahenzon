const dialog = document.querySelector<HTMLDialogElement>('#links');
const trigger = document.querySelector<HTMLAnchorElement>('.all-links');

if (dialog && trigger && typeof dialog.showModal === 'function') {
  const openLinks = () => {
    dialog.showModal();
    dialog.querySelector<HTMLElement>('#links-title')?.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  };
  trigger.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openLinks();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (location.hash === '#links') history.replaceState(null, '', location.pathname + location.search);
    trigger.focus({ preventScroll: true });
  });
  if (location.hash === '#links') openLinks();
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
