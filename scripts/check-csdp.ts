// Checagem da tela de indicadores da CSDP: bun scripts/check-csdp.ts
import assert from 'node:assert/strict';
import { formularioCsdp, planoCsdp, validarCsdp } from '../src/data/indicadoresCsdp';

const g = [
  ['indicador', 'nome', 'num2025', 'den2025', 'num2026', 'den2026', 'atualizado_em'],
  ['1', 'a', '468', '503', '488', '545', 'Dezembro de 2026'],
  ['2', 'b', '972', '2.101', '696', '1.879'],
  ['3', 'c', '759', '2101', '432', '1879'],
];
const f = formularioCsdp(g);
assert.equal(f.atualizado, 'Dezembro de 2026');
assert.equal(f.linhas[1].den2025, '2.101');
assert.deepEqual(validarCsdp(f), []);
assert.deepEqual(planoCsdp(g, f)[1].values[0], [972, 2101, 696, 1879]);
assert.deepEqual(planoCsdp(g, f)[3], { range: 'IndicadoresCSDP!G2', values: [["'Dezembro de 2026"]] });

// aba reordenada (3, 1, 2): cada indicador vai para a sua linha
const g2 = [g[0], g[3], g[1], g[2]];
const p2 = planoCsdp(g2, f);
assert.equal(p2[0].range, 'IndicadoresCSDP!C3:F3');
assert.deepEqual(p2[2].values[0], [759, 2101, 432, 1879]);
assert.equal(p2[2].range, 'IndicadoresCSDP!C2:F2');

f.linhas[0].num2026 = '600';
assert.match(validarCsdp(f)[0], /não pode passar/);
f.linhas[0].num2026 = '48,8';
assert.match(validarCsdp(f)[0], /dígitos/);
f.linhas[0].num2026 = '488';
f.atualizado = ' ';
assert.equal(validarCsdp(f).length, 1);
console.log('ok');
