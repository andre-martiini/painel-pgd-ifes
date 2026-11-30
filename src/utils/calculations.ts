import { IndicatorEntry, PerformanceTier, PgdPeriod } from '../types/pgd';

export interface ComputedIndicator {
  entry: IndicatorEntry;
  value: number | null; // 0..100 for percentage, or externalScore
  formattedValue: string;
  tier: PerformanceTier;
  tierLabel: string;
  isDivisionByZero: boolean;
  calculationMemory: string;
}

export function formatIntBR(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return Math.round(value).toLocaleString('pt-BR');
}

export function formatNumberBR(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPercentBR(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return `${formatNumberBR(value, 2)}%`;
}

export function classifyTier(value: number | null, hasData = true): {
  tier: PerformanceTier;
  label: string;
} {
  if (!hasData || value === null || Number.isNaN(value)) {
    return { tier: 'nodata', label: 'Sem avaliações' };
  }
  if (value >= 80) {
    return { tier: 'satisfactory', label: 'Satisfatório' };
  }
  if (value >= 40) {
    return { tier: 'attention', label: 'Atenção' };
  }
  return { tier: 'critical', label: 'Crítico' };
}

export function computeIndicator(entry: IndicatorEntry): ComputedIndicator {
  if (entry.kind === 'external_score') {
    if (!entry.hasEvaluations || entry.externalScore === null || entry.externalScore === undefined) {
      return {
        entry,
        value: null,
        formattedValue: 'Sem avaliações no período',
        tier: 'nodata',
        tierLabel: 'Sem dados',
        isDivisionByZero: false,
        calculationMemory:
          entry.observation ||
          'Cálculo obtido via Painel de Monitoramento dos Serviços Federais (Governo Digital). Sem avaliações registradas no período.',
      };
    }

    const score = Math.max(0, Math.min(100, entry.externalScore));
    const { tier, label } = classifyTier(score, true);
    return {
      entry,
      value: score,
      formattedValue: formatPercentBR(score),
      tier,
      tierLabel: label,
      isDivisionByZero: false,
      calculationMemory: `Nota/índice apurado externamente via Painel de Monitoramento dos Serviços Federais: ${formatPercentBR(score)}.`,
    };
  }

  const num = entry.numerator ?? 0;
  const den = entry.denominator ?? 0;

  if (den <= 0) {
    return {
      entry,
      value: null,
      formattedValue: 'Sem base de cálculo',
      tier: 'nodata',
      tierLabel: 'Divisão por zero',
      isDivisionByZero: true,
      calculationMemory: `Não é possível calcular o percentual porque o denominador (${entry.denominatorLabel}) é zero.`,
    };
  }

  const rawPercent = (num / den) * 100;
  const rounded = Math.round(rawPercent * 100) / 100;
  const { tier, label } = classifyTier(rounded, true);

  return {
    entry,
    value: rounded,
    formattedValue: formatPercentBR(rounded),
    tier,
    tierLabel: label,
    isDivisionByZero: false,
    calculationMemory: `(${formatIntBR(num)} ÷ ${formatIntBR(den)}) × 100 = ${formatPercentBR(rounded)}`,
  };
}

export function getTierColors(tier: PerformanceTier): {
  hex: string;
  textClass: string;
  bgSoftClass: string;
  borderClass: string;
  barClass: string;
} {
  switch (tier) {
    case 'satisfactory':
      return {
        hex: '#2E7D32',
        textClass: 'text-[#1B5E20]',
        bgSoftClass: 'bg-emerald-50',
        borderClass: 'border-emerald-200',
        barClass: 'bg-[#2E7D32]',
      };
    case 'attention':
      return {
        hex: '#D97706',
        textClass: 'text-amber-800',
        bgSoftClass: 'bg-amber-50',
        borderClass: 'border-amber-200',
        barClass: 'bg-amber-600',
      };
    case 'critical':
      return {
        hex: '#DC2626',
        textClass: 'text-red-700',
        bgSoftClass: 'bg-red-50',
        borderClass: 'border-red-200',
        barClass: 'bg-red-600',
      };
    case 'nodata':
    default:
      return {
        hex: '#94A3B8',
        textClass: 'text-slate-600',
        bgSoftClass: 'bg-slate-100',
        borderClass: 'border-slate-200',
        barClass: 'bg-slate-400',
      };
  }
}

export function formatDateBR(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function exportPeriodToCSV(period: PgdPeriod): string {
  const headers = [
    'Período',
    'Código',
    'Indicador',
    'Categoria',
    'Fórmula / Fonte',
    'Numerador (Descrição)',
    'Numerador (Valor)',
    'Denominador (Descrição)',
    'Denominador (Valor)',
    'Resultado',
    'Faixa de Desempenho',
    'Memória de Cálculo / Observação',
  ];

  const escapeCell = (val: string | number | null | undefined) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = period.indicators.map((ind) => {
    const computed = computeIndicator(ind);
    return [
      period.label,
      ind.code,
      ind.title,
      ind.category,
      ind.formula,
      ind.numeratorLabel,
      ind.kind === 'percentage' ? formatIntBR(ind.numerator) : 'N/A',
      ind.denominatorLabel,
      ind.kind === 'percentage' ? formatIntBR(ind.denominator) : 'N/A',
      computed.formattedValue,
      computed.tierLabel,
      computed.calculationMemory,
    ]
      .map(escapeCell)
      .join(';');
  });

  return '\uFEFF' + [headers.map(escapeCell).join(';'), ...rows].join('\n');
}

export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
