import { useState, useEffect, useMemo, useCallback } from 'react';
import { Users, ShoppingCart, Mail, Phone, Clock, ArrowLeft, RefreshCw, Package, Eye, TrendingUp, Search, X, Repeat, MousePointerClick, MessageCircle, Send, Download, Smartphone, Monitor, Globe, Filter } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatPrice } from '@/lib/format';
interface VisitorCart {
  id: string;
  session_id: string;
  cart_items: Array<{
    product_id: string;
    name: string;
    price: number;
    quantity: number;
    image_url: string;
  }>;
  cart_total: number;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  status: string;
  last_page: string | null;
  visit_count: number;
  products_viewed: Array<{ product_id: string; name: string; viewed_at: string }>;
  created_at: string;
  updated_at: string;
}

interface AppInstall {
  id: string;
  installed_at: string;
  session_id: string | null;
  customer_email: string | null;
  customer_name: string | null;
  platform: string | null;
  device_type: string | null;
  browser: string | null;
  os_version: string | null;
  user_agent: string | null;
  language: string | null;
  screen_resolution: string | null;
  timezone: string | null;
  referrer: string | null;
  install_method: string;
}

interface AdminDashboardProps {
  onNavigate: (page: string) => void;
}

export default function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const [visitors, setVisitors] = useState<VisitorCart[]>([]);
  const [installs, setInstalls] = useState<AppInstall[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [installDeviceFilter, setInstallDeviceFilter] = useState('all');
  const [installOsFilter, setInstallOsFilter] = useState('all');
  const [installBrowserFilter, setInstallBrowserFilter] = useState('all');
  const [selectedVisitor, setSelectedVisitor] = useState<VisitorCart | null>(null);

  const fetchVisitors = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('visitor_carts')
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Failed to load visitors:', error);
    } else if (data) {
      setVisitors(data as VisitorCart[]);
    }
    setLoading(false);
  }, []);

  const fetchInstalls = useCallback(async () => {
    const { data, error } = await supabase
      .from('app_installs')
      .select('*')
      .order('installed_at', { ascending: false });

    if (error) {
      console.error('Failed to load installs:', error);
    } else if (data) {
      setInstalls(data as AppInstall[]);
    }
  }, []);

  useEffect(() => {
    fetchVisitors();
    fetchInstalls();
  }, [fetchVisitors, fetchInstalls]);

  const filtered = visitors.filter((v) => {
    if (statusFilter !== 'all' && v.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (v.customer_name?.toLowerCase().includes(q) ?? false) ||
        (v.customer_email?.toLowerCase().includes(q) ?? false) ||
        (v.customer_phone?.toLowerCase().includes(q) ?? false) ||
        v.session_id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const installDeviceTypes = Array.from(
    new Set(installs.map((i) => i.device_type).filter((d): d is string => Boolean(d)))
  ).sort();
  const installOses = Array.from(
    new Set(installs.map((i) => i.platform).filter((p): p is string => Boolean(p)))
  ).sort();
  const installBrowsers = Array.from(
    new Set(installs.map((i) => i.browser).filter((b): b is string => Boolean(b)))
  ).sort();

  const filteredInstalls = installs.filter((i) => {
    if (installDeviceFilter !== 'all' && (i.device_type || 'unknown') !== installDeviceFilter) return false;
    if (installOsFilter !== 'all' && (i.platform || 'unknown') !== installOsFilter) return false;
    if (installBrowserFilter !== 'all' && (i.browser || 'unknown') !== installBrowserFilter) return false;
    return true;
  });

  const installFiltersActive =
    installDeviceFilter !== 'all' || installOsFilter !== 'all' || installBrowserFilter !== 'all';

  const stats = {
    total: visitors.length,
    browsing: visitors.filter((v) => v.status === 'browsing').length,
    checkout: visitors.filter((v) => v.status === 'checkout').length,
    ordered: visitors.filter((v) => v.status === 'ordered').length,
    withCarts: visitors.filter((v) => v.cart_items && v.cart_items.length > 0).length,
    withInfo: visitors.filter((v) => v.customer_name || v.customer_email).length,
    totalVisits: visitors.reduce((sum, v) => sum + (v.visit_count || 1), 0),
    returning: visitors.filter((v) => (v.visit_count || 1) > 1).length,
    totalViews: visitors.reduce((sum, v) => sum + (v.products_viewed?.length || 0), 0),
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (mins > 0) return `${mins}m ago`;
    return 'just now';
  };

  const statusColors: Record<string, string> = {
    browsing: 'text-[var(--accent-cyan)] border-[var(--accent-cyan)]/30 bg-[var(--accent-cyan)]/10',
    checkout: 'text-[var(--accent-amber)] border-[var(--accent-amber)]/30 bg-[var(--accent-amber)]/10',
    ordered: 'text-[var(--accent-green)] border-[var(--accent-green)]/30 bg-[var(--accent-green)]/10',
  };

  const installChart = useMemo(() => {
    const days: Array<{ key: string; label: string; count: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push({ key: d.toISOString().slice(0, 10), label: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), count: 0 });
    }
    const byKey = new Map(days.map((d) => [d.key, d]));
    for (const install of installs) {
      const entry = byKey.get(new Date(install.installed_at).toISOString().slice(0, 10));
      if (entry) entry.count += 1;
    }
    return days;
  }, [installs]);

  const topViewed = useMemo(() => {
    const tally = new Map<string, { name: string; count: number }>();
    for (const v of visitors) {
      for (const view of v.products_viewed || []) {
        const entry = tally.get(view.product_id) || { name: view.name, count: 0 };
        entry.count += 1;
        tally.set(view.product_id, entry);
      }
    }
    return [...tally.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  }, [visitors]);

  const topCarted = useMemo(() => {
    const tally = new Map<string, { name: string; count: number }>();
    for (const v of visitors) {
      for (const item of v.cart_items || []) {
        const entry = tally.get(item.product_id) || { name: item.name, count: 0 };
        entry.count += item.quantity;
        tally.set(item.product_id, entry);
      }
    }
    return [...tally.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  }, [visitors]);

  const topOrdered = useMemo(() => {
    const tally = new Map<string, { name: string; count: number }>();
    for (const v of visitors) {
      if (v.status !== 'ordered') continue;
      for (const item of v.cart_items || []) {
        const entry = tally.get(item.product_id) || { name: item.name, count: 0 };
        entry.count += item.quantity;
        tally.set(item.product_id, entry);
      }
    }
    return [...tally.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  }, [visitors]);

  const topProductCount = Math.max(
    topViewed[0]?.count || 0,
    topCarted[0]?.count || 0,
    topOrdered[0]?.count || 0,
    1
  );

  const buildWhatsAppLink = (visitor: VisitorCart) => {
    const name = visitor.customer_name || 'there';
    const phone = visitor.customer_phone?.replace(/[^0-9]/g, '') || '';
    if (!phone) return null;

    let message = `Hello ${name}! This is Protech Digital. `;
    if (visitor.cart_items && visitor.cart_items.length > 0) {
      const itemList = visitor.cart_items.map((i) => `${i.name} (Qty: ${i.quantity})`).join(', ');
      message += `We noticed you have ${visitor.cart_items.length} item${visitor.cart_items.length > 1 ? 's' : ''} in your cart: ${itemList}. `;
      message += `Total: ${formatPrice(visitor.cart_total)}. `;
      message += `Is there anything we can help you with to complete your order?`;
    } else if (visitor.products_viewed && visitor.products_viewed.length > 0) {
      const lastViewed = visitor.products_viewed[visitor.products_viewed.length - 1];
      message += `We noticed you were checking out the ${lastViewed.name}. Would you like more information or help placing an order?`;
    } else {
      message += `Thank you for visiting our store. Is there anything we can help you with?`;
    }

    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  };

  const buildEmailLink = (visitor: VisitorCart) => {
    const email = visitor.customer_email;
    if (!email) return null;
    const name = visitor.customer_name || 'there';

    let subject = 'Protech Digital — Following up on your visit';
    let body = `Hello ${name},\n\nThank you for visiting Protech Digital!`;

    if (visitor.cart_items && visitor.cart_items.length > 0) {
      const itemList = visitor.cart_items.map((i) => `  - ${i.name} (Qty: ${i.quantity}) — ${formatPrice(i.price * i.quantity)}`).join('\n');
      subject = 'Protech Digital — Your cart is waiting!';
      body += `\n\nWe noticed you have the following items in your cart:\n\n${itemList}\n\nCart Total: ${formatPrice(visitor.cart_total)}\n\nIs there anything we can help you with to complete your order? We're here to answer any questions you may have.`;
    } else if (visitor.products_viewed && visitor.products_viewed.length > 0) {
      const lastViewed = visitor.products_viewed[visitor.products_viewed.length - 1];
      subject = `Protech Digital — Interested in the ${lastViewed.name}?`;
      body += `\n\nWe noticed you were checking out the ${lastViewed.name}. Would you like more information about this product, or help placing an order? Our team is ready to assist you.`;
    } else {
      body += `\n\nIs there anything we can help you with? Whether you're looking for cutting-edge gadgets or cyber security solutions, our team is here to help.\n\nBest regards,\nThe Protech Digital Team`;
    }

    return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  return (
    <div className="min-h-screen pt-20 animate-fade-in">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Eye className="w-5 h-5 text-[var(--accent-cyan)]" />
              <span className="text-sm font-mono text-[var(--accent-cyan)] uppercase tracking-wider">Admin Panel</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight font-display">
              Visitor <span className="gradient-text-cyan">Analytics</span>
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => { fetchVisitors(); fetchInstalls(); }}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--border-light)] text-sm font-medium hover:border-[var(--accent-cyan)]/50 transition-all"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--border-light)] text-sm font-medium hover:border-[var(--accent-cyan)]/50 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Site
            </button>
          </div>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 mb-8">
          {[
            { label: 'Total Visitors', value: stats.total, icon: Users, color: 'cyan' },
            { label: 'Total Visits', value: stats.totalVisits, icon: Repeat, color: 'green' },
            { label: 'Returning', value: stats.returning, icon: TrendingUp, color: 'green' },
            { label: 'Browsing', value: stats.browsing, icon: Eye, color: 'cyan' },
            { label: 'At Checkout', value: stats.checkout, icon: ShoppingCart, color: 'amber' },
            { label: 'Ordered', value: stats.ordered, icon: Package, color: 'green' },
            { label: 'Products Viewed', value: stats.totalViews, icon: MousePointerClick, color: 'cyan' },
            { label: 'With Carts', value: stats.withCarts, icon: ShoppingCart, color: 'cyan' },
            { label: 'App Installs', value: installs.length, icon: Download, color: 'green' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-card)]"
            >
              <stat.icon className={`w-5 h-5 text-[var(--accent-${stat.color})] mb-2`} />
              <div className="text-2xl font-bold font-mono">{stat.value}</div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Product demand charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
          {[
            { title: 'Most Viewed', subtitle: 'Product detail pages opened', data: topViewed, barClass: 'bg-[var(--accent-cyan)]' },
            { title: 'Most Added to Cart', subtitle: 'Times placed in any cart', data: topCarted, barClass: 'bg-[var(--accent-amber)]' },
            { title: 'Most Demanded', subtitle: 'Quantity on completed orders', data: topOrdered, barClass: 'bg-[var(--accent-green)]' },
          ].map((chart) => (
            <div key={chart.title} className="p-5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)]">
              <h3 className="font-semibold">{chart.title}</h3>
              <p className="text-xs text-[var(--text-muted)] mb-4">{chart.subtitle}</p>
              {chart.data.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] py-6 text-center">No data yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {chart.data.map((entry, index) => (
                    <div key={entry.name}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="truncate pr-2 font-medium">{index + 1}. {entry.name}</span>
                        <span className="font-mono text-[var(--text-muted)]">{entry.count}</span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${chart.barClass} transition-all duration-500`}
                          style={{ width: `${Math.max((entry.count / topProductCount) * 100, 4)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, phone..."
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--accent-cyan)]/50 transition-colors"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex gap-2">
            {['all', 'browsing', 'checkout', 'ordered'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${
                  statusFilter === s
                    ? 'gradient-cyan text-black'
                    : 'border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--accent-cyan)]/40'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Visitors table */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-20 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] shimmer" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-xl text-[var(--text-secondary)]">No visitors found.</p>
            <p className="text-sm text-[var(--text-muted)] mt-2">Visitor data will appear here as people browse your site.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((visitor) => (
              <div
                key={visitor.id}
                onClick={() => setSelectedVisitor(visitor)}
                className="group flex items-center gap-4 p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--accent-cyan)]/40 cursor-pointer transition-all"
              >
                {/* Avatar / status */}
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 rounded-full border border-[var(--border-light)] bg-[var(--bg-elevated)] flex items-center justify-center">
                    <Users className="w-5 h-5 text-[var(--text-muted)]" />
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">
                      {visitor.customer_name || 'Anonymous Visitor'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${statusColors[visitor.status] || statusColors.browsing}`}>
                      {visitor.status}
                    </span>
                    {(visitor.visit_count || 1) > 1 && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border border-[var(--accent-green)]/30 bg-[var(--accent-green)]/10 text-[var(--accent-green)]">
                        <Repeat className="w-3 h-3" />
                        {visitor.visit_count} visits
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-xs text-[var(--text-muted)]">
                    {visitor.customer_email && (
                      <span className="flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        {visitor.customer_email}
                      </span>
                    )}
                    {visitor.customer_phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {visitor.customer_phone}
                      </span>
                    )}
                    {!visitor.customer_email && !visitor.customer_phone && (
                      <span className="font-mono">{visitor.session_id.slice(0, 20)}...</span>
                    )}
                  </div>
                </div>

                {/* Cart + views info */}
                <div className="hidden sm:flex flex-col items-end gap-1">
                  {visitor.cart_items && visitor.cart_items.length > 0 ? (
                    <>
                      <span className="flex items-center gap-1.5 text-sm font-medium">
                        <ShoppingCart className="w-4 h-4 text-[var(--accent-cyan)]" />
                        {visitor.cart_items.reduce((sum, i) => sum + i.quantity, 0)} items
                      </span>
                      <span className="text-sm font-bold gradient-text-cyan">{formatPrice(visitor.cart_total)}</span>
                    </>
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">Empty cart</span>
                  )}
                  {visitor.products_viewed && visitor.products_viewed.length > 0 && (
                    <span className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
                      <MousePointerClick className="w-3 h-3" />
                      {visitor.products_viewed.length} views
                    </span>
                  )}
                </div>

                {/* Quick contact buttons */}
                <div className="hidden lg:flex items-center gap-2 flex-shrink-0">
                  {visitor.customer_phone && (
                    <a
                      href={buildWhatsAppLink(visitor) || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="p-2 rounded-lg border border-[var(--accent-green)]/30 bg-[var(--accent-green)]/10 text-[var(--accent-green)] hover:bg-[var(--accent-green)]/20 transition-all"
                      title={`WhatsApp ${visitor.customer_name || visitor.customer_phone}`}
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  )}
                  {visitor.customer_email && (
                    <a
                      href={buildEmailLink(visitor) || '#'}
                      onClick={(e) => e.stopPropagation()}
                      className="p-2 rounded-lg border border-[var(--accent-cyan)]/30 bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)] hover:bg-[var(--accent-cyan)]/20 transition-all"
                      title={`Email ${visitor.customer_email}`}
                    >
                      <Mail className="w-4 h-4" />
                    </a>
                  )}
                </div>

                {/* Last active */}
                <div className="hidden md:flex flex-col items-end gap-0.5 flex-shrink-0">
                  <span className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
                    <Clock className="w-3 h-3" />
                    {formatTime(visitor.updated_at)}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">{visitor.last_page}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* App Installs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="flex items-center gap-2 mb-4 mt-8">
          <Download className="w-5 h-5 text-[var(--accent-cyan)]" />
          <h2 className="text-xl font-bold font-display">
            App <span className="gradient-text-cyan">Installs</span>
          </h2>
          <span className="text-sm text-[var(--text-muted)]">
            ({installFiltersActive ? `${filteredInstalls.length} of ${installs.length}` : installs.length})
          </span>
        </div>

        {/* Daily installs chart */}
        {installs.length > 0 && (
          <div className="p-5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] mb-4">
            <h3 className="font-semibold">Downloads per day</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">App installs over the last 14 days</p>
            <div className="flex items-end gap-1.5 h-36">
              {installChart.map((day) => {
                const max = Math.max(...installChart.map((d) => d.count), 1);
                return (
                  <div key={day.key} className="flex-1 flex flex-col items-center gap-1 group relative min-w-0">
                    <div
                      className="w-full rounded-t gradient-cyan transition-all duration-500 min-h-[3px]"
                      style={{ height: `${Math.max((day.count / max) * 100, 3)}%` }}
                    />
                    <span className="text-[9px] text-[var(--text-muted)] whitespace-nowrap overflow-hidden">
                      {day.label.split(' ')[0]}
                    </span>
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border)] text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                      {day.label}: {day.count} install{day.count !== 1 ? 's' : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {installs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-[var(--text-muted)]" />
            <select
              value={installDeviceFilter}
              onChange={(e) => setInstallDeviceFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--accent-cyan)]/50 transition-colors"
            >
              <option value="all">All device types</option>
              {installDeviceTypes.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select
              value={installOsFilter}
              onChange={(e) => setInstallOsFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--accent-cyan)]/50 transition-colors"
            >
              <option value="all">All operating systems</option>
              {installOses.map((os) => (
                <option key={os} value={os}>{os}</option>
              ))}
            </select>
            <select
              value={installBrowserFilter}
              onChange={(e) => setInstallBrowserFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--accent-cyan)]/50 transition-colors"
            >
              <option value="all">All browsers</option>
              {installBrowsers.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            {installFiltersActive && (
              <button
                onClick={() => {
                  setInstallDeviceFilter('all');
                  setInstallOsFilter('all');
                  setInstallBrowserFilter('all');
                }}
                className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                <X className="w-4 h-4" />
                Clear filters
              </button>
            )}
          </div>
        )}

        {loading ? (
          <div className="h-24 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] shimmer" />
        ) : installs.length === 0 ? (
          <div className="text-center py-12 rounded-xl border border-[var(--border)] bg-[var(--bg-card)]">
            <Smartphone className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
            <p className="text-[var(--text-secondary)]">No app installs yet.</p>
            <p className="text-sm text-[var(--text-muted)] mt-1">Installs are recorded when someone adds the app to their device.</p>
          </div>
        ) : filteredInstalls.length === 0 ? (
          <div className="text-center py-12 rounded-xl border border-[var(--border)] bg-[var(--bg-card)]">
            <p className="text-[var(--text-secondary)]">No installs match these filters.</p>
            <button
              onClick={() => {
                setInstallDeviceFilter('all');
                setInstallOsFilter('all');
                setInstallBrowserFilter('all');
              }}
              className="mt-3 px-4 py-2 rounded-lg border border-[var(--border-light)] text-sm font-medium hover:border-[var(--accent-cyan)]/50 transition-all"
            >
              Clear filters
            </button>
          </div>
        ) :(
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-left text-xs uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="px-4 py-3 font-medium">Date &amp; Time</th>
                    <th className="px-4 py-3 font-medium">Device</th>
                    <th className="px-4 py-3 font-medium hidden md:table-cell">Browser</th>
                    <th className="px-4 py-3 font-medium hidden lg:table-cell">Screen</th>
                    <th className="px-4 py-3 font-medium hidden lg:table-cell">Language</th>
                    <th className="px-4 py-3 font-medium hidden md:table-cell">Installed By</th>
                    <th className="px-4 py-3 font-medium">Visitor</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInstalls.map((install) => (
                    <tr
                      key={install.id}
                      className="border-b border-[var(--border)] last:border-b-0 hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-medium">
                          {new Date(install.installed_at).toLocaleDateString(undefined, {
                            year: 'numeric', month: 'short', day: 'numeric',
                          })}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] font-mono">
                          {new Date(install.installed_at).toLocaleTimeString(undefined, {
                            hour: '2-digit', minute: '2-digit', second: '2-digit',
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {install.device_type === 'desktop' ? (
                            <Monitor className="w-4 h-4 text-[var(--text-muted)]" />
                          ) : (
                            <Smartphone className="w-4 h-4 text-[var(--text-muted)]" />
                          )}
                          <div>
                            <div className="font-medium capitalize">
                              {install.device_type || 'Unknown'}
                            </div>
                            <div className="text-xs text-[var(--text-muted)]">
                              {install.platform || 'Unknown'}{install.os_version ? ` ${install.os_version}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap hidden md:table-cell">
                        {install.browser || 'Unknown'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-xs hidden lg:table-cell">
                        {install.screen_resolution || '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs hidden lg:table-cell">
                        {install.language || '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap hidden md:table-cell">
                        <span className="px-2 py-0.5 rounded-full text-xs border border-[var(--accent-cyan)]/30 bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)]">
                          {install.install_method === 'ios-instructions'
                            ? 'Home screen'
                            : install.install_method === 'button'
                            ? 'Install button'
                            : 'Browser'}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {install.customer_name || install.customer_email ? (
                          <div>
                            <div className="font-medium text-xs">{install.customer_name || '—'}</div>
                            <div className="text-xs text-[var(--text-muted)]">{install.customer_email}</div>
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                            <Globe className="w-3 h-3" />
                            Anonymous
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Detail modal */}
      {selectedVisitor && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setSelectedVisitor(null)}
        >
          <div
            className="max-w-2xl w-full max-h-[85vh] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h2 className="text-lg font-semibold">Visitor Details</h2>
              <button
                onClick={() => setSelectedVisitor(null)}
                className="p-2 rounded-lg hover:bg-white/5 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Contact visitor actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                {selectedVisitor.customer_phone && (
                  <a
                    href={buildWhatsAppLink(selectedVisitor) || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl gradient-green text-black font-semibold hover:opacity-90 transition-opacity"
                  >
                    <MessageCircle className="w-5 h-5" />
                    Message on WhatsApp
                  </a>
                )}
                {selectedVisitor.customer_email && (
                  <a
                    href={buildEmailLink(selectedVisitor) || '#'}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl gradient-cyan text-black font-semibold hover:opacity-90 transition-opacity"
                  >
                    <Send className="w-5 h-5" />
                    Send Email
                  </a>
                )}
                {!selectedVisitor.customer_phone && !selectedVisitor.customer_email && (
                  <div className="flex-1 p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-center text-sm text-[var(--text-muted)]">
                    No contact info available — this visitor hasn't signed in yet
                  </div>
                )}
              </div>
              {/* Contact info */}
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-3">Contact Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
                    <div className="text-xs text-[var(--text-muted)] mb-1">Name</div>
                    <div className="text-sm font-medium">{selectedVisitor.customer_name || 'Not provided'}</div>
                  </div>
                  <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
                    <div className="text-xs text-[var(--text-muted)] mb-1">Email</div>
                    <div className="text-sm font-medium">{selectedVisitor.customer_email || 'Not provided'}</div>
                  </div>
                  <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
                    <div className="text-xs text-[var(--text-muted)] mb-1">Phone</div>
                    <div className="text-sm font-medium">{selectedVisitor.customer_phone || 'Not provided'}</div>
                  </div>
                  <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
                    <div className="text-xs text-[var(--text-muted)] mb-1">Status</div>
                    <div className="text-sm font-medium capitalize">{selectedVisitor.status}</div>
                  </div>
                </div>
              </div>

              {/* Visit stats */}
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-3">Visit Stats</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
                    <div className="text-xs text-[var(--text-muted)] mb-1">Visit Count</div>
                    <div className="text-sm font-medium">
                      <span className="text-2xl font-bold gradient-text-green font-mono">{selectedVisitor.visit_count || 1}</span>
                      <span className="text-[var(--text-muted)] ml-1">time{(selectedVisitor.visit_count || 1) > 1 ? 's' : ''}</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
                    <div className="text-xs text-[var(--text-muted)] mb-1">Products Viewed</div>
                    <div className="text-sm font-medium">
                      <span className="text-2xl font-bold gradient-text-cyan font-mono">{selectedVisitor.products_viewed?.length || 0}</span>
                      <span className="text-[var(--text-muted)] ml-1">product{(selectedVisitor.products_viewed?.length || 0) !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Session info */}
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-3">Session Info</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
                    <div className="text-xs text-[var(--text-muted)] mb-1">Session ID</div>
                    <div className="text-xs font-mono text-[var(--accent-cyan)] break-all">{selectedVisitor.session_id}</div>
                  </div>
                  <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
                    <div className="text-xs text-[var(--text-muted)] mb-1">Last Page</div>
                    <div className="text-sm font-medium capitalize">{selectedVisitor.last_page || 'Unknown'}</div>
                  </div>
                  <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
                    <div className="text-xs text-[var(--text-muted)] mb-1">First Visit</div>
                    <div className="text-sm font-medium">{new Date(selectedVisitor.created_at).toLocaleString()}</div>
                  </div>
                  <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
                    <div className="text-xs text-[var(--text-muted)] mb-1">Last Active</div>
                    <div className="text-sm font-medium">{new Date(selectedVisitor.updated_at).toLocaleString()}</div>
                  </div>
                </div>
              </div>

              {/* Products viewed */}
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-3">
                  Products Viewed ({selectedVisitor.products_viewed?.length || 0})
                </h3>
                {selectedVisitor.products_viewed && selectedVisitor.products_viewed.length > 0 ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {[...selectedVisitor.products_viewed].reverse().map((view, i) => (
                      <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
                        <MousePointerClick className="w-4 h-4 text-[var(--accent-cyan)] flex-shrink-0" />
                        <span className="text-sm font-medium flex-1 truncate">{view.name}</span>
                        <span className="text-xs text-[var(--text-muted)] flex-shrink-0">
                          {formatTime(view.viewed_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-center">
                    <Eye className="w-6 h-6 text-[var(--text-muted)] mx-auto mb-1" />
                    <p className="text-sm text-[var(--text-muted)]">No products viewed yet</p>
                  </div>
                )}
              </div>

              {/* Cart contents */}
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-3">
                  Cart Contents ({selectedVisitor.cart_items?.length || 0} items)
                </h3>
                {selectedVisitor.cart_items && selectedVisitor.cart_items.length > 0 ? (
                  <div className="space-y-2">
                    {selectedVisitor.cart_items.map((item, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{item.name}</div>
                          <div className="text-xs text-[var(--text-muted)]">
                            Qty: {item.quantity} x {formatPrice(item.price)}
                          </div>
                        </div>
                        <div className="text-sm font-semibold text-[var(--accent-cyan)]">
                          {formatPrice(item.price * item.quantity)}
                        </div>
                      </div>
                    ))}
                    <div className="flex items-center justify-between p-3 rounded-lg border border-[var(--accent-cyan)]/30 bg-[var(--accent-cyan)]/5">
                      <span className="text-sm font-medium">Cart Total</span>
                      <span className="text-xl font-bold gradient-text-cyan">{formatPrice(selectedVisitor.cart_total)}</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-center">
                    <ShoppingCart className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
                    <p className="text-sm text-[var(--text-muted)]">Cart is empty</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
