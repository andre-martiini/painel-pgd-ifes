import React from 'react';
import {
  BarChart3,
  ListChecks,
  SlidersHorizontal,
  MessageSquareText,
  FileText,
  X,
} from 'lucide-react';
import { AppView } from '../types/pgd';
import { IfesMark } from './IfesMark';
import { SIMULADOR_LIGADO } from '../config';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: Exclude<AppView, 'report'>;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Visão Geral', icon: BarChart3 },
  { id: 'details', label: 'Detalhamento dos Indicadores', icon: ListChecks },
  { id: 'qualitative', label: 'Perguntas Qualitativas', icon: MessageSquareText },
  ...(SIMULADOR_LIGADO
    ? [{ id: 'simulator' as const, label: 'Simulador de Cenários', icon: SlidersHorizontal }]
    : []),
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleSelect = (view: AppView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="flex items-center justify-between gap-3 px-5 py-5 border-b border-slate-200">
        <div className="flex items-center gap-3 min-w-0">
          <IfesMark className="w-9 h-9 shrink-0" />
          <div className="min-w-0">
            <div className="font-display font-bold text-sm text-slate-900 truncate">
              PGD · Ifes
            </div>
            <div className="text-xs text-slate-500 truncate">
              Painel de Indicadores
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#1B5E20]"
          aria-label="Fechar menu de navegação"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto" aria-label="Menu principal">
        <div className="px-3 pb-2 text-xs font-medium text-slate-400">
          Módulos do painel
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#1B5E20] ${
                isActive
                  ? 'bg-[#1B5E20] text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-white' : 'text-slate-500'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-3">
        <button
          type="button"
          onClick={() => handleSelect('report')}
          className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1B5E20] ${
            activeView === 'report'
              ? 'bg-[#1B5E20] text-white'
              : 'bg-[#2E7D32] text-white hover:bg-[#1B5E20]'
          }`}
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span>Exportar Relatório PDF</span>
        </button>
        <p className="text-xs text-slate-500 leading-relaxed">
          Instituto Federal do Espírito Santo · Gestão de Desempenho
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 no-print">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] z-10 shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
