const REGIONS = [
  { id: 'all', label: 'Semua Region', flag: '🌍' },
  { id: 'global', label: 'Global', flag: '🌐' },
  { id: 'id', label: 'Indonesia', flag: '🇮🇩' },
  { id: 'jp', label: 'Jepang', flag: '🇯🇵' },
  { id: 'kr', label: 'Korea Selatan', flag: '🇰🇷' },
  { id: 'br', label: 'Brasil', flag: '🇧🇷' },
  { id: 'latam', label: 'LATAM / Spanyol', flag: '🇪🇸' },
  { id: 'eu', label: 'Eropa / UK', flag: '🇬🇧' }
];

const PLATFORMS = [
  { id: 'all', label: 'Semua Platform' },
  { id: 'x', label: 'X (Twitter)' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'news', label: 'Newsroom / Info' }
];

const state = {
  accounts: [],
  favorites: JSON.parse(localStorage.getItem('roblox_monitor_favs') || '[]'),
  customAccounts: JSON.parse(localStorage.getItem('roblox_monitor_custom_accounts') || '[]'),
  rssFeeds: JSON.parse(localStorage.getItem('roblox_monitor_rss') || '[]'),
  activeRegion: 'all',
  activePlatform: 'all',
  onlyFavorites: false,
  search: ''
};

async function init() {
  try {
    const res = await fetch('accounts.json');
    const data = await res.json();
    state.accounts = [...data, ...state.customAccounts];
  } catch (e) {
    // Fallback if opened directly via file:// in browsers blocking fetch
    state.accounts = [...state.customAccounts];
  }

  renderRegionFilters();
  renderPlatformFilters();
  renderAccounts();
  bindEvents();

  if (state.rssFeeds.length > 0) {
    loadAllRssFeeds();
  }
}

function renderRegionFilters() {
  const container = document.getElementById('region-filters');
  container.innerHTML = REGIONS.map(r => {
    const count = r.id === 'all'
      ? state.accounts.length
      : state.accounts.filter(a => a.region === r.id).length;
    return `
      <button class="nav-item ${state.activeRegion === r.id ? 'active' : ''}" data-region="${r.id}">
        <span>${r.flag} ${r.label}</span>
        <span>${count}</span>
      </button>
    `;
  }).join('');

  container.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeRegion = btn.dataset.region;
      const regionObj = REGIONS.find(x => x.id === state.activeRegion);
      document.getElementById('page-title').textContent =
        state.activeRegion === 'all' ? 'Semua Region & Platform' : `${regionObj.flag} Region ${regionObj.label}`;
      renderRegionFilters();
      renderAccounts();
    });
  });
}

function renderPlatformFilters() {
  const container = document.getElementById('platform-filters');
  container.innerHTML = PLATFORMS.map(p => `
    <button class="chip ${state.activePlatform === p.id ? 'active' : ''}" data-platform="${p.id}">
      ${p.label}
    </button>
  `).join('');

  container.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      state.activePlatform = chip.dataset.platform;
      renderPlatformFilters();
      renderAccounts();
    });
  });
}

