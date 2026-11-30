export type IndicatorCategory = 'entregas' | 'pessoas' | 'avaliacoes' | 'servicos';

export type IndicatorKind = 'percentage' | 'external_score';

export type PerformanceTier = 'critical' | 'attention' | 'satisfactory' | 'nodata';

export interface IndicatorEntry {
  id: string;
  code: string; // e.g. "Indicador 01"
  shortCode: string; // e.g. "Ind. 01"
  shortName: string;
  title: string;
  category: IndicatorCategory;
  kind: IndicatorKind;
  formula: string;
  numeratorLabel: string;
  denominatorLabel: string;
  numerator: number | null;
  denominator: number | null;
  /** Used for Ind. 01 extra context (e.g. "Entregas pactuadas sem vinculação: 11.426") or general notes */
  extraDetail?: string;
  /** Relato do Ifes registrado na planilha (ex.: motivo de um resultado atípico) */
  context?: string;
  /** Used for Ind. 03 ("Sem avaliações no período" vs evaluated score) */
  hasEvaluations?: boolean;
  externalScore?: number | null;
  observation?: string;
  externalUrl?: string;
  externalUrlLabel?: string;
}

export interface PgdPeriod {
  id: string;
  label: string; // e.g. "2025 (01/01/2025 a 31/12/2025)"
  year: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  analyticalSynthesis: string;
  updatedAt: string;
  indicators: IndicatorEntry[];
  /** Respostas qualitativas vindas da planilha; sem elas, 2025 usa a tela própria */
  qualitative?: QualitativeAnswer[];
}

export interface QualitativeAnswer {
  pergunta: 'I' | 'II' | 'III' | 'IV';
  resposta: string;
  paragrafos: string[];
}

export type AppView = 'overview' | 'details' | 'qualitative' | 'simulator' | 'report';
