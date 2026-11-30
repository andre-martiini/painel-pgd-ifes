import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { RotateCcw, Sparkles } from 'lucide-react';
import { IndicatorEntry, PgdPeriod } from '../types/pgd';
import {
  computeIndicator,
  formatIntBR,
  formatNumberBR,
  formatPercentBR,
  getTierColors,
} from '../utils/calculations';

interface SimulatorViewProps {
  period: PgdPeriod;
  focusedIndicatorId: string | null;
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({
  period,
  focusedIndicatorId,
}) => {
  const [simIndicators, setSimIndicators] = useState<IndicatorEntry[]>(() =>
    period.indicators.map((ind) => ({ ...ind }))
  );
  const [activePreset, setActivePreset] = useState<string>('official');

  useEffect(() => {
    setSimIndicators(period.indicators.map((ind) => ({ ...ind })));
    setActivePreset('official');
  }, [period]);

  useEffect(() => {
    if (focusedIndicatorId) {
      const timer = setTimeout(() => {
        const el = document.getElementById(`sim-card-${focusedIndicatorId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [focusedIndicatorId]);

  const handleReset = () => {
    setSimIndicators(period.indicators.map((ind) => ({ ...ind })));
    setActivePreset('official');
  };

  const applyPreset = (presetKey: string) => {
    const base = period.indicators.map((ind) => ({ ...ind }));
    if (presetKey === 'chefias-100') {
      setSimIndicators(
        base.map((ind) =>
          ind.id === 'ind-05'
            ? { ...ind, numerator: Math.min(100, ind.denominator ?? 309) }
            : ind
        )
      );
      setActivePreset('chefias-100');
    } else if (presetKey === 'alinhamento-50') {
      setSimIndicators(
        base.map((ind) =>
          ind.id === 'ind-01' && ind.denominator
            ? { ...ind, numerator: Math.round(ind.denominator * 0.5) }
            : ind
        )
      );
      setActivePreset('alinhamento-50');
    } else if (presetKey === 'abrangencia-50') {
      setSimIndicators(
        base.map((ind) =>
          ind.id === 'ind-04' && ind.denominator
            ? { ...ind, numerator: Math.round(ind.denominator * 0.5) }
            : ind
        )
      );
      setActivePreset('abrangencia-50');
    } else {
      handleReset();
    }
  };

  const updateSimField = (
    id: string,
    field: 'numerator' | 'denominator' | 'hasEvaluations' | 'externalScore',
    value: number | boolean | null
  ) => {
    setActivePreset('custom');
    setSimIndicators((prev) =>
      prev.map((ind) => {
        if (ind.id !== id) return ind;
        if (field === 'hasEvaluations') {
          const enabled = Boolean(value);
          return {
            ...ind,
            hasEvaluations: enabled,
            externalScore: enabled ? (ind.externalScore ?? 80) : null,
          };
        }
        if (field === 'externalScore') {
          const numVal = typeof value === 'number' && !Number.isNaN(value) ? Math.max(0, Math.min(100, value)) : 0;
          return { ...ind, externalScore: numVal };
        }
        const safeNum =
          typeof value === 'number' && !Number.isNaN(value)
            ? Math.max(0, Math.round(value))
            : 0;
        return { ...ind, [field]: safeNum };
      })
    );
  };

  const comparisonData = useMemo(() => {
    return period.indicators.map((official, idx) => {
      const simulated = simIndicators[idx] ?? official;
      const offComp = computeIndicator(official);
      const simComp = computeIndicator(simulated);
      return {
        id: official.id,
        shortCode: official.shortCode,
        shortName: official.shortName,
        official: offComp,
        simulated: simComp,
        officialVal: offComp.value ?? 0,
        simulatedVal: simComp.value ?? 0,
        delta:
          offComp.value !== null && simComp.value !== null
            ? Math.round((simComp.value - offComp.value) * 100) / 100
            : null,
      };
    });
  }, [period.indicators, simIndicators]);

  return (
    <div className="space-y-6">
      {/* Control Banner & Quick Presets */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold font-display text-slate-900">
              Simulador de Cenários (Modo Sandbox)
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Ajuste os parâmetros para projetar metas sem alterar os dados oficiais de{' '}
              <span className="font-medium text-slate-700">{period.label}</span>.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="self-start lg:self-auto inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar Valores Oficiais</span>
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 mr-1">
            <Sparkles className="w-3.5 h-3.5 text-[#2E7D32]" />
            <span>Cenários prontos:</span>
          </span>
          {[
            { id: 'chefias-100', label: '100 chefias capacitadas (Ind. 05)' },
            { id: 'alinhamento-50', label: '50% de alinhamento (Ind. 01)' },
            { id: 'abrangencia-50', label: '50% de abrangência PGD (Ind. 04)' },
          ].map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                activePreset === preset.id
                  ? 'bg-[#1B5E20] text-white border-[#1B5E20]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </section>

      {/* Real-time Comparison Chart: Oficial vs. Simulado */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="mb-4">
          <h3 className="text-base font-bold font-display text-slate-900">
            Impacto Comparativo em Tempo Real (Oficial vs. Simulado)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Visualização lado a lado das taxas percentuais antes e após os ajustes simulados
          </p>
        </div>

        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={comparisonData}
              margin={{ top: 10, right: 16, left: 0, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="shortCode"
                tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fill: '#64748B', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={46}
              />
              <Tooltip
                cursor={{ fill: '#F8FAFC' }}
                formatter={(val, name) => [
                  formatPercentBR(Number(val)),
                  name === 'officialVal' ? 'Oficial' : 'Simulado',
                ]}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  fontSize: '12px',
                }}
              />
              <Legend
                formatter={(val) => (val === 'officialVal' ? 'Oficial' : 'Simulado')}
                wrapperStyle={{ fontSize: '12px' }}
              />
              <Bar
                dataKey="officialVal"
                name="officialVal"
                fill="#94A3B8"
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
              <Bar
                dataKey="simulatedVal"
                name="simulatedVal"
                fill="#2E7D32"
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Interactive Parameter Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {comparisonData.map(({ id, official, simulated, delta }) => {
          const simColors = getTierColors(simulated.tier);
          const offColors = getTierColors(official.tier);
          const isFocused = focusedIndicatorId === id;

          if (simulated.entry.kind === 'external_score') {
            return (
              <div
                key={id}
                id={`sim-card-${id}`}
                className={`bg-white border rounded-xl p-5 flex flex-col justify-between ${
                  isFocused ? 'border-[#1B5E20] ring-2 ring-[#1B5E20]/20' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#1B5E20]">{simulated.entry.code}</span>
                    <span className={`font-semibold ${simColors.textClass}`}>
                      {simulated.tierLabel}
                    </span>
                  </div>
                  <h4 className="mt-1.5 text-sm font-bold text-slate-900">
                    {simulated.entry.title}
                  </h4>

                  <div className="mt-4 space-y-3">
                    <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(simulated.entry.hasEvaluations)}
                        onChange={(e) =>
                          updateSimField(id, 'hasEvaluations', e.target.checked)
                        }
                        className="w-4 h-4 accent-[#1B5E20] rounded"
                      />
                      <span>Simular recebimento de avaliações no período</span>
                    </label>

                    {simulated.entry.hasEvaluations && (
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600">Índice simulado (%)</span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {formatPercentBR(simulated.entry.externalScore)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={0.5}
                          value={simulated.entry.externalScore ?? 0}
                          onChange={(e) =>
                            updateSimField(id, 'externalScore', parseFloat(e.target.value))
                          }
                          className="w-full accent-[#1B5E20]"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500">Oficial: </span>
                    <span className="font-medium text-slate-700">
                      {official.formattedValue}
                    </span>
                  </div>
                  <div className="font-mono font-bold text-base text-slate-900 tabular-nums">
                    {simulated.formattedValue}
                  </div>
                </div>
              </div>
            );
          }

          const numVal = simulated.entry.numerator ?? 0;
          const denVal = simulated.entry.denominator ?? 0;
          const sliderMaxNum = Math.max(denVal, numVal, 100);
          const sliderMaxDen = Math.max((official.entry.denominator ?? 100) * 2, denVal, 100);

          return (
            <div
              key={id}
              id={`sim-card-${id}`}
              className={`bg-white border rounded-xl p-5 flex flex-col justify-between ${
                isFocused ? 'border-[#1B5E20] ring-2 ring-[#1B5E20]/20' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#1B5E20]">
                    {simulated.entry.code} · {simulated.entry.shortName}
                  </span>
                  <span className={`font-semibold ${simColors.textClass}`}>
                    {simulated.tierLabel}
                  </span>
                </div>

                <h4 className="mt-1.5 text-sm font-bold text-slate-900 leading-snug">
                  {simulated.entry.title}
                </h4>

                <div className="mt-4 space-y-4">
                  {/* Numerator Slider + Input */}
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <label
                        htmlFor={`sim-num-input-${id}`}
                        className="text-slate-600 truncate"
                      >
                        {simulated.entry.numeratorLabel}
                      </label>
                      <input
                        id={`sim-num-input-${id}`}
                        type="number"
                        min={0}
                        value={numVal}
                        onChange={(e) =>
                          updateSimField(id, 'numerator', Number(e.target.value))
                        }
                        className="w-24 px-2 py-1 text-right font-mono text-xs font-semibold text-slate-900 border border-slate-300 rounded-md focus:outline-none focus:border-[#1B5E20] tabular-nums"
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={sliderMaxNum}
                      value={numVal}
                      aria-label={simulated.entry.numeratorLabel}
                      onChange={(e) =>
                        updateSimField(id, 'numerator', Number(e.target.value))
                      }
                      className="w-full accent-[#1B5E20]"
                    />
                  </div>

                  {/* Denominator Slider + Input */}
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <label
                        htmlFor={`sim-den-input-${id}`}
                        className="text-slate-600 truncate"
                      >
                        {simulated.entry.denominatorLabel}
                      </label>
                      <input
                        id={`sim-den-input-${id}`}
                        type="number"
                        min={0}
                        value={denVal}
                        onChange={(e) =>
                          updateSimField(id, 'denominator', Number(e.target.value))
                        }
                        className="w-24 px-2 py-1 text-right font-mono text-xs font-semibold text-slate-900 border border-slate-300 rounded-md focus:outline-none focus:border-[#1B5E20] tabular-nums"
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={sliderMaxDen}
                      value={denVal}
                      aria-label={simulated.entry.denominatorLabel}
                      onChange={(e) =>
                        updateSimField(id, 'denominator', Number(e.target.value))
                      }
                      className="w-full accent-slate-600"
                    />
                  </div>
                </div>
              </div>

              {/* Real-time Official vs. Simulated Comparison Footer */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs space-y-0.5">
                  <div className="text-slate-500">
                    Oficial:{' '}
                    <span className={`font-mono font-semibold ${offColors.textClass} tabular-nums`}>
                      {official.formattedValue}
                    </span>{' '}
                    <span className="text-slate-400">
                      ({formatIntBR(official.entry.numerator)}/{formatIntBR(official.entry.denominator)})
                    </span>
                  </div>
                  {delta !== null && delta !== 0 && (
                    <div
                      className={`font-mono font-semibold tabular-nums ${
                        delta > 0 ? 'text-[#1B5E20]' : 'text-red-700'
                      }`}
                    >
                      Variação: {delta > 0 ? '+' : ''}
                      {formatNumberBR(delta, 2)} p.p.
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <div className="text-[11px] text-slate-500">Simulado</div>
                  <div className={`text-xl font-bold font-display tabular-nums ${simColors.textClass}`}>
                    {simulated.formattedValue}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
