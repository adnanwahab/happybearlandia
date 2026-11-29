/** Read-only presentation of the Population citizen-life projection. */
export const escapeCitizenText = value => String(value ?? '').replace(/[&<>"']/g,
  char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

const escape = escapeCitizenText;
const humanize = value => String(value).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ');
const number = value => new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);

export function citizenMemoryTime(minute) {
  if (!Number.isFinite(minute) || minute < 0) return 'Time unavailable';
  const whole = Math.floor(minute), within = whole % 1440;
  return `Day ${Math.floor(whole / 1440)} · ${String(Math.floor(within / 60)).padStart(2, '0')}:${String(within % 60).padStart(2, '0')}`;
}

function learnedMarkup(learned) {
  if (!learned || typeof learned !== 'object') return '';
  const rows = Object.entries(learned).filter(([, value]) =>
    typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)).slice(0, 12);
  for (const activity of (Array.isArray(learned.activityPreferences) ? learned.activityPreferences : []).slice(0, 4)) {
    if (Number.isFinite(activity?.value)) rows.push([`Learned benefit: ${activity.label ?? activity.id ?? 'activity'}`, activity.value]);
  }
  if (!rows.length) return '';
  return `<details class="citizen-life-learning"><summary>What experience has taught them</summary><p>Learned benefit and care reliability use synthetic 0–1 indices. No care reliability is shown before a guardian application.</p><dl>${rows.map(([key, value]) =>
    `<div><dt>${escape(humanize(key))}</dt><dd>${escape(Number.isFinite(value) ? number(value) : value)}</dd></div>`).join('')}</dl></details>`;
}

export function citizenLifeMarkup(person, { headingLevel = 3, compact = false } = {}) {
  const level = Number.isInteger(headingLevel) && headingLevel >= 2 && headingLevel <= 5 ? headingLevel : 3;
  const heading = `h${level}`, subheading = `h${Math.min(6, level + 1)}`;
  const life = person?.citizenLife;
  if (!life || life.available === false) {
    return `<section class="citizen-life citizen-life-empty" data-citizen-life aria-label="Citizen wants and memories"><${heading}>Wants &amp; memories</${heading}><p>${escape(life?.reason ?? life?.explanation ?? 'No citizen-life record is available for this saved run. Start a new Living World to record wants and experiences.')}</p></section>`;
  }
  const wants = Array.isArray(life.wants) ? life.wants.slice(0, 3) : [];
  const memories = Array.isArray(life.memories) ? [...life.memories].sort((a, b) =>
    (Number.isFinite(b.minute) ? b.minute : -1) - (Number.isFinite(a.minute) ? a.minute : -1)).slice(0, 8) : [];
  const coverage = life.coverage ?? {};
  const explanation = typeof life.explanation === 'string' && life.explanation.trim()
    ? life.explanation : 'A decision explanation has not been recorded yet.';
  return `<section class="citizen-life${compact ? ' citizen-life-compact' : ''}" data-citizen-life aria-label="Citizen wants and memories">
    <div class="citizen-life-title"><${heading}>A life of their own</${heading}><span>Modeled citizen</span></div>
    <section class="citizen-life-wants" aria-label="Active wants"><${subheading}>What they want</${subheading}>
      ${wants.length ? `<ul>${wants.map(want => {
        const progress = Number.isFinite(want.progress) ? Math.max(0, Math.min(1, want.progress)) : null;
        return `<li data-citizen-want="${escape(want.id)}"><div class="citizen-want-heading"><strong>${escape(want.label ?? want.id ?? 'Goal')}</strong><span>${escape(want.status ?? 'Active')}</span></div>
          ${want.reason ? `<p>${escape(want.reason)}</p>` : ''}
          ${progress === null ? '' : `<div class="citizen-want-progress"><progress max="1" value="${progress}" aria-label="${escape(want.label ?? 'Goal')} progress"></progress><span>${Math.round(progress * 100)}%</span></div>`}
        </li>`;
      }).join('')}</ul>` : '<p class="citizen-life-muted">No active wants are recorded at this point.</p>'}
    </section>
    <section class="citizen-life-why" aria-label="Last flexible choice"><${subheading}>Their last flexible choice</${subheading}><p>${escape(explanation)}</p></section>
    <section class="citizen-life-memories" aria-label="Remembered experiences"><${subheading}>What they remember</${subheading}>
      ${memories.length ? `<ol>${memories.map(memory => `<li data-memory-kind="${escape(memory.kind)}"><time>${escape(citizenMemoryTime(memory.minute))}</time><strong>${escape(memory.label ?? humanize(memory.kind ?? 'Recorded experience'))}</strong>${memory.detail ? `<p>${escape(memory.detail)}</p>` : ''}${memory.relatedEntityId ? `<small>Related: ${escape(memory.relatedEntityId)}</small>` : ''}</li>`).join('')}</ol>` : '<p class="citizen-life-muted">No experiences have been retained yet. Advance the simulation to let this citizen live a day.</p>'}
    </section>
    ${learnedMarkup(life.learned)}
    <p class="citizen-life-coverage">${escape(coverage.note ?? 'A bounded selection of modeled experiences. Unrecorded earlier events are unavailable.')}${Number.isFinite(coverage.retainedMemories) && Number.isFinite(coverage.totalMemories) ? ` Retained ${number(coverage.retainedMemories)} of ${number(coverage.totalMemories)} recorded experiences.` : ''}${Number.isFinite(coverage.fromMinute) ? ` Recording begins ${escape(citizenMemoryTime(coverage.fromMinute))}.` : ''}</p>
  </section>`;
}

export function mountCitizenLife({ container, person = null, compact = false } = {}) {
  if (!container?.ownerDocument) throw new TypeError('Citizen life requires a container.');
  const doc = container.ownerDocument, root = doc.createElement('div'), sheet = doc.createElement('link');
  sheet.rel = 'stylesheet'; sheet.href = new URL('./citizen-life-view.css', import.meta.url).href;
  container.append(sheet, root);
  let destroyed = false, previous = '';
  function update(next = person) {
    if (destroyed) return;
    person = next;
    const markup = citizenLifeMarkup(next, { compact });
    if (markup !== previous) { root.innerHTML = markup; previous = markup; }
  }
  update(person);
  return { update, destroy() { destroyed = true; root.remove(); sheet.remove(); } };
}
