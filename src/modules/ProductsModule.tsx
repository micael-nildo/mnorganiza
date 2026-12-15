import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  AlertTriangle,
  Edit3,
  Globe,
  Package,
  Plus,
  ShoppingCart,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { FolderLinkButton } from '../components/FolderLinkButton';
import { EmptyModuleState } from '../components/EmptyModuleState';
import { calcProductFinancials } from '../utils/mnLogic';
import type { PortfolioItem, ProductServiceItem, SalesOrderItem } from '../types/platform';

export const ProductsModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace, importModuleTemplate } = usePlatform();
  const [kindFilter, setKindFilter] = useState<'all' | 'product' | 'service'>('all');
  const [editingItem, setEditingItem] = useState<ProductServiceItem | null>(null);

  // Sale modal state
  const [saleProduct, setSaleProduct] = useState<ProductServiceItem | null>(null);
  const [saleClient, setSaleClient] = useState('');
  const [saleCrmId, setSaleCrmId] = useState('');
  const [saleQty, setSaleQty] = useState(1);
  const [saleDiscount, setSaleDiscount] = useState(0);
  const [saleDate, setSaleDate] = useState('2026-12-15');

  const filteredItems = useMemo(() => {
    return activeWorkspace.productsServices.filter((p) =>
      kindFilter === 'all' ? true : p.kind === kindFilter,
    );
  }, [activeWorkspace.productsServices, kindFilter]);

  const commercialStats = useMemo(() => {
    const totalRevenue = activeWorkspace.salesOrders.reduce((s, o) => s + o.totalAmount, 0);
    const ordersCount = activeWorkspace.salesOrders.length;
    const avgTicket = ordersCount > 0 ? Math.round(totalRevenue / ordersCount) : 0;

    const unitMap = new Map<string, number>();
    const prodVolume = new Map<string, { qty: number; revenue: number }>();

    for (const order of activeWorkspace.salesOrders) {
      const prod = activeWorkspace.productsServices.find((p) => p.id === order.productServiceId);
      const unit = prod?.businessUnit || 'Geral';
      unitMap.set(unit, (unitMap.get(unit) || 0) + order.totalAmount);
      const cur = prodVolume.get(order.productServiceId) || { qty: 0, revenue: 0 };
      cur.qty += order.qty;
      cur.revenue += order.totalAmount;
      prodVolume.set(order.productServiceId, cur);
    }

    const matrixData = activeWorkspace.productsServices.map((p) => {
      const fin = calcProductFinancials(p);
      const vol = prodVolume.get(p.id)?.qty || 0;
      return {
        name: p.name,
        volume: vol,
        margem: fin.netMarginPct,
        receita: prodVolume.get(p.id)?.revenue || p.salePrice,
      };
    });

    const ranking = [...activeWorkspace.productsServices]
      .map((p) => ({
        item: p,
        qty: prodVolume.get(p.id)?.qty || 0,
        revenue: prodVolume.get(p.id)?.revenue || 0,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return { totalRevenue, ordersCount, avgTicket, byUnit: Array.from(unitMap.entries()), matrixData, ranking };
  }, [activeWorkspace.productsServices, activeWorkspace.salesOrders]);

  const openNewItem = (kind: 'product' | 'service') => {
    const prefix = kind === 'product' ? 'PRD' : 'SRV';
    const nextNum = String(activeWorkspace.productsServices.length + 1).padStart(3, '0');
    setEditingItem({
      id: '',
      sku: `${prefix}-${nextNum}`,
      kind,
      businessUnit: 'Estúdio 3D',
      name: '',
      description: '',
      techSpec: '',
      pricingUnit: kind === 'product' ? 'unidade' : 'projeto',
      directCost: 200,
      taxPercent: 8,
      salePrice: 1200,
      targetMarginPct: 35,
      stockQty: kind === 'product' ? 10 : 0,
      minStock: kind === 'product' ? 3 : 0,
      slaText: kind === 'service' ? '7 dias úteis' : 'Envio imediato',
      folderUrl: '',
      mediaUrls: [],
      showInPortfolio: true,
      status: 'Ativo',
    });
  };

  const syncPortfolioItem = (wsPortfolio: PortfolioItem[], item: ProductServiceItem): PortfolioItem[] => {
    const existing = wsPortfolio.find((pf) => pf.linkedProductId === item.id);
    if (item.showInPortfolio) {
      const slug = `${item.sku.toLowerCase()}-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}`;
      const pfObj: PortfolioItem = {
        id: existing?.id || `pf-prod-${item.id}`,
        category: item.businessUnit,
        title: `${item.name} (${item.sku})`,
        summary: item.description || `${item.kind === 'product' ? 'Produto' : 'Serviço'} — R$ ${item.salePrice.toLocaleString('pt-BR')} / ${item.pricingUnit}`,
        mediaUrls: item.mediaUrls.length ? item.mediaUrls : existing?.mediaUrls || [],
        softwares: [item.businessUnit, item.pricingUnit],
        specsText: `${item.techSpec || item.slaText} · R$ ${item.salePrice.toLocaleString('pt-BR')}`,
        isPublic: true,
        slug: existing?.slug || slug,
        linkedProductId: item.id,
      };
      return existing ? wsPortfolio.map((x) => (x.id === existing.id ? pfObj : x)) : [pfObj, ...wsPortfolio];
    }
    return wsPortfolio.filter((pf) => pf.linkedProductId !== item.id);
  };

  const saveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.name.trim()) return;
    const isNew = !editingItem.id;
    const saved: ProductServiceItem = isNew
      ? { ...editingItem, id: `ps-${Date.now()}`, isTemplateSeed: false }
      : editingItem;

    updateWorkspace(
      (ws) => ({
        ...ws,
        productsServices: isNew
          ? [saved, ...ws.productsServices]
          : ws.productsServices.map((x) => (x.id === saved.id ? saved : x)),
        portfolioItems: syncPortfolioItem(ws.portfolioItems, saved),
      }),
      `${saved.kind === 'product' ? 'Produto' : 'Serviço'} "${saved.name}" salvo.`,
    );
    setEditingItem(null);
  };

  const handleRegisterSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!saleProduct) return;
    const gross = saleProduct.salePrice * saleQty;
    const total = Math.max(0, gross - saleDiscount);
    const directCostTotal = saleProduct.directCost * saleQty;
    const txIncomeId = `tx-sale-${Date.now()}`;
    const order: SalesOrderItem = {
      id: `ord-${Date.now()}`,
      productServiceId: saleProduct.id,
      crmDealId: saleCrmId || undefined,
      clientName: saleClient.trim() || 'Cliente Direto',
      qty: saleQty,
      unitPrice: saleProduct.salePrice,
      discount: saleDiscount,
      totalAmount: total,
      saleDate,
      transactionId: txIncomeId,
    };

    updateWorkspace((ws) => {
      const nextTransactions = [
        {
          id: txIncomeId,
          costCenter: saleProduct.businessUnit,
          type: 'income' as const,
          category: saleProduct.kind === 'product' ? 'Venda Produto' : 'Venda Serviço',
          description: `Venda ${saleProduct.sku} (${saleQty}×) — ${order.clientName}`,
          plannedAmount: total,
          actualAmount: total,
          dueDate: saleDate,
          recurrence: 'Único' as const,
          paymentMethod: 'PIX',
          status: 'Pago' as const,
        },
        ...(directCostTotal > 0
          ? [
              {
                id: `tx-cmv-${Date.now() + 1}`,
                costCenter: saleProduct.businessUnit,
                type: 'expense' as const,
                category: 'Custo Direto / CMV',
                description: `Custo direto ${saleProduct.sku} (${saleQty}×)`,
                plannedAmount: directCostTotal,
                actualAmount: directCostTotal,
                dueDate: saleDate,
                recurrence: 'Único' as const,
                paymentMethod: 'PIX',
                status: 'Pago' as const,
              },
            ]
          : []),
        ...ws.transactions,
      ];

      return {
        ...ws,
        salesOrders: [order, ...ws.salesOrders],
        transactions: nextTransactions,
        productsServices: ws.productsServices.map((p) =>
          p.id === saleProduct.id && p.kind === 'product'
            ? { ...p, stockQty: Math.max(0, p.stockQty - saleQty) }
            : p,
        ),
      };
    }, `Venda registrada (R$ ${total.toLocaleString('pt-BR')}) e lançada automaticamente no Orçamento.`);

    setSaleProduct(null);
    setSaleClient('');
    setSaleCrmId('');
    setSaleQty(1);
    setSaleDiscount(0);
  };

  if (activeWorkspace.productsServices.length === 0) {
    return (
      <EmptyModuleState
        title="Catálogo de Produtos & Serviços vazio"
        description="Cadastre produtos físicos, kits ou serviços com margem líquida automática, estoque, vitrine no Portfólio e lançamento automático no Orçamento ao registrar vendas."
        primaryLabel="Criar primeiro Produto/Serviço"
        onCreateFirst={() => openNewItem('service')}
        onImportTemplate={() => importModuleTemplate('produtos')}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Produtos & Serviços
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Precificação com margem líquida, estoque, vitrine no Portfólio e vendas integradas ao Orçamento & CRM
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 text-xs">
            {(
              [
                ['all', 'Todos'],
                ['product', 'Produtos'],
                ['service', 'Serviços'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`px-3 py-1.5 rounded-md font-medium ${kindFilter === k ? 'bg-white dark:bg-slate-950 shadow-xs text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => openNewItem('product')}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Produto
          </button>
          <button
            type="button"
            onClick={() => openNewItem('service')}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Serviço
          </button>
        </div>
      </div>

      {/* Commercial KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Faturamento Registrado</div>
          <div className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
            R$ {commercialStats.totalRevenue.toLocaleString('pt-BR')}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Ticket Médio</div>
          <div className="font-mono text-xl font-bold tabular-nums mt-1">
            R$ {commercialStats.avgTicket.toLocaleString('pt-BR')}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Pedidos / Vendas</div>
          <div className="font-mono text-xl font-bold tabular-nums mt-1">{commercialStats.ordersCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Itens no Catálogo</div>
          <div className="font-mono text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-1">
            {activeWorkspace.productsServices.length}
          </div>
        </div>
      </div>

      {/* Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredItems.map((item) => {
          const fin = calcProductFinancials(item);
          const lowStock = item.kind === 'product' && item.stockQty <= item.minStock;

          return (
            <div key={item.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-[10px] font-mono">
                      <span className="font-bold text-amber-600 dark:text-amber-400">{item.sku}</span>
                      <span>·</span>
                      <span className="uppercase">{item.kind === 'product' ? 'Produto' : 'Serviço'}</span>
                      <span>·</span>
                      <span className="text-slate-500">{item.businessUnit}</span>
                    </div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white mt-0.5">
                      {item.name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => setEditingItem({ ...item })} aria-label={`Editar ${item.name}`} className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateWorkspace((ws) => ({ ...ws, productsServices: ws.productsServices.filter((x) => x.id !== item.id) }), `"${item.name}" removido.`)}
                      aria-label={`Excluir ${item.name}`}
                      className="p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{item.description}</p>

                {/* Pricing & Margin Strip */}
                <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-[11px] tabular-nums">
                  <div>
                    <span className="text-[10px] text-slate-500 block">Venda/{item.pricingUnit}</span>
                    <strong className="text-slate-900 dark:text-white">R$ {item.salePrice.toLocaleString('pt-BR')}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Lucro Unit.</span>
                    <strong className="text-emerald-600 dark:text-emerald-400">R$ {fin.unitProfit.toLocaleString('pt-BR')}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Margem Líq.</span>
                    <strong className={fin.lowMarginAlert ? 'text-red-600' : 'text-indigo-600 dark:text-indigo-400'}>
                      {fin.netMarginPct}%
                    </strong>
                  </div>
                </div>

                {(fin.lowMarginAlert || lowStock) && (
                  <div className="flex flex-wrap gap-2 text-[11px] text-red-600 dark:text-red-400 font-medium">
                    {fin.lowMarginAlert && (
                      <span className="inline-flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Margem abaixo da meta ({item.targetMarginPct}%)
                      </span>
                    )}
                    {lowStock && (
                      <span className="inline-flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Estoque baixo ({item.stockQty}/{item.minStock})
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  {item.showInPortfolio && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                      <Globe className="w-3 h-3" /> Portfólio
                    </span>
                  )}
                  {item.folderUrl && <FolderLinkButton url={item.folderUrl} compact />}
                </div>
                <button
                  type="button"
                  onClick={() => setSaleProduct(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  <ShoppingCart className="w-3.5 h-3.5" /> Registrar Venda
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Analytics Row: Volume x Margin Matrix + Top Ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-amber-600" />
            <h2 className="font-display font-semibold text-base">Matriz Volume de Vendas × Margem Líquida (%)</h2>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis type="number" dataKey="volume" name="Qtd Vendida" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis type="number" dataKey="margem" name="Margem %" unit="%" tick={{ fontSize: 11 }} stroke="#64748b" />
                <ZAxis type="number" dataKey="receita" range={[60, 260]} name="Receita" />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter name="Produtos & Serviços" data={commercialStats.matrixData} fill="#F59E0B" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h2 className="font-display font-semibold text-base">Ranking por Faturamento</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {commercialStats.ranking.map((r, i) => (
              <div key={r.item.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-mono text-slate-400 mr-2">#{i + 1}</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{r.item.name}</span>
                  <div className="text-[11px] text-slate-500 pl-6">{r.qty} unid. · {r.item.businessUnit}</div>
                </div>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                  R$ {r.revenue.toLocaleString('pt-BR')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Product/Service Editor Drawer */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end" onClick={() => setEditingItem(null)}>
          <form onSubmit={saveItem} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base">
                {editingItem.id ? 'Editar Item' : `Novo ${editingItem.kind === 'product' ? 'Produto' : 'Serviço'}`}
              </h3>
              <button type="button" onClick={() => setEditingItem(null)} aria-label="Fechar"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">SKU</label>
                <input type="text" value={editingItem.sku} onChange={(e) => setEditingItem({ ...editingItem, sku: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block font-medium mb-1">Tipo</label>
                <select value={editingItem.kind} onChange={(e) => setEditingItem({ ...editingItem, kind: e.target.value as 'product' | 'service' })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option value="product">Produto</option>
                  <option value="service">Serviço</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block font-medium mb-1">Nome *</label>
                <input type="text" required value={editingItem.name} onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block font-medium mb-1">Unidade de Negócio</label>
                <input type="text" value={editingItem.businessUnit} onChange={(e) => setEditingItem({ ...editingItem, businessUnit: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block font-medium mb-1">Unidade de Precificação</label>
                <select value={editingItem.pricingUnit} onChange={(e) => setEditingItem({ ...editingItem, pricingUnit: e.target.value as ProductServiceItem['pricingUnit'] })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option>unidade</option><option>hora</option><option>diária</option><option>mês</option><option>pacote</option><option>projeto</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Custo Direto (R$)</label>
                <input type="number" step="0.01" value={editingItem.directCost} onChange={(e) => setEditingItem({ ...editingItem, directCost: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block font-medium mb-1">Imposto / Taxa (%)</label>
                <input type="number" step="0.5" value={editingItem.taxPercent} onChange={(e) => setEditingItem({ ...editingItem, taxPercent: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block font-medium mb-1">Preço de Venda (R$)</label>
                <input type="number" step="0.01" value={editingItem.salePrice} onChange={(e) => setEditingItem({ ...editingItem, salePrice: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold" />
              </div>
              <div>
                <label className="block font-medium mb-1">Meta de Margem (%)</label>
                <input type="number" value={editingItem.targetMarginPct} onChange={(e) => setEditingItem({ ...editingItem, targetMarginPct: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </div>
              {editingItem.kind === 'product' && (
                <>
                  <div>
                    <label className="block font-medium mb-1">Estoque Atual</label>
                    <input type="number" value={editingItem.stockQty} onChange={(e) => setEditingItem({ ...editingItem, stockQty: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Estoque Mínimo</label>
                    <input type="number" value={editingItem.minStock} onChange={(e) => setEditingItem({ ...editingItem, minStock: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                  </div>
                </>
              )}
              <div className="col-span-2">
                <label className="block font-medium mb-1">Link da Pasta / Arquivos</label>
                <input type="text" value={editingItem.folderUrl} onChange={(e) => setEditingItem({ ...editingItem, folderUrl: e.target.value })} placeholder="https://drive.google.com/..." className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]" />
              </div>
              <div className="col-span-2">
                <label className="block font-medium mb-1">Descrição</label>
                <textarea rows={3} value={editingItem.description} onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <label className="col-span-2 flex items-center gap-2 cursor-pointer p-3 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800">
                <input
                  type="checkbox"
                  checked={editingItem.showInPortfolio}
                  onChange={(e) => setEditingItem({ ...editingItem, showInPortfolio: e.target.checked })}
                  className="rounded"
                />
                <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                  Exibir no Portfólio / Catálogo Público automaticamente
                </span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button type="button" onClick={() => setEditingItem(null)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700">Cancelar</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold">Salvar</button>
            </div>
          </form>
        </div>
      )}

      {/* Register Sale Modal */}
      {saleProduct && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4" onClick={() => setSaleProduct(null)}>
          <form onSubmit={handleRegisterSale} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Registrar Venda / Pedido</h3>
              <button type="button" onClick={() => setSaleProduct(null)} aria-label="Fechar"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="font-semibold">{saleProduct.sku} · {saleProduct.name}</div>
              <div className="font-mono text-slate-500">Preço unitário: R$ {saleProduct.salePrice.toLocaleString('pt-BR')}</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block font-medium mb-1">Vincular Negócio do CRM (opcional)</label>
                <select
                  value={saleCrmId}
                  onChange={(e) => {
                    setSaleCrmId(e.target.value);
                    const deal = activeWorkspace.crmDeals.find((d) => d.id === e.target.value);
                    if (deal) setSaleClient(deal.clientName);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="">Venda avulsa</option>
                  {activeWorkspace.crmDeals.map((d) => (
                    <option key={d.id} value={d.id}>{d.clientName} — {d.title}</option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block font-medium mb-1">Cliente *</label>
                <input type="text" required value={saleClient} onChange={(e) => setSaleClient(e.target.value)} placeholder="Nome do cliente..." className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block font-medium mb-1">Quantidade</label>
                <input type="number" min={1} value={saleQty} onChange={(e) => setSaleQty(Math.max(1, Number(e.target.value)))} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block font-medium mb-1">Desconto (R$)</label>
                <input type="number" min={0} value={saleDiscount} onChange={(e) => setSaleDiscount(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </div>
              <div className="col-span-2">
                <label className="block font-medium mb-1">Data da Venda</label>
                <input type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <span className="font-medium text-emerald-800 dark:text-emerald-300">Total a lançar no Orçamento:</span>
              <span className="font-mono text-base font-bold text-emerald-700 dark:text-emerald-400">
                R$ {Math.max(0, saleProduct.salePrice * saleQty - saleDiscount).toLocaleString('pt-BR')}
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSaleProduct(null)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700">Cancelar</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
                Confirmar Venda
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
