// Lê a planilha Google da equipe do PGD (abas Periodos, Indicadores e Qualitativas).
// A planilha precisa estar com "qualquer pessoa com o link pode ver"; se a leitura falhar,
// o painel fica com os dados gravados no código (INITIAL_PERIODS).
import { IndicatorEntry, PgdPeriod, QualitativeAnswer } from '../types/pgd';
import { OFFICIAL_2025_INDICATORS } from './initialData';

type Cell = { v?: unknown; f?: string } | null;
export type Row = Record<string, Cell>;

/** Converte a resposta do gviz (JSON embrulhado em setResponse(...)) em linhas por título de coluna. */
export function parseGviz(text: string): Row[] {
  const json = JSON.parse(text.slice(text.indexOf('(') + 1, text.lastIndexOf(')')));
  if (json.status !== 'ok') throw new Error(`Planilha: ${json.errors?.[0]?.detailed_message ?? json.status}`);
  const labels: string[] = json.table.cols.map((c: { label?: string }) => (c.label ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''));
  return json.table.rows.map((r: { c: Cell[] }) =>
    Object.fromEntries(labels.map((l, i) => [l, r.c?.[i] ?? null])),
  );
}

const str = (c: Cell | undefined) => (c?.v == null ? '' : String(c.v).trim());

export function num(c: Cell | undefined): number | null {
  if (c?.v == null || c.v === '') return null;
  // célula formatada como % chega como fração (87,5% -> 0.875)
  if (typeof c.v === 'number') return c.f?.trim().endsWith('%') ? c.v * 100 : c.v;
  let t = String(c.v).replace(/[%\s]/g, '');
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, ''); // 11.426 = milhar
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export function isoDate(c: Cell | undefined): string {
  const raw = str(c);
  let m = raw.match(/^Date\((\d+),(\d+),(\d+)/);
  if (m) return `${m[1]}-${String(+m[2] + 1).padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : '';
}

const br = (iso: string) => iso.split('-').reverse().join('/');
const ROMANOS = ['I', 'II', 'III', 'IV'] as const;

/** Monta os períodos a partir das três abas. Ano que só existe no código continua; o da planilha substitui. */
export function buildPeriods(
  periodos: Row[],
  indicadores: Row[],
  qualitativas: Row[],
  base: PgdPeriod[],
): PgdPeriod[] {
  const byYear = new Map(base.map((p) => [p.year, p]));

  for (const p of periodos) {
    const year = String(num(p['ano']) ?? '');
    if (!/^\d{4}$/.test(year)) continue;
    // ano aberto em Periodos mas ainda sem números não vira o ano padrão do painel
    if (!indicadores.some((x) => String(num(x['ano'])) === year)) continue;
    const start = isoDate(p['inicio']) || `${year}-01-01`;
    const end = isoDate(p['fim']) || `${year}-12-31`;

    const indicators: IndicatorEntry[] = OFFICIAL_2025_INDICATORS.map((meta, i) => {
      const r = indicadores.find((x) => String(num(x['ano'])) === year && num(x['indicador']) === i + 1);
      const entry: IndicatorEntry = {
        ...meta,
        numerator: num(r?.['numerador']),
        denominator: num(r?.['denominador']),
        extraDetail: str(r?.['detalhe']) || undefined,
        context: str(r?.['relato']) || undefined,
        observation: str(r?.['observacao']) || undefined,
      };
      if (meta.kind === 'external_score') {
        entry.externalScore = entry.numerator;
        entry.hasEvaluations = entry.numerator != null;
        entry.numerator = null;
        entry.denominator = null;
      }
      return entry;
    });

    // várias linhas da mesma pergunta viram uma resposta só, na ordem da planilha
    const qualitative: QualitativeAnswer[] = [];
    for (const romano of ROMANOS) {
      const linhas = qualitativas.filter(
        (q) => String(num(q['ano'])) === year && str(q['pergunta']).toUpperCase() === romano,
      );
      if (!linhas.length) continue;
      qualitative.push({
        pergunta: romano,
        resposta: linhas.map((q) => str(q['resposta'])).find(Boolean) ?? '',
        paragrafos: linhas.flatMap((q) => str(q['texto']).split(/\n+/).map((t) => t.trim()).filter(Boolean)),
      });
    }

    byYear.set(year, {
      id: `period-${year}`,
      label: `${year} (${br(start)} a ${br(end)})`,
      year,
      startDate: start,
      endDate: end,
      analyticalSynthesis: str(p['sintese']),
      updatedAt: new Date().toISOString(),
      indicators,
      qualitative: qualitative.length ? qualitative : undefined,
    });
  }

  return [...byYear.values()].sort((a, b) => b.year.localeCompare(a.year));
}

const aba = (id: string, sheet: string) =>
  fetch(
    `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:json&headers=1&sheet=${encodeURIComponent(sheet)}`,
  ).then((r) => {
    if (!r.ok) throw new Error(`Planilha: HTTP ${r.status}`);
    return r.text().then(parseGviz);
  });

export async function loadPeriods(id: string, base: PgdPeriod[]): Promise<PgdPeriod[]> {
  const [p, i, q] = await Promise.all([aba(id, 'Periodos'), aba(id, 'Indicadores'), aba(id, 'Qualitativas')]);
  return buildPeriods(p, i, q, base);
}