function renderAccounts() {
  const grid = document.getElementById('accounts-grid');
  const q = state.search.toLowerCase().trim();

  const filtered = state.accounts.filter(acc => {
    if (state.activeRegion !== 'all' && acc.region !== state.activeRegion) return false;
    if (state.activePlatform !== 'all' && acc.platform !== state.activePlatform) return false;
    if (state.onlyFavorites && !state.favorites.includes(acc.id)) return false;
    if (q) {
      const hay = `${acc.name} ${acc.handle} ${acc.regionLabel} ${acc.platformLabel} ${acc.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  document.getElementById('account-count').textContent = filtered.length;

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-feed" style="grid-column: 1 / -1;">Tidak ada akun yang cocok dengan filter saat ini.</div>`;
    return;
  }

  grid.innerHTML = filtered.map(acc => {
    const isFav = state.favorites.includes(acc.id);
    return `
      <article class="account-card">
        <div class="card-top">
          <span class="platform-pill">${acc.platformLabel}</span>
          <button class="fav-btn ${isFav ? 'active' : ''}" data-fav="${acc.id}" title="Tandai Favorit">
            ${isFav ? '★' : '☆'}
          </button>
        </div>
        <div>
          <div class="card-title">${acc.name}</div>
          <div class="card-handle">${acc.handle}</div>
        </div>
        <p class="card-desc">${acc.description || ''}</p>
        <div class="card-footer">
          <span class="region-tag">${acc.flag || '🌐'} ${acc.regionLabel}</span>
          <a href="${acc.url}" target="_blank" rel="noopener noreferrer" class="open-link">Buka Kanal ↗</a>
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('.fav-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleFavorite(btn.dataset.fav));
  });
}

function toggleFavorite(id) {
  if (state.favorites.includes(id)) {
    state.favorites = state.favorites.filter(x => x !== id);
  } else {
    state.favorites.push(id);
  }
  localStorage.setItem('roblox_monitor_favs', JSON.stringify(state.favorites));
  renderAccounts();
}

async function loadAllRssFeeds() {
  const list = document.getElementById('rss-feed-list');
  const badge = document.getElementById('rss-status-badge');
  if (state.rssFeeds.length === 0) return;

  badge.textContent = 'Mengambil feed...';
  const items = [];

  for (const feed of state.rssFeeds) {
    try {
      const api = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`;
      const res = await fetch(api);
      const data = await res.json();
      if (data.status === 'ok' && Array.isArray(data.items)) {
        data.items.slice(0, 5).forEach(item => {
          items.push({
            source: feed.name,
            title: item.title,
            link: item.link,
            pubDate: item.pubDate
          });
        });
      }
    } catch (err) {
      console.error('RSS error:', feed.url, err);
    }
  }

  items.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
  document.getElementById('last-checked').textContent =
    `Diperbarui ${new Date().toLocaleTimeString('id-ID')}`;

  if (items.length === 0) {
    badge.textContent = 'Gagal memuat feed';
    list.innerHTML = `<div class="empty-feed">Tidak dapat mengambil item dari URL RSS yang disimpan. Pastikan URL XML publik dan valid.</div>`;
    return;
  }

  badge.textContent = `${items.length} postingan terbaru`;
  list.innerHTML = items.map(it => `
    <div class="feed-item">
      <div>
        <a href="${it.link}" target="_blank" rel="noopener noreferrer">${it.title}</a>
        <div class="feed-meta">${it.source} · ${new Date(it.pubDate).toLocaleString('id-ID')}</div>
      </div>
      <a href="${it.link}" target="_blank" rel="noopener noreferrer" class="open-link">Lihat ↗</a>
    </div>
  `).join('');
}

function bindEvents() {
  document.getElementById('search-input').addEventListener('input', e => {
    state.search = e.target.value;
    renderAccounts();
  });

  document.getElementById('only-favorites').addEventListener('change', e => {
    state.onlyFavorites = e.target.checked;
    renderAccounts();
  });

  document.getElementById('btn-refresh').addEventListener('click', () => {
    if (state.rssFeeds.length > 0) loadAllRssFeeds();
    document.getElementById('last-checked').textContent =
      `Direfresh ${new Date().toLocaleTimeString('id-ID')}`;
  });

  document.getElementById('btn-rss-modal').addEventListener('click', () => {
    document.getElementById('rss-modal').hidden = false;
  });

  document.getElementById('btn-add-account').addEventListener('click', () => {
    document.getElementById('account-modal').hidden = false;
  });

  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.close).hidden = true;
    });
  });

  document.getElementById('rss-form').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('rss-name').value.trim();
    const url = document.getElementById('rss-url').value.trim();
    state.rssFeeds.push({ name, url });
    localStorage.setItem('roblox_monitor_rss', JSON.stringify(state.rssFeeds));
    document.getElementById('rss-modal').hidden = true;
    e.target.reset();
    loadAllRssFeeds();
  });

  document.getElementById('account-form').addEventListener('submit', e => {
    e.preventDefault();
    const regionId = document.getElementById('acc-region').value;
    const regionObj = REGIONS.find(r => r.id === regionId) || { label: regionId, flag: '🌐' };
    const platformId = document.getElementById('acc-platform').value;
    const platformObj = PLATFORMS.find(p => p.id === platformId) || { label: platformId };

    const newAcc = {
      id: 'custom-' + Date.now(),
      region: regionId,
      regionLabel: regionObj.label,
      flag: regionObj.flag,
      platform: platformId,
      platformLabel: platformObj.label,
      name: document.getElementById('acc-name').value.trim(),
      handle: document.getElementById('acc-handle').value.trim(),
      url: document.getElementById('acc-url').value.trim(),
      description: document.getElementById('acc-desc').value.trim()
    };

    state.customAccounts.push(newAcc);
    state.accounts.push(newAcc);
    localStorage.setItem('roblox_monitor_custom_accounts', JSON.stringify(state.customAccounts));
    document.getElementById('account-modal').hidden = true;
    e.target.reset();
    renderRegionFilters();
    renderAccounts();
  });

  document.getElementById('btn-export-json').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state.accounts, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'roblox-accounts-export.json';
    a.click();
  });
}

init();
