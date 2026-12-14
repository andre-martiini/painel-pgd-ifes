import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { FileText, Maximize2, Menu, Share2 } from 'lucide-react';
import { AppView } from './types/pgd';
import { INITIAL_PERIODS } from './data/initialData';
import { Sidebar } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { DetailsView } from './components/DetailsView';
import { SimulatorView } from './components/SimulatorView';
import { QualitativeView } from './components/QualitativeView';
import { PrintReportView } from './components/PrintReportView';
import { ShareEmbedModal } from './components/ShareEmbedModal';
import { IfesMark } from './components/IfesMark';
import { PLANILHA_ID, SIMULADOR_LIGADO } from './config';
import { loadPeriods } from './data/planilha';

// Tela da equipe (#editar): carregada à parte, para o painel público não baixar o login.
const EditorView = lazy(() => import('./components/EditorView').then((m) => ({ default: m.EditorView })));
// Painel de conclusão da capacitação das chefias (#chefias), também só para a equipe.
const ChefiasView = lazy(() => import('./components/ChefiasView').then((m) => ({ default: m.ChefiasView })));
// Atualização dos números da página de indicadores da CSDP (#indicadores-csdp).
const IndicadoresCsdpView = lazy(() => import('./components/IndicadoresCsdpView').then((m) => ({ default: m.IndicadoresCsdpView })));

const VIEW_TITLES: Record<AppView, string> = {
  overview: 'Visão Geral',
  details: 'Detalhamento dos Indicadores',
  simulator: 'Simulador de Cenários',
  qualitative: 'Perguntas Qualitativas',
  report: 'Relatório Executivo (PDF / A4)',
};

