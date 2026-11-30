import { useCallback, useEffect, useState } from 'react';
import { INITIAL_PERIODS, OFFICIAL_2025_INDICATORS } from '../data/initialData';
import { IndicatorEntry, PgdPeriod } from '../types/pgd';
import { formatDateBR } from '../utils/calculations';

const STORAGE_KEY_PERIODS = 'pgd_ifes_periods_v1';
const STORAGE_KEY_ACTIVE = 'pgd_ifes_active_period_v1';

function loadPeriodsFromStorage(): PgdPeriod[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PERIODS);
    if (!raw) return INITIAL_PERIODS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_PERIODS;
    }
    return parsed;
  } catch {
    return INITIAL_PERIODS;
  }
}

function loadActivePeriodId(periods: PgdPeriod[]): string {
  try {
    const savedId = localStorage.getItem(STORAGE_KEY_ACTIVE);
    if (savedId && periods.some((p) => p.id === savedId)) {
      return savedId;
    }
    return periods[0]?.id ?? 'period-2025';
  } catch {
    return periods[0]?.id ?? 'period-2025';
  }
}

export function usePgdStorage() {
  const [periods, setPeriods] = useState<PgdPeriod[]>(() => loadPeriodsFromStorage());
  const [activePeriodId, setActivePeriodId] = useState<string>(() =>
    loadActivePeriodId(periods)
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PERIODS, JSON.stringify(periods));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [periods]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ACTIVE, activePeriodId);
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [activePeriodId]);

  const activePeriod = periods.find((p) => p.id === activePeriodId) ?? periods[0];

  const createPeriod = useCallback(
    (params: {
      year: string;
      startDate: string;
      endDate: string;
      cloneFromId?: string;
    }) => {
      const startBr = formatDateBR(params.startDate);
      const endBr = formatDateBR(params.endDate);
      const label = `${params.year} (${startBr} a ${endBr})`;
      const sourcePeriod = params.cloneFromId
        ? periods.find((p) => p.id === params.cloneFromId)
        : undefined;

      const baseIndicators: IndicatorEntry[] = sourcePeriod
        ? sourcePeriod.indicators.map((ind) => ({ ...ind }))
        : OFFICIAL_2025_INDICATORS.map((ind) => ({
            ...ind,
            numerator: ind.kind === 'percentage' ? 0 : null,
            hasEvaluations: false,
            externalScore: null,
            extraDetail: undefined,
          }));

      const newPeriod: PgdPeriod = {
        id: `period-${Date.now()}`,
        label,
        year: params.year,
        startDate: params.startDate,
        endDate: params.endDate,
        analyticalSynthesis: '',
        updatedAt: new Date().toISOString(),
        indicators: baseIndicators,
      };

      setPeriods((prev) => [...prev, newPeriod]);
      setActivePeriodId(newPeriod.id);
      return newPeriod;
    },
    [periods]
  );

  const updatePeriodMetadata = useCallback(
    (periodId: string, updates: Partial<Pick<PgdPeriod, 'year' | 'startDate' | 'endDate' | 'label' | 'analyticalSynthesis'>>) => {
      setPeriods((prev) =>
        prev.map((p) => {
          if (p.id !== periodId) return p;
          const nextYear = updates.year ?? p.year;
          const nextStart = updates.startDate ?? p.startDate;
          const nextEnd = updates.endDate ?? p.endDate;
          const computedLabel =
            updates.label ?? `${nextYear} (${formatDateBR(nextStart)} a ${formatDateBR(nextEnd)})`;
          return {
            ...p,
            ...updates,
            year: nextYear,
            startDate: nextStart,
            endDate: nextEnd,
            label: computedLabel,
            updatedAt: new Date().toISOString(),
          };
        })
      );
    },
    []
  );

  const updateIndicatorInPeriod = useCallback(
    (periodId: string, indicatorId: string, updates: Partial<IndicatorEntry>) => {
      setPeriods((prev) =>
        prev.map((p) => {
          if (p.id !== periodId) return p;
          return {
            ...p,
            updatedAt: new Date().toISOString(),
            indicators: p.indicators.map((ind) =>
              ind.id === indicatorId ? { ...ind, ...updates } : ind
            ),
          };
        })
      );
    },
    []
  );

  const deletePeriod = useCallback(
    (periodId: string) => {
      setPeriods((prev) => {
        if (prev.length <= 1) return prev;
        const filtered = prev.filter((p) => p.id !== periodId);
        if (activePeriodId === periodId && filtered[0]) {
          setActivePeriodId(filtered[0].id);
        }
        return filtered;
      });
    },
    [activePeriodId]
  );

  const importPeriodsFromJson = useCallback((rawJson: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(rawJson);
      const list: PgdPeriod[] = Array.isArray(parsed) ? parsed : [parsed];

      const isValid =
        list.length > 0 &&
        list.every(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            typeof item.label === 'string' &&
            Array.isArray(item.indicators) &&
            item.indicators.length > 0
        );

      if (!isValid) {
        return {
          ok: false,
          message: 'Arquivo JSON inválido: estrutura de períodos ou indicadores não reconhecida.',
        };
      }

      setPeriods((prev) => {
        const merged = [...prev];
        list.forEach((incoming) => {
          const existingIndex = merged.findIndex((p) => p.id === incoming.id);
          if (existingIndex >= 0) {
            merged[existingIndex] = incoming;
          } else {
            merged.push(incoming);
          }
        });
        return merged;
      });
      setActivePeriodId(list[0].id);
      return {
        ok: true,
        message: `${list.length} período(s) importado(s) com sucesso.`,
      };
    } catch {
      return {
        ok: false,
        message: 'Não foi possível ler o arquivo JSON. Verifique a formatação.',
      };
    }
  }, []);

  const resetToOfficialDefaults = useCallback(() => {
    setPeriods(INITIAL_PERIODS);
    setActivePeriodId(INITIAL_PERIODS[0].id);
  }, []);

  return {
    periods,
    activePeriod,
    activePeriodId,
    setActivePeriodId,
    createPeriod,
    updatePeriodMetadata,
    updateIndicatorInPeriod,
    deletePeriod,
    importPeriodsFromJson,
    resetToOfficialDefaults,
  };
}
