/**
 * 나라장터 종합쇼핑몰 가구 공공조달 매출 분석 & 품목 통합 대시보드 (app.js)
 * 100% 클라이언트 로컬 PC 연산 (빌드도구 없음, file:// 프로토콜 완벽 호환)
 */

(function () {
  'use strict';

  // 1. 상태 관리
  const state = {
    activeTab: 'sales',
    data: null,
    theme: localStorage.getItem('furniture_sales_theme') || 'light',

    // 가구업체 매출 뷰 상태
    companySearch: '',
    companyYearSort: 'totalSales',
    companySortField: 'totalSales',
    companySortOrder: 'desc',
    companyType: '',
    filteredCompanies: [],
    selectedCompany: null,

    // 품목 탐색 뷰 상태
    allItems: [],
    filteredItems: [],
    itemPage: 1,
    itemPageSize: 30,
    itemSortField: 'id',
    itemSortOrder: 'asc',
    itemFilters: {
      search: '',
      category: '',
      subItem: '',
      company: '',
      region: '',
      price: '',
      mas: '',
      goodOnly: false
    },
    selectedItem: null
  };

  // 2. DOM 요소 참조
  const DOM = {
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    themeIcon: document.getElementById('themeIcon'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),

    // Tabs
    tabSalesBtn: document.getElementById('tabSalesBtn'),
    tabCompanyBtn: document.getElementById('tabCompanyBtn'),
    tabExplorerBtn: document.getElementById('tabExplorerBtn'),
    salesSection: document.getElementById('salesSection'),
    companySection: document.getElementById('companySection'),
    explorerSection: document.getElementById('explorerSection'),
    tabCountBadge: document.getElementById('tabCountBadge'),

    // KPIs
    kpiTotalRevenue: document.getElementById('kpiTotalRevenue'),
    kpi2026Revenue: document.getElementById('kpi2026Revenue'),
    kpi2025Revenue: document.getElementById('kpi2025Revenue'),
    kpi2024Revenue: document.getElementById('kpi2024Revenue'),
    kpiMasShare: document.getElementById('kpiMasShare'),
    kpiTopCatSales: document.getElementById('kpiTopCatSales'),

    // Charts
    chartMonthlyTrend: document.getElementById('chartMonthlyTrend'),
    chartYearlySales: document.getElementById('chartYearlySales'),
    chartCategorySales: document.getElementById('chartCategorySales'),
    chartAgencySales: document.getElementById('chartAgencySales'),
    chartTopComps: document.getElementById('chartTopComps'),

    // Company Tab
    companySearchInput: document.getElementById('companySearchInput'),
    companySearchClearBtn: document.getElementById('companySearchClearBtn'),
    salesYearChips: document.getElementById('salesYearChips'),
    companyTypeSelect: document.getElementById('companyTypeSelect'),
    companyTableStats: document.getElementById('companyTableStats'),
    companyRevenueTableBody: document.getElementById('companyRevenueTableBody'),

    // Product Explorer Tab
    searchInput: document.getElementById('searchInput'),
    searchClearBtn: document.getElementById('searchClearBtn'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    filterCategory: document.getElementById('filterCategory'),
    filterSubItem: document.getElementById('filterSubItem'),
    filterCompany: document.getElementById('filterCompany'),
    filterRegion: document.getElementById('filterRegion'),
    filterPrice: document.getElementById('filterPrice'),
    masChips: document.getElementById('masChips'),
    goodProductCheck: document.getElementById('goodProductCheck'),
    tableBody: document.getElementById('tableBody'),
    tableStats: document.getElementById('tableStats'),
    pageSizeSelect: document.getElementById('pageSizeSelect'),
    pageInfoText: document.getElementById('pageInfoText'),
    paginationControls: document.getElementById('paginationControls'),

    // Company Modal
    companyModal: document.getElementById('companyModal'),
    compModalTitle: document.getElementById('compModalTitle'),
    companyModalCloseBtn: document.getElementById('companyModalCloseBtn'),
    companyModalCloseFooterBtn: document.getElementById('companyModalCloseFooterBtn'),
    companyModalBody: document.getElementById('companyModalBody'),
    viewCompProductsBtn: document.getElementById('viewCompProductsBtn'),

    // Item Modal
    detailModal: document.getElementById('detailModal'),
    modalCloseBtn: document.getElementById('modalCloseBtn'),
    modalCloseFooterBtn: document.getElementById('modalCloseFooterBtn'),
    modalBodyContent: document.getElementById('modalBodyContent'),
    copyDetailBtn: document.getElementById('copyDetailBtn')
  };

  // 3. 포맷팅 유틸리티
  function formatMoney(val) {
    if (val === undefined || val === null || val === '') return '-';
    const num = Number(val);
    if (isNaN(num)) return val;
    return `${num.toLocaleString()}원`;
  }

  function formatShortMoney(val) {
    if (!val || isNaN(val)) return '0원';
    const num = Number(val);
    if (num >= 1000000000000) {
      const cho = (num / 1000000000000).toFixed(1);
      return `${cho}조 원`;
    }
    if (num >= 100000000) {
      const eok = (num / 100000000).toFixed(1);
      return `${eok}억 원`;
    }
    if (num >= 10000) {
      return `${Math.round(num / 10000).toLocaleString()}만 원`;
    }
    return `${num.toLocaleString()}원`;
  }

  function formatEokWon(val) {
    if (!val || isNaN(val)) return '0억';
    const eok = Math.round(Number(val) / 100000000);
    return `${eok.toLocaleString()}억 원`;
  }

  function formatDate(d) {
    if (!d) return '-';
    const s = String(d).trim();
    if (s.length === 8) {
      return `${s.slice(0, 4)}.${s.slice(4, 6)}.${s.slice(6, 8)}`;
    }
    return s;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // 4. 테마 토글
  function applyTheme(t) {
    state.theme = t;
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('furniture_sales_theme', t);
    if (DOM.themeIcon) {
      if (t === 'dark') {
        DOM.themeIcon.innerHTML = '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>';
      } else {
        DOM.themeIcon.innerHTML = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>';
      }
    }
    renderCharts();
  }

  // 5. 탭 전환
  function switchTab(tab) {
    state.activeTab = tab;
    DOM.tabSalesBtn.classList.toggle('active', tab === 'sales');
    DOM.tabCompanyBtn.classList.toggle('active', tab === 'company');
    DOM.tabExplorerBtn.classList.toggle('active', tab === 'explorer');

    DOM.salesSection.style.display = tab === 'sales' ? 'block' : 'none';
    DOM.companySection.style.display = tab === 'company' ? 'block' : 'none';
    DOM.explorerSection.style.display = tab === 'explorer' ? 'block' : 'none';

    if (tab === 'sales') {
      renderCharts();
    } else if (tab === 'company') {
      renderCompanyTable();
    } else if (tab === 'explorer') {
      renderItemTable();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // 6. 데이터 로드 및 초기화
  function initData() {
    if (!window.FURNITURE_SALES_DATA) {
      alert('매출 데이터 파일(data.js)을 불러올 수 없습니다.');
      return;
    }

    state.data = window.FURNITURE_SALES_DATA;
    state.allItems = state.data.items || [];
    state.filteredItems = [...state.allItems];
    state.filteredCompanies = [...(state.data.companyRevenues || [])];

    // Badge count
    DOM.tabCountBadge.textContent = state.allItems.length.toLocaleString();

    // Populate Filters
    populateFilterOptions();

    // Initial render
    filterCompanies();
    filterItems();
    renderCharts();
  }

  function populateFilterOptions() {
    const categories = state.data.categories || [];
    categories.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.name;
      opt.textContent = `${c.name} (${c.count.toLocaleString()}건)`;
      DOM.filterCategory.appendChild(opt);
    });

    const subItems = state.data.topSubItems || [];
    subItems.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.name;
      opt.textContent = `${s.name} (${s.count.toLocaleString()}건)`;
      DOM.filterSubItem.appendChild(opt);
    });

    const companies = state.data.companyRevenues || [];
    companies.forEach(co => {
      const opt = document.createElement('option');
      opt.value = co.name;
      opt.textContent = `${co.name} (누적 ${formatEokWon(co.totalSales)})`;
      DOM.filterCompany.appendChild(opt);
    });

    const regions = state.data.regions || [];
    regions.forEach(r => {
      const opt = document.createElement('option');
      opt.value = r.sido;
      opt.textContent = `${r.sido} (${r.count.toLocaleString()}건)`;
      DOM.filterRegion.appendChild(opt);
    });
  }

  // 7. 가구업체 매출 테이블 필터링 & 정렬
  function filterCompanies() {
    const q = state.companySearch.trim().toLowerCase();
    const typeFilter = state.companyType;
    const sortF = state.companySortField;
    const order = state.companySortOrder === 'asc' ? 1 : -1;

    state.filteredCompanies = (state.data.companyRevenues || []).filter(c => {
      if (q) {
        const hit =
          (c.name && c.name.toLowerCase().includes(q)) ||
          (c.region && c.region.toLowerCase().includes(q)) ||
          (c.topItem && c.topItem.toLowerCase().includes(q)) ||
          (c.clients && c.clients.toLowerCase().includes(q)) ||
          (c.bizNo && c.bizNo.includes(q));
        if (!hit) return false;
      }
      if (typeFilter && (!c.type || !c.type.includes(typeFilter))) return false;
      return true;
    });

    state.filteredCompanies.sort((a, b) => {
      const vA = a[sortF] !== undefined ? a[sortF] : 0;
      const vB = b[sortF] !== undefined ? b[sortF] : 0;
      if (typeof vA === 'number' && typeof vB === 'number') {
        return (vA - vB) * order;
      }
      return String(vA).localeCompare(String(vB), 'ko') * order;
    });

    renderCompanyTable();
  }

  function renderCompanyTable() {
    const list = state.filteredCompanies;
    DOM.companyTableStats.innerHTML = `조회된 가구업체: <strong>${list.length.toLocaleString()}</strong> 개사 (행을 클릭하면 연도별 상세 매출 프로필이 열립니다)`;

    if (list.length === 0) {
      DOM.companyRevenueTableBody.innerHTML = `
        <tr>
          <td colspan="11" style="text-align: center; padding: 3rem; color: var(--text-muted);">
            검색 조건과 일치하는 가구업체가 없습니다.
          </td>
        </tr>
      `;
      return;
    }

    DOM.companyRevenueTableBody.innerHTML = list.map((item, idx) => {
      const rank = idx + 1;
      let badgeClass = 'badge-rank';
      if (rank === 1) badgeClass += ' top-1';
      else if (rank === 2) badgeClass += ' top-2';
      else if (rank === 3) badgeClass += ' top-3';

      const growthText = item.growthRate >= 0
        ? `<span class="growth-pos">+${item.growthRate}%</span>`
        : `<span class="growth-neg">${item.growthRate}%</span>`;

      return `
        <tr data-comp-name="${escapeHtml(item.name)}">
          <td><span class="${badgeClass}">${rank}</span></td>
          <td><strong>${escapeHtml(item.name)}</strong></td>
          <td style="color: var(--text-muted);">${escapeHtml(item.region || '-')}</td>
          <td><span class="badge badge-general">${escapeHtml(item.type || '중소기업')}</span></td>
          <td class="text-right font-mono">${formatEokWon(item.sales2024)}</td>
          <td class="text-right font-mono">${formatEokWon(item.sales2025)}</td>
          <td class="text-right font-mono">${formatEokWon(item.sales2026)}</td>
          <td class="text-right font-mono" style="font-weight: 800; color: var(--primary);">${formatEokWon(item.totalSales)}</td>
          <td class="text-center font-mono">${growthText}</td>
          <td style="font-size: 0.8rem; color: var(--text-main);">${escapeHtml(item.topItem || '-')}</td>
          <td style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(item.clients || '-')}</td>
        </tr>
      `;
    }).join('');

    // Row click: open company profile modal
    DOM.companyRevenueTableBody.querySelectorAll('tr').forEach(row => {
      row.addEventListener('click', () => {
        const cName = row.getAttribute('data-comp-name');
        const c = state.data.companyRevenues.find(it => it.name === cName);
        if (c) openCompanyModal(c);
      });
    });
  }

  // 8. 업체 매출 상세 모달
  function openCompanyModal(comp) {
    state.selectedCompany = comp;
    DOM.compModalTitle.textContent = `${comp.name} 공공조달 매출 실적 프로필`;

    DOM.companyModalBody.innerHTML = `
      <div style="background: var(--bg-card-hover); padding: 1.2rem; border-radius: var(--radius-md); border-left: 4px solid var(--primary); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 0.3rem;">
            [${escapeHtml(comp.type || '중소기업')}] · 사업자등록번호: ${escapeHtml(comp.bizNo || '-')}
          </div>
          <div style="font-size: 1.3rem; font-weight: 800; color: var(--text-main);">
            ${escapeHtml(comp.name)}
          </div>
          <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 0.3rem;">
            소재지: ${escapeHtml(comp.region || '-')} · 쇼핑몰 등록 품목수: <strong>${comp.itemCount ? comp.itemCount.toLocaleString() : '-'}</strong>건
          </div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-muted);">3개년 누적 조달 매출</div>
          <div style="font-size: 1.6rem; font-weight: 900; color: var(--primary); font-family: monospace;">
            ${formatEokWon(comp.totalSales)}
          </div>
        </div>
      </div>

      <div>
        <div class="detail-section-title">연도별 조달청 납품요구 매출 실적 추이</div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.8rem; margin-top: 0.6rem;">
          <div style="background: var(--bg-card); border: 1px solid var(--border-subtle); padding: 0.9rem; border-radius: var(--radius-sm); text-align: center;">
            <div style="font-size: 0.75rem; color: var(--text-muted);">2024년 연간 매출</div>
            <div style="font-size: 1.15rem; font-weight: 800; color: var(--text-main); font-family: monospace; margin-top: 0.3rem;">
              ${formatEokWon(comp.sales2024)}
            </div>
            <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 0.2rem;">${formatMoney(comp.sales2024)}</div>
          </div>
          <div style="background: var(--bg-card); border: 1px solid var(--border-subtle); padding: 0.9rem; border-radius: var(--radius-sm); text-align: center;">
            <div style="font-size: 0.75rem; color: var(--text-muted);">2025년 연간 매출</div>
            <div style="font-size: 1.15rem; font-weight: 800; color: var(--text-main); font-family: monospace; margin-top: 0.3rem;">
              ${formatEokWon(comp.sales2025)}
            </div>
            <div style="font-size: 0.72rem; font-weight: 700; color: ${comp.growthRate >= 0 ? '#10b981' : '#ef4444'}; margin-top: 0.2rem;">
              전년비 ${comp.growthRate >= 0 ? '+' : ''}${comp.growthRate}%
            </div>
          </div>
          <div style="background: var(--bg-card); border: 1px solid var(--border-subtle); padding: 0.9rem; border-radius: var(--radius-sm); text-align: center; border-color: var(--primary);">
            <div style="font-size: 0.75rem; color: var(--primary); font-weight: 700;">2026년 현재(1~11월)</div>
            <div style="font-size: 1.15rem; font-weight: 800; color: var(--primary); font-family: monospace; margin-top: 0.3rem;">
              ${formatEokWon(comp.sales2026)}
            </div>
            <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 0.2rem;">연말 집행 진행중</div>
          </div>
        </div>
      </div>

      <div>
        <div class="detail-section-title">조달 시장 경쟁력 & 납품 특성</div>
        <div class="detail-grid">
          <div class="detail-item full-width">
            <span class="detail-item-label">주력 조달 납품 품목</span>
            <span class="detail-item-val" style="color: var(--primary);">${escapeHtml(comp.topItem || '-')}</span>
          </div>
          <div class="detail-item full-width">
            <span class="detail-item-label">주요 공공 수요기관 납품처</span>
            <span class="detail-item-val">${escapeHtml(comp.clients || '-')}</span>
          </div>
          <div class="detail-item">
            <span class="detail-item-label">등록 물품 평균 단가</span>
            <span class="detail-item-val font-mono">${formatMoney(comp.avgPrice)}</span>
          </div>
          <div class="detail-item">
            <span class="detail-item-label">조달 가구 시장 순위</span>
            <span class="detail-item-val font-mono">${comp.rank}위 (547개사 중)</span>
          </div>
        </div>
      </div>
    `;

    DOM.companyModal.classList.add('active');
  }

  function closeCompanyModal() {
    DOM.companyModal.classList.remove('active');
    state.selectedCompany = null;
  }

  // 9. 품목 필터링 및 렌더링
  function filterItems() {
    const { search, category, subItem, company, region, price, mas, goodOnly } = state.itemFilters;
    const q = search.trim().toLowerCase();

    let minP = 0, maxP = Infinity;
    if (price) {
      const parts = price.split('-');
      minP = Number(parts[0]) || 0;
      maxP = Number(parts[1]) || Infinity;
    }

    state.filteredItems = state.allItems.filter(item => {
      if (q) {
        const hit =
          (item.comp && item.comp.toLowerCase().includes(q)) ||
          (item.name && item.name.toLowerCase().includes(q)) ||
          (item.sub && item.sub.toLowerCase().includes(q)) ||
          (item.cat && item.cat.toLowerCase().includes(q)) ||
          (item.reg && item.reg.toLowerCase().includes(q)) ||
          (item.certs && item.certs.toLowerCase().includes(q)) ||
          (item.biz && item.biz.includes(q)) ||
          (item.code && String(item.code).includes(q));
        if (!hit) return false;
      }
      if (category && item.cat !== category) return false;
      if (subItem && item.sub !== subItem) return false;
      if (company && item.comp !== company) return false;
      if (region && (!item.reg || !item.reg.startsWith(region))) return false;
      if (item.price < minP || item.price > maxP) return false;
      if (mas && item.mas !== mas) return false;
      if (goodOnly && item.good !== 'Y') return false;
      return true;
    });

    sortItems();
    state.itemPage = 1;
    renderItemTable();
  }

  function sortItems() {
    const f = state.itemSortField;
    const order = state.itemSortOrder === 'asc' ? 1 : -1;

    state.filteredItems.sort((a, b) => {
      let vA = a[f] !== undefined ? a[f] : '';
      let vB = b[f] !== undefined ? b[f] : '';
      if (typeof vA === 'number' && typeof vB === 'number') {
        return (vA - vB) * order;
      }
      return String(vA).localeCompare(String(vB), 'ko') * order;
    });
  }

  function renderItemTable() {
    const total = state.filteredItems.length;
    DOM.tableStats.innerHTML = `검색 결과: <strong>${total.toLocaleString()}</strong> 건 (전체 표본 ${state.allItems.length.toLocaleString()}건 중)`;

    if (total === 0) {
      DOM.tableBody.innerHTML = `
        <tr>
          <td colspan="10" style="text-align: center; padding: 3rem; color: var(--text-muted);">
            선택한 조건과 일치하는 품목이 없습니다.
          </td>
        </tr>
      `;
      DOM.paginationControls.innerHTML = '';
      DOM.pageInfoText.textContent = '0 / 0 페이지';
      return;
    }

    const totalPages = Math.ceil(total / state.itemPageSize);
    if (state.itemPage > totalPages) state.itemPage = totalPages;
    const startIdx = (state.itemPage - 1) * state.itemPageSize;
    const pageItems = state.filteredItems.slice(startIdx, startIdx + state.itemPageSize);

    DOM.pageInfoText.textContent = `${state.itemPage.toLocaleString()} / ${totalPages.toLocaleString()} 페이지`;

    DOM.tableBody.innerHTML = pageItems.map((item, idx) => {
      const masBadge = item.mas === 'Y'
        ? '<span class="badge badge-mas">MAS</span>'
        : '<span class="badge badge-general">일반</span>';

      const goodBadge = item.good === 'Y'
        ? '<span class="badge badge-good" title="우수조달물품">우수</span> '
        : '';

      const certsPreview = item.certs
        ? item.certs.split(',').slice(0, 2).map(c => `<span class="badge badge-cert">${escapeHtml(c.trim())}</span>`).join('')
        : '-';

      return `
        <tr data-item-id="${item.id}">
          <td class="font-mono text-center" style="color: var(--text-muted);">${startIdx + idx + 1}</td>
          <td><span class="badge badge-cat">${escapeHtml(item.cat || '-')}</span></td>
          <td><strong>${escapeHtml(item.sub || '-')}</strong></td>
          <td style="max-width: 320px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${escapeHtml(item.name)}">
            ${goodBadge}${escapeHtml(item.name || '-')}
          </td>
          <td class="text-right font-mono" style="font-weight: 700; color: var(--text-main);">${item.price ? item.price.toLocaleString() + '원' : '-'}</td>
          <td class="text-center" style="color: var(--text-muted);">${escapeHtml(item.unit || '-')}</td>
          <td class="text-center">${masBadge}</td>
          <td style="font-weight: 600;">${escapeHtml(item.comp || '-')}</td>
          <td style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(item.reg || '-')}</td>
          <td>${certsPreview}</td>
        </tr>
      `;
    }).join('');

    DOM.tableBody.querySelectorAll('tr').forEach(row => {
      row.addEventListener('click', () => {
        const id = Number(row.getAttribute('data-item-id'));
        const item = state.allItems.find(d => d.id === id);
        if (item) openDetailModal(item);
      });
    });

    renderPagination(totalPages);
  }

  function renderPagination(totalPages) {
    if (totalPages <= 1) {
      DOM.paginationControls.innerHTML = '';
      return;
    }

    const cur = state.itemPage;
    let html = '';

    html += `<button class="page-btn" ${cur === 1 ? 'disabled' : ''} data-page="1" title="첫 페이지">&laquo;</button>`;
    html += `<button class="page-btn" ${cur === 1 ? 'disabled' : ''} data-page="${cur - 1}" title="이전">&lsaquo;</button>`;

    const maxBtns = 5;
    let start = Math.max(1, cur - Math.floor(maxBtns / 2));
    let end = Math.min(totalPages, start + maxBtns - 1);
    if (end - start + 1 < maxBtns) {
      start = Math.max(1, end - maxBtns + 1);
    }

    for (let p = start; p <= end; p++) {
      html += `<button class="page-btn ${p === cur ? 'active' : ''}" data-page="${p}">${p}</button>`;
    }

    html += `<button class="page-btn" ${cur === totalPages ? 'disabled' : ''} data-page="${cur + 1}" title="다음">&rsaquo;</button>`;
    html += `<button class="page-btn" ${cur === totalPages ? 'disabled' : ''} data-page="${totalPages}" title="마지막 페이지">&raquo;</button>`;

    DOM.paginationControls.innerHTML = html;

    DOM.paginationControls.querySelectorAll('.page-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = Number(btn.getAttribute('data-page'));
        if (p && p !== cur && p >= 1 && p <= totalPages) {
          state.itemPage = p;
          renderItemTable();
          DOM.tableBody.closest('.table-card').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    });
  }

  // 10. 품목 상세 모달
  function openDetailModal(item) {
    state.selectedItem = item;
    const certTags = item.certs
      ? item.certs.split(',').map(c => `<span class="badge badge-cert" style="font-size: 0.8rem; padding: 0.25rem 0.6rem;">${escapeHtml(c.trim())}</span>`).join(' ')
      : '해당 없음';

    DOM.modalBodyContent.innerHTML = `
      <div style="background: var(--bg-card-hover); padding: 1.1rem; border-radius: var(--radius-md); border-left: 4px solid var(--primary);">
        <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.2rem;">
          [${escapeHtml(item.cat || '가구')}] &gt; ${escapeHtml(item.sub || '-')}
        </div>
        <div style="font-size: 1.15rem; font-weight: 800; color: var(--text-main); line-height: 1.4;">
          ${escapeHtml(item.name || '-')}
        </div>
        <div style="margin-top: 0.6rem; display: flex; align-items: baseline; gap: 0.5rem;">
          <span style="font-size: 1.4rem; font-weight: 800; color: var(--primary); font-family: monospace;">
            ${item.price ? item.price.toLocaleString() + '원' : '가격 정보 없음'}
          </span>
          <span style="font-size: 0.85rem; color: var(--text-muted);">/ 단위: ${escapeHtml(item.unit || '개')}</span>
        </div>
      </div>

      <div>
        <div class="detail-section-title">조달 계약 및 제품 특성</div>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-item-label">다수공급자계약(MAS) 여부</span>
            <span class="detail-item-val">${item.mas === 'Y' ? '<span class="badge badge-mas">다수공급자계약(MAS) 물품</span>' : '일반 쇼핑몰 등록'}</span>
          </div>
          <div class="detail-item">
            <span class="detail-item-label">우수조달물품 여부</span>
            <span class="detail-item-val">${item.good === 'Y' ? '<span class="badge badge-good">조달청 지정 우수물품</span>' : '일반 물품'}</span>
          </div>
          <div class="detail-item">
            <span class="detail-item-label">물품식별번호</span>
            <span class="detail-item-val font-mono">${escapeHtml(item.code || '-')}</span>
          </div>
          <div class="detail-item">
            <span class="detail-item-label">쇼핑몰 등록일자</span>
            <span class="detail-item-val font-mono">${formatDate(item.date)}</span>
          </div>
          <div class="detail-item full-width">
            <span class="detail-item-label">인증 및 우대 지원 내역</span>
            <div style="margin-top: 0.3rem;">${certTags}</div>
          </div>
        </div>
      </div>

      <div>
        <div class="detail-section-title">제조 및 공급 가구업체 정보</div>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-item-label">가구업체명</span>
            <span class="detail-item-val">${escapeHtml(item.comp || '-')}</span>
          </div>
          <div class="detail-item">
            <span class="detail-item-label">기업 규모 및 구분</span>
            <span class="detail-item-val">${escapeHtml(item.type || '중소기업')}</span>
          </div>
          <div class="detail-item">
            <span class="detail-item-label">사업자등록번호</span>
            <span class="detail-item-val font-mono">${escapeHtml(item.biz || '-')}</span>
          </div>
          <div class="detail-item">
            <span class="detail-item-label">업체 소재지</span>
            <span class="detail-item-val">${escapeHtml(item.reg || '-')}</span>
          </div>
        </div>
      </div>
    `;

    DOM.detailModal.classList.add('active');
  }

  function closeDetailModal() {
    DOM.detailModal.classList.remove('active');
    state.selectedItem = null;
  }

  // 11. 독립 Canvas 차트 렌더링 엔진 (Zero External Library)
  function renderCharts() {
    if (state.activeTab !== 'sales' || !state.data) return;

    const isDark = state.theme === 'dark';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? '#334155' : '#f1f5f9';

    // 1) 35개월 월별 조달 매출 추이
    const monthlyData = (state.data.monthlyTrend || []).map(m => {
      const eok = Math.round(m.sales / 100000000);
      return {
        label: m.period.slice(2), // "24.01"
        value: eok,
        displayVal: `${eok.toLocaleString()}억`,
        year: m.year,
        month: m.month
      };
    });
    drawMonthlyTrendChart(DOM.chartMonthlyTrend, monthlyData, {
      textColor, gridColor, isDark
    });

    // 2) 연도별 총 매출 비교 (2024 vs 2025 vs 2026)
    const yearlyData = [
      { label: '2024년', value: 14825, displayVal: '1조 4,825억' },
      { label: '2025년', value: 15348, displayVal: '1조 5,348억' },
      { label: '2026년(현재)', value: 13952, displayVal: '1조 3,952억' }
    ];
    drawVerticalBarChart(DOM.chartYearlySales, yearlyData, {
      textColor, gridColor, primaryColor: '#2563eb'
    });

    // 3) 카테고리별 매출 비중 (도넛)
    const catSalesData = (state.data.categorySales || []).map(c => ({
      label: c.name,
      value: Math.round(c.sales2025 / 100000000), // using 2025 full year
      share: c.share
    }));
    drawDonutChart(DOM.chartCategorySales, catSalesData, {
      textColor, isDark, centerTitle: '가구시장'
    });

    // 4) 주요 수요기관군별 조달 매출 비중 (도넛)
    const agencyData = (state.data.agencySales || []).map(a => ({
      label: a.agency.split(' ')[0],
      value: Math.round(a.sales / 100000000),
      share: a.share
    }));
    drawDonutChart(DOM.chartAgencySales, agencyData, {
      textColor, isDark, centerTitle: '수요처'
    });

    // 5) 상위 10대 가구업체 누적 조달 매출 비교 (가로 바)
    const topComps = (state.data.companyRevenues || []).slice(0, 8).map(c => ({
      label: c.name.replace('주식회사 ', '').slice(0, 7),
      value: Math.round(c.totalSales / 100000000),
      displayVal: formatEokWon(c.totalSales),
      fullName: c.name
    }));
    drawHorizontalBarChart(DOM.chartTopComps, topComps, {
      textColor, gridColor, primaryColor: '#10b981',
      onBarClick: (item) => {
        const comp = state.data.companyRevenues.find(it => it.name === item.fullName);
        if (comp) openCompanyModal(comp);
      }
    });
  }

  function setupCanvas(canvas) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = rect.width || canvas.parentElement.clientWidth || 300;
    const height = rect.height || 240;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.resetTransform && ctx.resetTransform();
    ctx.scale(dpr, dpr);
    return { ctx, width, height };
  }

  // 월별 시계열 차트
  function drawMonthlyTrendChart(canvas, items, opts) {
    const setup = setupCanvas(canvas);
    if (!setup) return;
    const { ctx, width, height } = setup;
    ctx.clearRect(0, 0, width, height);

    if (items.length === 0) return;

    const padding = { top: 30, bottom: 45, left: 55, right: 20 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;
    const maxVal = Math.max(...items.map(d => d.value), 2000);

    const barSpacing = chartW / items.length;
    const barW = Math.max(barSpacing * 0.68, 4);

    // Grid lines
    ctx.strokeStyle = opts.gridColor;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      const y = padding.top + (chartH / 3) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      const labelVal = Math.round(maxVal * (1 - i / 3));
      ctx.fillStyle = opts.textColor;
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${labelVal.toLocaleString()}억`, padding.left - 8, y + 3);
    }

    // Draw Bars
    items.forEach((item, idx) => {
      const bH = (item.value / maxVal) * chartH;
      const x = padding.left + barSpacing * idx + (barSpacing - barW) / 2;
      const y = padding.top + chartH - bH;

      // Color code by peak month
      const isPeak = item.month === 2 || item.month === 8 || item.month === 12;
      ctx.fillStyle = isPeak ? '#f59e0b' : (item.year === 2026 ? '#2563eb' : '#64748b');

      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, y, barW, bH, [3, 3, 0, 0]) : ctx.rect(x, y, barW, bH);
      ctx.fill();

      // X Label (show every 2-3 months or year change)
      if (idx % 2 === 0 || idx === items.length - 1) {
        ctx.fillStyle = opts.textColor;
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(item.label, x + barW / 2, padding.top + chartH + 16);
      }
    });

    // Peak Annotations
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ 2월(신학기) / 8월(방학환경개선) / 12월(연말예산집행) 집중 공급', width / 2, padding.top - 10);
  }

  // 세로 바 차트
  function drawVerticalBarChart(canvas, items, opts) {
    const setup = setupCanvas(canvas);
    if (!setup) return;
    const { ctx, width, height } = setup;
    ctx.clearRect(0, 0, width, height);

    if (items.length === 0) return;

    const padding = { top: 25, bottom: 40, left: 45, right: 15 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;
    const maxVal = Math.max(...items.map(d => d.value), 1);

    const barSpacing = chartW / items.length;
    const barWidth = Math.min(barSpacing * 0.5, 45);

    // Grid lines
    ctx.strokeStyle = opts.gridColor;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      const y = padding.top + (chartH / 3) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      const labelVal = Math.round(maxVal * (1 - i / 3));
      ctx.fillStyle = opts.textColor;
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${(labelVal / 10000).toFixed(1)}조`, padding.left - 6, y + 3);
    }

    items.forEach((item, idx) => {
      const barH = (item.value / maxVal) * chartH;
      const x = padding.left + barSpacing * idx + (barSpacing - barWidth) / 2;
      const y = padding.top + chartH - barH;

      ctx.fillStyle = idx === 2 ? '#10b981' : opts.primaryColor;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, y, barWidth, barH, [4, 4, 0, 0]) : ctx.rect(x, y, barWidth, barH);
      ctx.fill();

      // Top label
      ctx.fillStyle = opts.textColor;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.displayVal, x + barWidth / 2, y - 6);

      // Bottom label
      ctx.font = '11px sans-serif';
      ctx.fillText(item.label, x + barWidth / 2, padding.top + chartH + 18);
    });
  }

  // 가로 바 차트
  function drawHorizontalBarChart(canvas, items, opts) {
    const setup = setupCanvas(canvas);
    if (!setup) return;
    const { ctx, width, height } = setup;
    ctx.clearRect(0, 0, width, height);

    if (items.length === 0) return;

    const padding = { top: 15, bottom: 15, left: 95, right: 75 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;
    const rowH = chartH / items.length;
    const barH = Math.min(rowH * 0.6, 20);
    const maxVal = Math.max(...items.map(d => d.value), 1);

    canvas._hitRegions = [];
    items.forEach((item, idx) => {
      const y = padding.top + rowH * idx + (rowH - barH) / 2;
      const bW = Math.max((item.value / maxVal) * chartW, 4);

      ctx.fillStyle = opts.textColor;
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(item.label, padding.left - 8, y + barH * 0.7);

      ctx.fillStyle = opts.primaryColor;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(padding.left, y, bW, barH, [0, 4, 4, 0]) : ctx.rect(padding.left, y, bW, barH);
      ctx.fill();

      ctx.fillStyle = opts.textColor;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(item.displayVal, padding.left + bW + 6, y + barH * 0.7);

      canvas._hitRegions.push({ x: padding.left, y, w: bW, h: barH, item });
    });

    if (opts.onBarClick && !canvas._clickBound) {
      canvas._clickBound = true;
      canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const hit = canvas._hitRegions?.find(r => mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h);
        if (hit) opts.onBarClick(hit.item);
      });
      canvas.style.cursor = 'pointer';
    }
  }

  // 도넛 차트
  function drawDonutChart(canvas, items, opts) {
    const setup = setupCanvas(canvas);
    if (!setup) return;
    const { ctx, width, height } = setup;
    ctx.clearRect(0, 0, width, height);

    if (items.length === 0) return;

    const total = items.reduce((s, it) => s + it.value, 0);
    const cx = width * 0.35;
    const cy = height * 0.5;
    const outerR = Math.min(cx, cy) * 0.85;
    const innerR = outerR * 0.55;

    const colors = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#0d9488'];
    let startAngle = -Math.PI / 2;

    items.forEach((item, idx) => {
      const sliceAngle = (item.value / total) * Math.PI * 2;
      const endAngle = startAngle + sliceAngle;
      const color = colors[idx % colors.length];

      ctx.beginPath();
      ctx.arc(cx, cy, outerR, startAngle, endAngle);
      ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      startAngle = endAngle;
    });

    // Center text
    ctx.fillStyle = opts.textColor;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(opts.centerTitle || '조달매출', cx, cy - 2);
    ctx.font = '10px sans-serif';
    ctx.fillText(`${(total / 10000).toFixed(1)}조`, cx, cy + 12);

    // Legend
    const legendX = width * 0.65;
    const legendStartY = Math.max(15, (height - items.length * 24) / 2);

    items.forEach((item, idx) => {
      const ly = legendStartY + idx * 24;
      const color = colors[idx % colors.length];

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(legendX, ly + 6, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = opts.textColor;
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${item.label} (${item.share || ((item.value / total) * 100).toFixed(1)}%)`, legendX + 10, ly + 9);
    });
  }

  // 12. CSV 내보내기 (현재 활성 탭 기준)
  function exportCSV() {
    if (state.activeTab === 'company') {
      const list = state.filteredCompanies;
      if (!list || list.length === 0) return alert('내보낼 데이터가 없습니다.');

      const headers = ['순위', '가구업체명', '소재지', '기업구분', '2024년매출', '2025년매출', '2026년현재매출', '총누적매출', '성장률(%)', '주력품목', '주요납품처', '사업자등록번호'];
      const rows = list.map((c, i) => [
        i + 1,
        `"${(c.name || '').replace(/"/g, '""')}"`,
        `"${(c.region || '').replace(/"/g, '""')}"`,
        `"${(c.type || '').replace(/"/g, '""')}"`,
        c.sales2024 || 0,
        c.sales2025 || 0,
        c.sales2026 || 0,
        c.totalSales || 0,
        c.growthRate || 0,
        `"${(c.topItem || '').replace(/"/g, '""')}"`,
        `"${(c.clients || '').replace(/"/g, '""')}"`,
        `"\t${c.bizNo || ''}"`
      ]);

      downloadCSV(headers, rows, `나라장터_가구업체_조달매출순위_${new Date().toISOString().slice(0, 10)}.csv`);
    } else {
      const list = state.filteredItems;
      if (!list || list.length === 0) return alert('내보낼 품목 데이터가 없습니다.');

      const headers = ['번호', '카테고리', '세부품명', '품목명및규격', '단가', '단위', 'MAS여부', '우수제품', '업체명', '소재지', '인증내역'];
      const rows = list.map((item, idx) => [
        idx + 1,
        `"${(item.cat || '').replace(/"/g, '""')}"`,
        `"${(item.sub || '').replace(/"/g, '""')}"`,
        `"${(item.name || '').replace(/"/g, '""')}"`,
        item.price || 0,
        `"${(item.unit || '').replace(/"/g, '""')}"`,
        item.mas || 'N',
        item.good || 'N',
        `"${(item.comp || '').replace(/"/g, '""')}"`,
        `"${(item.reg || '').replace(/"/g, '""')}"`,
        `"${(item.certs || '').replace(/"/g, '""')}"`
      ]);

      downloadCSV(headers, rows, `나라장터_가구쇼핑몰_등록품목_${new Date().toISOString().slice(0, 10)}.csv`);
    }
  }

  function downloadCSV(headers, rows, filename) {
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // 13. 이벤트 바인딩
  function initEvents() {
    DOM.themeToggleBtn.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    DOM.tabSalesBtn.addEventListener('click', () => switchTab('sales'));
    DOM.tabCompanyBtn.addEventListener('click', () => switchTab('company'));
    DOM.tabExplorerBtn.addEventListener('click', () => switchTab('explorer'));

    DOM.exportCsvBtn.addEventListener('click', exportCSV);

    // Company Tab Search & Chips
    let compTimeout = null;
    DOM.companySearchInput.addEventListener('input', (e) => {
      clearTimeout(compTimeout);
      compTimeout = setTimeout(() => {
        state.companySearch = e.target.value;
        filterCompanies();
      }, 200);
    });

    DOM.companySearchClearBtn.addEventListener('click', () => {
      DOM.companySearchInput.value = '';
      state.companySearch = '';
      filterCompanies();
    });

    DOM.salesYearChips.querySelectorAll('.chip').forEach(btn => {
      btn.addEventListener('click', () => {
        DOM.salesYearChips.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        const field = btn.getAttribute('data-year');
        state.companySortField = field;
        state.companySortOrder = 'desc';
        filterCompanies();
      });
    });

    DOM.companyTypeSelect.addEventListener('change', (e) => {
      state.companyType = e.target.value;
      filterCompanies();
    });

    // Company Table Header Sort
    document.querySelectorAll('#companySection th[data-csort]').forEach(th => {
      th.addEventListener('click', () => {
        const field = th.getAttribute('data-csort');
        if (state.companySortField === field) {
          state.companySortOrder = state.companySortOrder === 'asc' ? 'desc' : 'asc';
        } else {
          state.companySortField = field;
          state.companySortOrder = 'desc';
        }
        filterCompanies();
      });
    });

    // Company Modal events
    DOM.companyModalCloseBtn.addEventListener('click', closeCompanyModal);
    DOM.companyModalCloseFooterBtn.addEventListener('click', closeCompanyModal);
    DOM.companyModal.addEventListener('click', (e) => {
      if (e.target === DOM.companyModal) closeCompanyModal();
    });

    DOM.viewCompProductsBtn.addEventListener('click', () => {
      if (state.selectedCompany) {
        DOM.filterCompany.value = state.selectedCompany.name;
        state.itemFilters.company = state.selectedCompany.name;
        closeCompanyModal();
        switchTab('explorer');
        filterItems();
      }
    });

    // Explorer Filters
    let itemTimeout = null;
    DOM.searchInput.addEventListener('input', (e) => {
      clearTimeout(itemTimeout);
      itemTimeout = setTimeout(() => {
        state.itemFilters.search = e.target.value;
        filterItems();
      }, 200);
    });

    DOM.searchClearBtn.addEventListener('click', () => {
      DOM.searchInput.value = '';
      state.itemFilters.search = '';
      filterItems();
    });

    DOM.filterCategory.addEventListener('change', (e) => {
      state.itemFilters.category = e.target.value;
      filterItems();
    });
    DOM.filterSubItem.addEventListener('change', (e) => {
      state.itemFilters.subItem = e.target.value;
      filterItems();
    });
    DOM.filterCompany.addEventListener('change', (e) => {
      state.itemFilters.company = e.target.value;
      filterItems();
    });
    DOM.filterRegion.addEventListener('change', (e) => {
      state.itemFilters.region = e.target.value;
      filterItems();
    });
    DOM.filterPrice.addEventListener('change', (e) => {
      state.itemFilters.price = e.target.value;
      filterItems();
    });

    DOM.masChips.querySelectorAll('.chip').forEach(btn => {
      btn.addEventListener('click', () => {
        DOM.masChips.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        state.itemFilters.mas = btn.getAttribute('data-mas');
        filterItems();
      });
    });

    DOM.goodProductCheck.addEventListener('change', (e) => {
      state.itemFilters.goodOnly = e.target.checked;
      filterItems();
    });

    DOM.resetFiltersBtn.addEventListener('click', () => {
      DOM.searchInput.value = '';
      DOM.filterCategory.value = '';
      DOM.filterSubItem.value = '';
      DOM.filterCompany.value = '';
      DOM.filterRegion.value = '';
      DOM.filterPrice.value = '';
      DOM.goodProductCheck.checked = false;
      DOM.masChips.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      DOM.masChips.querySelector('[data-mas=""]')?.classList.add('active');

      state.itemFilters = {
        search: '',
        category: '',
        subItem: '',
        company: '',
        region: '',
        price: '',
        mas: '',
        goodOnly: false
      };
      filterItems();
    });

    DOM.pageSizeSelect.addEventListener('change', (e) => {
      state.itemPageSize = Number(e.target.value) || 30;
      state.itemPage = 1;
      renderItemTable();
    });

    // Product Header Sort
    document.querySelectorAll('#explorerSection th[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const field = th.getAttribute('data-sort');
        if (state.itemSortField === field) {
          state.itemSortOrder = state.itemSortOrder === 'asc' ? 'desc' : 'asc';
        } else {
          state.itemSortField = field;
          state.itemSortOrder = 'asc';
        }
        sortItems();
        renderItemTable();
      });
    });

    // Item Modal events
    DOM.modalCloseBtn.addEventListener('click', closeDetailModal);
    DOM.modalCloseFooterBtn.addEventListener('click', closeDetailModal);
    DOM.detailModal.addEventListener('click', (e) => {
      if (e.target === DOM.detailModal) closeDetailModal();
    });

    DOM.copyDetailBtn.addEventListener('click', () => {
      if (!state.selectedItem) return;
      const it = state.selectedItem;
      const text = `
[나라장터 종합쇼핑몰 가구 품목 정보]
- 품목명: ${it.name}
- 카테고리: ${it.cat} > ${it.sub}
- 등록단가: ${it.price ? it.price.toLocaleString() + '원' : '-'} (단위: ${it.unit})
- MAS여부: ${it.mas === 'Y' ? '다수공급자계약(MAS)' : '일반'}
- 우수물품: ${it.good === 'Y' ? '우수조달물품' : '일반'}
- 업체명: ${it.comp} (${it.type || '중소기업'})
- 사업자번호: ${it.biz || '-'}
- 소재지: ${it.reg || '-'}
- 인증정보: ${it.certs || '해당 없음'}
`.trim();
      navigator.clipboard.writeText(text).then(() => {
        alert('품목 정보가 클립보드에 복사되었습니다.');
      }).catch(() => {
        prompt('아래 텍스트를 복사하세요:', text);
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (DOM.companyModal.classList.contains('active')) closeCompanyModal();
        if (DOM.detailModal.classList.contains('active')) closeDetailModal();
      }
    });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(renderCharts, 150);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(state.theme);
    initEvents();
    initData();
  });

})();
