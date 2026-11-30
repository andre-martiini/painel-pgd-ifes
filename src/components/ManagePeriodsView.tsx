import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  Plus,
  Trash2,
  RotateCcw,
  Check,
  FileSpreadsheet,
  FileJson,
  Calendar,
} from 'lucide-react';
import { IndicatorEntry, PgdPeriod } from '../types/pgd';
import {
  computeIndicator,
  downloadTextFile,
  exportPeriodToCSV,
  formatDateBR,
  getTierColors,
} from '../utils/calculations';

interface ManagePeriodsViewProps {
  periods: PgdPeriod[];
  activePeriod: PgdPeriod;
  onSelectPeriod: (periodId: string) => void;
  onCreatePeriod: (params: {
    year: string;
    startDate: string;
    endDate: string;
    cloneFromId?: string;
  }) => void;
  onUpdatePeriodMetadata: (
    periodId: string,
    updates: Partial<Pick<PgdPeriod, 'year' | 'startDate' | 'endDate' | 'label'>>
  ) => void;
  onUpdateIndicator: (
    periodId: string,
    indicatorId: string,
    updates: Partial<IndicatorEntry>
  ) => void;
  onDeletePeriod: (periodId: string) => void;
  onImportJson: (rawJson: string) => { ok: boolean; message: string };
  onResetDefaults: () => void;
}

