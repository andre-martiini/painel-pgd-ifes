// Checagem da tela "Atualizar dados": bun scripts/check-editor.ts
import assert from 'node:assert/strict';
import { anosDaPlanilha, formularioDoAno, planoDeEscrita, previa, validar } from '../src/data/editor';

const periodos = [
  ['ano', 'inicio', 'fim', 'sintese'],
  ['2025', '01/01/2025', '31/12/2025', 'Síntese 2025'],
];
const indicadores = [
  ['ano', 'indicador', 'nome', 'numerador', 'denominador', 'detalhe', 'relato', 'observacao'],
  ['2025', '1', 'Alinhamento', '0', '11.426', 'sem vinculação: 11.426', 'relato 1'],
  ['2025', '2', 'Metas', '5548', '11426'],
  ['2025', '3', 'Satisfação', '', '', '', '', 'sem avaliações'],
];

assert.deepEqual(anosDaPlanilha([...periodos, ['2026'], ['x'], ['']]), ['2026', '2025']);

// ano existente: lê o que está na planilha
const f = formularioDoAno(periodos, indicadores, '2025');
assert.equal(f.sintese, 'Síntese 2025');
assert.deepEqual(f.indicadores[0], { numerador: '0', denominador: '11.426', detalhe: 'sem vinculação: 11.426', relato: 'relato 1', observacao: '' });
assert.equal(f.indicadores[2].observacao, 'sem avaliações');
assert.equal(f.indicadores[6].numerador, '');
assert.deepEqual(validar(f), []);

// gravação: linhas existentes atualizadas no lugar, as que faltam no fim; texto com apóstrofo
const plano = planoDeEscrita(periodos, indicadores, f);
assert.deepEqual(plano[0], { range: 'Periodos!A2:D2', values: [[2025, '01/01/2025', '31/12/2025', "'Síntese 2025"]] });
assert.deepEqual(plano[1], { range: 'Indicadores!D2:H2', values: [[0, 11426, "'sem vinculação: 11.426", "'relato 1", '']] });
assert.equal(plano[3].range, 'Indicadores!D4:H4');
assert.equal(plano[3].values[0][1], ''); // nota (Ind. 03) não tem denominador
assert.deepEqual(plano[4], { range: 'Indicadores!A5:H5', values: [[2025, 4, 'Abrangência do PGD', '', '', '', '', '']] });
assert.equal(plano[7].range, 'Indicadores!A8:H8');

// ano novo: tudo entra depois da última linha
const n = formularioDoAno(periodos, indicadores, '2026');
assert.equal(n.inicio, '01/01/2026');
n.indicadores[1] = { ...n.indicadores[1], numerador: '87,5', denominador: '100' };
const planoNovo = planoDeEscrita(periodos, indicadores, n);
assert.equal(planoNovo[0].range, 'Periodos!A3:D3');
assert.deepEqual(planoNovo[2], { range: 'Indicadores!A6:H6', values: [[2026, 2, 'Metas Alcançadas', 87.5, 100, '', '', '']] });
assert.equal(planoNovo[7].range, 'Indicadores!A11:H11');

// validação
const ruim = formularioDoAno(periodos, indicadores, '2026');
ruim.fim = '31/02/2026';
ruim.indicadores[0] = { ...ruim.indicadores[0], numerador: '10', denominador: '5' };
ruim.indicadores[1] = { ...ruim.indicadores[1], numerador: 'abc' };
ruim.indicadores[2] = { ...ruim.indicadores[2], numerador: '120' };
const erros = validar(ruim);
assert.equal(erros.length, 4, erros.join('\n'));
assert.ok(erros.some((e) => e.startsWith('Fim')));

// prévia usa a mesma conversão do painel
const p = previa(n);
assert.equal(p?.year, '2026');
assert.equal(p?.label, '2026 (01/01/2026 a 31/12/2026)');
assert.equal(p?.indicators[1].numerator, 87.5);
assert.equal(previa(f)?.indicators[2].hasEvaluations, false);

// achados da revisão: data sem zero, milhar em inglês, célula em %, ano repetido
const semZero = formularioDoAno([periodos[0], ['2026', '1/7/2026', '30/6/2027', '']], indicadores, '2026');
assert.equal(semZero.fim, '30/06/2027');
assert.ok(!validar(semZero).some((e) => e.startsWith('Fim')));
const milhar = formularioDoAno(periodos, indicadores, '2025');
milhar.indicadores[1] = { ...milhar.indicadores[1], numerador: '5,548' };
assert.ok(validar(milhar).some((e) => e.includes('contagens')));
const pct = formularioDoAno(periodos, [indicadores[0], ['2025', '3', 'x', '87,50%']], '2025');
assert.equal(planoDeEscrita(periodos, [indicadores[0], ['2025', '3', 'x', '87,50%']], pct)[3].values[0][0], '87,5%');
const dup = [...periodos, ['2025', '01/01/2025', '31/12/2025', 'segunda']];
assert.equal(formularioDoAno(dup, indicadores, '2025').sintese, 'segunda');
assert.equal(planoDeEscrita(dup, indicadores, f)[0].range, 'Periodos!A3:D3');

console.log('Check-editor: ok');

// erros da planilha em linguagem simples; falta de escopo volta ao botão de entrar
const { erroDaPlanilha } = await import('../src/data/google');
const escopo = erroDaPlanilha(403, 'Request had insufficient authentication scopes.');
assert.equal(escopo.status, 401);
assert.match(escopo.message, /marque a caixa/);
assert.match(erroDaPlanilha(403, 'The caller does not have permission').message, /permissão de edição/);
assert.equal(erroDaPlanilha(401, '').status, 401);
assert.match(erroDaPlanilha(404, 'Requested entity was not found.').message, /selecione a planilha/);
assert.match(escopo.message, /arquivos específicos/);
console.log('erros da planilha ok');
