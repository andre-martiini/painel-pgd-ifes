import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  SlidersHorizontal,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../data/initialData';
import { IndicatorCategory, PgdPeriod } from '../types/pgd';
import {
  computeIndicator,
  formatIntBR,
  getTierColors,
} from '../utils/calculations';

interface DetailsViewProps {
  period: PgdPeriod;
  focusedIndicatorId: string | null;
  onClearFocus: () => void;
  onGoToSimulator: (indicatorId: string) => void;
  hideSimulatorLink?: boolean;
}

type FilterKey = 'all' | IndicatorCategory;

export const DetailsView: React.FC<DetailsViewProps> = ({
  period,
  focusedIndicatorId,
  onClearFocus,
  onGoToSimulator,
  hideSimulatorLink = false,
}) => {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    period.indicators.forEach((ind) => {
      initial[ind.id] = true;
    });
    return initial;
  });

  useEffect(() => {
    if (focusedIndicatorId) {
      setFilter('all');
      setExpandedIds((prev) => ({ ...prev, [focusedIndicatorId]: true }));
      const timer = setTimeout(() => {
        const el = document.getElementById(`detail-card-${focusedIndicatorId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 60);
      const clearTimer = setTimeout(() => {
        onClearFocus();
      }, 2400);
      return () => {
        clearTimeout(timer);
        clearTimeout(clearTimer);
      };
    }
  }, [focusedIndicatorId, onClearFocus]);

  const computedList = useMemo(
    () => period.indicators.map((ind) => computeIndicator(ind)),
    [period.indicators]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<FilterKey, number> = {
      all: period.indicators.length,
      entregas: 0,
      pessoas: 0,
      avaliacoes: 0,
      servicos: 0,
    };
    period.indicators.forEach((ind) => {
      counts[ind.category] = (counts[ind.category] || 0) + 1;
    });
    return counts;
  }, [period.indicators]);

  const filteredList = useMemo(() => {
    if (filter === 'all') return computedList;
    return computedList.filter((item) => item.entry.category === filter);
  }, [computedList, filter]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllExpanded = (open: boolean) => {
    const next: Record<string, boolean> = {};
    period.indicators.forEach((ind) => {
      next[ind.id] = open;
    });
    setExpandedIds(next);
  };

  const allExpanded = filteredList.every((item) => expandedIds[item.entry.id]);

  const filterKeys: FilterKey[] = ['all', 'entregas', 'pessoas', 'avaliacoes', 'servicos'];

  return (
    <div className="space-y-6">
      {/* Toolbar: Category Filter + Expand/Collapse Control */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-lg"
          role="tablist"
          aria-label="Filtrar indicadores por eixo"
        >
          {filterKeys.map((key) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {CATEGORY_LABELS[key]} ({categoryCounts[key]})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setAllExpanded(!allExpanded)}
          className="self-start md:self-auto px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          {allExpanded ? 'Recolher todos' : 'Expandir todos'}
        </button>
      </div>

      {/* Expandable Indicator Cards */}
      <div className="space-y-4">
        {filteredList.map((item) => {
          const { entry } = item;
          const isOpen = !!expandedIds[entry.id];
          const isFocused = focusedIndicatorId === entry.id;
          const colors = getTierColors(item.tier);
          const progressPct =
            item.value !== null ? Math.min(100, Math.max(0, item.value)) : 0;

          return (
            <article
              key={entry.id}
              id={`detail-card-${entry.id}`}
              className={`bg-white border rounded-xl transition-all duration-200 ${
                isFocused
                  ? 'border-[#1B5E20] ring-2 ring-[#1B5E20]/20'
                  : 'border-slate-200'
              }`}
            >
              {/* Card Summary Header (always visible, clickable to expand/collapse) */}
              <button
                type="button"
                onClick={() => toggleExpand(entry.id)}
                aria-expanded={isOpen}
                className="w-full text-left px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 rounded-xl transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-[#1B5E20]">{entry.code}</span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-500">
                      {CATEGORY_LABELS[entry.category]}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className={`font-semibold ${colors.textClass}`}>
                      {item.tierLabel}
                    </span>
                  </div>

                  <h3 className="text-base font-bold font-display text-slate-900 leading-snug">
                    {entry.title}
                  </h3>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                  <div className="sm:text-right">
                    <div
                      className={`font-display font-bold tabular-nums ${
                        item.value !== null
                          ? 'text-2xl text-slate-900'
                          : 'text-base text-slate-600'
                      }`}
                    >
                      {item.formattedValue}
                    </div>
                    <div className="mt-1.5 w-32 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${colors.barClass}`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  <span className="p-1.5 rounded-lg text-slate-500 bg-slate-100">
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </div>
              </button>

              {/* Expandable Calculation Memory & Formula Body */}
              {isOpen && (
                <div className="px-6 pb-6 pt-4 border-t border-slate-100 space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Left: Formula & Calculation Memory */}
                    <div className="space-y-3">
                      <div>
                        <div className="text-xs font-semibold text-slate-500">
                          Fórmula oficial / Fonte de apuração
                        </div>
                        <p className="mt-1 text-sm text-slate-800 leading-relaxed font-medium">
                          {entry.formula}
                        </p>
                      </div>

                      <div>
                        <div className="text-xs font-semibold text-slate-500">
                          Memória de cálculo ({period.year})
                        </div>
                        <p className="mt-1 text-sm font-mono text-slate-900 tabular-nums">
                          {item.calculationMemory}
                        </p>
                      </div>

                      {entry.extraDetail && (
                        <div className="text-xs text-slate-600 pt-1">
                          Observação do período: <span className="font-medium text-slate-800">{entry.extraDetail}</span>
                        </div>
                      )}

                      {entry.context && (
                        <div className="text-xs text-slate-700 leading-relaxed bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                          <span className="font-semibold text-amber-900">Relato do Ifes: </span>
                          {entry.context}
                        </div>
                      )}
                    </div>

                    {/* Right: Numerator / Denominator OR External Link */}
                    <div className="space-y-3 lg:border-l lg:border-slate-100 lg:pl-6">
                      {entry.kind === 'percentage' ? (
                        <dl className="space-y-3">
                          <div className="flex items-baseline justify-between gap-4 pb-2 border-b border-slate-100">
                            <dt className="text-xs text-slate-600">
                              Numerador · {entry.numeratorLabel}
                            </dt>
                            <dd className="font-mono text-base font-semibold text-slate-900 tabular-nums shrink-0">
                              {formatIntBR(entry.numerator)}
                            </dd>
                          </div>
                          <div className="flex items-baseline justify-between gap-4 pb-2 border-b border-slate-100">
                            <dt className="text-xs text-slate-600">
                              Denominador · {entry.denominatorLabel}
                            </dt>
                            <dd className="font-mono text-base font-semibold text-slate-900 tabular-nums shrink-0">
                              {formatIntBR(entry.denominator)}
                            </dd>
                          </div>
                          {!hideSimulatorLink && (
                            <div className="pt-1 flex justify-end">
                              <button
                                type="button"
                                onClick={() => onGoToSimulator(entry.id)}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E20] hover:text-[#2E7D32] hover:underline focus-visible:outline-2 focus-visible:outline-[#1B5E20]"
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                <span>Simular cenários para este indicador</span>
                              </button>
                            </div>
                          )}
                        </dl>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="text-xs font-semibold text-slate-500">
                            Situação no período
                          </div>
                          <p className="text-sm text-slate-800 font-medium">
                            {item.formattedValue}
                          </p>
                          {entry.observation && (
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {entry.observation}
                            </p>
                          )}
                          {entry.externalUrl && (
                            <div className="pt-1">
                              <a
                                href={entry.externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E20] hover:text-[#2E7D32] underline underline-offset-2 break-all"
                              >
                                <span>
                                  {entry.externalUrlLabel ||
                                    'Acessar Painel de Monitoramento dos Serviços Federais'}
                                </span>
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                              </a>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