export const ManagePeriodsView: React.FC<ManagePeriodsViewProps> = ({
  periods,
  activePeriod,
  onSelectPeriod,
  onCreatePeriod,
  onUpdatePeriodMetadata,
  onUpdateIndicator,
  onDeletePeriod,
  onImportJson,
  onResetDefaults,
}) => {
  const [showNewForm, setShowNewForm] = useState(false);
  const [newYear, setNewYear] = useState('2026');
  const [newStart, setNewStart] = useState('2026-01-01');
  const [newEnd, setNewEnd] = useState('2026-12-31');
  const [cloneFromId, setCloneFromId] = useState<string>(activePeriod.id);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showTempFeedback = (type: 'ok' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newYear.trim() || !newStart || !newEnd) {
      showTempFeedback('error', 'Preencha ano e datas inicial e final do período.');
      return;
    }
    if (newEnd < newStart) {
      showTempFeedback('error', 'A data final deve ser igual ou posterior à data inicial.');
      return;
    }
    onCreatePeriod({
      year: newYear.trim(),
      startDate: newStart,
      endDate: newEnd,
      cloneFromId: cloneFromId || undefined,
    });
    setShowNewForm(false);
    showTempFeedback('ok', `Período ${newYear.trim()} cadastrado e selecionado.`);
  };

  const handleExportCsv = () => {
    const csv = exportPeriodToCSV(activePeriod);
    downloadTextFile(
      csv,
      `pgd-ifes-indicadores-${activePeriod.year}.csv`,
      'text/csv;charset=utf-8;'
    );
    showTempFeedback('ok', 'Arquivo CSV exportado com sucesso.');
  };

  const handleExportJson = () => {
    const json = JSON.stringify(periods, null, 2);
    downloadTextFile(
      json,
      `pgd-ifes-periodos-backup.json`,
      'application/json;charset=utf-8;'
    );
    showTempFeedback('ok', 'Backup em JSON exportado com sucesso.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const result = onImportJson(text);
      showTempFeedback(result.ok ? 'ok' : 'error', result.message);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded-lg border text-sm font-medium ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-[#1B5E20]'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Period Management & Import/Export */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold font-display text-slate-900">
              Gerenciamento de Períodos e Portabilidade
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Cadastre novos exercícios, alterne o período ativo ou importe/exporte dados em JSON e CSV.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCloneFromId(activePeriod.id);
                setShowNewForm((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1B5E20] hover:bg-[#2E7D32] text-white rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Período</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#2E7D32]" />
              <span>Exportar CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <FileJson className="w-4 h-4 text-sky-700" />
              <span>Exportar JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4 text-slate-600" />
              <span>Importar JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>

        {/* Create New Period Form */}
        {showNewForm && (
          <form
            onSubmit={handleCreateSubmit}
            className="p-4 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label
                htmlFor="new-period-year"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Ano / Referência
              </label>
              <input
                id="new-period-year"
                type="text"
                value={newYear}
                onChange={(e) => setNewYear(e.target.value)}
                placeholder="Ex.: 2026"
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1B5E20]"
              />
            </div>

            <div>
              <label
                htmlFor="new-period-start"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Data inicial
              </label>
              <input
                id="new-period-start"
                type="date"
                value={newStart}
                onChange={(e) => setNewStart(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1B5E20]"
              />
            </div>

            <div>
              <label
                htmlFor="new-period-end"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Data final
              </label>
              <input
                id="new-period-end"
                type="date"
                value={newEnd}
                onChange={(e) => setNewEnd(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1B5E20]"
              />
            </div>

            <div>
              <label
                htmlFor="new-period-clone"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Base inicial
              </label>
              <select
                id="new-period-clone"
                value={cloneFromId}
                onChange={(e) => setCloneFromId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1B5E20]"
              >
                <option value="">Zerar valores (novo)</option>
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    Copiar de: {p.year}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap"
              >
                Criar Período
              </button>
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-medium rounded-md transition-colors"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {/* Saved Periods List */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Período</th>
                <th className="py-2.5 px-4">Vigência</th>
                <th className="py-2.5 px-4">Situação</th>
                <th className="py-2.5 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {periods.map((p) => {
                const isActive = p.id === activePeriod.id;
                return (
                  <tr key={p.id} className={isActive ? 'bg-emerald-50/40' : 'hover:bg-slate-50'}>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <span className="inline-flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <span>{p.label}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-600 tabular-nums">
                      {formatDateBR(p.startDate)} – {formatDateBR(p.endDate)}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#1B5E20]">
                          <Check className="w-3.5 h-3.5" />
                          <span>Em edição / ativo</span>
                        </span>
                      ) : (
                        <span className="text-slate-500">Salvo localmente</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => onSelectPeriod(p.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#1B5E20] bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors"
                        >
                          Selecionar
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={periods.length <= 1}
                        onClick={() => {
                          onDeletePeriod(p.id);
                          showTempFeedback('ok', `Período ${p.year} removido.`);
                        }}
                        title={
                          periods.length <= 1
                            ? 'É necessário manter ao menos um período cadastrado'
                            : 'Excluir período'
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Excluir</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Reset to Official Defaults */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Todas as alterações são salvas automaticamente no navegador (localStorage).
          </p>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar dados oficiais de 2025</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-red-700 font-medium">
                Substituir todos os períodos pelo padrão 2025?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setConfirmReset(false);
                  showTempFeedback('ok', 'Dados oficiais de 2025 restaurados.');
                }}
                className="px-2.5 py-1 bg-red-600 text-white text-xs font-semibold rounded-md hover:bg-red-700"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-medium rounded-md hover:bg-slate-200"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Active Period Metadata + 7 Indicators Editor */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold font-display text-slate-900">
              Edição dos Indicadores — {activePeriod.label}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Os percentuais e classificações são recalculados automaticamente ao alterar numerador e denominador.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1B5E20] bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar CSV deste período</span>
          </button>
        </div>

        {/* Period dates & year editor */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-slate-100">
          <div>
            <label
              htmlFor="edit-active-year"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Ano / Identificação
            </label>
            <input
              id="edit-active-year"
              type="text"
              value={activePeriod.year}
              onChange={(e) =>
                onUpdatePeriodMetadata(activePeriod.id, { year: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1B5E20]"
            />
          </div>
          <div>
            <label
              htmlFor="edit-active-start"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Data inicial
            </label>
            <input
              id="edit-active-start"
              type="date"
              value={activePeriod.startDate}
              onChange={(e) =>
                onUpdatePeriodMetadata(activePeriod.id, { startDate: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1B5E20]"
            />
          </div>
          <div>
            <label
              htmlFor="edit-active-end"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Data final
            </label>
            <input
              id="edit-active-end"
              type="date"
              value={activePeriod.endDate}
              onChange={(e) =>
                onUpdatePeriodMetadata(activePeriod.id, { endDate: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1B5E20]"
            />
          </div>
        </div>

        {/* Indicator Editors */}
        <div className="divide-y divide-slate-200">
          {activePeriod.indicators.map((ind) => {
            const computed = computeIndicator(ind);
            const colors = getTierColors(computed.tier);

            return (
              <div key={ind.id} className="py-5 first:pt-1 last:pb-1 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-[#1B5E20]">{ind.code}</span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className={`font-semibold ${colors.textClass}`}>
                        {computed.tierLabel}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                      {ind.title}
                    </h3>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <div className="text-xs text-slate-500">Resultado calculado</div>
                    <div className="font-mono font-bold text-lg text-slate-900 tabular-nums">
                      {computed.formattedValue}
                    </div>
                  </div>
                </div>

                {ind.kind === 'percentage' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor={`edit-num-${ind.id}`}
                        className="block text-xs font-medium text-slate-600 mb-1"
                      >
                        {ind.numeratorLabel}
                      </label>
                      <input
                        id={`edit-num-${ind.id}`}
                        type="number"
                        min={0}
                        value={ind.numerator ?? 0}
                        onChange={(e) => {
                          const val = Math.max(0, Math.round(Number(e.target.value) || 0));
                          const extra =
                            ind.id === 'ind-01' && (ind.denominator ?? 0) >= val
                              ? `Entregas pactuadas sem vinculação: ${(
                                  (ind.denominator ?? 0) - val
                                ).toLocaleString('pt-BR')}`
                              : ind.extraDetail;
                          onUpdateIndicator(activePeriod.id, ind.id, {
                            numerator: val,
                            extraDetail: extra,
                          });
                        }}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-[#1B5E20] tabular-nums"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`edit-den-${ind.id}`}
                        className="block text-xs font-medium text-slate-600 mb-1"
                      >
                        {ind.denominatorLabel}
                      </label>
                      <input
                        id={`edit-den-${ind.id}`}
                        type="number"
                        min={0}
                        value={ind.denominator ?? 0}
                        onChange={(e) => {
                          const val = Math.max(0, Math.round(Number(e.target.value) || 0));
                          const num = ind.numerator ?? 0;
                          const extra =
                            ind.id === 'ind-01' && val >= num
                              ? `Entregas pactuadas sem vinculação: ${(val - num).toLocaleString(
                                  'pt-BR'
                                )}`
                              : ind.extraDetail;
                          onUpdateIndicator(activePeriod.id, ind.id, {
                            denominator: val,
                            extraDetail: extra,
                          });
                        }}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-[#1B5E20] tabular-nums"
                      />
                      {computed.isDivisionByZero && (
                        <p className="mt-1 text-xs text-red-700 font-medium">
                          Denominador igual a zero: informe um valor maior que zero para calcular o percentual.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(ind.hasEvaluations)}
                          onChange={(e) =>
                            onUpdateIndicator(activePeriod.id, ind.id, {
                              hasEvaluations: e.target.checked,
                              externalScore: e.target.checked
                                ? ind.externalScore ?? 0
                                : null,
                            })
                          }
                          className="w-4 h-4 accent-[#1B5E20] rounded"
                        />
                        <span>Houve avaliações registradas no período</span>
                      </label>

                      {ind.hasEvaluations && (
                        <div>
                          <label
                            htmlFor={`edit-ext-score-${ind.id}`}
                            className="block text-xs font-medium text-slate-600 mb-1"
                          >
                            Índice / Nota apurada (0 a 100%)
                          </label>
                          <input
                            id={`edit-ext-score-${ind.id}`}
                            type="number"
                            min={0}
                            max={100}
                            step={0.01}
                            value={ind.externalScore ?? 0}
                            onChange={(e) =>
                              onUpdateIndicator(activePeriod.id, ind.id, {
                                externalScore: Math.max(
                                  0,
                                  Math.min(100, Number(e.target.value) || 0)
                                ),
                              })
                            }
                            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-[#1B5E20] tabular-nums"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`edit-obs-${ind.id}`}
                        className="block text-xs font-medium text-slate-600 mb-1"
                      >
                        Observação / Fonte oficial
                      </label>
                      <input
                        id={`edit-obs-${ind.id}`}
                        type="text"
                        value={ind.observation ?? ''}
                        onChange={(e) =>
                          onUpdateIndicator(activePeriod.id, ind.id, {
                            observation: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1B5E20]"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
