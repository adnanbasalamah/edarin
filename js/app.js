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
        form: { username: '', password: '' },
        stats: { products: 0, stores: 0, distributors: 0, todaySales: 0, totalSalesIdr: 0, returnRate: 0, returnBadge: '', todayVisitedStores: 0, todayDistributedQty: 0 },
        systemAlerts: [],
        dailySalesPattern: [],
        bestSalesDay: 'Sabtu',
        cashflowSummary: { total_due: 0, cash_collected: 0, outstanding: 0, collection_rate: 100 },
        _dashboardMapRef: null,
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
        setorans: JSON.parse(localStorage.getItem('edarin_setorans') || '{}'),
        setoranDate: new Date().toISOString().slice(0, 10),
        setoranPeriod: 'today',
        setoranSearch: '',
        showSetoranModal: false,
        setoranForm: { distributor_id: '', distributor_name: '', setoran_date: '', amount_due: 0, amount_paid: 0, status: 'lunas', notes: '' },
        savingSetoran: false,
        dashboardPeriod: 'today',
        dashboardDateFrom: new Date().toISOString().slice(0, 10),
        dashboardDateTo: new Date().toISOString().slice(0, 10),
        productionPlanning: [],
        distributorLeaderboard: [],
        dashboardTransactions: [],

        get navItems() {
            if (!this.user) return [];
            if (this.user.role === 'admin') {
                return [
                    { id: 'dashboard', path: 'dashboard', icon: '📊', label: 'Dashboard' },
                    { id: 'setoran', path: 'setoran', icon: '💵', label: 'Setoran Pengedar' },
                    { id: 'products', path: 'products', icon: '📦', label: 'Product' },
                    { id: 'stores', path: 'stores', icon: '🏪', label: 'Store' },
                    { id: 'distributors', path: 'distributors', icon: '👥', label: 'Sales Person' },
                    { id: 'reports', path: 'reports/sales-performance', icon: '📈', label: 'Report', children: [
                        { id: 'sales-performance', path: 'reports/sales-performance', label: 'Sales Performance Report' },
                        { id: 'product-report', path: 'reports/product-report', label: 'Product Report' },
                        { id: 'product-matrix', path: 'reports/product-matrix', label: 'Matriks Produk per Toko' },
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
            let list = this.stores;
            if (this.storeSearch) {
                const q = this.storeSearch.toLowerCase();
                list = list.filter(s =>
                    (s.name || '').toLowerCase().includes(q) ||
                    (s.owner || '').toLowerCase().includes(q) ||
                    (s.phone || '').toLowerCase().includes(q)
                );
            }
            return [...list].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'id'));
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
                p.total_sales_value += qty * price;
            });
            return Object.values(productMap).map(p => ({
                ...p,
                return_rate: (p.total_qty + p.total_return_qty) > 0 ? ((p.total_return_qty / (p.total_qty + p.total_return_qty)) * 100).toFixed(1) : '0.0',
            }));
        },

        matrixStoreSearch: '',
        get productMatrixData() {
            const activeStores = this.stores || [];
            const activeProducts = this.products || [];
            const txList = (this.reportTransactions && this.reportTransactions.length > 0) ? this.reportTransactions : this.dashboardTransactions;

            const matrixMap = {};
            activeStores.forEach(s => {
                const prodMap = {};
                activeProducts.forEach(p => {
                    prodMap[p.name] = { sold_qty: 0, return_qty: 0, revenue: 0 };
                });
                matrixMap[s.name] = {
                    store_id: s.id,
                    store_name: s.name,
                    store_owner: s.owner || '',
                    store_address: s.address || '',
                    products: prodMap,
                    total_sold: 0,
                    total_revenue: 0
                };
            });

            txList.forEach(t => {
                const storeName = t.store_name;
                const prodName = t.product_name;
                if (matrixMap[storeName] && matrixMap[storeName].products[prodName]) {
                    const cell = matrixMap[storeName].products[prodName];
                    const price = parseInt(t.product_price || 0);
                    const qty = parseInt(t.quantity || 0);
                    const ret = parseInt(t.return_qty || 0);

                    cell.sold_qty += qty;
                    cell.return_qty += ret;
                    cell.revenue += qty * price;

                    matrixMap[storeName].total_sold += qty;
                    matrixMap[storeName].total_revenue += qty * price;
                }
            });

            let storesList = Object.values(matrixMap);
            if (this.matrixStoreSearch) {
                const q = this.matrixStoreSearch.toLowerCase();
                storesList = storesList.filter(s => s.store_name.toLowerCase().includes(q) || s.store_owner.toLowerCase().includes(q));
            }

            const opportunities = [];
            const highReturns = [];

            storesList.forEach(s => {
                if (s.total_sold > 0) {
                    activeProducts.forEach(p => {
                        const cell = s.products[p.name];
                        if (cell.sold_qty === 0 && cell.return_qty === 0) {
                            opportunities.push({
                                store_name: s.store_name,
                                product_name: p.name,
                                reason: 'Toko aktif tetapi belum pernah dipasok produk ini'
                            });
                        } else if (cell.return_qty > 0 && (cell.return_qty / (cell.sold_qty + cell.return_qty)) > 0.15) {
                            const pct = ((cell.return_qty / (cell.sold_qty + cell.return_qty)) * 100).toFixed(1);
                            highReturns.push({
                                store_name: s.store_name,
                                product_name: p.name,
                                return_rate: pct,
                                return_qty: cell.return_qty
                            });
                        }
                    });
                }
            });

            return {
                stores: storesList,
                products: activeProducts,
                opportunities: opportunities.slice(0, 5),
                highReturns: highReturns.sort((a, b) => parseFloat(b.return_rate) - parseFloat(a.return_rate)).slice(0, 5)
            };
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
                setoran: 'Setoran Pengedar',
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
                this.loadStats();
            }
            if (base === 'setoran') {
                if (this.user?.role !== 'admin') {
                    window.location.hash = 'sales';
                    return;
                }
                this.loadSetoranData();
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
            if (total === 0 && this.reportReturnTotal === 0) return 0;
            return ((this.reportReturnTotal / (total + this.reportReturnTotal)) * 100).toFixed(1);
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
            if (this.stores.length === 0) await this.loadStores();
            if (this.products.length === 0) await this.loadProducts();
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

            // Admin: override dinonaktifkan karena backend `/api/reports/stats` sekarang 
            // sudah mengembalikan array transactions yang super lengkap (termasuk product_price, dsb),
            // dan kita sudah bermigrasi dari `notas` ke `visits`.
            /*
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
            */

            // Kalkulasi statistik dari reportTransactions
            if (this.reportTransactions.length > 0) {
                let totalRevenue = 0;
                const txSet = new Set();
                this.reportTransactions.forEach(t => {
                    const qty = parseInt(t.quantity || 0);
                    const ret = parseInt(t.return_qty || 0);
                    const price = parseInt(t.product_price || 0);
                    totalRevenue += qty * price;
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

            const sold_items = entries.map(([productId, item]) => ({
                product_id: parseInt(productId),
                sold_qty: parseInt(item.qty || 0),
                returned_qty: parseInt(item.return_qty || 0)
            }));

            const visitData = {
                client_id: 'visit_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
                store_id: this.saleForm.store_id,
                visit_date: this.saleForm.sale_date || new Date().toISOString().slice(0, 10),
                payment_method: 'tunai',
                sold_items: sold_items
            };

            const result = await this.api('/visits', {
                method: 'POST',
                body: JSON.stringify(visitData),
            });

            this.saleLoading = false;
            this.saleForm.items = {};

            if (result && (result.status === 201 || result.status === 409)) {
                this.saleFormSuccess = 'Penjualan berhasil disimpan.';
            } else {
                this.saleFormError = 'Gagal menyimpan penjualan.';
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
            try {
                const payload = {
                    username: (this.form?.username || '').trim(),
                    password: (this.form?.password || '').trim()
                };
                const result = await this.api('/auth/login', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                });

                if (!result) {
                    this.loginError = 'Koneksi terputus. Silakan coba lagi.';
                    return;
                }

                if (result.status === 200 && result.data && result.data.token) {
                    this.token = result.data.token;
                    this.user = result.data.user;
                    this.isLoggedIn = true;
                    localStorage.setItem('edarin_token', this.token);
                    const target = this.user.role === 'admin' ? 'dashboard' : 'sales';
                    this.loginLoading = false;
                    this.navigate(target);
                    return;
                } else {
                    this.loginError = 'Username atau kata sandi salah.';
                }
            } catch (err) {
                console.error('Login error:', err);
                this.loginError = 'Terjadi kesalahan saat masuk. Silakan coba lagi.';
            } finally {
                this.loginLoading = false;
            }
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
            try {
                await Promise.all([
                    this.loadProducts().catch(() => {}),
                    this.loadStores().catch(() => {}),
                    this.loadDistributors().catch(() => {}),
                    this.loadNotas().catch(() => {})
                ]);

                this.stats.products = (this.products || []).length;
                this.stats.stores = (this.stores || []).length;
                this.stats.distributors = (this.distributors || []).filter(d => d.status === 'active').length;

                const today = new Date();
                let dateFrom = this.dashboardDateFrom;
                let dateTo = this.dashboardDateTo;

                if (this.dashboardPeriod === 'today') {
                    dateFrom = today.toISOString().slice(0, 10);
                    dateTo = dateFrom;
                } else if (this.dashboardPeriod === 'week') {
                    const d = new Date(today);
                    d.setDate(d.getDate() - 7);
                    dateFrom = d.toISOString().slice(0, 10);
                    dateTo = today.toISOString().slice(0, 10);
                } else if (this.dashboardPeriod === 'month') {
                    dateFrom = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10);
                    dateTo = today.toISOString().slice(0, 10);
                }

                let filteredNotas = this.notas || [];
                if (this.dashboardPeriod !== 'all') {
                    filteredNotas = (this.notas || []).filter(n => n.note_date >= dateFrom && n.note_date <= dateTo);
                }

                const details = await Promise.all(
                    filteredNotas.map(n => this.api('/notas/' + n.id).catch(() => null))
                );

                const storeDistMap = {};
                (this.stores || []).forEach(s => {
                    if (s.name) storeDistMap[s.name.toLowerCase()] = s.distributor_id;
                });
                const distNameMap = {};
                (this.distributors || []).forEach(d => {
                    if (d.id) distNameMap[d.id] = d.name || d.username || '';
                });

                const txList = details
                    .filter(d => d && d.status === 200 && d.data)
                    .flatMap(d => {
                        let distName = d.data.distributor_name;
                        let distId = d.data.distributor_id;
                        if (!distName || !distId) {
                            distId = storeDistMap[(d.data.store_name || '').toLowerCase()];
                            distName = distNameMap[distId] || 'Unassigned';
                        }
                        return (d.data.items || []).map(item => ({
                            id: item.id,
                            nota_id: d.data.id,
                            sale_date: d.data.note_date,
                            store_name: d.data.store_name,
                            distributor_id: distId,
                            distributor_name: distName,
                            product_name: item.product_name,
                            product_price: parseInt(item.price || 0),
                            quantity: parseInt(item.quantity || 0),
                            return_qty: parseInt(item.return_qty || 0),
                        }));
                    });

                this.dashboardTransactions = txList;

                let totalSalesVal = 0;
                let totalReturnsVal = 0;
                let totalGrossVal = 0;
                const productAgg = {};
                const storeAgg = {};

                txList.forEach(t => {
                    const netQty = t.quantity - t.return_qty;
                    const netSales = netQty * t.product_price;
                    const returnVal = t.return_qty * t.product_price;
                    const grossVal = t.quantity * t.product_price;

                    totalSalesVal += netSales;
                    totalReturnsVal += returnVal;
                    totalGrossVal += grossVal;

                    if (!productAgg[t.product_name]) {
                        productAgg[t.product_name] = { name: t.product_name, total_qty: netQty, total_revenue: netSales, unit: 'pcs' };
                    } else {
                        productAgg[t.product_name].total_qty += netQty;
                        productAgg[t.product_name].total_revenue += netSales;
                    }

                    if (!storeAgg[t.store_name]) {
                        storeAgg[t.store_name] = { name: t.store_name, total_sales: grossVal, total_return: returnVal };
                    } else {
                        storeAgg[t.store_name].total_sales += grossVal;
                        storeAgg[t.store_name].total_return += returnVal;
                    }
                });

                this.stats.totalSalesIdr = totalSalesVal;
                this.stats.todaySales = filteredNotas.length;
                const returnPct = totalGrossVal > 0 ? ((totalReturnsVal / totalGrossVal) * 100).toFixed(1) : '0.0';
                this.stats.returnRate = returnPct;
                this.stats.returnBadge = parseFloat(returnPct) > 5 ? '⚠️ ' + returnPct + '%' : null;

                this.topProducts = Object.values(productAgg)
                    .sort((a, b) => b.total_revenue - a.total_revenue)
                    .slice(0, 5);

                this.topStores = Object.values(storeAgg)
                    .sort((a, b) => b.total_sales - a.total_sales)
                    .slice(0, 5);

                this.returnStores = Object.values(storeAgg)
                    .filter(s => s.total_sales > 0 && (s.total_return / s.total_sales) > 0.05)
                    .sort((a, b) => (b.total_return / b.total_sales) - (a.total_return / a.total_sales));

                // Distributor Leaderboard
                const distAgg = {};
                txList.forEach(t => {
                    const distKey = t.distributor_name || 'Lainnya';
                    if (!distAgg[distKey]) {
                        distAgg[distKey] = {
                            distributor_id: t.distributor_id,
                            name: distKey,
                            total_sales: 0,
                            total_return: 0,
                            total_gross: 0,
                            stores: new Set()
                        };
                    }
                    const netSales = (t.quantity - t.return_qty) * t.product_price;
                    const grossSales = t.quantity * t.product_price;
                    const returnSales = t.return_qty * t.product_price;

                    distAgg[distKey].total_sales += netSales;
                    distAgg[distKey].total_gross += grossSales;
                    distAgg[distKey].total_return += returnSales;
                    distAgg[distKey].stores.add(t.store_name);
                });

                this.distributorLeaderboard = Object.values(distAgg)
                    .sort((a, b) => b.total_sales - a.total_sales)
                    .map((d, index) => {
                        const returnRate = d.total_gross > 0 ? ((d.total_return / d.total_gross) * 100).toFixed(1) : '0.0';
                        const setoranKey = `${dateFrom}_${d.distributor_id}`;
                        const setoran = this.setorans[setoranKey] || {};
                        const amountPaid = setoran.amount_paid !== undefined ? setoran.amount_paid : 0;
                        const status = setoran.status || (amountPaid >= d.total_sales && d.total_sales > 0 ? 'lunas' : amountPaid > 0 ? 'sebagian' : 'belum');

                        return {
                            rank: index + 1,
                            distributor_id: d.distributor_id,
                            name: d.name,
                            total_sales: d.total_sales,
                            store_count: d.stores.size,
                            return_rate: returnRate,
                            amount_paid: amountPaid,
                            status: status
                        };
                    });

                // Compute Quick Glance Metrics (Today)
                const todayStr = today.toISOString().slice(0, 10);
                const todayNotas = (this.notas || []).filter(n => n.note_date === todayStr);
                const todayVisitedSet = new Set(todayNotas.map(n => n.store_name));
                this.stats.todayVisitedStores = todayVisitedSet.size;

                let todayDistQty = 0;
                if (this.dashboardPeriod === 'today') {
                    txList.forEach(t => { todayDistQty += (t.quantity + t.return_qty); });
                } else {
                    todayNotas.forEach(n => {
                        if (n.items) {
                            n.items.forEach(i => { todayDistQty += (parseInt(i.quantity || 0) + parseInt(i.return_qty || 0)); });
                        }
                    });
                }
                this.stats.todayDistributedQty = todayDistQty;

                // Compute System Alerts (Early Warnings)
                const alerts = [];
                const activeDistributors = (this.distributors || []).filter(d => d.status === 'active');
                const todayActiveDistNames = new Set(txList.filter(t => t.sale_date === todayStr).map(t => t.distributor_name));

                activeDistributors.forEach(d => {
                    const name = d.name || d.username;
                    if (!todayActiveDistNames.has(name) && !todayActiveDistNames.has(d.username)) {
                        alerts.push({
                            type: 'warning',
                            icon: '📝',
                            title: 'Belum Input Penjualan',
                            message: `Sales person @${d.username} belum menginput nota penjualan hari ini.`,
                            actionText: 'Lihat Sales Person',
                            actionPath: 'distributors'
                        });
                    }
                });

                const d7Ago = new Date(today);
                d7Ago.setDate(d7Ago.getDate() - 7);
                const d7AgoStr = d7Ago.toISOString().slice(0, 10);

                const storeLatestVisit = {};
                (this.notas || []).forEach(n => {
                    if (!storeLatestVisit[n.store_name] || n.note_date > storeLatestVisit[n.store_name]) {
                        storeLatestVisit[n.store_name] = n.note_date;
                    }
                });

                (this.stores || []).forEach(s => {
                    const lastVisit = storeLatestVisit[s.name];
                    if (!lastVisit || lastVisit < d7AgoStr) {
                        alerts.push({
                            type: 'info',
                            icon: '🏪',
                            title: 'Toko Belum Dikunjungi',
                            message: `Toko "${s.name}" belum dikunjungi dalam 7 hari terakhir.`,
                            actionText: 'Detail Toko',
                            actionPath: 'store-detail/' + s.id
                        });
                    }
                });

                (this.distributorLeaderboard || []).forEach(d => {
                    if (d.status !== 'lunas' && d.total_sales > d.amount_paid) {
                        const outstanding = d.total_sales - d.amount_paid;
                        alerts.push({
                            type: 'danger',
                            icon: '💳',
                            title: 'Setoran Belum Lunas',
                            message: `Sales @${d.name} memiliki sisa tagihan setoran Rp ${Number(outstanding).toLocaleString('id-ID')}.`,
                            actionText: 'Verifikasi Setoran',
                            actionPath: 'setoran'
                        });
                    }
                });

                this.systemAlerts = alerts.slice(0, 6);

                // Compute Day-of-Week Sales Pattern
                const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
                const dayMap = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

                txList.forEach(t => {
                    if (t.sale_date) {
                        const d = new Date(t.sale_date);
                        const dayIdx = d.getDay();
                        dayMap[dayIdx] += (t.quantity - t.return_qty) * t.product_price;
                    }
                });

                let maxDaySales = -1;
                let bestDayIndex = 6;
                const patternList = [1, 2, 3, 4, 5, 6, 0].map(idx => {
                    const sales = dayMap[idx];
                    if (sales > maxDaySales) {
                        maxDaySales = sales;
                        bestDayIndex = idx;
                    }
                    return {
                        day_name: dayNames[idx],
                        total_sales: sales
                    };
                });

                this.dailySalesPattern = patternList;
                this.bestSalesDay = dayNames[bestDayIndex];

                // Compute Cashflow & Collection Summary
                let cashCollected = 0;
                let totalDue = 0;

                (this.distributorLeaderboard || []).forEach(d => {
                    totalDue += d.total_sales;
                    cashCollected += (d.amount_paid || 0);
                });

                const outstanding = Math.max(0, totalDue - cashCollected);
                const collectionRate = totalDue > 0 ? ((cashCollected / totalDue) * 100).toFixed(1) : '100.0';

                this.cashflowSummary = {
                    total_due: totalDue,
                    cash_collected: cashCollected,
                    outstanding: outstanding,
                    collection_rate: collectionRate
                };

                this.computeProductionPlanning();
            } catch (err) {
                console.error('Error in loadStats:', err);
            } finally {
                this.statsLoading = false;
                this.$nextTick(() => {
                    this.initDashboardGlobalMap();
                });
            }
        },

        initDashboardGlobalMap() {
            const el = document.getElementById('dashboard-global-map');
            if (!el || !this.stores || this.stores.length === 0) return;
            if (el._leaflet_id) {
                if (this._dashboardMapRef) {
                    this._dashboardMapRef.remove();
                    this._dashboardMapRef = null;
                }
                el._leaflet_id = null;
            }

            const validStores = this.stores.filter(s => s.latitude && s.longitude);
            if (validStores.length === 0) return;

            const map = L.map('dashboard-global-map').setView([parseFloat(validStores[0].latitude), parseFloat(validStores[0].longitude)], 12);
            this._dashboardMapRef = map;

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19,
                attribution: '&copy; OpenStreetMap'
            }).addTo(map);

            const bounds = [];
            const returnStoreNames = new Set((this.returnStores || []).map(s => s.name));

            validStores.forEach(s => {
                const lat = parseFloat(s.latitude);
                const lng = parseFloat(s.longitude);
                bounds.push([lat, lng]);

                const isHighReturn = returnStoreNames.has(s.name);
                const popupContent = `
                    <div style="font-family:sans-serif; padding:4px;">
                        <strong style="font-size:13px; color:#1a1c1e;">${s.name}</strong><br/>
                        <span style="font-size:11px; color:#424751;">Pemilik: ${s.owner || '-'}</span><br/>
                        <span style="font-size:11px; color:${isHighReturn ? '#93000a' : '#006e1f'}; font-weight:bold;">
                            ${isHighReturn ? '⚠️ High Return Store' : '✅ Performa Baik'}
                        </span><br/>
                        <a href="#store-detail/${s.id}" style="font-size:11px; color:#0061a4; font-weight:bold;">Detail Toko ›</a>
                    </div>
                `;
                L.marker([lat, lng]).addTo(map).bindPopup(popupContent);
            });

            if (bounds.length > 1) {
                map.fitBounds(bounds, { padding: [30, 30] });
            }
            setTimeout(() => map.invalidateSize(), 300);
        },

        computeProductionPlanning() {
            const today = new Date();
            const d7 = new Date(today);
            d7.setDate(d7.getDate() - 7);
            const dateFrom7 = d7.toISOString().slice(0, 10);

            const d3 = new Date(today);
            d3.setDate(d3.getDate() - 3);
            const dateFrom3 = d3.toISOString().slice(0, 10);

            const prodMap = {};
            this.products.forEach(p => {
                prodMap[p.name] = {
                    id: p.id,
                    name: p.name,
                    unit: p.unit || 'pcs',
                    total_7d: 0,
                    total_3d: 0
                };
            });

            this.dashboardTransactions.forEach(t => {
                if (prodMap[t.product_name]) {
                    const totalQty = t.quantity + t.return_qty;
                    prodMap[t.product_name].total_7d += totalQty;
                    if (t.sale_date >= dateFrom3) {
                        prodMap[t.product_name].total_3d += totalQty;
                    }
                }
            });

            this.productionPlanning = Object.values(prodMap).map(p => {
                const avg7 = Math.ceil(p.total_7d / 7);
                const avg3 = Math.ceil(p.total_3d / 3);
                let trend = '➡️';
                let trendText = 'Stabil';
                let trendClass = 'text-primary';

                if (avg3 > avg7 * 1.1) {
                    trend = '📈';
                    trendText = 'Meningkat';
                    trendClass = 'text-[#006e1f]';
                } else if (avg3 < avg7 * 0.9) {
                    trend = '📉';
                    trendText = 'Menurun';
                    trendClass = 'text-danger';
                }

                const recommended = Math.ceil((avg7 || 10) * 1.15);

                return {
                    id: p.id,
                    name: p.name,
                    unit: p.unit,
                    avg_daily: avg7,
                    trend: trend,
                    trendText: trendText,
                    trendClass: trendClass,
                    recommended: recommended
                };
            });
        },

        async loadSetoranData() {
            this.reportLoading = true;
            await Promise.all([
                this.loadProducts(),
                this.loadStores(),
                this.loadDistributors(),
                this.loadNotas()
            ]);

            const today = new Date();
            let dateFrom = this.setoranDate;
            let dateTo = this.setoranDate;

            if (this.setoranPeriod === 'week') {
                const d = new Date(today);
                d.setDate(d.getDate() - 7);
                dateFrom = d.toISOString().slice(0, 10);
                dateTo = today.toISOString().slice(0, 10);
            } else if (this.setoranPeriod === 'month') {
                dateFrom = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10);
                dateTo = today.toISOString().slice(0, 10);
            }

            let filteredNotas = this.notas;
            if (this.setoranPeriod !== 'all') {
                filteredNotas = this.notas.filter(n => n.note_date >= dateFrom && n.note_date <= dateTo);
            }

            const details = await Promise.all(
                filteredNotas.map(n => this.api('/notas/' + n.id))
            );

            const storeDistMap = {};
            this.stores.forEach(s => {
                if (s.name) storeDistMap[s.name.toLowerCase()] = s.distributor_id;
            });
            const distNameMap = {};
            this.distributors.forEach(d => {
                if (d.id) distNameMap[d.id] = d.name || d.username || '';
            });

            const distMap = {};
            this.distributors.forEach(d => {
                if (d.status === 'active') {
                    distMap[d.id] = {
                        distributor_id: d.id,
                        distributor_name: d.name || d.username,
                        distributed_qty: 0,
                        sold_qty: 0,
                        return_qty: 0,
                        amount_due: 0,
                        notes_count: 0
                    };
                }
            });

            details.forEach(d => {
                if (d && d.status === 200) {
                    let distId = d.data.distributor_id || storeDistMap[(d.data.store_name || '').toLowerCase()];
                    if (!distId && d.data.distributor_name) {
                        const found = this.distributors.find(x => (x.name || x.username) === d.data.distributor_name);
                        if (found) distId = found.id;
                    }
                    if (distId && distMap[distId]) {
                        const target = distMap[distId];
                        target.notes_count += 1;
                        (d.data.items || []).forEach(item => {
                            const q = parseInt(item.quantity || 0);
                            const r = parseInt(item.return_qty || 0);
                            const p = parseInt(item.price || 0);

                            target.distributed_qty += (q + r);
                            target.sold_qty += (q - r);
                            target.return_qty += r;
                            target.amount_due += (q - r) * p;
                        });
                    }
                }
            });

            this.dashboardTransactions = details.flatMap(d => (d && d.data?.items) ? d.data.items.map(i => ({
                distributor_id: d.data.distributor_id,
                distributor_name: d.data.distributor_name,
                product_name: i.product_name,
                product_price: parseInt(i.price || 0),
                quantity: parseInt(i.quantity || 0),
                return_qty: parseInt(i.return_qty || 0),
                sale_date: d.data.note_date
            })) : []);

            this.reportLoading = false;
        },

        get setoranSummaryList() {
            const activeDists = this.distributors.filter(d => d.status === 'active');
            const distMap = {};
            activeDists.forEach(d => {
                distMap[d.id] = {
                    distributor_id: d.id,
                    distributor_name: d.name || d.username,
                    distributed_qty: 0,
                    sold_qty: 0,
                    return_qty: 0,
                    amount_due: 0
                };
            });

            (this.dashboardTransactions || []).forEach(t => {
                if (t.distributor_id && distMap[t.distributor_id]) {
                    const item = distMap[t.distributor_id];
                    item.distributed_qty += (t.quantity + t.return_qty);
                    item.sold_qty += (t.quantity - t.return_qty);
                    item.return_qty += t.return_qty;
                    item.amount_due += (t.quantity - t.return_qty) * t.product_price;
                }
            });

            let results = Object.values(distMap).map(item => {
                const key = `${this.setoranDate}_${item.distributor_id}`;
                const saved = this.setorans[key] || {};
                const amountPaid = saved.amount_paid !== undefined ? saved.amount_paid : 0;
                const status = saved.status || (amountPaid >= item.amount_due && item.amount_due > 0 ? 'lunas' : amountPaid > 0 ? 'sebagian' : 'belum');

                return {
                    ...item,
                    setoran_date: this.setoranDate,
                    amount_paid: amountPaid,
                    status: status,
                    notes: saved.notes || ''
                };
            });

            if (this.setoranSearch) {
                const q = this.setoranSearch.toLowerCase();
                results = results.filter(r => r.distributor_name.toLowerCase().includes(q));
            }

            return results;
        },

        openSetoranModal(item) {
            this.setoranForm = {
                distributor_id: item.distributor_id,
                distributor_name: item.distributor_name,
                setoran_date: item.setoran_date || this.setoranDate,
                amount_due: item.amount_due,
                amount_paid: item.amount_paid !== undefined ? item.amount_paid : item.amount_due,
                status: item.status || 'lunas',
                notes: item.notes || ''
            };
            this.showSetoranModal = true;
        },

        async saveSetoran() {
            this.savingSetoran = true;
            const key = `${this.setoranForm.setoran_date}_${this.setoranForm.distributor_id}`;
            this.setorans[key] = {
                distributor_id: this.setoranForm.distributor_id,
                setoran_date: this.setoranForm.setoran_date,
                amount_due: this.setoranForm.amount_due,
                amount_paid: Number(this.setoranForm.amount_paid),
                status: this.setoranForm.status,
                notes: this.setoranForm.notes,
                updated_at: new Date().toISOString()
            };

            localStorage.setItem('edarin_setorans', JSON.stringify(this.setorans));

            this.api('/setorans', {
                method: 'POST',
                body: JSON.stringify(this.setoranForm)
            }).catch(() => {});

            this.savingSetoran = false;
            this.showSetoranModal = false;
            await this.loadStats();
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
                const popupContent = '<strong>' + store.name + '</strong><br>Rata-rata Jualan: Rp ' + store.daily_avg_sales.toLocaleString('id-ID') + '<br>Retur: ' + parseFloat(store.avg_return_pct).toFixed(2) + '%';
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