export default function App() {
  const [periods, setPeriods] = useState(INITIAL_PERIODS);
  // null = ano mais recente; vira id quando a pessoa escolhe no seletor
  const [activePeriodId, setActivePeriodId] = useState<string | null>(null);
  const activePeriod = periods.find((p) => p.id === activePeriodId) ?? periods[0];

  useEffect(() => {
    if (!PLANILHA_ID) return;
    loadPeriods(PLANILHA_ID, INITIAL_PERIODS)
      .then((loaded) => loaded.length && setPeriods(loaded))
      .catch((err) => console.warn('Painel PGD: planilha indisponível, usando os dados gravados.', err));
  }, []);

  const { isEmbedMode, fullScreenUrl } = useMemo(() => {
    if (typeof window === 'undefined') {
      return { isEmbedMode: false, fullScreenUrl: '' };
    }
    const params = new URLSearchParams(window.location.search);
    const embed = params.get('embed') === 'true';

    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('embed');

    return {
      isEmbedMode: embed,
      fullScreenUrl: cleanUrl.toString(),
    };
  }, []);

  const [editar, setEditar] = useState(() => typeof window !== 'undefined' && window.location.hash === '#editar');
  const [chefias, setChefias] = useState(() => typeof window !== 'undefined' && window.location.hash === '#chefias');
  const [csdp, setCsdp] = useState(() => typeof window !== 'undefined' && window.location.hash === '#indicadores-csdp');
  useEffect(() => {
    const ver = () => {
      setCsdp(window.location.hash === '#indicadores-csdp');
      setEditar(window.location.hash === '#editar');
      setChefias(window.location.hash === '#chefias');
    };
    window.addEventListener('hashchange', ver);
    return () => window.removeEventListener('hashchange', ver);
  }, []);

  const [activeView, setActiveView] = useState<AppView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [focusedIndicatorId, setFocusedIndicatorId] = useState<string | null>(null);

  const handleInspectIndicator = (indicatorId: string) => {
    setFocusedIndicatorId(indicatorId);
    setActiveView('details');
  };

  const handleGoToSimulator = (indicatorId: string) => {
    if (isEmbedMode || !SIMULADOR_LIGADO) return;
    setFocusedIndicatorId(indicatorId);
    setActiveView('simulator');
  };

  const handleSelectView = (view: AppView) => {
    if ((isEmbedMode || !SIMULADOR_LIGADO) && view === 'simulator') {
      return;
    }
    setFocusedIndicatorId(null);
    setActiveView(view);
  };

  if (csdp) {
    return (
      <Suspense fallback={<div className="p-6 text-sm text-slate-500">Carregando…</div>}>
        <IndicadoresCsdpView />
      </Suspense>
    );
  }

  if (chefias) {
    return (
      <Suspense fallback={<div className="p-6 text-sm text-slate-500">Carregando…</div>}>
        <ChefiasView />
      </Suspense>
    );
  }

  if (editar) {
    return (
      <Suspense fallback={<div className="p-6 text-sm text-slate-500">Carregando…</div>}>
        <EditorView periods={periods} />
      </Suspense>
    );
  }

  // Compact Embed Mode Layout (iframe-friendly, zero sidebar, zero editing menus)
  if (isEmbedMode) {
    const safeEmbedView: AppView =
      activeView === 'details' || activeView === 'report' || activeView === 'qualitative'
        ? activeView
        : 'overview';

    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
        {/* Compact Embed Toolbar */}
        <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <IfesMark className="w-7 h-7 shrink-0" />
              <div className="min-w-0">
                <h1 className="text-sm font-bold font-display text-slate-900 truncate">
                  Painel de Indicadores do PGD – Ifes
                </h1>
                <div className="text-[11px] text-slate-500 truncate">
                  Período: {activePeriod.label}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <nav
                className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
                aria-label="Navegação do painel incorporado"
              >
                <button
                  type="button"
                  onClick={() => handleSelectView('overview')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    safeEmbedView === 'overview'
                      ? 'bg-white text-[#1B5E20] font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Visão Geral
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectView('details')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    safeEmbedView === 'details'
                      ? 'bg-white text-[#1B5E20] font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Detalhamento
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectView('qualitative')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    safeEmbedView === 'qualitative'
                      ? 'bg-white text-[#1B5E20] font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Qualitativas
                </button>
              </nav>

              <button
                type="button"
                onClick={() => handleSelectView('report')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>Exportar PDF</span>
              </button>

              <a
                href={fullScreenUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Abrir painel completo em uma nova aba"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#1B5E20] hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Abrir em tela cheia</span>
              </a>
            </div>
          </div>
        </header>

        {/* Compact Full-Width Embed Viewport */}
        <main className="flex-1 px-3 sm:px-4 py-3.5 print:p-0">
          <div className="w-full max-w-full">
            {safeEmbedView === 'overview' && (
              <OverviewView
                period={activePeriod}
                onInspectIndicator={handleInspectIndicator}
              />
            )}

            {safeEmbedView === 'details' && (
              <DetailsView
                period={activePeriod}
                focusedIndicatorId={focusedIndicatorId}
                onClearFocus={() => setFocusedIndicatorId(null)}
                onGoToSimulator={handleGoToSimulator}
                hideSimulatorLink
              />
            )}

            {safeEmbedView === 'qualitative' && <QualitativeView period={activePeriod} />}

            {safeEmbedView === 'report' && (
              <PrintReportView
                period={activePeriod}
                onUpdateSynthesis={() => {}}
                onBack={() => handleSelectView('overview')}
                readOnlySynthesis
              />
            )}
          </div>
        </main>
      </div>
    );
  }

  // Standard Full Application Mode
  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      <Sidebar
        activeView={activeView}
        onSelectView={handleSelectView}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-[1200px] mx-auto flex flex-wrap items-center justify-between gap-4">
            {/* Left: Mobile Trigger + Breadcrumb / Title */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-[#1B5E20]"
                aria-label="Abrir menu de navegação"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="min-w-0">
                <div className="text-xs text-slate-500 flex items-center gap-1.5 truncate">
                  <span>Ifes</span>
                  <span aria-hidden="true">/</span>
                  <span>PGD</span>
                  <span aria-hidden="true">/</span>
                  <span className="text-slate-700 font-medium truncate">
                    {VIEW_TITLES[activeView]}
                  </span>
                </div>
                <h1 className="text-base sm:text-lg font-bold font-display text-slate-900 truncate">
                  Painel de Indicadores do PGD – Ifes
                </h1>
              </div>
            </div>

            {/* Right: Period Switcher + Share/Embed + Export PDF CTA */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="header-period-select"
                  className="hidden sm:inline text-xs font-medium text-slate-500 whitespace-nowrap"
                >
                  Período:
                </label>
                <select
                  id="header-period-select"
                  value={activePeriod.id}
                  onChange={(e) => setActivePeriodId(e.target.value)}
                  aria-label="Selecionar período de referência"
                  className="px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B5E20] max-w-[200px] sm:max-w-[250px] truncate"
                >
                  {periods.map((period) => (
                    <option key={period.id} value={period.id}>
                      {period.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1B5E20]"
              >
                <Share2 className="w-3.5 h-3.5 text-[#1B5E20] shrink-0" />
                <span className="hidden md:inline">Compartilhar / Incorporar</span>
                <span className="md:hidden">Incorporar</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectView('report')}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1B5E20]"
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Exportar Relatório PDF</span>
                <span className="sm:hidden">PDF</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 print:p-0">
          <div className="max-w-[1200px] mx-auto print:max-w-none">
            {activeView === 'overview' && (
              <OverviewView
                period={activePeriod}
                onInspectIndicator={handleInspectIndicator}
              />
            )}

            {activeView === 'details' && (
              <DetailsView
                period={activePeriod}
                focusedIndicatorId={focusedIndicatorId}
                onClearFocus={() => setFocusedIndicatorId(null)}
                onGoToSimulator={handleGoToSimulator}
                hideSimulatorLink={!SIMULADOR_LIGADO}
              />
            )}

            {SIMULADOR_LIGADO && activeView === 'simulator' && (
              <SimulatorView
                period={activePeriod}
                focusedIndicatorId={focusedIndicatorId}
              />
            )}

            {activeView === 'qualitative' && <QualitativeView period={activePeriod} />}

            {activeView === 'report' && (
              <PrintReportView
                period={activePeriod}
                onUpdateSynthesis={() => {}}
                onBack={() => handleSelectView('overview')}
                readOnlySynthesis
              />
            )}
          </div>
        </main>
      </div>

      <ShareEmbedModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
      />
    </div>
  );
}
