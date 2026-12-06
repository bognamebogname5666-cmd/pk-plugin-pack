import { initCatalog } from './catalog';
import { initAudio } from './audio';
import { required } from './dom';

initCatalog(initAudio());

const copy = required<HTMLButtonElement>('#copy-build');
const commands = required('#build-commands');
const status = required('#copy-status');
let copyTimeout = 0;

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(commands.textContent ?? '');
    copy.textContent = 'Copied';
    status.textContent = 'Build commands copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(commands);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    copy.textContent = 'Selected';
    status.textContent = 'Build commands selected for copying.';
  }
  window.clearTimeout(copyTimeout);
  copyTimeout = window.setTimeout(() => { copy.textContent = 'Copy commands'; }, 2000);
});
