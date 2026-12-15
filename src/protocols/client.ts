import { simulate, move, type ProtocolId } from './model';
for (const root of document.querySelectorAll<HTMLElement>('[data-protocol]')) {
  const find = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const scenario = find<HTMLSelectElement>('[data-scenario]'),
    sequence = root.querySelector<HTMLInputElement>('[data-sequence]'),
    speed = find<HTMLSelectElement>('[data-speed]');
  let events = simulate(root.dataset.protocol as ProtocolId, false),
    index = 0,
    timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(timer);
    timer = undefined;
    root.dataset.playing = 'false';
    find('[data-action=play]').textContent = 'Play';
  };
  const render = () => {
    const e = events[index]!;
    find('[data-step]').textContent = `Step ${index + 1} of ${events.length} · ${e.message}`;
    find('[data-state]').textContent = `State: ${e.state} · Relative time: ${e.time} ms`;
    find('[data-explanation]').textContent = e.explanation;
    find('[data-from]').textContent = e.from;
    find('.diagram').style.display = e.fields.length ? '' : 'none';
    find('[data-to]').textContent = e.to;
    find('[data-fields]').replaceChildren(
      ...e.fields.map((f) => {
        const d = document.createElement('details'),
          s = document.createElement('summary'),
          p = document.createElement('p');
        s.textContent = `${f.name}: ${f.value}`;
        p.textContent = f.explanation;
        d.append(s, p);
        return d;
      }),
    );
    if (!e.fields.length)
      find('[data-fields]').textContent = 'No packet received during this observation window.';
    find('[data-events]').replaceChildren(
      ...events.slice(0, index + 1).map((e) => {
        const li = document.createElement('li');
        li.textContent = `${e.time} ms · ${e.from} → ${e.to}: ${e.message}`;
        return li;
      }),
    );
    find<HTMLButtonElement>('[data-action=previous]').disabled = index === 0;
    find<HTMLButtonElement>('[data-action=next]').disabled = index === events.length - 1;
  };
  const tick = () => {
    timer = setTimeout(() => {
      index = move(index, 'next', events.length);
      render();
      if (index === events.length - 1) stop();
      else tick();
    }, Number(speed.value));
  };
  root.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((b) =>
    b.addEventListener('click', () => {
      const a = b.dataset.action!;
      if (a === 'play') {
        if (timer) {
          stop();
          return;
        }
        if (index === events.length - 1) index = 0;
        root.dataset.playing = 'true';
        b.textContent = 'Pause';
        render();
        tick();
      } else {
        stop();
        index = move(index, a as 'next' | 'previous' | 'reset', events.length);
        render();
      }
    }),
  );
  const configure = () => {
    stop();
    try {
      if (sequence && sequence.value.trim() === '')
        throw new Error('Enter an initial sequence number.');
      events = simulate(
        root.dataset.protocol as ProtocolId,
        scenario.value === 'failure',
        Number(sequence?.value ?? 1000),
      );
      index = 0;
      find('[data-error]').textContent = '';
      root
        .querySelectorAll<HTMLButtonElement>('[data-action]')
        .forEach((b) => (b.disabled = false));
      render();
    } catch (e) {
      find('[data-error]').textContent = (e as Error).message;
      root.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((b) => (b.disabled = true));
    }
  };
  scenario.addEventListener('change', configure);
  sequence?.addEventListener('input', configure);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  window.addEventListener('pagehide', stop);
  render();
}
