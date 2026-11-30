import React, { useMemo } from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { PgdPeriod } from '../types/pgd';
import {
  computeIndicator,
  formatIntBR,
  getTierColors,
} from '../utils/calculations';
import { IfesMark } from './IfesMark';

interface PrintReportViewProps {
  period: PgdPeriod;
  onUpdateSynthesis: (periodId: string, text: string) => void;
  onBack: () => void;
  readOnlySynthesis?: boolean;
}

export const PrintReportView: React.FC<PrintReportViewProps> = ({
  period,
  onUpdateSynthesis,
  onBack,
  readOnlySynthesis = false,
}) => {
  const computedList = useMemo(
    () => period.indicators.map((ind) => computeIndicator(ind)),
    [period.indicators]
  );

  const percentageItems = computedList.filter((c) => c.value !== null);
  const satisfactoryCount = percentageItems.filter(
    (c) => c.tier === 'satisfactory'
  ).length;
  const ind04 = computedList.find((c) => c.entry.id === 'ind-04');
  const ind02 = computedList.find((c) => c.entry.id === 'ind-02');
  const generatedAt = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Screen-only Action Bar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Painel</span>
          </button>
          <span className="text-xs text-slate-500">
            Pré-visualização do relatório em formato A4{readOnlySynthesis ? "." : ". Edite a síntese analítica antes de gerar o PDF."}
          </span>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Printer className="w-4 h-4" />
          <span>Imprimir / Salvar como PDF</span>
        </button>
      </div>

      {/* Printable A4 Sheet */}
      <article className="bg-white border border-slate-200 print:border-0 rounded-xl print:rounded-none p-8 sm:p-10 print:p-0 max-w-[210mm] mx-auto shadow-xs print:shadow-none space-y-7">
        {/* Institutional Header */}
        <header className="pb-5 border-b-2 border-[#1B5E20] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <IfesMark className="w-11 h-11 shrink-0" />
            <div>
              <div className="text-xs font-bold tracking-wide text-[#1B5E20] uppercase">
                Instituto Federal do Espírito Santo — Ifes
              </div>
              <h1 className="text-xl font-bold font-display text-slate-900 mt-0.5">
                Relatório Executivo de Indicadores do PGD
              </h1>
              <p className="text-xs text-slate-600 mt-0.5">
                Programa de Gestão e Desempenho · Prestação de Contas Institucional
              </p>
            </div>
          </div>

          <div className="sm:text-right text-xs text-slate-600 space-y-0.5 shrink-0">
            <div>
              Período de referência:{' '}
              <strong className="text-slate-900">{period.label}</strong>
            </div>
            <div>
              Emissão: <strong className="text-slate-900">{generatedAt}</strong>
            </div>
          </div>
        </header>

        {/* Executive Summary Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 print-break-inside-avoid">
          <div className="border border-slate-200 rounded-lg p-3">
            <div className="text-[11px] font-medium text-slate-500">
              Indicadores Oficiais
            </div>
            <div className="mt-1 text-lg font-bold font-display text-slate-900 tabular-nums">
              {computedList.length}
            </div>
            <div className="text-[11px] text-slate-500">
              {percentageItems.length} com apuração %
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3">
            <div className="text-[11px] font-medium text-slate-500">
              Faixa Satisfatória (≥ 80%)
            </div>
            <div className="mt-1 text-lg font-bold font-display text-[#1B5E20] tabular-nums">
              {satisfactoryCount} de {percentageItems.length}
            </div>
            <div className="text-[11px] text-slate-500">
              Planos avaliados em destaque
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3">
            <div className="text-[11px] font-medium text-slate-500">
              Abrangência PGD (Ind. 04)
            </div>
            <div className="mt-1 text-lg font-bold font-display text-slate-900 tabular-nums">
              {ind04 ? ind04.formattedValue : '—'}
            </div>
            <div className="text-[11px] text-slate-500">
              {ind04
                ? `${formatIntBR(ind04.entry.numerator)} de ${formatIntBR(ind04.entry.denominator)} elegíveis`
                : ''}
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3">
            <div className="text-[11px] font-medium text-slate-500">
              Metas Alcançadas (Ind. 02)
            </div>
            <div className="mt-1 text-lg font-bold font-display text-slate-900 tabular-nums">
              {ind02 ? ind02.formattedValue : '—'}
            </div>
            <div className="text-[11px] text-slate-500">
              {ind02
                ? `${formatIntBR(ind02.entry.numerator)} de ${formatIntBR(ind02.entry.denominator)} entregas`
                : ''}
            </div>
          </div>
        </section>

        {/* Analytical Synthesis */}
        <section className="space-y-2 print-break-inside-avoid">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold font-display text-slate-900">
              1. Síntese Analítica do Período
            </h2>
            {!readOnlySynthesis && (
              <span className="no-print text-[11px] text-slate-500">
                Campo editável (salvo automaticamente)
              </span>
            )}
          </div>

          {/* Screen editable textarea (normal mode only) */}
          {!readOnlySynthesis && (
            <textarea
              rows={4}
              value={period.analyticalSynthesis}
              onChange={(e) => onUpdateSynthesis(period.id, e.target.value)}
              placeholder="Registre aqui a análise qualitativa, os destaques do exercício e as recomendações de gestão..."
              className="no-print w-full px-3.5 py-2.5 text-sm text-slate-800 leading-relaxed bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E20]"
            />
          )}

          {/* Static prose (always visible in print, and on-screen when readOnlySynthesis) */}
          <div
            className={`${
              readOnlySynthesis ? 'block' : 'hidden print:block'
            } text-xs text-slate-800 leading-relaxed border border-slate-200 rounded-md p-3 bg-slate-50/50 whitespace-pre-line`}
          >
            {period.analyticalSynthesis?.trim() ||
              'Nenhuma síntese analítica registrada para este período.'}
          </div>
        </section>

        {/* Consolidated Results Table */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-bold font-display text-slate-900">
            2. Quadro Consolidado dos Indicadores Oficiais
          </h2>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-semibold">
                  <th className="py-2 px-3 whitespace-nowrap">Código</th>
                  <th className="py-2 px-3">Indicador</th>
                  <th className="py-2 px-3 text-right whitespace-nowrap">Numerador</th>
                  <th className="py-2 px-3 text-right whitespace-nowrap">Denominador</th>
                  <th className="py-2 px-3 text-right whitespace-nowrap">Resultado</th>
                  <th className="py-2 px-3 whitespace-nowrap">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {computedList.map((item) => {
                  const colors = getTierColors(item.tier);
                  return (
                    <tr key={item.entry.id} className="print-break-inside-avoid">
                      <td className="py-2.5 px-3 font-bold text-[#1B5E20] whitespace-nowrap align-top">
                        {item.entry.code}
                      </td>
                      <td className="py-2.5 px-3 text-slate-900 align-top">
                        <div className="font-semibold leading-snug">
                          {item.entry.title}
                        </div>
                        {item.entry.extraDetail && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {item.entry.extraDetail}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 align-top whitespace-nowrap">
                        {item.entry.kind === 'percentage'
                          ? formatIntBR(item.entry.numerator)
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 align-top whitespace-nowrap">
                        {item.entry.kind === 'percentage'
                          ? formatIntBR(item.entry.denominator)
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-slate-900 align-top whitespace-nowrap">
                        {item.formattedValue}
                      </td>
                      <td className={`py-2.5 px-3 font-semibold align-top whitespace-nowrap ${colors.textClass}`}>
                        {item.tierLabel}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Detailed Calculation Memory */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold font-display text-slate-900">
            3. Memória de Cálculo e Referências Metodológicas
          </h2>
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
            {computedList.map((item) => (
              <div
                key={item.entry.id}
                className="p-3.5 text-xs space-y-1 print-break-inside-avoid"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-bold text-slate-900">
                    {item.entry.code} — {item.entry.title}
                  </span>
                  <span className="font-mono font-bold text-[#1B5E20] tabular-nums shrink-0">
                    {item.formattedValue}
                  </span>
                </div>
                <div className="text-slate-600">
                  <span className="font-semibold text-slate-700">Fórmula / Fonte:</span>{' '}
                  {item.entry.formula}
                </div>
                <div className="font-mono text-[11px] text-slate-700 tabular-nums">
                  <span className="font-sans font-semibold text-slate-700">
                    Memória de cálculo:
                  </span>{' '}
                  {item.calculationMemory}
                </div>
                {item.entry.externalUrl && (
                  <div className="text-[11px] text-[#1B5E20] break-all">
                    Fonte oficial: {item.entry.externalUrl}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <footer className="pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span>Painel de Indicadores do PGD – Ifes</span>
          <span>Período: {period.label}</span>
        </footer>
      </article>
    </div>
  );
};
