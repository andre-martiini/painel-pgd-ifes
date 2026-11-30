import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import { ArrowUpRight } from 'lucide-react';
import { PgdPeriod } from '../types/pgd';
import {
  computeIndicator,
  formatIntBR,
  formatPercentBR,
  getTierColors,
} from '../utils/calculations';

interface OverviewViewProps {
  period: PgdPeriod;
  onInspectIndicator: (indicatorId: string) => void;
}

interface ChartDatum {
  id: string;
  shortCode: string;
  shortName: string;
  title: string;
  chartValue: number;
  rawValue: number | null;
  formattedValue: string;
  tier: 'critical' | 'attention' | 'satisfactory' | 'nodata';
  tierLabel: string;
  numeratorText: string;
  denominatorText: string;
  color: string;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  period,
  onInspectIndicator,
}) => {
  const computedList = useMemo(
    () => period.indicators.map((ind) => computeIndicator(ind)),
    [period.indicators]
  );

  const percentageItems = computedList.filter((c) => c.value !== null);
  const satisfactoryCount = percentageItems.filter((c) => c.tier === 'satisfactory').length;
  const highestItem = percentageItems.reduce<(typeof computedList)[0] | null>(
    (best, curr) => {
      if (!best || (curr.value ?? -1) > (best.value ?? -1)) return curr;
      return best;
    },
    null
  );

  const ind02 = computedList.find((c) => c.entry.id === 'ind-02');
  const ind04 = computedList.find((c) => c.entry.id === 'ind-04');

  const chartData: ChartDatum[] = useMemo(() => {
    return computedList.map((item) => {
      const colors = getTierColors(item.tier);
      return {
        id: item.entry.id,
        shortCode: item.entry.shortCode,
        shortName: item.entry.shortName,
        title: item.entry.title,
        chartValue: item.value !== null ? item.value : 0,
        rawValue: item.value,
        formattedValue: item.formattedValue,
        tier: item.tier,
        tierLabel: item.tierLabel,
        numeratorText:
          item.entry.kind === 'percentage'
            ? `${formatIntBR(item.entry.numerator)} (${item.entry.numeratorLabel})`
            : 'Sem avaliações registradas no período',
        denominatorText:
          item.entry.kind === 'percentage'
            ? `${formatIntBR(item.entry.denominator)} (${item.entry.denominatorLabel})`
            : 'Fonte: Governo Digital',
        color: colors.hex,
      };
    });
  }, [computedList]);

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Strip */}
      <section aria-label="Resumo Executivo" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Indicadores Monitorados
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-display text-slate-900 tabular-nums">
              {computedList.length}
            </span>
            <span className="text-xs text-slate-500">
              {percentageItems.length} apurados · {computedList.length - percentageItems.length} sem dados
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            Período: {period.year}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Maior Índice Alcançado
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-display text-[#1B5E20] tabular-nums">
              {highestItem ? highestItem.formattedValue : '—'}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600 truncate">
            {highestItem
              ? `${highestItem.entry.shortCode} · ${highestItem.entry.shortName}`
              : 'Sem indicadores calculados'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Abrangência do PGD (Ind. 04)
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-display text-slate-900 tabular-nums">
              {ind04 ? formatIntBR(ind04.entry.numerator) : '—'}
            </span>
            <span className="text-xs font-mono text-slate-600 tabular-nums">
              {ind04 ? ind04.formattedValue : ''}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            {ind04
              ? `De ${formatIntBR(ind04.entry.denominator)} agentes elegíveis`
              : 'Sem dados'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Metas de Entregas (Ind. 02)
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-display text-slate-900 tabular-nums">
              {ind02 ? ind02.formattedValue : '—'}
            </span>
            <span className="text-xs text-slate-500">
              {satisfactoryCount} de {percentageItems.length} em meta ≥ 80%
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            {ind02
              ? `${formatIntBR(ind02.entry.numerator)} de ${formatIntBR(ind02.entry.denominator)} entregas`
              : 'Sem dados'}
          </div>
        </div>
      </section>

      {/* Interactive Recharts Comparative Bar Chart */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold font-display text-slate-900">
              Comparativo de Desempenho por Indicador
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Clique em uma barra para abrir a memória de cálculo completa do indicador
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#2E7D32] inline-block" aria-hidden="true" />
              <span>Satisfatório (≥ 80%)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706] inline-block" aria-hidden="true" />
              <span>Atenção (40%–79,99%)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#DC2626] inline-block" aria-hidden="true" />
              <span>Crítico (&lt; 40%)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#94A3B8] inline-block" aria-hidden="true" />
              <span>Sem dados</span>
            </span>
          </div>
        </div>

        <div className="mt-6 h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 16, right: 20, left: 0, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="shortCode"
                tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
                dy={8}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fill: '#64748B', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <ReferenceLine
                y={80}
                stroke="#2E7D32"
                strokeDasharray="4 4"
                strokeOpacity={0.65}
              />
              <ReferenceLine
                y={40}
                stroke="#D97706"
                strokeDasharray="4 4"
                strokeOpacity={0.65}
              />
              <Tooltip
                cursor={{ fill: '#F1F5F9' }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const item = payload[0].payload as ChartDatum;
                  return (
                    <div className="bg-white border border-slate-200 rounded-lg shadow-md p-3.5 max-w-xs text-xs">
                      <div className="font-semibold text-slate-900">
                        {item.shortCode} · {item.shortName}
                      </div>
                      <p className="text-slate-600 mt-1 leading-snug">{item.title}</p>
                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-slate-500">Resultado:</span>
                        <span className="font-mono font-semibold text-sm text-slate-900 tabular-nums">
                          {item.formattedValue}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-4">
                        <span className="text-slate-500">Classificação:</span>
                        <span className="font-medium text-slate-800">{item.tierLabel}</span>
                      </div>
                      <div className="mt-2 text-[11px] text-slate-500 space-y-0.5">
                        <div>{item.numeratorText}</div>
                        <div>{item.denominatorText}</div>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="chartValue"
                radius={[6, 6, 0, 0]}
                maxBarSize={56}
                className="cursor-pointer"
                onClick={(data) => {
                  if (data && data.id) {
                    onInspectIndicator(String(data.id));
                  }
                }}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.id} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Consolidated Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold font-display text-slate-900">
              Quadro Consolidado dos Indicadores
            </h2>
            <p className="text-sm text-slate-500">
              Referência: {period.label}
            </p>
          </div>
          <span className="text-xs text-slate-500">
            Clique em uma linha para detalhar a memória de cálculo
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6 whitespace-nowrap">Código</th>
                <th className="py-3 px-4">Indicador</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">Numerador / Base</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">Denominador</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">Resultado</th>
                <th className="py-3 px-6 whitespace-nowrap">Classificação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {computedList.map((item) => {
                const colors = getTierColors(item.tier);
                return (
                  <tr
                    key={item.entry.id}
                    onClick={() => onInspectIndicator(item.entry.id)}
                    className="hover:bg-slate-50/90 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-6 whitespace-nowrap font-semibold text-[#1B5E20]">
                      {item.entry.code}
                    </td>
                    <td className="py-3.5 px-4 text-slate-800 max-w-md">
                      <div className="font-medium leading-snug flex items-center gap-1.5">
                        <span>{item.entry.title}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </div>
                      {item.entry.extraDetail && (
                        <div className="text-xs text-slate-500 mt-0.5">
                          {item.entry.extraDetail}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {item.entry.kind === 'percentage'
                        ? formatIntBR(item.entry.numerator)
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {item.entry.kind === 'percentage'
                        ? formatIntBR(item.entry.denominator)
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {item.value !== null ? formatPercentBR(item.value) : 'Sem avaliações'}
                    </td>
                    <td className="py-3.5 px-6 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-2 text-xs font-semibold ${colors.textClass}`}>
                        <span
                          className={`w-2 h-2 rounded-xs ${colors.barClass}`}
                          aria-hidden="true"
                        />
                        <span>{item.tierLabel}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
