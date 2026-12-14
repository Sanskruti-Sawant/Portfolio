// Use the address already in each contact link, including on case studies.
(() => {
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="mailto:"]');
    if (!link || link.closest('dialog') || event.defaultPrevented) return;
    event.preventDefault();
    const address = link.href.slice(7).split('?')[0];
    const sheet = document.createElement('dialog');
    sheet.className = 'email-dialog';
    sheet.setAttribute('aria-labelledby', 'email-heading');
    sheet.innerHTML = `
      <p class="figure">Email</p>
      <h2 id="email-heading"></h2>
      <div class="options">
        <button class="link copy-address" autofocus>Copy email</button>
        <a class="link">Open mail app</a>
      </div>
      <p class="notice" role="status"></p>
      <button class="dismiss" aria-label="Close">×</button>`;
    const title = sheet.querySelector('h2');
    const copy = sheet.querySelector('.copy-address');
    const notice = sheet.querySelector('.notice');
    title.textContent = address;
    sheet.querySelector('a').href = link.href;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(address);
        notice.textContent = 'Email copied.';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(title);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        notice.textContent = 'Use your device’s Copy command to copy the selected address.';
      }
    };
    sheet.querySelector('.dismiss').onclick = () => sheet.close();
    sheet.onclick = e => {
      if (e.target !== sheet) return;
      const box = sheet.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right ||
          e.clientY < box.top || e.clientY > box.bottom) sheet.close();
    };
    // Keep the reader's Escape and page-turn shortcuts outside the modal.
    sheet.addEventListener('keydown', event => event.stopPropagation());
    sheet.onclose = () => sheet.remove();
    document.body.append(sheet);
    sheet.showModal();
  });
})();
