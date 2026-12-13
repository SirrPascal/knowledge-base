import { calculate } from './registry';
import type { Result } from './models';
export function mount() {
  const form = document.querySelector<HTMLFormElement>('#workbench')!,
    id = form.dataset.tool!;
  const result = document.querySelector<HTMLElement>('#results')!;
  const feedback = document.querySelector<HTMLElement>('#feedback')!;
  const actions = document.querySelector<HTMLElement>('#exports')!;
  let current: Result | undefined;
  function clear() {
    current = undefined;
    actions.hidden = true;
    result.replaceChildren();
    feedback.textContent = '';
  }
  function draw() {
    clear();
    try {
      current = calculate(id, Object.fromEntries(new FormData(form)) as Record<string, string>);
      const dl = document.createElement('dl');
      for (const [key, value] of Object.entries(current.values)) {
        const label = document.createElement('dt'),
          item = document.createElement('dd');
        label.textContent = key;
        item.textContent = String(value);
        dl.append(label, item);
      }
      result.append(dl);
      if (current.config) {
        const pre = document.createElement('pre');
        pre.textContent = current.config;
        result.append(pre);
      }
      if (current.steps) {
        const ol = document.createElement('ol');
        for (const s of current.steps) {
          const li = document.createElement('li');
          li.textContent = s;
          ol.append(li);
        }
        result.append(ol);
      }
      for (const row of current.allocations ?? []) {
        const p = document.createElement('p'),
          m = document.createElement('meter');
        p.textContent =
          row.name +
          ' · ' +
          row.network +
          ' · ' +
          row.mask +
          ' · ' +
          row.size +
          ' addresses. Hosts ' +
          row.first +
          ' – ' +
          row.last +
          '. Broadcast ' +
          row.broadcast;
        m.max = Number(current.values.Allocated) + Number(current.values.Remaining);
        m.value = Number(row.size);
        m.setAttribute('aria-label', String(row.name) + ' share of parent');
        result.append(p, m);
      }
      actions.hidden = false;
    } catch (e) {
      const problem = document.createElement('strong');
      problem.textContent = (e as Error).message;
      result.append(problem);
    }
  }
  form.addEventListener('input', () => {
    clear();
    feedback.textContent = 'Run again to update results.';
  });
  form.onsubmit = (e) => {
    e.preventDefault();
    draw();
  };
  form.onreset = () => setTimeout(draw, 0);
  document.getElementById('clear')?.addEventListener('click', () => {
    clear();
    form.querySelector('textarea')!.value = '';
    feedback.textContent = 'Table cleared. Enter a new frame.';
  });
  const serialize = () => current?.config ?? JSON.stringify(current, null, 2);
  document.querySelector<HTMLButtonElement>('#copy-result')!.onclick = async () => {
    try {
      await navigator.clipboard.writeText(serialize());
      feedback.textContent = 'Copied';
    } catch {
      feedback.textContent = 'Select the result to copy it manually.';
    }
  };
  document.querySelector<HTMLButtonElement>('#download-result')!.onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([serialize()], { type: 'text/plain' }));
    a.download = id + (current?.config ? '.txt' : '.json');
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  draw();
}
