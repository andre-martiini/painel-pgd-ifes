import { IndicatorEntry, PgdPeriod } from '../types/pgd';

export const OFFICIAL_2025_INDICATORS: IndicatorEntry[] = [
  {
    id: 'ind-01',
    code: 'Indicador 01',
    shortCode: 'Ind. 01',
    shortName: 'Alinhamento Estratégico',
    title: 'Taxa de alinhamento das entregas ao planejamento estratégico e aos macroprocessos',
    category: 'entregas',
    kind: 'percentage',
    formula: '(Nº de entregas vinculadas ÷ Total de entregas pactuadas) × 100',
    numeratorLabel: 'Entregas vinculadas ao planejamento estratégico e macroprocessos',
    denominatorLabel: 'Total de entregas pactuadas no período',
    numerator: 0,
    denominator: 11426,
    extraDetail: 'Entregas pactuadas sem vinculação: 11.426',
    context: "Considerando que não era uma obrigatoriedade, os planos de entregas inicialmente não estavam vinculados ao PDI ou cadeia de valores, passo que estamos desenvolvendo por meio do Grupo de Trabalho, Portaria nº 1407 de 3 de junho de 2026.",
  },
  {
    id: 'ind-02',
    code: 'Indicador 02',
    shortCode: 'Ind. 02',
    shortName: 'Metas Alcançadas',
    title: 'Percentual de entregas com metas alcançadas',
    category: 'entregas',
    kind: 'percentage',
    formula:
      '(Nº de entregas com meta alcançada ÷ Nº total de entregas com data final de execução no período) × 100',
    numeratorLabel: 'Entregas com meta alcançada',
    denominatorLabel: 'Total de entregas com data final de execução no período',
    numerator: 5548,
    denominator: 11426,
  },
  {
    id: 'ind-03',
    code: 'Indicador 03',
    shortCode: 'Ind. 03',
    shortName: 'Satisfação de Usuários',
    title: 'Nota média de satisfação de usuários de serviços públicos',
    category: 'servicos',
    kind: 'external_score',
    formula: 'Painel de Monitoramento dos Serviços Federais (Página "Governo Digital")',
    numeratorLabel: 'Avaliações consolidadas no período',
    denominatorLabel: 'Base de serviços públicos avaliados',
    numerator: null,
    denominator: null,
    hasEvaluations: false,
    externalScore: null,
    observation:
      'Impossibilidade de preenchimento registrada pelo Ifes: não houve avaliações de serviços do Ifes no Painel de Monitoramento dos Serviços Federais em 2025.',
    externalUrl:
      'https://www.gov.br/governodigital/pt-br/estrategias-e-governanca-digital/transformacao-digital/central-de-qualidade/painel-de-monitoramento-de-servicos-federaisv2',
    externalUrlLabel: 'Acessar Painel de Monitoramento dos Serviços Federais (Governo Digital)',
  },
  {
    id: 'ind-04',
    code: 'Indicador 04',
    shortCode: 'Ind. 04',
    shortName: 'Abrangência do PGD',
    title: 'Abrangência do PGD na organização',
    category: 'pessoas',
    kind: 'percentage',
    formula: '(Nº de agentes participantes do PGD ÷ Nº de agentes elegíveis ao PGD) × 100',
    numeratorLabel: 'Agentes públicos participantes do PGD',
    denominatorLabel: 'Agentes públicos elegíveis ao PGD no Ifes',
    numerator: 660,
    denominator: 1924,
  },
  {
    id: 'ind-05',
    code: 'Indicador 05',
    shortCode: 'Ind. 05',
    shortName: 'Capacitação de Chefias',
    title:
      'Percentual de chefias imediatas que concluíram ações de desenvolvimento voltadas para o exercício da liderança no âmbito do PGD',
    category: 'pessoas',
    kind: 'percentage',
    formula:
      '(Nº de chefias que concluíram ações oferecidas pelo órgão ÷ Nº total de chefias que gerenciaram participantes do PGD) × 100',
    numeratorLabel: 'Chefias imediatas capacitadas em liderança no PGD',
    denominatorLabel: 'Total de chefias imediatas que gerenciaram participantes do PGD',
    numerator: 38,
    denominator: 309,
  },
  {
    id: 'ind-06',
    code: 'Indicador 06',
    shortCode: 'Ind. 06',
    shortName: 'Avaliações — Planos de Entregas',
    title: 'Percentual de avaliações de Planos de Entregas registradas',
    category: 'avaliacoes',
    kind: 'percentage',
    formula:
      '(Avaliações de planos de entregas registradas ÷ Avaliações que deveriam ser registradas) × 100',
    numeratorLabel: 'Avaliações de planos de entregas registradas',
    denominatorLabel: 'Avaliações de planos de entregas previstas no período',
    numerator: 947,
    denominator: 1126,
  },
  {
    id: 'ind-07',
    code: 'Indicador 07',
    shortCode: 'Ind. 07',
    shortName: 'Avaliações — Planos de Trabalho',
    title: 'Percentual de avaliações de Planos de Trabalho registradas',
    category: 'avaliacoes',
    kind: 'percentage',
    formula:
      '(Avaliações de planos de trabalho registradas ÷ Avaliações que deveriam ser registradas) × 100',
    numeratorLabel: 'Avaliações de planos de trabalho registradas',
    denominatorLabel: 'Avaliações de planos de trabalho previstas no período',
    numerator: 5701,
    denominator: 5920,
  },
];

export const INITIAL_SYNTHESIS_2025 =
  'No exercício de 2025, o Programa de Gestão e Desempenho (PGD) no Ifes apresentou elevado índice de conformidade nos registros avaliativos — com 96,30% nos Planos de Trabalho (Ind. 07) e 84,10% nos Planos de Entregas (Ind. 06). Por outro lado, observam-se oportunidades prioritárias de atuação na vinculação estratégica das entregas (Ind. 01: 0,00%), na capacitação de chefias imediatas para liderança no PGD (Ind. 05: 12,30%) e na ampliação da abrangência institucional (Ind. 04: 34,30%).';

export const INITIAL_PERIODS: PgdPeriod[] = [
  {
    id: 'period-2025',
    label: '2025 (01/01/2025 a 31/12/2025)',
    year: '2025',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    analyticalSynthesis: INITIAL_SYNTHESIS_2025,
    updatedAt: '2025-12-31T23:59:59.000Z',
    indicators: OFFICIAL_2025_INDICATORS.map((item) => ({ ...item })),
  },
];

export const CATEGORY_LABELS: Record<string, string> = {
  all: 'Todos',
  entregas: 'Entregas e Alinhamento',
  pessoas: 'Abrangência e Liderança',
  avaliacoes: 'Avaliações de Planos',
  servicos: 'Satisfação de Usuários',
};
