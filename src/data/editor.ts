// Tela "Atualizar dados": converte as abas Periodos e Indicadores (como a API do Sheets devolve,
// texto formatado) no formulário de um ano, valida e monta a gravação de volta na planilha.
import { PgdPeriod } from '../types/pgd';
import { OFFICIAL_2025_INDICATORS } from './initialData';
import { buildPeriods, num, Row } from './planilha';

export type Grade = string[][]; // linha 0 = cabeçalho

export interface FormIndicador {
  numerador: string;
  denominador: string;
  detalhe: string;
  relato: string;
  observacao: string;
}

export interface Formulario {
  ano: string;
  inicio: string; // dd/mm/aaaa
  fim: string;
  sintese: string;
  indicadores: FormIndicador[]; // 7, na ordem oficial
}

const CAMPOS_IND = ['numerador', 'denominador', 'detalhe', 'relato', 'observacao'] as const;
const cel = (g: Grade, r: number, c: number) => (g[r]?.[c] ?? '').toString().trim();

/** Anos que já têm linha em Periodos, do mais recente ao mais antigo. */
export function anosDaPlanilha(periodos: Grade): string[] {
  const anos = periodos.slice(1).map((l) => cel([l], 0, 0)).filter((a) => /^\d{4}$/.test(a));
  return [...new Set(anos)].sort().reverse();
}

// última linha do ano, como o painel (buildPeriods) faz quando o ano aparece repetido
const linhaPeriodo = (g: Grade, ano: string) => {
  for (let i = g.length - 1; i > 0; i--) if (cel(g, i, 0) === ano) return i;
  return -1;
};
// 1/7/2026 -> 01/07/2026 (a planilha pode devolver dia e mês sem zero)
const data = (t: string) => t.replace(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/, (_, d, m, a) => `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${a}`);
const linhaIndicador = (g: Grade, ano: string, n: number) =>
  g.findIndex((l, i) => i > 0 && cel(g, i, 0) === ano && num({ v: cel(g, i, 1) }) === n);

/** Formulário do ano: o que a planilha tem, ou vazio (datas do ano inteiro) se o ano é novo. */
export function formularioDoAno(periodos: Grade, indicadores: Grade, ano: string): Formulario {
  const p = linhaPeriodo(periodos, ano);
  return {
    ano,
    inicio: p > 0 ? data(cel(periodos, p, 1)) : `01/01/${ano}`,
    fim: p > 0 ? data(cel(periodos, p, 2)) : `31/12/${ano}`,
    sintese: p > 0 ? cel(periodos, p, 3) : '',
    indicadores: OFFICIAL_2025_INDICATORS.map((_, i) => {
      const r = linhaIndicador(indicadores, ano, i + 1);
      // colunas D a H: numerador, denominador, detalhe, relato, observacao
      return Object.fromEntries(CAMPOS_IND.map((c, j) => [c, r > 0 ? cel(indicadores, r, 3 + j) : ''])) as unknown as FormIndicador;
    }),
  };
}

const dataValida = (t: string) => {
  const m = data(t.trim()).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return false;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  return d.getDate() === +m[1] && d.getMonth() === +m[2] - 1;
};

/** Erros que impedem publicar; lista vazia = pode gravar. */
export function validar(f: Formulario): string[] {
  const erros: string[] = [];
  if (!/^\d{4}$/.test(f.ano) || +f.ano < 2020 || +f.ano > 2100) erros.push('Ano: use 4 dígitos, de 2020 a 2100.');
  if (!dataValida(f.inicio)) erros.push('Início: use dd/mm/aaaa.');
  if (!dataValida(f.fim)) erros.push('Fim: use dd/mm/aaaa.');
  OFFICIAL_2025_INDICATORS.forEach((meta, i) => {
    const x = f.indicadores[i];
    const nome = `${meta.shortCode} (${meta.shortName})`;
    const n = num({ v: x.numerador });
    const d = num({ v: x.denominador });
    if (x.numerador.trim() && (n == null || n < 0)) erros.push(`${nome}: o ${meta.kind === 'external_score' ? 'valor da nota' : 'numerador'} precisa ser um número.`);
    if (meta.kind === 'external_score') {
      if (n != null && n > 100) erros.push(`${nome}: a nota vai de 0 a 100.`);
      return;
    }
    if (x.denominador.trim() && (d == null || d < 0)) erros.push(`${nome}: o denominador precisa ser um número.`);
    // contagens: "5,548" (milhar em inglês) viraria 5,548 sem aviso
    if ((n != null && !Number.isInteger(n)) || (d != null && !Number.isInteger(d)))
      erros.push(`${nome}: numerador e denominador são contagens, sem casas decimais (milhar com ponto: 11.426).`);
    if (n != null && d != null && n > d) erros.push(`${nome}: o numerador não pode passar o denominador.`);
  });
  return erros;
}

// Texto vai com apóstrofo para a planilha não transformar "50%" ou "1/2" em número ou data.
const texto = (t: string) => (t.trim() ? `'${t.trim()}` : '');
// célula formatada como % na planilha: devolve com % para não virar 8750%
const numero = (t: string) => {
  const n = num({ v: t });
  if (n == null) return '';
  return t.trim().endsWith('%') ? `${String(n).replace('.', ',')}%` : n;
};

export interface Escrita {
  range: string;
  values: (string | number)[][];
}

/** Atualiza as linhas do ano onde já existem; o que falta entra no fim de cada aba. */
export function planoDeEscrita(periodos: Grade, indicadores: Grade, f: Formulario): Escrita[] {
  const out: Escrita[] = [];
  const ano = Number(f.ano);

  let p = linhaPeriodo(periodos, f.ano);
  if (p < 0) p = Math.max(periodos.length, 1);
  out.push({ range: `Periodos!A${p + 1}:D${p + 1}`, values: [[ano, data(f.inicio.trim()), data(f.fim.trim()), texto(f.sintese)]] });

  let proxima = Math.max(indicadores.length, 1);
  OFFICIAL_2025_INDICATORS.forEach((meta, i) => {
    const x = f.indicadores[i];
    const dados = [numero(x.numerador), meta.kind === 'external_score' ? '' : numero(x.denominador), texto(x.detalhe), texto(x.relato), texto(x.observacao)];
    const r = linhaIndicador(indicadores, f.ano, i + 1);
    if (r > 0) out.push({ range: `Indicadores!D${r + 1}:H${r + 1}`, values: [dados] });
    else {
      const linha = ++proxima;
      out.push({ range: `Indicadores!A${linha}:H${linha}`, values: [[ano, i + 1, meta.shortName, ...dados]] });
    }
  });
  return out;
}

/** Período montado do formulário, para a prévia (mesma conversão que o painel usa ao ler a planilha). */
export function previa(f: Formulario, base?: PgdPeriod): PgdPeriod | undefined {
  const v = (t: string | number) => ({ v: t });
  const periodos: Row[] = [{ ano: v(f.ano), inicio: v(f.inicio), fim: v(f.fim), sintese: v(f.sintese) }];
  const inds: Row[] = f.indicadores.map((x, i) => ({
    ano: v(f.ano),
    indicador: v(i + 1),
    ...Object.fromEntries(CAMPOS_IND.map((c) => [c, v(x[c])])),
  }));
  const p = buildPeriods(periodos, inds, [], []).find((x) => x.year === f.ano);
  return p && { ...p, qualitative: base?.qualitative };
}
