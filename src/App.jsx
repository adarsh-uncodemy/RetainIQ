
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Papa from 'papaparse';
import {
  Activity, AlertCircle, ArrowRight, Bell, BrainCircuit, Check, CheckCircle2,
  ChevronDown, ChevronRight, CircleHelp, Clock3, Download, FileBarChart,
  FileUp, LayoutDashboard, Lightbulb, Menu, MessageSquare, MoreHorizontal,
  Plus, Search, Send, Settings, ShieldCheck, Sparkles, Target, Trash2,
  TrendingDown, Users, Wallet, X, Zap
} from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import { makeSeedCustomers } from './data/seed';
import { getStrategy, money, scoreCustomer } from './utils/engine';

const STORAGE_KEY = 'retainiQ_customers_v1';

const WORKSPACES = [
  { name: 'Acme Corporation', initials: 'AC', description: 'Growth workspace' },
  { name: 'Northstar Labs', initials: 'NL', description: 'Product workspace' },
  { name: 'Orbit Studio', initials: 'OS', description: 'Demo workspace' }
];

const NAV = [
  {
    label: 'Workspace',
    items: [
      ['Overview', LayoutDashboard],
      ['Customers', Users],
      ['Churn prediction', BrainCircuit],
      ['Retention strategies', Target]
    ]
  },
  {
    label: 'Insights',
    items: [
      ['Segments', Activity],
      ['Reports & analytics', FileBarChart],
      ['AI assistant', MessageSquare]
    ]
  },
  {
    label: 'Manage',
    items: [['Settings', Settings]]
  }
];

const RISK_COLORS = {
  High: '#e46f65',
  Medium: '#d99b3b',
  Low: '#20a779'
};

const EMPTY_FORM = {
  name: '',
  email: '',
  plan: 'Growth',
  monthlySpend: 999,
  lastActiveDays: 7,
  completion: 50,
  complaints: 0,
  tenureMonths: 6,
  paymentFailures: 0,
  satisfaction: 4,
  source: 'Organic',
  city: 'Delhi',
  status: 'Active'
};

