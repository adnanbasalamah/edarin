const API_BASE = 'https://edarin-api.adnan-b.workers.dev/api';

function app() {
    return {
        loading: true,
        isLoggedIn: false,
        currentRoute: 'login',
        mobileMenuOpen: false,
        user: null,
        token: localStorage.getItem('edarin_token') || '',
        pageTitle: '',
        loginError: '',
        loginLoading: false,
        form: { username: '', password: '' },
        stats: { products: 0, stores: 0, distributors: 0, todaySales: 0, totalSalesIdr: 0, returnRate: 0, returnBadge: '' },
        statsLoading: true,
        products: [],
        stores: [],
        distributors: [],
        showProductForm: false,
        showDistributorForm: false,
        productForm: { name: '', price: '', unit: '' },
        productFormError: '',
        savingProduct: false,
        storeForm: {},
        storeImageFile: null,
        storeImagePreview: null,
        distributorForm: {},
        createdPassword: '',
        locationError: '',
        storeSearch: '',
        saleStoreSearch: '',
        storeDropdownOpen: false,
        highlightedStoreIndex: -1,
        saleForm: { store_id: '', items: {}, sale_date: '' },
        saleFormError: '',
        saleFormSuccess: '',
        saleLoading: false,
        recentSales: [],
        filterDateFrom: '',
        filterDateTo: '',
        topProducts: [],
        topStores: [],
        returnStores: [],
        monthlyTrend: [],
        reportData: [],
        reportDateFrom: '',
        reportDateTo: '',
        reportDate: new Date().toISOString().slice(0, 10),
        reportLoading: false,
        reportPeriod: 'today',
        reportStats: { total_revenue: 0, count: 0, avg_per_tx: 0, percent_change: 0 },
        chartData: [],
        reportTransactions: [],
        storeDetail: null,
        storeDetailLoading: false,
        storeDetailError: '',
        storeImageUrl: null,
        auditLogs: [],
        notas: [],
        notaDetail: null,
        reportDistributorCount: 0,
        distributorPerformance: null,
        distributorPerformanceLoading: false,
        distributorPerformanceError: '',
        performancePeriod: 'monthly',
        performanceStoreSearch: '',
        performanceSortColumn: null,
        performanceSortDir: 'asc',
        performanceMap: null,
        expandedMenus: { reports: true },

        get navItems() {
            if (!this.user) return [];
            if (this.user.role === 'admin') {
                return [
                    { id: 'dashboard', path: 'dashboard', icon: '📊', label: 'Dashboard' },
                    { id: 'products', path: 'products', icon: '📦', label: 'Product' },
                    { id: 'stores', path: 'stores', icon: '🏪', label: 'Store' },
                    { id: 'distributors', path: 'distributors', icon: '👥', label: 'Sales Person' },
                    { id: 'reports', path: 'reports/sales-performance', icon: '📈', label: 'Report', children: [
                        { id: 'sales-performance', path: 'reports/sales-performance', label: 'Sales Performance Report' },
                        { id: 'product-report', path: 'reports/product-report', label: 'Product Report' },
                    ] },
                    { id: 'audit', path: 'audit', icon: '📋', label: 'Audit Log' },
                ];
            }
            return [
                { id: 'sales', path: 'sales', icon: '📝', label: 'Input Penjualan' },
                { id: 'stores', path: 'stores', icon: '🏪', label: 'Store' },
                { id: 'reports', path: 'reports', icon: '📈', label: 'Riwayat' },
            ];
        },

        get mobileNavItems() {
            return this.navItems.slice(0, 4);
        },

        get filteredStores() {
            if (!this.storeSearch) return this.stores;
            const q = this.storeSearch.toLowerCase();
            return this.stores.filter(s =>
                (s.name || '').toLowerCase().includes(q) ||
                (s.owner || '').toLowerCase().includes(q) ||
                (s.phone || '').toLowerCase().includes(q)
            );
        },

        get saleFilteredStores() {
            if (!this.saleStoreSearch) return this.stores;
            const q = this.saleStoreSearch.toLowerCase();
            return this.stores.filter(s =>
                (s.name || '').toLowerCase().includes(q) ||
                (s.owner || '').toLowerCase().includes(q)
            );
        },

        get selectedStoreName() {
            if (!this.saleForm.store_id) return '';
            const store = this.stores.find(s => s.id == this.saleForm.store_id);
            return store ? store.name : '';
        },

        get maxMonthlyTotal() {
            if (!this.monthlyTrend.length) return 1;
            return Math.max(...this.monthlyTrend.map(m => m.total), 1);
        },

        get maxChartTotal() {
            if (!this.chartData.length) return 1;
            return Math.max(...this.chartData.map(c => c.total), 1);
        },

        get filteredNotas() {
            if (!this.notas.length) return [];
            if (this.reportDate) {
                return this.notas.filter(n => n.note_date === this.reportDate);
            }
            const now = new Date();
            let dateFrom;
            if (this.reportPeriod === 'week') {
                const d = new Date(now);
                d.setDate(d.getDate() - 7);
                dateFrom = d.toISOString().slice(0, 10);
            } else if (this.reportPeriod === 'month') {
                dateFrom = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
            } else {
                dateFrom = now.toISOString().slice(0, 10);
            }
            return this.notas.filter(n => n.note_date >= dateFrom);
        },

        get groupedTransactions() {
            const groups = {};
            this.reportTransactions.forEach(t => {
                const key = t.distributor_name || '-';
                if (!groups[key]) {
                    groups[key] = { distributor: key, rows: [], totalSales: 0, totalReturns: 0 };
                }
                const g = groups[key];
                const storeKey = t.sale_date + '|' + t.store_name;
                let row = g.rows.find(r => r.storeKey === storeKey);
                if (!row) {
                    row = { storeKey, sale_date: t.sale_date, store_name: t.store_name, sales: 0, returns: 0, nota_id: t.nota_id };
                    g.rows.push(row);
                }
                const qty = parseInt(t.quantity || 0);
                const ret = parseInt(t.return_qty || 0);
                const price = parseInt(t.product_price || 0);
                row.sales += qty * price;
                row.returns += ret * price;
                g.totalSales += qty * price;
                g.totalReturns += ret * price;
            });
            const flat = [];
            Object.values(groups).forEach(g => {
                flat.push({ type: 'header', distributor: g.distributor });
                g.rows.forEach(r => flat.push({ type: 'row', ...r }));
                flat.push({ type: 'footer', totalSales: g.totalSales, totalReturns: g.totalReturns });
            });
            return flat;
        },

        get productReportItems() {
            const productMap = {};
            this.reportTransactions.forEach(t => {
                const name = t.product_name || '-';
                if (!productMap[name]) {
                    productMap[name] = { product_name: name, total_qty: 0, total_return_qty: 0, total_sales_value: 0 };
                }
                const p = productMap[name];
                const qty = parseInt(t.quantity || 0);
                const ret = parseInt(t.return_qty || 0);
                const price = parseInt(t.product_price || 0);
                p.total_qty += qty;
                p.total_return_qty += ret;
                p.total_sales_value += (qty - ret) * price;
            });
            return Object.values(productMap).map(p => ({
                ...p,
                return_rate: p.total_qty > 0 ? ((p.total_return_qty / p.total_qty) * 100).toFixed(1) : '0.0',
            }));
        },

        get filteredPerformanceStores() {
            if (!this.distributorPerformance?.stores) return [];
            let stores = this.distributorPerformance.stores;
            if (this.performanceStoreSearch) {
                const q = this.performanceStoreSearch.toLowerCase();
                stores = stores.filter(s => (s.name || '').toLowerCase().includes(q) || (s.address || '').toLowerCase().includes(q));
            }
            if (this.performanceSortColumn !== null) {
                const col = this.performanceSortColumn;
                const dir = this.performanceSortDir === 'asc' ? 1 : -1;
                stores = [...stores].sort((a, b) => {
                    let va = a[col], vb = b[col];
                    if (typeof va === 'string') { va = va.toLowerCase(); vb = vb.toLowerCase(); }
                    if (va < vb) return -1 * dir;
                    if (va > vb) return 1 * dir;
                    return 0;
                });
            }
            return stores;
        },

        async init() {
            if (this.token) {
                const payload = this.parseJwt(this.token);
                if (payload && payload.exp * 1000 > Date.now()) {
                    this.user = { sub: payload.sub, username: payload.username, role: payload.role };
                    this.isLoggedIn = true;
                } else {
                    localStorage.removeItem('edarin_token');
                    this.token = '';
                }
            }

            this.handleRoute();
            window.addEventListener('hashchange', () => this.handleRoute());
            this.loading = false;
        },

        handleRoute() {
            const hash = window.location.hash.slice(1) || 'login';
            const [base, ...rest] = hash.split('/');
            const prevRoute = this.currentRoute;
            this.currentRoute = hash;

            if (hash === 'login') {
                this.pageTitle = 'Masuk';
                if (this.isLoggedIn) {
                    const target = this.user?.role === 'admin' ? 'dashboard' : 'sales';
                    window.location.hash = target;
                    this.currentRoute = target;
                }
                return;
            }

            if (!this.isLoggedIn) {
                window.location.hash = 'login';
                this.currentRoute = 'login';
                return;
            }

            const titles = {
                dashboard: 'Dashboard',
                products: 'Product',
                stores: 'Store',
                'store-form': 'Store',
                distributors: 'Distributor',
                sales: 'Input Penjualan',
                reports: 'Report',
                'reports/sales-performance': 'Sales Performance Report',
                'reports/product-report': 'Product Report',
                'nota-detail': 'Detail Nota',
                'distributor-performance': 'Performa Sales',
                audit: 'Audit Log',
            };
            this.pageTitle = titles[hash] || titles[base] || 'Edarin';

            if (base === 'dashboard') {
                this.filterDateFrom = new Date().toISOString().slice(0, 10);
                this.filterDateTo = new Date().toISOString().slice(0, 10);
                this.loadStats();
            }
            if (base === 'products') this.loadProducts();
            if (base === 'stores') this.loadStores();
            if (base === 'distributors') this.loadDistributors();
            if (base === 'sales') {
                if (this.user?.role === 'admin') {
                    window.location.hash = 'dashboard';
                    return;
                }
                this.loadSalesFormData();
            }
            if (base === 'reports') {
                if (this.user?.role === 'admin' && (hash === 'reports' || !hash.startsWith('reports/'))) {
                    window.location.hash = 'reports/sales-performance';
                    return;
                }
                if (!prevRoute.startsWith('reports')) {
                    this.reportPeriod = 'today';
                    this.reportDate = new Date().toISOString().slice(0, 10);
                }
                this.loadReports();
                this.loadNotas();
            }
            if (base === 'audit') this.loadAudit();
            if (base === 'nota-detail') {
                this.pageTitle = 'Detail Nota';
                if (rest.length && rest[0] && !this.notaDetail) {
                    this.viewNota(rest[0]);
                }
            }
            if (base === 'store-detail') {
                this.pageTitle = 'Detail Toko';
                if (rest.length && rest[0] && (!this.storeDetail || String(this.storeDetail.id) !== rest[0])) {
                    this.viewStore(rest[0]);
                }
            }
            if (base === 'store-form') {
                if (rest.length && rest[0]) {
                    this.pageTitle = 'Edit Store';
                    this.loadStoreForEdit(rest[0]);
                } else {
                    this.pageTitle = 'Tambah Store';
                    this.storeForm = {};
                    this.storeImageFile = null;
                    this.storeImagePreview = null;
                    this.locationError = '';
                }
            }
            if (base === 'distributor-performance') {
                if (this.user?.role !== 'admin') {
                    window.location.hash = this.user?.role === 'distributor' ? 'sales' : 'login';
                    return;
                }
                this.pageTitle = 'Performa Sales';
                if (rest.length && rest[0]) {
                    this.loadDistributorPerformance(rest[0]);
                }
            }

            if (prevRoute.startsWith('distributor-performance') && !hash.startsWith('distributor-performance')) {
                if (this.performanceMap) {
                    this.performanceMap.remove();
                    this.performanceMap = null;
                }
                this._performanceMarkers = [];
            }
        },

        navigate(path) {
            window.location.hash = path;
        },

        toggleMenu(id) {
            this.expandedMenus[id] = !this.expandedMenus[id];
        },

        async api(path, options = {}) {
            const method = (options.method || 'GET').toUpperCase();
            const headers = {};
            if (method !== 'GET' && method !== 'HEAD') {
                headers['Content-Type'] = 'application/json';
            }
            if (this.token) headers['Authorization'] = 'Bearer ' + this.token;

            const url = API_BASE + path;

            try {
                const res = await fetch(url, { ...options, headers });
                const data = await res.json();

                if (res.status === 401 && this.isLoggedIn) {
                    this.logout();
                    return null;
                }

                return { status: res.status, data };
            } catch (err) {
                console.error('API fetch failed:', err, 'URL:', url);
                return null;
            }
        },

        async loadSalesFormData() {
            this.saleForm = { store_id: '', items: {}, sale_date: new Date().toISOString().slice(0, 10) };
            this.saleFormError = '';
            this.saleFormSuccess = '';
            this.saleStoreSearch = '';
            await Promise.all([this.loadProducts(), this.loadStores()]);
        },

        get reportReturnTotal() {
            return this.reportTransactions.reduce((sum, t) => {
                return sum + (parseInt(t.return_qty || 0) * parseInt(t.product_price || 0));
            }, 0);
        },
        get reportNetRevenue() {
            return (this.reportStats.total_revenue || 0) - this.reportReturnTotal;
        },
        get reportReturnRate() {
            const total = this.reportStats.total_revenue || 0;
            if (total === 0) return 0;
            return ((this.reportReturnTotal / total) * 100).toFixed(1);
        },

        async loadReports() {
            this.reportLoading = true;
            let url = '/reports/stats?period=' + this.reportPeriod;
            if (this.reportDate) {
                url += '&date=' + this.reportDate;
            }
            const result = await this.api(url);
            if (result) {
                this.reportStats = result.data;
                this.chartData = result.data.chart_data || [];
                this.reportTransactions = result.data.transactions || [];
            }

            if (this.notas.length === 0) await this.loadNotas();
            let filteredNotas = this.notas;
            if (this.reportDate) {
                filteredNotas = this.notas.filter(n => n.note_date === this.reportDate);
            } else {
                const today = new Date();
                let dateFrom;
                if (this.reportPeriod === 'week') {
                    const d = new Date(today);
                    d.setDate(d.getDate() - 7);
                    dateFrom = d.toISOString().slice(0, 10);
                } else if (this.reportPeriod === 'month') {
                    dateFrom = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10);
                } else {
                    dateFrom = today.toISOString().slice(0, 10);
                }
                filteredNotas = this.notas.filter(n => n.note_date >= dateFrom);
            }

            // Admin: selalu pakai data dari nota (lebih lengkap)
            if (this.user?.role === 'admin' && filteredNotas.length > 0) {
                if (this.stores.length === 0) await this.loadStores();
                if (this.distributors.length === 0) await this.loadDistributors();
                const storeDistMap = {};
                this.stores.forEach(s => {
                    if (s.name) storeDistMap[s.name.toLowerCase()] = s.distributor_id;
                });
                const distNameMap = {};
                this.distributors.forEach(d => {
                    if (d.id) distNameMap[d.id] = d.name || d.username || '';
                });

                const details = await Promise.all(
                    filteredNotas.map(n => this.api('/notas/' + n.id))
                );
                this.reportTransactions = details
                    .filter(d => d && d.status === 200)
                    .flatMap(d => {
                        let distName = d.data.distributor_name;
                        if (!distName) {
                            const distId = storeDistMap[(d.data.store_name || '').toLowerCase()];
                            distName = distNameMap[distId] || '';
                        }
                        return (d.data.items || []).map(item => ({
                            id: item.id,
                            nota_id: d.data.id,
                            sale_date: d.data.note_date,
                            store_name: d.data.store_name,
                            store_id: null,
                            distributor_name: distName,
                            product_name: item.product_name,
                            product_price: item.price,
                            quantity: item.quantity || 0,
                            return_qty: item.return_qty || 0,
                        }));
                    });
            }

            // Kalkulasi statistik dari reportTransactions
            if (this.reportTransactions.length > 0) {
                let totalRevenue = 0;
                const txSet = new Set();
                this.reportTransactions.forEach(t => {
                    const qty = parseInt(t.quantity || 0);
                    const ret = parseInt(t.return_qty || 0);
                    const price = parseInt(t.product_price || 0);
                    totalRevenue += (qty - ret) * price;
                    txSet.add(t.sale_date + '-' + (t.store_id || t.store_name));
                });
                const count = txSet.size;
                this.reportStats.total_revenue = totalRevenue;
                this.reportStats.count = count;
                this.reportStats.avg_per_tx = count > 0 ? Math.round(totalRevenue / count) : 0;
            } else if (filteredNotas.length > 0) {
                const total = filteredNotas.reduce((sum, n) => sum + Number(n.total_value || 0), 0);
                const count = filteredNotas.length;
                this.reportStats.total_revenue = total;
                this.reportStats.count = count;
                this.reportStats.avg_per_tx = Math.round(total / count);
            }

            if (this.user?.role === 'admin') {
                const dres = await this.api('/distributors');
                if (dres && Array.isArray(dres.data)) {
                    this.reportDistributorCount = dres.data.filter(d => d.status === 'active').length;
                }
            }
            this.reportLoading = false;
        },

        async downloadReport() {
            let url = '/reports/download';
            const params = [];
            if (this.reportDateFrom) params.push('date_from=' + this.reportDateFrom);
            if (this.reportDateTo) params.push('date_to=' + this.reportDateTo);
            if (params.length) url += '?' + params.join('&');

            try {
                const durl = API_BASE + url;
                const res = await fetch(durl, {
                    headers: { 'Authorization': 'Bearer ' + this.token },
                });
                const blob = await res.blob();
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = 'laporan_penjualan.csv';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(a.href);
            } catch {}
        },

        async loadNotas() {
            const result = await this.api('/notas');
            if (result) {
                this.notas = result.data || [];
            } else {
                this.notas = [];
            }
        },

        async viewNota(notaId) {
            const result = await this.api('/notas/' + notaId);
            if (result && result.status === 200) {
                this.notaDetail = result.data;
                window.location.hash = 'nota-detail/' + notaId;
            }
        },

        goBackToNotas() {
            this.notaDetail = null;
            window.location.hash = this.user?.role === 'admin' ? 'reports/sales-performance' : 'reports';
        },

        async loadAudit() {
            const result = await this.api('/audit');
            if (result) this.auditLogs = result.data || [];
        },

        async filterSales() {
            let url = '/sales';
            const params = [];
            if (this.filterDateFrom) params.push('date_from=' + this.filterDateFrom);
            if (this.filterDateTo) params.push('date_to=' + this.filterDateTo);
            if (params.length) url += '?' + params.join('&');
            const result = await this.api(url);
            if (result) this.recentSales = result.data || [];
        },

        selectStore(store) {
            this.saleForm.store_id = store.id;
            this.saleStoreSearch = '';
            this.storeDropdownOpen = false;
        },

        clearStoreSelection() {
            this.saleForm.store_id = '';
            this.saleStoreSearch = '';
            this.storeDropdownOpen = false;
        },

        navigateStoresDown() {
            const list = this.saleFilteredStores;
            if (!list.length) return;
            this.highlightedStoreIndex = (this.highlightedStoreIndex + 1) % list.length;
        },

        navigateStoresUp() {
            const list = this.saleFilteredStores;
            if (!list.length) return;
            this.highlightedStoreIndex = this.highlightedStoreIndex <= 0
                ? list.length - 1
                : this.highlightedStoreIndex - 1;
        },

        selectHighlightedStore() {
            if (this.highlightedStoreIndex < 0) return;
            const list = this.saleFilteredStores;
            if (this.highlightedStoreIndex >= list.length) return;
            this.selectStore(list[this.highlightedStoreIndex]);
        },

        closeStoreDropdown() {
            this.highlightedStoreIndex = -1;
            this.storeDropdownOpen = false;
        },

        async submitSale() {
            this.saleLoading = true;
            this.saleFormError = '';
            this.saleFormSuccess = '';

            if (!this.saleForm.store_id) {
                this.saleFormError = 'Silakan pilih toko.';
                this.saleLoading = false;
                return;
            }

            const entries = Object.entries(this.saleForm.items)
                .filter(([_, v]) => parseInt(v.qty || 0) > 0 || parseInt(v.return_qty || 0) > 0);

            if (entries.length === 0) {
                this.saleFormError = 'Silakan isi minimal satu product.';
                this.saleLoading = false;
                return;
            }

            let allSuccess = true;
            for (const [productId, item] of entries) {
                const saleData = {
                    client_id: 'sale_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
                    store_id: this.saleForm.store_id,
                    product_id: parseInt(productId),
                    quantity: parseInt(item.qty || 0),
                    return_qty: parseInt(item.return_qty || 0),
                    sale_date: this.saleForm.sale_date || new Date().toISOString().slice(0, 10),
                };

                const result = await this.api('/sales', {
                    method: 'POST',
                    body: JSON.stringify(saleData),
                });
                if (!result || (result.status !== 201 && result.status !== 409)) {
                    allSuccess = false;
                }
            }

            this.saleLoading = false;
            this.saleForm.items = {};

            if (allSuccess) {
                this.saleFormSuccess = 'Penjualan berhasil disimpan.';
            } else {
                this.saleFormError = 'Beberapa data gagal disimpan.';
            }

            setTimeout(() => { this.saleFormSuccess = ''; }, 5000);
        },

        async viewStore(storeId) {
            this.storeDetailLoading = true;
            this.storeDetailError = '';
            if (this.storeImageUrl) {
                URL.revokeObjectURL(this.storeImageUrl);
            }
            this.storeDetail = null;
            this.storeImageUrl = null;
            const result = await this.api('/stores/' + storeId);
            if (result && result.status === 200) {
                this.storeDetail = result.data;
                window.location.hash = 'store-detail/' + storeId;
                this.$nextTick(() => {
                    this.initStoreMap();
                });
                this.storeImageUrl = await this.fetchAuthorizedImage(result.data.image);
            } else {
                this.storeDetailError = 'Gagal memuat data toko. Silakan coba lagi.';
            }
            this.storeDetailLoading = false;
        },

        goBackToStores() {
            if (this._storeMapRef) {
                this._storeMapRef.remove();
                this._storeMapRef = null;
            }
            if (this.storeImageUrl) {
                URL.revokeObjectURL(this.storeImageUrl);
                this.storeImageUrl = null;
            }
            this.storeDetail = null;
            this.storeDetailError = '';
            window.location.hash = 'stores';
        },

        initStoreMap() {
            const el = document.getElementById('store-map');
            if (!el || !this.storeDetail || !this.storeDetail.latitude || !this.storeDetail.longitude) return;
            if (el._leaflet_id) {
                const oldMap = this._storeMapRef;
                if (oldMap) {
                    oldMap.remove();
                    this._storeMapRef = null;
                }
                el._leaflet_id = null;
            }
            const map = L.map('store-map').setView([parseFloat(this.storeDetail.latitude), parseFloat(this.storeDetail.longitude)], 15);
            this._storeMapRef = map;
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19,
                attribution: '&copy; OpenStreetMap'
            }).addTo(map);
            L.marker([parseFloat(this.storeDetail.latitude), parseFloat(this.storeDetail.longitude)]).addTo(map);
            setTimeout(() => map.invalidateSize(), 200);
        },

        parseJwt(token) {
            try {
                return JSON.parse(atob(token.split('.')[1]));
            } catch {
                return null;
            }
        },

        async doLogin() {
            this.loginLoading = true;
            this.loginError = '';
            const result = await this.api('/auth/login', {
                method: 'POST',
                body: JSON.stringify(this.form),
            });

            if (!result) {
                this.loginError = 'Koneksi terputus. Silakan coba lagi.';
                this.loginLoading = false;
                return;
            }

            if (result.status === 200) {
                this.token = result.data.token;
                this.user = result.data.user;
                this.isLoggedIn = true;
                localStorage.setItem('edarin_token', this.token);
                const target = this.user.role === 'admin' ? 'dashboard' : 'sales';
                window.location.hash = target;
            } else {
                this.loginError = 'Username atau kata sandi salah.';
            }
            this.loginLoading = false;
        },

        logout() {
            this.token = '';
            this.user = null;
            this.isLoggedIn = false;
            localStorage.removeItem('edarin_token');
            window.location.hash = 'login';
        },

        async loadStats() {
            this.statsLoading = true;
            const [p, s, d, summary, dashboard] = await Promise.all([
                this.api('/products'),
                this.api('/stores'),
                this.api('/distributors'),
                this.api('/sales/summary'),
                this.api('/reports/dashboard'),
            ]);
            this.stats.products = p?.data?.length ?? 0;
            this.stats.stores = s?.data?.length ?? 0;
            this.stats.distributors = d?.data?.length ?? 0;
            this.stats.totalSalesIdr = summary?.data?.total_sales_idr ?? 0;
            this.stats.todaySales = summary?.data?.today_sales ?? 0;
            this.stats.returnRate = summary?.data?.return_rate ?? 0;
            this.stats.returnBadge = null;
            if (summary?.data?.return_rate > 5) {
                this.stats.returnBadge = '⚠️ ' + summary.data.return_rate + '%';
            }
            this.topProducts = dashboard?.data?.top_products ?? [];
            this.topStores = dashboard?.data?.top_stores ?? [];
            this.returnStores = dashboard?.data?.return_stores ?? [];
            this.monthlyTrend = dashboard?.data?.monthly_trend ?? [];
            this.statsLoading = false;
        },

        async loadProducts() {
            const result = await this.api('/products');
            if (result && Array.isArray(result.data)) {
                this.products = result.data;
            } else {
                this.products = [];
                if (result) console.warn('loadProducts: unexpected data format', result);
                else console.error('loadProducts: API call failed');
            }
        },

        editProduct(product) {
            this.productForm = { ...product };
            this.showProductForm = true;
            this.productFormError = '';
            this.savingProduct = false;
        },

        async createProduct() {
            this.savingProduct = true;
            this.productFormError = '';
            const result = await this.api('/products', {
                method: 'POST',
                body: JSON.stringify(this.productForm),
            });
            if (result && result.status === 201) {
                this.showProductForm = false;
                this.productForm = { name: '', price: '', unit: '' };
                this.savingProduct = false;
                await this.loadProducts();
            } else if (result && result.data) {
                this.savingProduct = false;
                if (typeof result.data === 'object' && result.data.message) {
                    this.productFormError = result.data.message;
                } else if (typeof result.data === 'object' && result.data.error) {
                    this.productFormError = result.data.error;
                } else if (result.status === 400) {
                    this.productFormError = 'Validasi gagal. Periksa kembali input.';
                } else {
                    this.productFormError = 'Gagal menyimpan product. Silakan coba lagi. (Status: ' + result.status + ')';
                }
            } else {
                this.savingProduct = false;
                this.productFormError = 'Gagal menyimpan product. Periksa koneksi internet Anda.';
            }
        },

        async updateProduct() {
            this.savingProduct = true;
            this.productFormError = '';
            const { id, ...data } = this.productForm;
            const result = await this.api('/products/' + id, {
                method: 'PUT',
                body: JSON.stringify(data),
            });
            if (result && result.status === 200) {
                this.showProductForm = false;
                this.productForm = { name: '', price: '', unit: '' };
                this.savingProduct = false;
                await this.loadProducts();
            } else if (result && result.data) {
                this.savingProduct = false;
                if (typeof result.data === 'object' && result.data.message) {
                    this.productFormError = result.data.message;
                } else if (typeof result.data === 'object' && result.data.error) {
                    this.productFormError = result.data.error;
                } else if (result.status === 400) {
                    this.productFormError = 'Validasi gagal. Periksa kembali input.';
                } else {
                    this.productFormError = 'Gagal menyimpan product. Silakan coba lagi. (Status: ' + result.status + ')';
                }
            } else {
                this.savingProduct = false;
                this.productFormError = 'Gagal menyimpan product. Periksa koneksi internet Anda.';
            }
        },

        async deleteProduct(id) {
            if (!confirm('Hapus product ini?')) return;
            await this.api('/products/' + id, { method: 'DELETE' });
            await this.loadProducts();
        },

        async loadStores() {
            const result = await this.api('/stores');
            if (result && Array.isArray(result.data)) {
                let stores = result.data;
                if (this.user?.role !== 'admin') {
                    stores = stores.filter(s => Number(s.distributor_id) === Number(this.user?.id));
                }
                this.stores = stores;
            } else if (result) {
                this.stores = [];
                console.warn('loadStores: unexpected data format', result);
            } else {
                this.stores = [];
                console.error('loadStores: API call failed');
            }
        },

        editStore(store) {
            this.navigate('store-form/' + store.id);
        },

        async loadStoreForEdit(storeId) {
            const result = await this.api('/stores/' + storeId);
            if (result && result.status === 200) {
                const store = result.data;
                this.storeForm = { ...store };
                this.storeImageFile = null;
                if (this.storeImagePreview && this.storeImagePreview.startsWith('blob:')) {
                    URL.revokeObjectURL(this.storeImagePreview);
                }
                this.storeImagePreview = await this.fetchAuthorizedImage(store.image);
                this.locationError = '';
            }
        },

        cancelStoreForm() {
            const id = this.storeForm.id;
            this.storeForm = {};
            this.storeImageFile = null;
            if (this.storeImagePreview && this.storeImagePreview.startsWith('blob:')) {
                URL.revokeObjectURL(this.storeImagePreview);
            }
            this.storeImagePreview = null;
            this.locationError = '';
            this.navigate(id ? 'store-detail/' + id : 'stores');
        },

        handleStoreImage(event) {
            const file = event.target.files[0];
            if (!file) return;
            this.storeImageFile = file;
            if (this.storeImagePreview && this.storeImagePreview.startsWith('blob:')) {
                URL.revokeObjectURL(this.storeImagePreview);
            }
            const reader = new FileReader();
            reader.onload = (e) => {
                this.storeImagePreview = e.target.result;
            };
            reader.readAsDataURL(file);
        },

        async createStore() {
            const data = new FormData();
            data.append('name', this.storeForm.name || '');
            data.append('owner', this.storeForm.owner || '');
            data.append('address', this.storeForm.address || '');
            data.append('phone', this.storeForm.phone || '');
            if (this.storeForm.latitude) data.append('latitude', this.storeForm.latitude);
            if (this.storeForm.longitude) data.append('longitude', this.storeForm.longitude);
            if (this.storeImageFile) {
                data.append('image', this.storeImageFile);
            }

            const headers = { 'Authorization': 'Bearer ' + this.token };
            const url = API_BASE + '/stores';

            try {
                const res = await fetch(url, { method: 'POST', headers, body: data });
                const json = await res.json();
                if (res.status === 201) {
                    this.storeForm = {};
                    this.storeImageFile = null;
                    if (this.storeImagePreview && this.storeImagePreview.startsWith('blob:')) {
                        URL.revokeObjectURL(this.storeImagePreview);
                    }
                    this.storeImagePreview = null;
                    this.navigate('stores');
                }
            } catch (err) {
                console.error('Create store failed:', err);
            }
        },

        async updateStore() {
            const { id, created_at, updated_at, image, ...rest } = this.storeForm;
            const data = new FormData();
            data.append('_method', 'PUT');
            const allowedFields = ['name', 'owner', 'address', 'phone', 'latitude', 'longitude'];
            for (const key of allowedFields) {
                const value = rest[key];
                if (value !== null && value !== undefined && value !== '') {
                    data.append(key, value);
                }
            }
            if (this.storeImageFile) {
                data.append('image', this.storeImageFile);
            }

            const headers = { 'Authorization': 'Bearer ' + this.token };
            const url = API_BASE + '/stores/' + id;

            try {
                const res = await fetch(url, { method: 'POST', headers, body: data });
                let json = null;
                try { json = await res.json(); } catch {}
                if (res.status === 200) {
                    this.storeImageFile = null;
                    if (this.storeImagePreview && this.storeImagePreview.startsWith('blob:')) {
                        URL.revokeObjectURL(this.storeImagePreview);
                    }
                    this.storeImagePreview = null;
                    this.storeDetail = null;
                    this.navigate('store-detail/' + id);
                } else {
                    const msg = json?.messages ? Object.values(json.messages).join(', ') : (json?.error || 'Tidak diketahui');
                    alert('Gagal menyimpan (status ' + res.status + '): ' + msg);
                }
            } catch (err) {
                alert('Error: ' + (err.message || 'Koneksi terputus'));
                console.error('Update store failed:', err);
            }
        },

        getLocation() {
            this.locationError = '';
            if (!navigator.geolocation) {
                this.locationError = 'Geolokasi tidak didukung oleh browser ini.';
                return;
            }
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    this.storeForm.latitude = pos.coords.latitude.toFixed(6);
                    this.storeForm.longitude = pos.coords.longitude.toFixed(6);
                },
                (err) => {
                    switch (err.code) {
                        case err.PERMISSION_DENIED:
                            this.locationError = 'Izin lokasi ditolak. Silakan izinkan akses lokasi di pengaturan browser.';
                            break;
                        case err.POSITION_UNAVAILABLE:
                            this.locationError = 'Lokasi tidak tersedia. Silakan coba lagi.';
                            break;
                        case err.TIMEOUT:
                            this.locationError = 'Waktu permintaan lokasi habis. Silakan coba lagi.';
                            break;
                        default:
                            this.locationError = 'Gagal mendapatkan lokasi.';
                    }
                },
                { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
            );
        },

        async deleteStore(id) {
            if (!confirm('Hapus store ini?')) return;
            await this.api('/stores/' + id, { method: 'DELETE' });
            await this.loadStores();
        },

        async loadDistributors() {
            const result = await this.api('/distributors');
            if (result && Array.isArray(result.data)) {
                this.distributors = result.data;
            } else {
                this.distributors = [];
                if (result) console.warn('loadDistributors: unexpected data format', result);
                else console.error('loadDistributors: API call failed');
            }
        },

        editDistributor(distributor) {
            this.distributorForm = { ...distributor, password: '' };
            this.createdPassword = '';
            this.showDistributorForm = true;
        },

        async createDistributor() {
            this.createdPassword = '';
            const result = await this.api('/distributors', {
                method: 'POST',
                body: JSON.stringify(this.distributorForm),
            });
            if (result && result.status === 201) {
                this.createdPassword = result.data.password;
                this.distributorForm = {};
                await this.loadDistributors();
            }
        },

        async updateDistributor() {
            const { id, username, email, password, status, ...rest } = this.distributorForm;
            const data = {};
            if (username) data.username = username;
            if (email) data.email = email;
            if (password) data.password = password;
            const result = await this.api('/distributors/' + id, {
                method: 'PUT',
                body: JSON.stringify(data),
            });
            if (result && result.status === 200) {
                this.showDistributorForm = false;
                this.distributorForm = {};
                await this.loadDistributors();
            }
        },

        async deactivateDistributor(id) {
            if (!confirm('Nonaktifkan distributor ini?')) return;
            await this.api('/distributors/' + id, { method: 'DELETE' });
            await this.loadDistributors();
        },

        async loadDistributorPerformance(distributorId) {
            this.distributorPerformanceLoading = true;
            this.distributorPerformanceError = '';
            this.distributorPerformance = null;
            if (this.performanceMap) {
                this.performanceMap.remove();
                this.performanceMap = null;
            }

            const result = await this.api('/distributors/' + distributorId + '/performance?period=' + this.performancePeriod);
            if (result && result.status === 200) {
                this.distributorPerformance = result.data;
                setTimeout(() => this.initPerformanceMap(), 0);
            } else {
                this.distributorPerformanceError = 'Gagal memuat data performa.';
            }
            this.distributorPerformanceLoading = false;
        },

        async setPerformancePeriod(period) {
            this.performancePeriod = period;
            if (this.distributorPerformance?.distributor?.id) {
                this.distributorPerformanceLoading = true;
                const result = await this.api('/distributors/' + this.distributorPerformance.distributor.id + '/performance?period=' + period);
                if (result && result.status === 200) {
                    this.distributorPerformance = result.data;
                    setTimeout(() => this.initPerformanceMap(), 0);
                }
                this.distributorPerformanceLoading = false;
            }
        },

        sortPerformanceTable(column) {
            if (this.performanceSortColumn === column) {
                this.performanceSortDir = this.performanceSortDir === 'asc' ? 'desc' : 'asc';
            } else {
                this.performanceSortColumn = column;
                this.performanceSortDir = 'asc';
            }
        },

        highlightStoreOnMap(storeId) {
            if (!this.performanceMap) return;
            const store = this.distributorPerformance?.stores?.find(s => s.id === storeId);
            if (store && store.latitude && store.longitude) {
                this.performanceMap.setView([parseFloat(store.latitude), parseFloat(store.longitude)], 15, { animate: true });
                const marker = this._performanceMarkers?.find(m => m._storeId === storeId);
                if (marker) marker.openPopup();
            }
        },

        initPerformanceMap() {
            const mapEl = document.getElementById('perf-map');
            if (!mapEl || !this.distributorPerformance?.stores) return;
            if (this.performanceMap) {
                this.performanceMap.remove();
                this.performanceMap = null;
            }

            this.performanceMap = L.map('perf-map').setView([-6.2, 106.8], 11);
            L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
                subdomains: 'abcd',
                maxZoom: 20
            }).addTo(this.performanceMap);

            this._performanceMarkers = [];
            const bounds = [];

            this.distributorPerformance.stores.forEach(store => {
                if (!store.latitude || !store.longitude) return;
                const lat = parseFloat(store.latitude);
                const lng = parseFloat(store.longitude);
                if (isNaN(lat) || isNaN(lng)) return;

                let color = '#003063';
                if (store.performance_level === 'HIGH') color = '#006e1f';
                else if (store.performance_level === 'LOW') color = '#ba1a1a';

                const icon = L.divIcon({
                    className: 'perf-marker',
                    html: '<div style="background-color:' + color + ';width:14px;height:14px;border:2px solid white;border-radius:50%;box-shadow:0 0 10px rgba(0,0,0,0.2);"></div>',
                    iconSize: [14, 14],
                    iconAnchor: [7, 7]
                });

                const marker = L.marker([lat, lng], { icon }).addTo(this.performanceMap);
                marker._storeId = store.id;
                const popupContent = '<strong>' + store.name + '</strong><br>Rata-rata Jualan: Rp ' + store.daily_avg_sales.toLocaleString('id-ID') + '<br>Retur: ' + store.avg_return_pct + '%';
                marker.bindPopup(popupContent);
                bounds.push([lat, lng]);
                this._performanceMarkers.push(marker);
            });

            if (bounds.length > 0) {
                this.performanceMap.fitBounds(bounds, { padding: [50, 50] });
            }
        },

        async exportPerformanceReport() {
            if (!this.distributorPerformance?.distributor?.id) return;
            const id = this.distributorPerformance.distributor.id;
            const username = this.distributorPerformance.distributor.username || 'distributor';
            const url = API_BASE + '/distributors/' + id + '/performance/export?period=' + this.performancePeriod;
            try {
                const res = await fetch(url, { headers: { 'Authorization': 'Bearer ' + this.token } });
                const blob = await res.blob();
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = 'laporan_performa_' + username + '_' + new Date().toISOString().slice(0, 10) + '.csv';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(a.href);
            } catch (err) {
                console.error('Export failed:', err);
            }
        },

        formatRupiah(value) {
            if (value === null || value === undefined) return 'Rp 0';
            return 'Rp ' + Number(value).toLocaleString('id-ID');
        },

        formatPercent(value) {
            if (value === null || value === undefined) return '0%';
            const prefix = value > 0 ? '+' : '';
            return prefix + value + '%';
        },

        formatDate(dateStr) {
            if (!dateStr) return '-';
            const d = new Date(dateStr);
            return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
        },

        async fetchAuthorizedImage(imagePath) {
            if (!imagePath) return null;
            const filename = imagePath.split('/').pop();
            const url = API_BASE + '/stores/image/' + filename;
            try {
                const res = await fetch(url, { headers: { 'Authorization': 'Bearer ' + this.token } });
                if (!res.ok) return null;
                const blob = await res.blob();
                return URL.createObjectURL(blob);
            } catch {
                return null;
            }
        },

        getStoreImageUrl(imagePath) {
            if (!imagePath) return null;
            const filename = imagePath.split('/').pop();
            return API_BASE + '/stores/image/' + filename;
        },
    };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { app };
}
