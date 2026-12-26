for (const button of document.querySelectorAll<HTMLButtonElement>('.preview-toggle')) {
  const preview = button.parentElement;
  const label = button.getAttribute('aria-label');
  const next = button.dataset.next;
  if (!preview || !label || !next) continue;

  const [original, alternate] = preview.querySelectorAll('img');
  button.title = label;
  button.hidden = false;

  button.addEventListener('click', () => {
    const changed = preview.classList.toggle('changed');
    if (original && alternate) {
      original.hidden = changed;
      alternate.hidden = !changed;
    }

    button.title = changed ? next : label;
    button.setAttribute('aria-label', button.title);
  });
}
