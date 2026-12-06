import './styles.css';
import { initNavigation } from './navigation';
import { initCatalog } from './catalog';
import { initAudio } from './audio';
import { initMotion } from './motion';
import { initSignalScenes } from './signal-scenes';
import { required } from './dom';

initNavigation();
initCatalog(initAudio());
initSignalScenes();
initMotion();

const copy = required<HTMLButtonElement>('#copy-build');
const commands = required('#build-commands');
let copyTimeout = 0;

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(commands.textContent ?? '');
    copy.textContent = 'Скопировано';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(commands);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    copy.textContent = 'Текст выделен';
  }
  window.clearTimeout(copyTimeout);
  copyTimeout = window.setTimeout(() => { copy.textContent = 'Копировать'; }, 2000);
});
