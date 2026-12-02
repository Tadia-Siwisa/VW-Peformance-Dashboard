(async function () {
  const yearSelect = document.getElementById('modelYear');
  const monthSelect = document.getElementById('modelMonth');
  const status = document.getElementById('modelPeriodStatus');
  const references = document.getElementById('modelReferences');
  const cards = [...document.querySelectorAll('#models .model-card')];
  const count = new Intl.NumberFormat('en-ZA');
  const monthName = month => new Date(2000, month - 1, 1).toLocaleString('en-ZA', {month:'long'});

  try {
    const response = await fetch('assets/model-monthly.json');
    if (!response.ok) throw new Error('Model sales unavailable');
    const {rows, models} = await response.json();
    function series(year) {
      return rows.filter(row => row.year === year).sort((a,b) => a.month - b.month);
    }
    function cumulative(periods, month, index) {
      const selected = periods.find(row => row.month === month);
      if (models[index] === 'Amarok' && selected?.amarokYtd != null) return selected.amarokYtd;
      const included = periods.filter(row => row.month <= month);
      if (included.length !== month || included.some(row => row.values[index] == null)) return null;
      return included.reduce((sum,row) => sum + row.values[index], 0);
    }
    function metric(card, key, current, previous) {
      card.querySelector('[data-value="'+key+'"]').textContent = current == null ? 'Unavailable' : count.format(current);
      const label = card.querySelector('[data-change="'+key+'"]');
      const rate = current != null && previous > 0 ? 100 * (current / previous - 1) : null;
      label.className = rate > 0 ? 'positive' : rate < 0 ? 'negative' : '';
      label.textContent = rate == null ? 'YoY unavailable' : (rate < 0 ? '−' : rate > 0 ? '+' : '') + Math.abs(rate).toFixed(1) + '% YoY';
    }
    function render() {
      const year = Number(yearSelect.value), month = Number(monthSelect.value);
      const periods = series(year), prior = series(year - 1);
      const current = periods.find(row => row.month === month);
      const previous = prior.find(row => row.month === month);
      cards.forEach((card, index) => {
        metric(card, 'monthly', current.values[index], previous?.values[index]);
        metric(card, 'ytd', cumulative(periods, month, index), cumulative(prior, month, index));
        const note = card.querySelector('[data-revision]');
        if (note) note.hidden = current.amarokYtd == null && previous?.amarokYtd == null;
      });
      status.textContent = monthName(month) + ' ' + year + ' · Cumulative through ' + monthName(month);
      references.replaceChildren('Monthly sources · ');
      for (const row of [current,previous].filter(Boolean)) {
        for (const url of new Set(row.sources)) {
          const a = document.createElement('a');
          a.href = url;
          a.textContent = new URL(url).hostname.replace(/^www\./,'') + ' (' + row.year + ')';
          references.append(a,' ');
        }
      }
    }
    function setMonths(preferred) {
      const periods = series(Number(yearSelect.value));
      monthSelect.replaceChildren(...periods.map(row => new Option(monthName(row.month), row.month)));
      monthSelect.value = periods.some(row => row.month === preferred) ? preferred : periods.at(-1).month;
      render();
    }
    const years = [...new Set(rows.map(row => row.year))].sort();
    yearSelect.replaceChildren(...years.slice(1).map(year => new Option(year, year)));
    yearSelect.value = years.at(-1);
    setMonths(Infinity);
    yearSelect.disabled = monthSelect.disabled = false;
    yearSelect.addEventListener('change', () => setMonths(Number(monthSelect.value)));
    monthSelect.addEventListener('change', render);
  } catch {
    status.textContent = 'Showing November 2026. Reload to enable the filters.';
  }
})();