function App() {
  const [customers, setCustomers] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : makeSeedCustomers();
    } catch {
      return makeSeedCustomers();
    }
  });

  const [page, setPage] = useState('Overview');
  const [query, setQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('All risks');
  const [planFilter, setPlanFilter] = useState('All plans');

  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [activeWorkspace, setActiveWorkspace] = useState(WORKSPACES[0].name);

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [dark, setDark] = useState(false);
  const [trendPeriod, setTrendPeriod] = useState('Monthly');
  const [datePeriod, setDatePeriod] = useState('Last 30 days');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState('');

  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! I’m your retention copilot. Ask me about churn risk, customer segments, revenue exposure, or practical save strategies.'
    }
  ]);

  const fileRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    if (!toast) return undefined;

    const timer = window.setTimeout(() => setToast(''), 2800);

    return () => window.clearTimeout(timer);
  }, [toast]);

  const enriched = useMemo(
    () => customers.map(customer => ({
      ...customer,
      ...scoreCustomer(customer)
    })),
    [customers]
  );

  const stats = useMemo(() => {
    const high = enriched.filter(customer => customer.risk === 'High');
    const medium = enriched.filter(customer => customer.risk === 'Medium');
    const low = enriched.length - high.length - medium.length;

    const revenue = high.reduce(
      (total, customer) => total + Number(customer.monthlySpend || 0),
      0
    );

    const totalSpend = customers.reduce(
      (total, customer) => total + Number(customer.monthlySpend || 0),
      0
    );

    return {
      total: customers.length,
      high: high.length,
      medium: medium.length,
      low,
      churn: customers.length
        ? Math.round((high.length / customers.length) * 100)
        : 0,
      revenue,
      avg: customers.length
        ? Math.round(totalSpend / customers.length)
        : 0
    };
  }, [customers, enriched]);

  const visible = useMemo(() => enriched.filter(customer => {
    const searchable =
      `${customer.name} ${customer.email} ${customer.id}`.toLowerCase();

    const matchesQuery = searchable.includes(query.toLowerCase());
    const matchesRisk =
      riskFilter === 'All risks' || customer.risk === riskFilter;
    const matchesPlan =
      planFilter === 'All plans' || customer.plan === planFilter;

    return matchesQuery && matchesRisk && matchesPlan;
  }), [enriched, query, riskFilter, planFilter]);

  const trend = useMemo(() => {
    const base = Math.min(95, Math.max(5, stats.churn || 12));

    const periods = {
      Daily: [
        ['9 AM', -5],
        ['11 AM', -3],
        ['1 PM', 0],
        ['3 PM', 2],
        ['5 PM', 1],
        ['7 PM', 3]
      ],
      Weekly: [
        ['W1', -7],
        ['W2', -3],
        ['W3', 2],
        ['W4', 0]
      ],
      Monthly: [
        ['Jun', -4],
        ['Jul', -2],
        ['Aug', -5],
        ['Sep', 3],
        ['Oct', 0],
        ['Nov', 2]
      ],
      Quarterly: [
        ['Q1', -6],
        ['Q2', -2],
        ['Q3', 1],
        ['Q4', 2]
      ]
    };

    return periods[trendPeriod].map(([label, offset], index) => ({
      month: label,
      rate: Math.max(
        0,
        Math.min(
          100,
          Math.round(
            base +
            (index === periods[trendPeriod].length - 1 ? 0 : offset)
          )
        )
      )
    }));
  }, [trendPeriod, stats.churn]);

  const riskData = [
    { name: 'Low risk', value: stats.low, color: RISK_COLORS.Low },
    { name: 'Medium risk', value: stats.medium, color: RISK_COLORS.Medium },
    { name: 'High risk', value: stats.high, color: RISK_COLORS.High }
  ];

  const planData = ['Starter', 'Growth', 'Premium', 'Enterprise'].map(plan => ({
    plan,
    count: customers.filter(customer => customer.plan === plan).length
  }));

  const highRisk = [...enriched]
    .filter(customer => customer.risk === 'High')
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  function notify(message) {
    setToast(message);
  }

  // Main sidebar navigation
  function navigate(nextPage) {
    setPage(nextPage);
    setMobileOpen(false);
    setSelected(null);
    setProfileMenuOpen(false);
    setWorkspaceOpen(false);
    setNotificationsOpen(false);
  }

  // Workspace dropdown functionality
  function switchWorkspace(name) {
    const sameWorkspace = name === activeWorkspace;

    setActiveWorkspace(name);
    setWorkspaceOpen(false);
    setQuery('');
    setRiskFilter('All risks');
    setPlanFilter('All plans');
    setSelected(null);
    setPage('Overview');
    setMobileOpen(false);

    notify(
      sameWorkspace
        ? `${name} is already active`
        : `Switched to ${name}`
    );
  }

  // Add customer
  function openAdd() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  }

  // Edit customer
  function openEdit(customer) {
    setEditingId(customer.id);
    setForm({ ...EMPTY_FORM, ...customer });
    setModalOpen(true);
  }

  function saveCustomer(event) {
    event.preventDefault();

    if (!form.name.trim() || !form.email.trim()) {
      notify('Name and email are required');
      return;
    }

    if (editingId) {
      setCustomers(current =>
        current.map(customer =>
          customer.id === editingId
            ? { ...form, id: editingId }
            : customer
        )
      );

      notify('Customer updated successfully');
    } else {
      const customer = {
        ...form,
        id: `CUS-${Date.now().toString().slice(-7)}`,
        joined: new Date().toISOString().slice(0, 10)
      };

      setCustomers(current => [customer, ...current]);
      notify('Customer added successfully');
    }

    setModalOpen(false);
  }

  function deleteCustomer(id) {
    if (!window.confirm('Delete this customer from your local workspace?')) {
      return;
    }

    setCustomers(current =>
      current.filter(customer => customer.id !== id)
    );

    if (selected?.id === id) {
      setSelected(null);
    }

    notify('Customer deleted');
  }

  // Export customers and prediction scores
  function exportCSV(rows = visible) {
    const fields = [
      'id', 'name', 'email', 'plan', 'monthlySpend',
      'lastActiveDays', 'completion', 'complaints',
      'tenureMonths', 'paymentFailures', 'satisfaction',
      'risk', 'score'
    ];

    const csv = [
      fields.join(','),
      ...rows.map(customer =>
        fields.map(field =>
          JSON.stringify(customer[field] ?? '')
        ).join(',')
      )
    ].join('\n');

    const url = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    );

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'retainiQ-customer-report.csv';
    anchor.click();

    URL.revokeObjectURL(url);
    notify('CSV report exported');
  }

  // Import customers from CSV
  function importCSV(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,

      complete: result => {
        const rows = result.data.map((row, index) => ({
          id: row.id || `CSV-${Date.now()}-${index}`,
          name: row.name || row.customer_name || 'Unnamed customer',
          email: row.email || `customer${index}@imported.local`,
          plan: row.plan || 'Growth',
          monthlySpend: Number(row.monthlySpend ?? row.monthly_spend ?? 999),
          lastActiveDays: Number(row.lastActiveDays ?? row.last_active_days ?? 7),
          completion: Number(row.completion ?? row.completion_rate ?? 50),
          complaints: Number(row.complaints ?? 0),
          tenureMonths: Number(row.tenureMonths ?? row.tenure_months ?? 6),
          paymentFailures: Number(row.paymentFailures ?? row.payment_failures ?? 0),
          satisfaction: Number(row.satisfaction ?? 4),
          source: row.source || 'Imported',
          city: row.city || '—',
          status: row.status || 'Active',
          joined: row.joined || new Date().toISOString().slice(0, 10)
        }));

        if (rows.length) {
          setCustomers(current => [...rows, ...current]);
          notify(`${rows.length} customers imported`);
        } else {
          notify('No usable rows found in CSV');
        }
      },

      error: () => notify('Could not read this CSV file')
    });

    event.target.value = '';
  }

  // Frontend business assistant
  function sendChat(event) {
    event.preventDefault();

    if (!chatInput.trim()) return;

    const question = chatInput.trim();

    setMessages(current => [
      ...current,
      { role: 'user', text: question }
    ]);

    const normalized = question.toLowerCase();
    let answer;

    if (
      normalized.includes('high') ||
      normalized.includes('risk')
    ) {
      answer = `There are ${stats.high} high-risk customers. The highest priority is ${highRisk[0]?.name || 'not available'} with a ${highRisk[0]?.score || 0}% risk score. Start with a personal check-in and resolve any open support issues.`;
    } else if (
      normalized.includes('revenue') ||
      normalized.includes('money')
    ) {
      answer = `Estimated monthly revenue exposed to high-risk customers is ${money(stats.revenue)} across ${stats.high} accounts. This is an exposure estimate, not a guaranteed loss.`;
    } else if (
      normalized.includes('why') ||
      normalized.includes('reason')
    ) {
      answer = 'Common churn signals include long inactivity, low product completion, repeated support complaints, payment failures, and low satisfaction. Open Churn prediction to inspect each customer’s specific signals.';
    } else if (
      normalized.includes('strategy') ||
      normalized.includes('save') ||
      normalized.includes('retain')
    ) {
      answer = 'Prioritize high-risk customers first. Combine a helpful re-engagement message, guided onboarding for low usage, rapid support escalation for complaints, and billing help for failed payments. Assign an owner and review the result in 7 days.';
    } else {
      answer = `Your workspace has ${stats.total} customers: ${stats.high} high risk, ${stats.medium} medium risk, and ${stats.low} low risk. Try asking about high-risk customers, revenue at risk, churn reasons, or retention strategies.`;
    }

    window.setTimeout(() => {
      setMessages(current => [
        ...current,
        { role: 'assistant', text: answer }
      ]);
    }, 180);

    setChatInput('');
  }

  return (
    <div className={`app-shell ${dark ? 'dark-mode' : ''}`}>

      {/* SIDEBAR */}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>

        <div className="brand">
          <div className="brand-mark">
            <Activity size={21} />
          </div>

          <div>
            <strong>retain<span>IQ</span></strong>
            <small>CHURN INTELLIGENCE</small>
          </div>

          <button
            className="mobile-close icon-btn"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        {/* WORKSPACE SWITCHER */}
        <div className="workspace-wrap">

          <button
            type="button"
            className={`workspace-switch ${workspaceOpen ? 'is-open' : ''}`}
            aria-expanded={workspaceOpen}
            aria-haspopup="menu"
            onClick={() => {
              setWorkspaceOpen(open => !open);
              setProfileMenuOpen(false);
            }}
          >
            <div className="workspace-avatar">
              {WORKSPACES.find(item => item.name === activeWorkspace)?.initials || 'AC'}
            </div>

            <div className="workspace-name">
              <b>{activeWorkspace}</b>
              <small>
                {WORKSPACES.find(item => item.name === activeWorkspace)?.description || 'Growth workspace'}
              </small>
            </div>

            <ChevronDown size={15} />
          </button>

          {workspaceOpen && (
            <div className="workspace-menu" role="menu">
              <span className="workspace-menu-label">SWITCH WORKSPACE</span>

              {WORKSPACES.map(workspace => (
                <button
                  type="button"
                  role="menuitem"
                  key={workspace.name}
                  className={activeWorkspace === workspace.name ? 'selected' : ''}
                  onClick={() => switchWorkspace(workspace.name)}
                >
                  <span className="workspace-option-avatar">
                    {workspace.initials}
                  </span>

                  <span className="workspace-option-copy">
                    <b>{workspace.name}</b>
                    <small>{workspace.description}</small>
                  </span>

                  {activeWorkspace === workspace.name && (
                    <Check size={15} />
                  )}
                </button>
              ))}

              <div className="workspace-menu-foot">
                Demo workspaces · Local only
              </div>
            </div>
          )}
        </div>

        {/* NAVIGATION */}
        <nav className="side-nav">
          {NAV.map(group => (
            <div className="nav-group" key={group.label}>
              <p>{group.label}</p>

              {group.items.map(([label, Icon]) => (
                <button
                  key={label}
                  className={`nav-item ${page === label ? 'active' : ''}`}
                  onClick={() => navigate(label)}
                >
                  <Icon size={18} />
                  <span>{label}</span>

                  {label === 'Churn prediction' && (
                    <i className="nav-count">{stats.high}</i>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {/* HELP AND PROFILE */}
        <div className="sidebar-bottom">

          <div className="help-card">
            <div className="help-icon">
              <CircleHelp size={18} />
            </div>

            <b>Need a hand?</b>

            <p>
              Explore the workspace guide and learn how to reduce churn.
            </p>

            <button type="button" onClick={() => setHelpOpen(true)}>
              Open guide <ArrowRight size={14} />
            </button>
          </div>

          <div className="profile-wrap">

            {profileMenuOpen && (
              <div className="profile-menu" role="menu">

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setProfileDialogOpen(true);
                  }}
                >
                  <Users size={15} />
                  View profile
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => navigate('Settings')}
                >
                  <Settings size={15} />
                  Workspace settings
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setHelpOpen(true);
                  }}
                >
                  <CircleHelp size={15} />
                  Help & quick guide
                </button>

              </div>
            )}

            <button
              type="button"
              className="profile"
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              onClick={() => {
                setProfileMenuOpen(open => !open);
                setWorkspaceOpen(false);
              }}
            >
              <span className="profile-avatar">SK</span>

              <span className="profile-copy">
                <b>Sahid Khan</b>
                <small>Workspace admin</small>
              </span>

              <MoreHorizontal size={19} />
            </button>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <div className="scrim" onClick={() => setMobileOpen(false)} />
      )}

      {/* MAIN AREA */}
      <main className="main-area">

        <header className="topbar">

          <div className="top-left">
            <button
              className="icon-btn mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>

            <span className="breadcrumb">Workspace</span>
            <ChevronRight size={14} />
            <b>{page}</b>
          </div>

          <div className="top-actions">

            <div className="search-top">
              <Search size={16} />

              <input
                placeholder="Search anything..."
                value={query}
                onChange={event => setQuery(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter') navigate('Customers');
                }}
              />

              <kbd>⌘ K</kbd>
            </div>

            <button
              className="icon-btn notification-btn"
              onClick={() => setNotificationsOpen(open => !open)}
              aria-label="Notifications"
            >
              <Bell size={18} />
              <i />
            </button>

            <button
              className="top-avatar"
              aria-label="Open profile"
              onClick={() => setProfileDialogOpen(true)}
            >
              SK
            </button>
          </div>

          {notificationsOpen && (
            <div className="notification-pop">
              <b>Notifications</b>
              <p>
                <span className="dot red" />
                {stats.high} customers currently need attention.
              </p>
              <p>
                <span className="dot green" />
                Workspace data is saved locally.
              </p>
              <button onClick={() => setNotificationsOpen(false)}>
                Close
              </button>
            </div>
          )}
        </header>

        <div className="page-content">

          {/* OVERVIEW */}
          {page === 'Overview' && (
            <>
              <PageTitle
                eyebrow="CUSTOMER HEALTH OVERVIEW"
                title="Good afternoon, Sahid ✦"
                desc="Here’s what’s happening with your customers today."
                actions={
                  <>
                    <select
                      value={datePeriod}
                      onChange={event => setDatePeriod(event.target.value)}
                    >
                      <option>Last 30 days</option>
                      <option>Last 7 days</option>
                      <option>Last 90 days</option>
                      <option>All time</option>
                    </select>

                    <button
                      className="btn-primary"
                      onClick={() => navigate('Churn prediction')}
                    >
                      <BrainCircuit size={16} />
                      Run prediction
                      <ArrowRight size={15} />
                    </button>
                  </>
                }
              />

              <div className="metric-grid">
                <Metric
                  icon={Users}
                  label="Total customers"
                  value={stats.total.toLocaleString()}
                  change="Across your workspace"
                  tone="blue"
                />

                <Metric
                  icon={AlertCircle}
                  label="High-risk customers"
                  value={stats.high}
                  change={`${stats.total ? Math.round(stats.high / stats.total * 100) : 0}% of customer base`}
                  tone="red"
                />

                <Metric
                  icon={TrendingDown}
                  label="Churn risk rate"
                  value={`${stats.churn}%`}
                  change="High-risk share · live estimate"
                  tone="amber"
                />

                <Metric
                  icon={Wallet}
                  label="Revenue at risk"
                  value={money(stats.revenue)}
                  change="Monthly spend of high-risk accounts"
                  tone="green"
                />
              </div>

              <div className="dashboard-grid">

                <section className="panel trend-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Churn risk trend</h3>
                      <p>Customer risk rate over time</p>
                    </div>

                    {/* FUNCTIONAL MONTH/PERIOD DROPDOWN */}
                    <div className="trend-period-wrap">
                      <select
                        className="select-lite trend-period-select"
                        aria-label="Choose churn trend period"
                        value={trendPeriod}
                        onChange={event => setTrendPeriod(event.target.value)}
                      >
                        <option value="Daily">Daily</option>
                        <option value="Weekly">Weekly</option>
                        <option value="Monthly">Monthly</option>
                        <option value="Quarterly">Quarterly</option>
                      </select>

                      <ChevronDown
                        className="trend-period-chevron"
                        size={14}
                      />
                    </div>
                  </div>

                  <div className="chart-legend">
                    <span>
                      <i className="legend-dot blue-dot" />
                      Risk rate
                    </span>

                    <span className="muted-legend">
                      {trendPeriod} view · illustrative historical trend
                    </span>
                  </div>

                  <div className="chart-wrap">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={trend}
                        margin={{ top: 10, right: 8, left: -22, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="riskFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop offset="0%" stopColor="#0e9f8c" stopOpacity={0.22} />
                            <stop offset="95%" stopColor="#0e9f8c" stopOpacity={0.01} />
                          </linearGradient>
                        </defs>

                        <CartesianGrid
                          strokeDasharray="3 5"
                          vertical={false}
                          stroke="var(--grid)"
                        />

                        <XAxis
                          dataKey="month"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'var(--muted)', fontSize: 11 }}
                        />

                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'var(--muted)', fontSize: 11 }}
                          tickFormatter={value => `${value}%`}
                        />

                        <Tooltip
                          contentStyle={{
                            borderRadius: 12,
                            border: '1px solid var(--border)',
                            background: 'var(--surface)',
                            color: 'var(--text)'
                          }}
                          formatter={value => [`${value}%`, 'Risk rate']}
                        />

                        <Area
                          type="monotone"
                          dataKey="rate"
                          stroke="#0e9f8c"
                          strokeWidth={2.5}
                          fill="url(#riskFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <section className="panel distribution-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Customer risk distribution</h3>
                      <p>Current customer health</p>
                    </div>

                    <button
                      className="icon-btn"
                      onClick={() => navigate('Churn prediction')}
                    >
                      <MoreHorizontal size={19} />
                    </button>
                  </div>

                  <div className="donut-wrap">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={riskData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={62}
                          outerRadius={83}
                          paddingAngle={4}
                          stroke="none"
                        >
                          {riskData.map(item => (
                            <Cell key={item.name} fill={item.color} />
                          ))}
                        </Pie>

                        <Tooltip formatter={(value, name) => [value, name]} />
                      </PieChart>
                    </ResponsiveContainer>

                    <div className="donut-center">
                      <b>{stats.total}</b>
                      <span>Customers</span>
                    </div>
                  </div>

                  <div className="risk-legend">
                    {riskData.map(item => (
                      <div key={item.name}>
                        <span>
                          <i style={{ background: item.color }} />
                          {item.name}
                        </span>
                        <b>{item.value}</b>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <div className="lower-grid">
                <section className="panel priority-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Customers to prioritize</h3>
                      <p>Accounts with the highest churn probability</p>
                    </div>

                    <button
                      className="text-link"
                      onClick={() => navigate('Churn prediction')}
                    >
                      View all <ArrowRight size={14} />
                    </button>
                  </div>

                  <CustomerTable
                    rows={highRisk}
                    onSelect={setSelected}
                    compact
                  />
                </section>

                <section className="panel plan-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Customers by plan</h3>
                      <p>Distribution across subscriptions</p>
                    </div>
                  </div>

                  <div className="bar-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={planData}
                        margin={{ top: 8, right: 0, left: -25, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 5"
                          vertical={false}
                          stroke="var(--grid)"
                        />
                        <XAxis
                          dataKey="plan"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'var(--muted)', fontSize: 10 }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'var(--muted)', fontSize: 10 }}
                        />
                        <Tooltip />
                        <Bar
                          dataKey="count"
                          fill="#13a58f"
                          radius={[6, 6, 0, 0]}
                          barSize={27}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="plan-foot">
                    <span>
                      <i className="legend-dot blue-dot" />
                      Customer count
                    </span>
                    <b>{customers.length} total</b>
                  </div>
                </section>
              </div>
            </>
          )}

          {/* CUSTOMERS */}
          {page === 'Customers' && (
            <>
              <PageTitle
                eyebrow="CUSTOMER DIRECTORY"
                title="Customers"
                desc="Manage customer profiles, monitor health, and take action."
                actions={
                  <>
                    <button
                      className="btn-secondary"
                      onClick={() => fileRef.current?.click()}
                    >
                      <FileUp size={16} /> Import CSV
                    </button>

                    <button className="btn-primary" onClick={openAdd}>
                      <Plus size={16} /> Add customer
                    </button>
                  </>
                }
              />

              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                hidden
                onChange={importCSV}
              />

              <div className="mini-stats">
                <span><b>{stats.total}</b> Total customers</span>
                <span><b className="red-text">{stats.high}</b> High risk</span>
                <span><b className="green-text">{stats.low}</b> Healthy</span>
              </div>

              <section className="panel table-panel">
                <div className="table-toolbar">
                  <div className="table-search">
                    <Search size={16} />
                    <input
                      placeholder="Search name, email or ID..."
                      value={query}
                      onChange={event => setQuery(event.target.value)}
                    />
                  </div>

                  <div className="filters">
                    <select
                      value={riskFilter}
                      onChange={event => setRiskFilter(event.target.value)}
                    >
                      <option>All risks</option>
                      <option>High</option>
                      <option>Medium</option>
                      <option>Low</option>
                    </select>

                    <select
                      value={planFilter}
                      onChange={event => setPlanFilter(event.target.value)}
                    >
                      <option>All plans</option>
                      <option>Starter</option>
                      <option>Growth</option>
                      <option>Premium</option>
                      <option>Enterprise</option>
                    </select>

                    <button
                      className="btn-secondary small-btn"
                      onClick={() => exportCSV(visible)}
                    >
                      <Download size={15} /> Export
                    </button>
                  </div>
                </div>

                <CustomerTable
                  rows={visible}
                  onSelect={setSelected}
                  onEdit={openEdit}
                  onDelete={deleteCustomer}
                />

                <div className="table-footer">
                  Showing <b>{visible.length}</b> of <b>{customers.length}</b> customers
                  <span>Data stored in this browser</span>
                </div>
              </section>
            </>
          )}

          {/* CHURN PREDICTION */}
          {page === 'Churn prediction' && (
            <>
              <PageTitle
                eyebrow="PREDICTIVE INTELLIGENCE"
                title="Churn prediction"
                desc="Identify at-risk customers before they decide to leave."
                actions={
                  <button
                    className="btn-primary"
                    onClick={() => notify('Prediction refreshed for all customers')}
                  >
                    <Zap size={16} /> Run analysis
                  </button>
                }
              />

              <div className="prediction-banner">
                <div className="banner-icon"><BrainCircuit size={23} /></div>
                <div>
                  <b>Prediction engine is ready</b>
                  <p>
                    Scores are calculated locally from engagement, satisfaction,
                    support, tenure, and payment signals.
                  </p>
                </div>
                <span className="live-pill"><i />LOCAL ENGINE ACTIVE</span>
              </div>

              <div className="metric-grid three">
                <Metric icon={AlertCircle} label="High risk" value={stats.high} change="Immediate attention recommended" tone="red" />
                <Metric icon={Clock3} label="Medium risk" value={stats.medium} change="Monitor and engage" tone="amber" />
                <Metric icon={ShieldCheck} label="Low risk" value={stats.low} change="Healthy customer signals" tone="green" />
              </div>

              <section className="panel table-panel">
                <div className="panel-head padded-head">
                  <div>
                    <h3>Prediction results</h3>
                    <p>Sorted by highest churn probability</p>
                  </div>

                  <div className="filters">
                    <select
                      value={riskFilter}
                      onChange={event => setRiskFilter(event.target.value)}
                    >
                      <option>All risks</option>
                      <option>High</option>
                      <option>Medium</option>
                      <option>Low</option>
                    </select>

                    <button
                      className="btn-secondary small-btn"
                      onClick={() => exportCSV(enriched)}
                    >
                      <Download size={15} /> Export scores
                    </button>
                  </div>
                </div>

                <CustomerTable
                  rows={[...visible].sort((a, b) => b.score - a.score)}
                  onSelect={setSelected}
                />
              </section>

              <p className="disclaimer">
                <AlertCircle size={14} />
                Scores are heuristic estimates for demonstration, not calibrated
                probabilities or a validated production ML model.
              </p>
            </>
          )}

          {/* RETENTION STRATEGIES */}
          {page === 'Retention strategies' && (
            <>
              <PageTitle
                eyebrow="RETENTION PLAYBOOK"
                title="Retention strategies"
                desc="Turn churn signals into practical, customer-specific save plans."
                actions={
                  <button
                    className="btn-primary"
                    onClick={() => notify('Strategy recommendations refreshed')}
                  >
                    <Sparkles size={16} /> Refresh strategies
                  </button>
                }
              />

              <div className="strategy-intro">
                <div className="strategy-spark"><Sparkles size={22} /></div>
                <div>
                  <b>Your retention action center</b>
                  <p>
                    Recommendations are generated from each customer’s strongest
                    risk signals. Review before contacting customers.
                  </p>
                </div>
              </div>

              <div className="strategy-list">
                {highRisk.length ? (
                  highRisk.map(customer => (
                    <StrategyCard
                      key={customer.id}
                      customer={customer}
                      onSelect={setSelected}
                      onDone={() => notify(`Follow-up marked for ${customer.name}`)}
                    />
                  ))
                ) : (
                  <Empty
                    title="No high-risk customers"
                    text="Your current customer set has no high-risk accounts. Check the prediction page for medium-risk opportunities."
                  />
                )}
              </div>
            </>
          )}

          {/* CUSTOMER SEGMENTS */}
          {page === 'Segments' && (
            <>
              <PageTitle
                eyebrow="AUDIENCE INTELLIGENCE"
                title="Customer segments"
                desc="Understand customer groups by churn risk and behavior."
              />

              <div className="segment-grid">
                {[
                  {
                    name: 'At-risk customers',
                    desc: 'Customers with high churn scores who need immediate attention.',
                    count: stats.high,
                    color: 'red',
                    icon: AlertCircle,
                    filter: 'High'
                  },
                  {
                    name: 'Needs nurturing',
                    desc: 'Customers showing early warning signals. Keep them engaged.',
                    count: stats.medium,
                    color: 'amber',
                    icon: Lightbulb,
                    filter: 'Medium'
                  },
                  {
                    name: 'Healthy advocates',
                    desc: 'Customers with positive engagement and low churn risk.',
                    count: stats.low,
                    color: 'green',
                    icon: ShieldCheck,
                    filter: 'Low'
                  }
                ].map(segment => (
                  <button
                    className="segment-card"
                    key={segment.name}
                    onClick={() => {
                      setRiskFilter(segment.filter);
                      navigate('Customers');
                    }}
                  >
                    <div className={`segment-icon ${segment.color}`}>
                      <segment.icon size={20} />
                    </div>
                    <span>{segment.name}</span>
                    <b>{segment.count}</b>
                    <p>{segment.desc}</p>
                    <small>View segment <ArrowRight size={13} /></small>
                  </button>
                ))}
              </div>

              <section className="panel segment-note">
                <h3>How segments are assigned</h3>
                <p>
                  Low risk: score below 38 · Medium risk: 38–64 · High risk:
                  65 and above. Thresholds are configurable in the scoring logic.
                </p>
              </section>
            </>
          )}

          {/* REPORTS */}
          {page === 'Reports & analytics' && (
            <>
              <PageTitle
                eyebrow="BUSINESS INTELLIGENCE"
                title="Reports & analytics"
                desc="A snapshot of customer health and recurring revenue exposure."
                actions={
                  <button className="btn-primary" onClick={() => exportCSV(enriched)}>
                    <Download size={16} /> Download report
                  </button>
                }
              />

              <div className="metric-grid">
                <Metric icon={Users} label="Customer base" value={stats.total} change="Current local dataset" tone="blue" />
                <Metric icon={Wallet} label="Avg. monthly spend" value={money(stats.avg)} change="Across all customers" tone="green" />
                <Metric icon={TrendingDown} label="High-risk share" value={`${stats.churn}%`} change="Current calculated risk" tone="amber" />
                <Metric icon={Target} label="Potential monthly exposure" value={money(stats.revenue)} change="High-risk customer spend" tone="red" />
              </div>

              <div className="dashboard-grid">
                <section className="panel trend-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Risk rate trend</h3>
                      <p>Historical sample with current risk snapshot</p>
                    </div>
                  </div>

                  <div className="chart-wrap tall">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trend}>
                        <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--grid)" />
                        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
                        <YAxis tickFormatter={value => `${value}%`} axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
                        <Tooltip />
                        <Area dataKey="rate" stroke="#0e9f8c" fill="#0e9f8c" fillOpacity={0.12} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <section className="panel distribution-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Risk mix</h3>
                      <p>Current distribution</p>
                    </div>
                  </div>

                  <div className="donut-wrap">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={riskData}
                          dataKey="value"
                          innerRadius={60}
                          outerRadius={82}
                          paddingAngle={4}
                        >
                          {riskData.map(item => (
                            <Cell key={item.name} fill={item.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-center">
                      <b>{stats.total}</b>
                      <span>Accounts</span>
                    </div>
                  </div>

                  <div className="risk-legend">
                    {riskData.map(item => (
                      <div key={item.name}>
                        <span>
                          <i style={{ background: item.color }} />
                          {item.name}
                        </span>
                        <b>{item.value}</b>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <div className="panel report-insight">
                <Lightbulb size={20} />
                <div>
                  <b>What this report tells you</b>
                  <p>
                    Revenue at risk is the monthly spend associated with high-risk
                    customers. It is a prioritization metric, not a forecast of
                    certain revenue loss. Export the customer-level report to
                    review individual accounts.
                  </p>
                </div>
              </div>
            </>
          )}

          {/* AI ASSISTANT */}
          {page === 'AI assistant' && (
            <>
              <PageTitle
                eyebrow="RETENTION COPILOT"
                title="AI assistant"
                desc="Ask questions about your customer health and get guided next steps."
              />

              <div className="chat-layout">
                <div className="chat-main panel">
                  <div className="chat-header">
                    <div className="assistant-avatar"><Sparkles size={19} /></div>
                    <div>
                      <b>RetainIQ Copilot</b>
                      <small><i className="online-dot" />Local insights assistant</small>
                    </div>
                    <span className="powered-label">RULE-BASED DEMO</span>
                  </div>

                  <div className="chat-messages">
                    {messages.map((message, index) => (
                      <div
                        className={`chat-message ${message.role}`}
                        key={`${message.role}-${index}`}
                      >
                        <div className="message-avatar">
                          {message.role === 'assistant'
                            ? <Sparkles size={15} />
                            : 'SK'}
                        </div>
                        <div className="message-bubble">{message.text}</div>
                      </div>
                    ))}
                  </div>

                  <div className="suggested-prompts">
                    <span>Try asking</span>
                    {[
                      'Who are my highest-risk customers?',
                      'How much revenue is at risk?',
                      'Why are customers leaving?',
                      'Suggest a retention strategy'
                    ].map(question => (
                      <button key={question} onClick={() => setChatInput(question)}>
                        {question}
                      </button>
                    ))}
                  </div>

                  <form className="chat-input" onSubmit={sendChat}>
                    <input
                      value={chatInput}
                      onChange={event => setChatInput(event.target.value)}
                      placeholder="Ask about your customer data..."
                    />
                    <button className="send-btn" type="submit" aria-label="Send">
                      <Send size={17} />
                    </button>
                  </form>
                </div>

                <aside className="chat-side panel">
                  <h3>Workspace context</h3>
                  <p>Copilot uses the customer records currently stored in this browser.</p>
                  <div><span>Total customers</span><b>{stats.total}</b></div>
                  <div><span>High risk</span><b className="red-text">{stats.high}</b></div>
                  <div><span>Revenue at risk</span><b>{money(stats.revenue)}</b></div>

                  <button
                    className="btn-secondary full-btn"
                    onClick={() => setMessages([
                      { role: 'assistant', text: 'Conversation cleared. What would you like to explore?' }
                    ])}
                  >
                    Clear conversation
                  </button>
                </aside>
              </div>
            </>
          )}

          {/* SETTINGS */}
          {page === 'Settings' && (
            <>
              <PageTitle
                eyebrow="WORKSPACE PREFERENCES"
                title="Settings"
                desc="Manage the local demo experience and your workspace preferences."
              />

              <div className="settings-grid">
                <section className="panel settings-panel">

                  <div className="settings-section">
                    <div className="settings-symbol"><Settings size={19} /></div>
                    <div>
                      <h3>Appearance</h3>
                      <p>Choose how RetainIQ looks on this device.</p>

                      <div className="setting-row">
                        <div>
                          <b>Dark content mode</b>
                          <small>Keep the navigation dark and switch content to a dark surface.</small>
                        </div>

                        <button
                          className={`toggle ${dark ? 'on' : ''}`}
                          onClick={() => setDark(value => !value)}
                          aria-label="Toggle dark content mode"
                        >
                          <i />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="settings-section">
                    <div className="settings-symbol"><Wallet size={19} /></div>
                    <div>
                      <h3>Local data</h3>
                      <p>Your customer records are saved in this browser’s LocalStorage.</p>

                      <div className="setting-row">
                        <div>
                          <b>Stored customer records</b>
                          <small>{customers.length} records currently saved on this device.</small>
                        </div>
                        <button className="btn-secondary small-btn" onClick={() => exportCSV(customers)}>
                          <Download size={14} /> Backup
                        </button>
                      </div>

                      <div className="setting-row">
                        <div>
                          <b>Restore sample data</b>
                          <small>Replace the current data with the original sample customers.</small>
                        </div>
                        <button
                          className="btn-secondary small-btn"
                          onClick={() => {
                            if (window.confirm('Replace all current customers with sample data?')) {
                              setCustomers(makeSeedCustomers());
                              notify('Sample data restored');
                            }
                          }}
                        >
                          Restore
                        </button>
                      </div>

                      <div className="setting-row">
                        <div>
                          <b>Clear all customer data</b>
                          <small>This removes records from this browser only.</small>
                        </div>
                        <button
                          className="btn-danger small-btn"
                          onClick={() => {
                            if (window.confirm('Permanently clear all local customer records?')) {
                              setCustomers([]);
                              notify('Local customer data cleared');
                            }
                          }}
                        >
                          <Trash2 size={14} /> Clear data
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="settings-section">
                    <div className="settings-symbol"><ShieldCheck size={19} /></div>
                    <div>
                      <h3>Privacy & limitations</h3>
                      <p>No backend or remote database is connected. Data stays in this browser unless you export it.</p>
                      <div className="privacy-line"><CheckCircle2 size={15} />No account or password required</div>
                      <div className="privacy-line"><CheckCircle2 size={15} />No customer data sent to an AI API</div>
                      <div className="privacy-line"><AlertCircle size={15} />This is a frontend demonstration, not a production risk model</div>
                    </div>
                  </div>

                </section>

                <section className="panel about-panel">
                  <div className="about-mark"><Activity size={24} /></div>
                  <h3>RetainIQ</h3>
                  <p>Customer churn intelligence workspace</p>
                  <span className="version-tag">VERSION 1.0.0 · FRONTEND DEMO</span>
                  <div className="about-line"><span>Framework</span><b>React + Vite</b></div>
                  <div className="about-line"><span>Prediction</span><b>JavaScript scoring</b></div>
                  <div className="about-line"><span>Persistence</span><b>Browser LocalStorage</b></div>
                </section>
              </div>
            </>
          )}

        </div>

        <footer className="footer">
          <span>© 2026 RetainIQ</span>
          <span>Built for smarter customer retention <b className="footer-heart">✦</b></span>
          <span>Frontend demo · Data stored locally</span>
        </footer>
      </main>

      {/* CUSTOMER DETAIL DRAWER */}
      {selected && (
        <>
          <div className="drawer-scrim" onClick={() => setSelected(null)} />

          <aside className="detail-drawer">
            <div className="drawer-head">
              <div>
                <span className="eyebrow">CUSTOMER PROFILE</span>
                <h2>Customer details</h2>
              </div>
              <button className="icon-btn" onClick={() => setSelected(null)} aria-label="Close customer details">
                <X size={19} />
              </button>
            </div>

            <div className="customer-hero">
              <div className="customer-big-avatar">{initials(selected.name)}</div>
              <h2>{selected.name}</h2>
              <p>{selected.email}</p>
              <RiskBadge risk={selected.risk} />
            </div>

            <div className="score-card">
              <span>Churn risk score</span>
              <strong style={{ color: RISK_COLORS[selected.risk] }}>
                {selected.score}<small>/100</small>
              </strong>
              <div className="score-track">
                <i style={{ width: `${selected.score}%`, background: RISK_COLORS[selected.risk] }} />
              </div>
              <small>Heuristic risk estimate</small>
            </div>

            <div className="detail-facts">
              <Fact label="Customer ID" value={selected.id} />
              <Fact label="Subscription plan" value={selected.plan} />
              <Fact label="Monthly spend" value={money(selected.monthlySpend)} />
              <Fact label="Last active" value={`${selected.lastActiveDays} days ago`} />
              <Fact label="Product completion" value={`${selected.completion}%`} />
              <Fact label="Support complaints" value={selected.complaints} />
              <Fact label="Tenure" value={`${selected.tenureMonths} months`} />
              <Fact label="Satisfaction" value={`${selected.satisfaction}/5`} />
            </div>

            <div className="drawer-section">
              <h3>Risk signals</h3>
              {getStrategy(selected).reasons.map(reason => (
                <p className="signal-line" key={reason}>
                  <AlertCircle size={14} />
                  {reason}
                </p>
              ))}
            </div>

            <div className="drawer-section">
              <h3>Recommended next step</h3>
              <div className="drawer-recommend">
                <Sparkles size={16} />
                <p>{getStrategy(selected).actions[0].detail}</p>
              </div>
            </div>

            <div className="drawer-actions">
              <button className="btn-secondary" onClick={() => { openEdit(selected); setSelected(null); }}>
                Edit customer
              </button>
              <button className="btn-primary" onClick={() => navigate('Retention strategies')}>
                View strategy <ArrowRight size={15} />
              </button>
            </div>
          </aside>
        </>
      )}

      {/* ADD / EDIT CUSTOMER MODAL */}
      {modalOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setModalOpen(false);
          }}
        >
          <form className="customer-modal" onSubmit={saveCustomer}>
            <div className="modal-head">
              <div>
                <span className="eyebrow">CUSTOMER MANAGEMENT</span>
                <h2>{editingId ? 'Edit customer' : 'Add a customer'}</h2>
                <p>Enter customer details to calculate a churn risk score.</p>
              </div>

              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={19} />
              </button>
            </div>

            <div className="form-grid">
              {[
                ['name', 'Full name', 'text'],
                ['email', 'Email address', 'email'],
                ['monthlySpend', 'Monthly spend (₹)', 'number'],
                ['lastActiveDays', 'Days since last active', 'number'],
                ['completion', 'Product completion (%)', 'number'],
                ['complaints', 'Support complaints', 'number'],
                ['tenureMonths', 'Tenure (months)', 'number'],
                ['paymentFailures', 'Payment failures', 'number'],
                ['satisfaction', 'Satisfaction (1–5)', 'number']
              ].map(([key, label, type]) => (
                <label key={key}>
                  {label}
                  <input
                    required={['name', 'email'].includes(key)}
                    type={type}
                    min={type === 'number' ? 0 : undefined}
                    max={key === 'completion' ? 100 : key === 'satisfaction' ? 5 : undefined}
                    value={form[key] ?? ''}
                    onChange={event => setForm(current => ({
                      ...current,
                      [key]: type === 'number'
                        ? Number(event.target.value)
                        : event.target.value
                    }))}
                  />
                </label>
              ))}

              <label>
                Plan
                <select
                  value={form.plan}
                  onChange={event => setForm(current => ({ ...current, plan: event.target.value }))}
                >
                  {['Starter', 'Growth', 'Premium', 'Enterprise'].map(plan => (
                    <option key={plan}>{plan}</option>
                  ))}
                </select>
              </label>

              <label>
                Acquisition source
                <select
                  value={form.source}
                  onChange={event => setForm(current => ({ ...current, source: event.target.value }))}
                >
                  {['Organic', 'Referral', 'Paid Ads', 'Partner', 'Imported'].map(source => (
                    <option key={source}>{source}</option>
                  ))}
                </select>
              </label>

              <label>
                City
                <input
                  value={form.city}
                  onChange={event => setForm(current => ({ ...current, city: event.target.value }))}
                />
              </label>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button className="btn-primary" type="submit">
                <Check size={16} />
                {editingId ? 'Save changes' : 'Add customer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PROFILE MODAL */}
      {profileDialogOpen && (
        <div
          className="profile-dialog-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setProfileDialogOpen(false);
          }}
        >
          <section
            className="profile-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-dialog-title"
          >
            <div className="profile-dialog-head">
              <div>
                <span className="eyebrow">ACCOUNT</span>
                <h2 id="profile-dialog-title">My profile</h2>
              </div>

              <button
                type="button"
                className="icon-btn"
                aria-label="Close profile"
                onClick={() => setProfileDialogOpen(false)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="profile-modal-user">
              <div className="profile-modal-avatar">SK</div>
              <div>
                <h3>Sahid Khan</h3>
                <p>Workspace admin · Local demo profile</p>
              </div>
            </div>

            <div className="profile-modal-row">
              <span>Active workspace</span>
              <b>{activeWorkspace}</b>
            </div>

            <div className="profile-modal-row">
              <span>Account type</span>
              <b>Frontend demo</b>
            </div>

            <p className="profile-modal-note">
              This profile is a local demonstration. No sign-in service or
              account backend is connected.
            </p>

            <div className="profile-modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setProfileDialogOpen(false)}
              >
                Close
              </button>

              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setProfileDialogOpen(false);
                  navigate('Settings');
                }}
              >
                Open settings <ArrowRight size={15} />
              </button>
            </div>
          </section>
        </div>
      )}

      {/* HELP GUIDE MODAL */}
      {helpOpen && (
        <div
          className="guide-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setHelpOpen(false);
          }}
        >
          <section
            className="guide-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="guide-title"
          >
            <div className="guide-modal-head">
              <div className="guide-badge"><CircleHelp size={21} /></div>
              <button className="icon-btn" onClick={() => setHelpOpen(false)} aria-label="Close guide">
                <X size={19} />
              </button>
            </div>

            <span className="eyebrow">RETAINIQ QUICK START</span>
            <h2 id="guide-title">Your churn workspace, made simple.</h2>
            <p className="guide-intro">
              Use these four steps to turn customer signals into practical retention actions.
            </p>

            <div className="guide-steps">
              <div>
                <span>01</span>
                <section>
                  <b>Review the overview</b>
                  <p>Start with customer totals, risk distribution and revenue exposure.</p>
                </section>
              </div>

              <div>
                <span>02</span>
                <section>
                  <b>Find customers at risk</b>
                  <p>Open Churn prediction and inspect the risk score and contributing signals.</p>
                </section>
              </div>

              <div>
                <span>03</span>
                <section>
                  <b>Build a save plan</b>
                  <p>Open Retention strategies for tailored next steps and suggested outreach.</p>
                </section>
              </div>

              <div>
                <span>04</span>
                <section>
                  <b>Track your progress</b>
                  <p>Mark plans as reviewed, export reports and revisit the workspace regularly.</p>
                </section>
              </div>
            </div>

            <div className="guide-modal-actions">
              <button className="btn-secondary" onClick={() => setHelpOpen(false)}>
                Close guide
              </button>
              <button
                className="btn-primary"
                onClick={() => {
                  setHelpOpen(false);
                  navigate('Overview');
                }}
              >
                Go to overview <ArrowRight size={15} />
              </button>
            </div>
          </section>
        </div>
      )}

      {toast && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}

function initials(name = '') {
  return name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase();
}

function Metric({ icon: Icon, label, value, change, tone }) {
  return (
    <div className="metric-card">
      <div className={`metric-icon ${tone}`}><Icon size={19} /></div>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      <div className="metric-change">{change}</div>
    </div>
  );
}

function PageTitle({ eyebrow, title, desc, actions }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      <div className="heading-actions">{actions}</div>
    </div>
  );
}

function RiskBadge({ risk }) {
  return (
    <span className={`risk-badge ${risk.toLowerCase()}`}>
      <i />
      {risk} risk
    </span>
  );
}

function CustomerTable({ rows, onSelect, onEdit, onDelete, compact = false }) {
  return (
    <div className="table-scroll">
      <table className="customer-table">
        <thead>
          <tr>
            <th>Customer</th>
            <th>Plan</th>
            <th>Monthly spend</th>
            <th>Last active</th>
            <th>Churn score</th>
            <th>Risk level</th>
            {!compact && <th>Actions</th>}
          </tr>
        </thead>

        <tbody>
          {rows.length ? (
            rows.map(customer => (
              <tr key={customer.id}>
                <td>
                  <button className="customer-cell" onClick={() => onSelect(customer)}>
                    <span className="table-avatar">{initials(customer.name)}</span>
                    <span>
                      <b>{customer.name}</b>
                      <small>{customer.email}</small>
                    </span>
                  </button>
                </td>

                <td><span className="plan-tag">{customer.plan}</span></td>
                <td className="money-cell">{money(customer.monthlySpend)}</td>
                <td>{customer.lastActiveDays} days ago</td>

                <td>
                  <div className="score-cell">
                    <b>{customer.score}</b>
                    <span>
                      <i style={{
                        width: `${customer.score}%`,
                        background: RISK_COLORS[customer.risk]
                      }} />
                    </span>
                  </div>
                </td>

                <td><RiskBadge risk={customer.risk} /></td>

                {!compact && (
                  <td>
                    <div className="row-actions">
                      <button title="View details" onClick={() => onSelect(customer)}>
                        <ArrowRight size={15} />
                      </button>

                      {onEdit && (
                        <button title="Edit" onClick={() => onEdit(customer)}>
                          <Settings size={15} />
                        </button>
                      )}

                      {onDelete && (
                        <button title="Delete" onClick={() => onDelete(customer.id)}>
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={compact ? 6 : 7}>
                <div className="empty-table">
                  <Users size={22} />
                  <b>No customers found</b>
                  <span>Try changing your search or filters.</span>
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function StrategyCard({ customer, onSelect, onDone }) {
  const strategy = getStrategy(customer);

  return (
    <article className="strategy-card">
      <div className="strategy-card-top">
        <div className="table-avatar">{initials(customer.name)}</div>

        <div className="strategy-customer">
          <b>{customer.name}</b>
          <small>{customer.plan} · {customer.email}</small>
        </div>

        <RiskBadge risk={strategy.risk} />

        <div className="strategy-score">
          {strategy.score}<small>/100</small>
        </div>
      </div>

      <p className="strategy-summary">{strategy.summary}</p>

      <div className="strategy-actions-grid">
        {strategy.actions.slice(0, 3).map((action, index) => (
          <div className="strategy-action" key={action.title}>
            <span>{index + 1}</span>
            <div>
              <b>{action.title}</b>
              <p>{action.detail}</p>
              <small>{action.channel}</small>
            </div>
          </div>
        ))}
      </div>

      <div className="strategy-card-foot">
        <span><Clock3 size={14} />Suggested follow-up: within 7 days</span>
        <div>
          <button className="btn-secondary small-btn" onClick={() => onSelect(customer)}>
            View customer
          </button>
          <button className="btn-primary small-btn" onClick={onDone}>
            <Check size={14} />Mark reviewed
          </button>
        </div>
      </div>
    </article>
  );
}

function Fact({ label, value }) {
  return (
    <div className="fact">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

function Empty({ title, text }) {
  return (
    <div className="empty-state">
      <CheckCircle2 size={28} />
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}

export default App;
