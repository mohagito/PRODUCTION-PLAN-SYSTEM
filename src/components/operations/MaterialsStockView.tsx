import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type {
  IncomingMaterialDelivery,
  MaterialItem,
  ReferenceItem,
} from '../../types/aps';
import { getMaterialStatus } from '../../domain/planningEngine';
import { PageHeader, SemanticStatusLabel } from '../ui/IndustrialPrimitives';

interface MaterialsStockViewProps {
  materials: MaterialItem[];
  incomingMaterials: IncomingMaterialDelivery[];
  references: ReferenceItem[];
}

export function MaterialsStockView({
  materials,
  incomingMaterials,
  references,
}: MaterialsStockViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [onlyRisk, setOnlyRisk] = useState(false);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(materials[1]?.id ?? materials[0]?.id ?? '');

  const categories = useMemo(
    () => Array.from(new Set(materials.map((m) => m.category))),
    [materials]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((mat) => {
      const status = getMaterialStatus(mat);
      if (onlyRisk && status === 'Sufficient') return false;
      if (categoryFilter !== 'All' && mat.category !== categoryFilter) return false;
      if (q) {
        const hay = `${mat.code} ${mat.name} ${mat.supplier} ${mat.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [materials, search, categoryFilter, onlyRisk]);

  const selectedMaterial = useMemo(
    () => materials.find((m) => m.id === selectedMaterialId) ?? filtered[0] ?? null,
    [materials, selectedMaterialId, filtered]
  );

  const dependentRefs = useMemo(() => {
    if (!selectedMaterial) return [];
    return references.filter((r) => r.bom.some((b) => b.materialId === selectedMaterial.id));
  }, [selectedMaterial, references]);

  const linkedIncoming = useMemo(() => {
    if (!selectedMaterial) return [];
    return incomingMaterials.filter((i) => i.materialId === selectedMaterial.id);
  }, [selectedMaterial, incomingMaterials]);

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <PageHeader
        title="Materials & Stock"
        subtitle="Raw materials, purchased sub-components, weekly reservations, and incoming supplier PO coverage · Demo inventory"
      />

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[220px] max-w-[300px] flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, material, supplier..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <select
            aria-label="Filter material category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyRisk((prev) => !prev)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
              onlyRisk
                ? 'bg-red-50 border-red-300 text-red-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {onlyRisk ? 'Showing Shortages & Low Buffer' : 'Filter Shortages & Low Buffer'}
          </button>
        </div>

        <span className="text-xs font-mono text-slate-500 tabular-nums">
          {filtered.length} / {materials.length} items
        </span>
      </div>

      {/* Split Table & Dependency Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11.5px] font-medium text-slate-600">
                  <th className="py-3 px-4">Material</th>
                  <th className="py-3 px-3 text-right">On Hand</th>
                  <th className="py-3 px-3 text-right">Reserved</th>
                  <th className="py-3 px-3 text-right">Net Balance</th>
                  <th className="py-3 px-3 text-right">Safety Stock</th>
                  <th className="py-3 px-3">Next PO</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((mat) => {
                  const net = mat.onHand - mat.reservedWeekly;
                  const status = getMaterialStatus(mat);
                  const isSelected = selectedMaterial?.id === mat.id;
                  return (
                    <tr
                      key={mat.id}
                      onClick={() => setSelectedMaterialId(mat.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-mono font-semibold text-slate-900">{mat.code}</div>
                        <div className="text-[11.5px] text-slate-700 truncate max-w-[230px]">
                          {mat.name}
                        </div>
                        <div className="text-[10.5px] text-slate-400">
                          {mat.category} · {mat.supplier}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {mat.onHand.toLocaleString()} {mat.unit}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {mat.reservedWeekly.toLocaleString()}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                          net < 0
                            ? 'text-red-700'
                            : net < mat.safetyStock
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {net >= 0 ? '+' : ''}
                        {net.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-500">
                        {mat.safetyStock.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-slate-700 font-mono text-[11px] whitespace-nowrap">
                        {mat.nextDeliveryDate
                          ? `${mat.nextDeliveryDate} (+${mat.nextDeliveryQty.toLocaleString()})`
                          : 'None'}
                      </td>
                      <td className="py-3 px-4">
                        <SemanticStatusLabel
                          label={status}
                          tone={
                            status === 'Sufficient'
                              ? 'good'
                              : status === 'Low Buffer'
                                ? 'warn'
                                : 'risk'
                          }
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Material Dependency Panel */}
        <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          {selectedMaterial ? (
            <>
              <div className="pb-4 border-b border-slate-100">
                <div className="font-mono text-sm font-bold text-slate-900">
                  {selectedMaterial.code}
                </div>
                <div className="text-xs font-medium text-slate-700 mt-0.5">
                  {selectedMaterial.name}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Supplier: {selectedMaterial.supplier} · Lead time: {selectedMaterial.leadTimeDays} days
                </div>
              </div>

              <div>
                <h3 className="font-display text-xs font-semibold text-slate-800 mb-2">
                  Dependent Manufacturing References ({dependentRefs.length})
                </h3>
                <div className="border border-slate-200 rounded-md divide-y divide-slate-100 max-h-[260px] overflow-y-auto aps-scroll">
                  {dependentRefs.map((ref) => {
                    const bomEntry = ref.bom.find((b) => b.materialId === selectedMaterial.id);
                    return (
                      <div key={ref.id} className="px-3 py-2 text-xs flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-mono font-semibold text-slate-900">{ref.code}</div>
                          <div className="text-[11px] text-slate-500 truncate">{ref.name}</div>
                        </div>
                        <span className="font-mono text-[11px] text-slate-700 shrink-0 tabular-nums">
                          {bomEntry?.quantityPerUnit} {bomEntry?.unit}/u
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-xs font-semibold text-slate-800 mb-2">
                  Scheduled Incoming POs ({linkedIncoming.length})
                </h3>
                {linkedIncoming.length > 0 ? (
                  <div className="border border-slate-200 rounded-md divide-y divide-slate-100 text-xs">
                    {linkedIncoming.map((po) => (
                      <div key={po.id} className="p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-slate-900">{po.poNumber}</span>
                          <SemanticStatusLabel
                            label={po.status}
                            tone={
                              po.status === 'Confirmed'
                                ? 'good'
                                : po.status === 'In Transit'
                                  ? 'info'
                                  : 'risk'
                            }
                          />
                        </div>
                        <div className="text-slate-600 font-mono text-[11px]">
                          +{po.quantity.toLocaleString()} {po.unit} · ETA {po.expectedDay} Shift{' '}
                          {po.expectedShift}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    No incoming PO deliveries scheduled this week for this item.
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="py-10 text-center text-xs text-slate-500">
              Select a material row to view BOM dependencies.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
