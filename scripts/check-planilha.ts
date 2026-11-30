// Checagem da leitura da planilha: bun scripts/check-planilha.ts
import assert from 'node:assert/strict';
import { buildPeriods, isoDate, num, parseGviz } from '../src/data/planilha';
import { INITIAL_PERIODS } from '../src/data/initialData';

const gviz = (cols: string[], rows: unknown[][]) =>
  `/*O_o*/\ngoogle.visualization.Query.setResponse(${JSON.stringify({
    status: 'ok',
    table: {
      cols: cols.map((label) => ({ label })),
      rows: rows.map((r) => ({ c: r.map((v) => (v == null ? null : { v })) })),
    },
  })});`;

assert.equal(num({ v: '11.426' }), 11426);
assert.equal(num({ v: 5548 }), 5548);
assert.equal(num({ v: '' }), null);
assert.equal(num({ v: '87.5' }), 87.5);
assert.equal(num({ v: '87,5%' }), 87.5);
assert.equal(num({ v: 0.875, f: '87,5%' }), 87.5);
assert.equal(isoDate({ v: 'Date(2026,0,1)' }), '2026-01-01');
assert.equal(isoDate({ v: '31/12/2026' }), '2026-12-31');

const periodos = parseGviz(
  gviz(
    ['Ano', 'Início', 'Fim', 'Síntese'],
    [
      [2026, 'Date(2026,0,1)', 'Date(2026,11,31)', 'Síntese 2026'],
      [2027, null, null, 'sem números ainda'],
      [null, null, null, null],
    ],
  ),
);
const indicadores = parseGviz(
  gviz(
    ['Ano', 'Indicador', 'nome', 'numerador', 'denominador', 'detalhe', 'relato', 'observacao'],
    [
      [2026, 2, 'x', 6000, 12000, null, 'Relato', null],
      [2026, 3, 'x', 87.5, null, null, null, null],
      [2025, 2, 'x', 1, 1, null, null, null],
    ],
  ),
);
const qualitativas = parseGviz(
  gviz(['ano', 'pergunta', 'resposta', 'texto'], [[2026, 'iii', 'Sim', 'Primeiro.\n\nSegundo.'], [2026, 'V', '', 'ignorada'], [2026, 'III', '', 'Terceiro.']]),
);

const periods = buildPeriods(periodos, indicadores, qualitativas, INITIAL_PERIODS);
assert.deepEqual(periods.map((p) => p.year), ['2026', '2025']);
const p26 = periods[0];
assert.equal(p26.label, '2026 (01/01/2026 a 31/12/2026)');
assert.equal(p26.indicators.length, 7);
assert.equal(p26.indicators[1].numerator, 6000);
assert.equal(p26.indicators[1].context, 'Relato');
assert.equal(p26.indicators[0].numerator, null); // indicador sem linha = sem dado
assert.equal(p26.indicators[2].externalScore, 87.5);
assert.equal(p26.indicators[2].hasEvaluations, true);
assert.deepEqual(p26.qualitative, [{ pergunta: 'III', resposta: 'Sim', paragrafos: ['Primeiro.', 'Segundo.', 'Terceiro.'] }]);
assert.equal(p26.analyticalSynthesis, 'Síntese 2026');
// 2025 sem linha na aba Periodos fica como está no código, mesmo com linha em Indicadores
assert.equal(periods[1], INITIAL_PERIODS[0]);

console.log('check-planilha: ok');
