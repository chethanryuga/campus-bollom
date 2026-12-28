(function () {
  'use strict';

  const STORAGE_KEYS = {
    items: 'campusfind_items_v1',
    saved: 'campusfind_saved_v1',
    myReports: 'campusfind_my_reports_v1',
    claims: 'campusfind_claims_v1'
  };

  const state = {
    items: [],
    savedIds: [],
    myReportIds: [],
    claims: [],
    route: 'browse',
    search: '',
    statusFilter: 'all',
    locationFilter: 'all',
    categoryFilter: 'All',
    sortBy: 'newest',
    uploadedPhotoDataUrl: ''
  };

  // DOM References
  const el = {
    viewListings: document.getElementById('view-listings'),
    viewReport: document.getElementById('view-report'),
    viewActivity: document.getElementById('view-activity'),
    heroTitle: document.getElementById('hero-title'),
    heroSubtitle: document.getElementById('hero-subtitle'),
    statLost: document.getElementById('stat-lost'),
    statFound: document.getElementById('stat-found'),
    statClaimed: document.getElementById('stat-claimed'),
    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    statusFilter: document.getElementById('status-filter'),
    locationFilter: document.getElementById('location-filter'),
    sortSelect: document.getElementById('sort-select'),
    categoryChips: document.getElementById('category-chips'),
    resultsCount: document.getElementById('results-count'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    emptyResetBtn: document.getElementById('empty-reset-btn'),
    listingsGrid: document.getElementById('listings-grid'),
    emptyState: document.getElementById('empty-state'),
    activityCountBadge: document.getElementById('activity-count'),
    mobileMenuBtn: document.getElementById('mobile-menu-btn'),
    mobileDrawer: document.getElementById('mobile-drawer'),
    reportForm: document.getElementById('report-form'),
    itemLocation: document.getElementById('item-location'),
    customLocationGroup: document.getElementById('custom-location-group'),
    itemCustomLocation: document.getElementById('item-custom-location'),
    itemDate: document.getElementById('item-date'),
    itemPhoto: document.getElementById('item-photo'),
    photoPreviewWrap: document.getElementById('photo-preview-wrap'),
    photoPreview: document.getElementById('photo-preview'),
    removePhotoBtn: document.getElementById('remove-photo-btn'),
    uploadHint: document.getElementById('upload-hint'),
    myReportsList: document.getElementById('my-reports-list'),
    savedList: document.getElementById('saved-list'),
    claimsList: document.getElementById('claims-list'),
    myReportsCount: document.getElementById('my-reports-count'),
    savedCount: document.getElementById('saved-count'),
    claimsCount: document.getElementById('claims-count'),
    resetDemoBtn: document.getElementById('reset-demo-btn'),
    itemModal: document.getElementById('item-modal'),
    modalBody: document.getElementById('modal-body'),
    modalClose: document.getElementById('modal-close'),
    toast: document.getElementById('toast')
  };

  let toastTimer = null;

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 3200);
  }

  function formatDate(dateStr) {
    if (!dateStr) return 'Recently';
    const parsed = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function statusLabel(status) {
    if (status === 'lost') return 'Lost';
    if (status === 'found') return 'Found';
    return 'Claimed';
  }

  function initData() {
    const storedItems = loadStorage(STORAGE_KEYS.items, null);
    state.items = Array.isArray(storedItems) && storedItems.length > 0
      ? storedItems
      : [...window.SAMPLE_ITEMS];
    state.savedIds = loadStorage(STORAGE_KEYS.saved, []);
    state.myReportIds = loadStorage(STORAGE_KEYS.myReports, []);
    state.claims = loadStorage(STORAGE_KEYS.claims, []);
  }

  function populateFilters() {
    // Location dropdown
    el.locationFilter.innerHTML = '<option value="all">All Locations</option>';
    const locations = Array.from(new Set([
      ...window.CAMPUS_LOCATIONS,
      ...state.items.map((item) => item.location)
    ])).sort();

    locations.forEach((loc) => {
      const opt = document.createElement('option');
      opt.value = loc;
      opt.textContent = loc;
      el.locationFilter.appendChild(opt);
    });

    // Category chips
    el.categoryChips.innerHTML = '';
    window.CAMPUS_CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${state.categoryFilter === cat ? ' active' : ''}`;
      btn.textContent = cat;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(state.categoryFilter === cat));
      btn.addEventListener('click', () => {
        state.categoryFilter = cat;
        populateFilters();
        renderListings();
      });
      el.categoryChips.appendChild(btn);
    });
  }

  function updateStatsAndBadges() {
    const lostCount = state.items.filter((i) => i.status === 'lost').length;
    const foundCount = state.items.filter((i) => i.status === 'found').length;
    const claimedCount = state.items.filter((i) => i.status === 'claimed').length;

    el.statLost.textContent = lostCount;
    el.statFound.textContent = foundCount;
    el.statClaimed.textContent = claimedCount;

    const totalActivity = state.myReportIds.length + state.savedIds.length + state.claims.length;
    if (totalActivity > 0) {
      el.activityCountBadge.textContent = totalActivity;
      el.activityCountBadge.hidden = false;
    } else {
      el.activityCountBadge.hidden = true;
    }
  }

  function getFilteredItems() {
    const q = state.search.trim().toLowerCase();

    const filtered = state.items.filter((item) => {
      if (state.statusFilter !== 'all' && item.status !== state.statusFilter) return false;
      if (state.locationFilter !== 'all' && item.location !== state.locationFilter) return false;
      if (state.categoryFilter !== 'All' && item.category !== state.categoryFilter) return false;

      if (q) {
        const haystack = [
          item.title,
          item.description,
          item.location,
          item.category,
          item.reporterName
        ].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (state.sortBy === 'oldest') {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      if (state.sortBy === 'urgent') {
        const uA = a.urgency === 'urgent' ? 1 : 0;
        const uB = b.urgency === 'urgent' ? 1 : 0;
        if (uB !== uA) return uB - uA;
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return filtered;
  }

  function renderListings() {
    const filtered = getFilteredItems();
    const hasActiveFilters = Boolean(
      state.search.trim() ||
      state.statusFilter !== 'all' ||
      state.locationFilter !== 'all' ||
      state.categoryFilter !== 'All'
    );

    el.resetFiltersBtn.hidden = !hasActiveFilters;
    el.resultsCount.textContent = `Showing ${filtered.length} ${filtered.length === 1 ? 'item' : 'items'}`;

    if (filtered.length === 0) {
      el.listingsGrid.innerHTML = '';
      el.emptyState.hidden = false;
      return;
    }

    el.emptyState.hidden = true;
    el.listingsGrid.innerHTML = filtered.map((item) => {
      const isSaved = state.savedIds.includes(item.id);
      const mediaHtml = item.image
        ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" />`
        : `<div class="card-placeholder"><span>${escapeHtml(item.category)}</span></div>`;

      return `
        <article class="item-card" data-id="${escapeHtml(item.id)}">
          <div class="card-media">
            ${mediaHtml}
            <div class="card-badges">
              <span class="status-badge status-${escapeHtml(item.status)}">${statusLabel(item.status)}</span>
              ${item.urgency === 'urgent' && item.status !== 'claimed' ? '<span class="urgent-badge">Urgent</span>' : ''}
            </div>
            <button
              type="button"
              class="bookmark-btn${isSaved ? ' saved' : ''}"
              data-bookmark-id="${escapeHtml(item.id)}"
              aria-label="${isSaved ? 'Remove bookmark' : 'Bookmark item'}"
              title="${isSaved ? 'Saved' : 'Save item'}"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="${isSaved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>
              </svg>
            </button>
          </div>

          <div class="card-body">
            <div class="card-meta-top">
              <span class="card-category">${escapeHtml(item.category)}</span>
              <span>${formatDate(item.date)}</span>
            </div>
            <h3 class="card-title">${escapeHtml(item.title)}</h3>
            <p class="card-desc">${escapeHtml(item.description)}</p>
            <div class="card-location">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
              <span>${escapeHtml(item.location)}</span>
            </div>
          </div>

          <div class="card-footer">
            <span class="reporter-mini">By ${escapeHtml(item.reporterName)}</span>
            <button type="button" class="btn btn-sm btn-secondary" data-open-id="${escapeHtml(item.id)}">View Details</button>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderActivity() {
    const myReports = state.items.filter((i) => state.myReportIds.includes(i.id));
    const savedItems = state.items.filter((i) => state.savedIds.includes(i.id));

    el.myReportsCount.textContent = myReports.length;
    el.savedCount.textContent = savedItems.length;
    el.claimsCount.textContent = state.claims.length;

    el.myReportsList.innerHTML = myReports.length
      ? myReports.map((item) => `
          <div class="activity-item">
            <div class="activity-item-head">
              <span class="activity-item-title">${escapeHtml(item.title)}</span>
              <span class="status-badge status-${escapeHtml(item.status)}">${statusLabel(item.status)}</span>
            </div>
            <span class="reporter-mini">${escapeHtml(item.location)} &middot; ${formatDate(item.date)}</span>
            <div>
              <button type="button" class="btn-link" data-open-id="${escapeHtml(item.id)}">Open listing</button>
            </div>
          </div>
        `).join('')
      : '<p class="activity-empty">You haven’t submitted any reports yet. Use "Report Item" to post one.</p>';

    el.savedList.innerHTML = savedItems.length
      ? savedItems.map((item) => `
          <div class="activity-item">
            <div class="activity-item-head">
              <span class="activity-item-title">${escapeHtml(item.title)}</span>
              <span class="status-badge status-${escapeHtml(item.status)}">${statusLabel(item.status)}</span>
            </div>
            <span class="reporter-mini">${escapeHtml(item.location)}</span>
            <div>
              <button type="button" class="btn-link" data-open-id="${escapeHtml(item.id)}">View details</button>
              <button type="button" class="btn-link" data-bookmark-id="${escapeHtml(item.id)}">Remove</button>
            </div>
          </div>
        `).join('')
      : '<p class="activity-empty">Bookmark any lost or found item to keep an eye on it here.</p>';

    el.claimsList.innerHTML = state.claims.length
      ? state.claims.map((c) => `
          <div class="activity-item">
            <div class="activity-item-head">
              <span class="activity-item-title">${escapeHtml(c.itemTitle)}</span>
              <span class="status-badge status-claimed">Sent</span>
            </div>
            <span class="reporter-mini">${escapeHtml(c.message)}</span>
            <span class="reporter-mini">Submitted ${formatDate(c.date)}</span>
          </div>
        `).join('')
      : '<p class="activity-empty">No claims or sighting tips submitted yet.</p>';
  }

  function openItemModal(itemId) {
    const item = state.items.find((i) => i.id === itemId);
    if (!item) return;

    const actionHeading = item.status === 'lost'
      ? 'Did you find this item?'
      : item.status === 'found'
        ? 'Is this yours? Submit a claim'
        : 'Item Returned';

    const actionCopy = item.status === 'claimed'
      ? 'This item has already been verified and returned to its owner.'
      : item.status === 'lost'
        ? `Send a quick message to ${escapeHtml(item.reporterName)} with where they can pick it up.`
        : 'Answer the verification detail below so campus staff or the finder can confirm ownership.';

    el.modalBody.innerHTML = `
      ${item.image ? `<img class="modal-hero-img" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" />` : ''}
      <div style="display:flex; gap:8px; align-items:center; margin-bottom:8px; flex-wrap:wrap;">
        <span class="status-badge status-${escapeHtml(item.status)}">${statusLabel(item.status)}</span>
        <span class="card-category">${escapeHtml(item.category)}</span>
        ${item.urgency === 'urgent' && item.status !== 'claimed' ? '<span class="urgent-badge">Urgent</span>' : ''}
      </div>
      <h2 id="modal-title" style="margin:0 0 8px; font-family:var(--font-display);">${escapeHtml(item.title)}</h2>
      <p style="margin:0; color:var(--ink-muted);">${escapeHtml(item.description)}</p>

      <div class="modal-meta-grid">
        <div>
          <span class="modal-meta-label">Location</span>
          <strong>${escapeHtml(item.location)}</strong>
        </div>
        <div>
          <span class="modal-meta-label">Date</span>
          <strong>${formatDate(item.date)}</strong>
        </div>
        <div>
          <span class="modal-meta-label">Posted By</span>
          <strong>${escapeHtml(item.reporterName)}</strong>
        </div>
        <div>
          <span class="modal-meta-label">${item.pickupDesk ? 'Pickup Desk' : 'Contact'}</span>
          <strong>${escapeHtml(item.pickupDesk || item.reporterEmail)}</strong>
        </div>
      </div>

      ${item.verification ? `<p style="font-size:0.88rem; margin:0 0 8px;"><strong>Verification prompt:</strong> ${escapeHtml(item.verification)}</p>` : ''}

      <div class="claim-box">
        <h3 style="margin:0 0 4px; font-size:1rem;">${actionHeading}</h3>
        <p style="margin:0 0 12px; font-size:0.88rem; color:var(--ink-muted);">${actionCopy}</p>
        ${item.status !== 'claimed' ? `
          <form id="claim-form" data-item-id="${escapeHtml(item.id)}" style="display:flex; flex-direction:column; gap:10px;">
            <input type="email" id="claim-email" class="form-input" placeholder="Your campus email (e.g. you@oakridge.edu)" required />
            <textarea id="claim-message" class="form-input" rows="2" placeholder="Describe an identifying detail or where to meet..." required></textarea>
            <div style="display:flex; justify-content:flex-end; gap:8px;">
              <button type="submit" class="btn btn-primary btn-sm">Send ${item.status === 'lost' ? 'Sighting Tip' : 'Claim Request'}</button>
            </div>
          </form>
        ` : ''}
      </div>
    `;

    el.itemModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    el.itemModal.hidden = true;
    document.body.style.overflow = '';
  }

  function toggleBookmark(itemId) {
    const idx = state.savedIds.indexOf(itemId);
    if (idx === -1) {
      state.savedIds.push(itemId);
      showToast('Item saved to My Activity');
    } else {
      state.savedIds.splice(idx, 1);
      showToast('Removed from saved items');
    }
    saveStorage(STORAGE_KEYS.saved, state.savedIds);
    updateStatsAndBadges();
    renderListings();
    if (state.route === 'activity') renderActivity();
  }

  function setRoute(routeName, options = {}) {
    const validRoutes = ['browse', 'lost', 'found', 'report', 'activity'];
    const target = validRoutes.includes(routeName) ? routeName : 'browse';
    state.route = target;

    // Update active nav links
    document.querySelectorAll('[data-nav]').forEach((link) => {
      link.classList.toggle('active', link.getAttribute('data-nav') === target);
    });

    // Close mobile drawer
    el.mobileDrawer.hidden = true;
    el.mobileMenuBtn.setAttribute('aria-expanded', 'false');

    // Show/hide views
    el.viewListings.hidden = !['browse', 'lost', 'found'].includes(target);
    el.viewReport.hidden = target !== 'report';
    el.viewActivity.hidden = target !== 'activity';

    if (target === 'browse') {
      state.statusFilter = 'all';
      el.statusFilter.value = 'all';
      el.heroTitle.textContent = 'Lost something on campus? Let’s get it back.';
      el.heroSubtitle.textContent = 'Search real-time student reports, check items turned in at campus security desks, or post a missing belonging in under 60 seconds.';
    } else if (target === 'lost') {
      state.statusFilter = 'lost';
      el.statusFilter.value = 'lost';
      el.heroTitle.textContent = 'Missing belongings reported by students';
      el.heroSubtitle.textContent = 'Recognize any of these items around campus? Open a listing to send a sighting tip to the owner.';
    } else if (target === 'found') {
      state.statusFilter = 'found';
      el.statusFilter.value = 'found';
      el.heroTitle.textContent = 'Found items ready for pickup';
      el.heroSubtitle.textContent = 'Items turned in by fellow students or held at campus security desks. Verify ownership to claim yours.';
    }

    if (target === 'report' && options.reportType) {
      const radio = el.reportForm.querySelector(`input[name="reportType"][value="${options.reportType}"]`);
      if (radio) radio.checked = true;
    }

    if (['browse', 'lost', 'found'].includes(target)) {
      renderListings();
    } else if (target === 'activity') {
      renderActivity();
    }

    if (window.location.hash !== `#${target}`) {
      history.replaceState(null, '', `#${target}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetAllFilters() {
    state.search = '';
    state.locationFilter = 'all';
    state.categoryFilter = 'All';
    state.sortBy = 'newest';
    if (state.route === 'browse') {
      state.statusFilter = 'all';
      el.statusFilter.value = 'all';
    }
    el.searchInput.value = '';
    el.clearSearchBtn.hidden = true;
    el.locationFilter.value = 'all';
    el.sortSelect.value = 'newest';
    populateFilters();
    renderListings();
  }

  function clearFormErrors() {
    el.reportForm.querySelectorAll('.field-error').forEach((node) => {
      node.textContent = '';
    });
  }

  function handleReportSubmit(event) {
    event.preventDefault();
    clearFormErrors();

    const formData = new FormData(el.reportForm);
    const reportType = formData.get('reportType') || 'lost';
    const title = String(formData.get('title') || '').trim();
    const category = String(formData.get('category') || '').trim();
    let location = String(formData.get('location') || '').trim();
    const customLocation = String(formData.get('customLocation') || '').trim();
    const date = String(formData.get('date') || '').trim();
    const description = String(formData.get('description') || '').trim();
    const verification = String(formData.get('verification') || '').trim();
    const urgency = String(formData.get('urgency') || 'normal');
    const reporterName = String(formData.get('reporterName') || '').trim();
    const reporterEmail = String(formData.get('reporterEmail') || '').trim();

    let hasError = false;
    if (title.length < 3) {
      document.getElementById('err-title').textContent = 'Please enter a descriptive item name (at least 3 characters).';
      hasError = true;
    }
    if (!category) {
      document.getElementById('err-category').textContent = 'Please choose a category.';
      hasError = true;
    }
    if (!location) {
      document.getElementById('err-location').textContent = 'Please select a campus location.';
      hasError = true;
    }
    if (!date) {
      document.getElementById('err-date').textContent = 'Please select a date.';
      hasError = true;
    }
    if (description.length < 10) {
      document.getElementById('err-description').textContent = 'Please add at least 10 characters describing the item.';
      hasError = true;
    }
    if (reporterName.length < 2) {
      document.getElementById('err-reporterName').textContent = 'Please enter your name.';
      hasError = true;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail)) {
      document.getElementById('err-reporterEmail').textContent = 'Please enter a valid campus email address.';
      hasError = true;
    }

    if (hasError) return;

    if (location === 'Other Campus Area' && customLocation) {
      location = customLocation;
    }

    const newItem = {
      id: `cf-${Date.now()}`,
      type: reportType,
      status: reportType,
      title,
      category,
      location,
      date,
      description,
      verification,
      urgency,
      reporterName,
      reporterEmail,
      pickupDesk: reportType === 'found' ? `Held by ${reporterName}` : '',
      image: state.uploadedPhotoDataUrl || '',
      createdAt: new Date().toISOString()
    };

    state.items.unshift(newItem);
    state.myReportIds.unshift(newItem.id);
    saveStorage(STORAGE_KEYS.items, state.items);
    saveStorage(STORAGE_KEYS.myReports, state.myReportIds);

    el.reportForm.reset();
    el.itemDate.valueAsDate = new Date();
    el.customLocationGroup.hidden = true;
    state.uploadedPhotoDataUrl = '';
    el.photoPreviewWrap.hidden = true;
    el.uploadHint.hidden = false;

    populateFilters();
    updateStatsAndBadges();
    showToast(`Published ${reportType} report: "${title}"`);
    setRoute(reportType === 'lost' ? 'lost' : 'found');
  }

  function bindEvents() {
    // Navigation links
    document.addEventListener('click', (e) => {
      const navTarget = e.target.closest('[data-nav]');
      if (navTarget) {
        e.preventDefault();
        setRoute(navTarget.getAttribute('data-nav'));
        return;
      }

      const reportTypeBtn = e.target.closest('[data-report-type]');
      if (reportTypeBtn) {
        e.preventDefault();
        setRoute('report', { reportType: reportTypeBtn.getAttribute('data-report-type') });
        return;
      }

      const openBtn = e.target.closest('[data-open-id]');
      if (openBtn) {
        openItemModal(openBtn.getAttribute('data-open-id'));
        return;
      }

      const bookmarkBtn = e.target.closest('[data-bookmark-id]');
      if (bookmarkBtn) {
        toggleBookmark(bookmarkBtn.getAttribute('data-bookmark-id'));
      }
    });

    // Mobile drawer toggle
    el.mobileMenuBtn.addEventListener('click', () => {
      const isOpen = !el.mobileDrawer.hidden;
      el.mobileDrawer.hidden = isOpen;
      el.mobileMenuBtn.setAttribute('aria-expanded', String(!isOpen));
    });

    // Search & filters
    el.searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      el.clearSearchBtn.hidden = !state.search;
      renderListings();
    });

    el.clearSearchBtn.addEventListener('click', () => {
      state.search = '';
      el.searchInput.value = '';
      el.clearSearchBtn.hidden = true;
      renderListings();
      el.searchInput.focus();
    });

    el.statusFilter.addEventListener('change', (e) => {
      state.statusFilter = e.target.value;
      renderListings();
    });

    el.locationFilter.addEventListener('change', (e) => {
      state.locationFilter = e.target.value;
      renderListings();
    });

    el.sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderListings();
    });

    el.resetFiltersBtn.addEventListener('click', resetAllFilters);
    el.emptyResetBtn.addEventListener('click', resetAllFilters);

    // Report form interactions
    el.itemLocation.addEventListener('change', (e) => {
      el.customLocationGroup.hidden = e.target.value !== 'Other Campus Area';
    });

    el.itemPhoto.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        state.uploadedPhotoDataUrl = String(reader.result || '');
        el.photoPreview.src = state.uploadedPhotoDataUrl;
        el.photoPreviewWrap.hidden = false;
        el.uploadHint.hidden = true;
      };
      reader.readAsDataURL(file);
    });

    el.removePhotoBtn.addEventListener('click', () => {
      state.uploadedPhotoDataUrl = '';
      el.itemPhoto.value = '';
      el.photoPreview.src = '';
      el.photoPreviewWrap.hidden = true;
      el.uploadHint.hidden = false;
    });

    el.reportForm.addEventListener('submit', handleReportSubmit);

    // Modal close & claim form submit
    el.modalClose.addEventListener('click', closeModal);
    el.itemModal.addEventListener('click', (e) => {
      if (e.target === el.itemModal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !el.itemModal.hidden) closeModal();
    });

    el.modalBody.addEventListener('submit', (e) => {
      if (e.target.id !== 'claim-form') return;
      e.preventDefault();
      const itemId = e.target.getAttribute('data-item-id');
      const item = state.items.find((i) => i.id === itemId);
      const email = document.getElementById('claim-email').value.trim();
      const message = document.getElementById('claim-message').value.trim();
      if (!item || !email || !message) return;

      state.claims.unshift({
        id: `claim-${Date.now()}`,
        itemId,
        itemTitle: item.title,
        email,
        message,
        date: new Date().toISOString().slice(0, 10)
      });
      saveStorage(STORAGE_KEYS.claims, state.claims);
      updateStatsAndBadges();
      closeModal();
      showToast('Your message has been sent! Track it in My Activity.');
    });

    // Reset demo data
    el.resetDemoBtn.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEYS.items);
      localStorage.removeItem(STORAGE_KEYS.saved);
      localStorage.removeItem(STORAGE_KEYS.myReports);
      localStorage.removeItem(STORAGE_KEYS.claims);
      initData();
      populateFilters();
      updateStatsAndBadges();
      renderActivity();
      showToast('Demo data restored to defaults.');
    });

    window.addEventListener('hashchange', () => {
      const hashRoute = window.location.hash.replace('#', '') || 'browse';
      setRoute(hashRoute);
    });
  }

  function init() {
    initData();
    el.itemDate.valueAsDate = new Date();
    populateFilters();
    updateStatsAndBadges();
    bindEvents();

    const initialHash = window.location.hash.replace('#', '') || 'browse';
    setRoute(initialHash);
  }

  init();
})();
