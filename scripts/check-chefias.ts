// bun scripts/check-chefias.ts — conferência rápida da lista e do cruzamento do painel de chefias.
import { cruzar, emailDeFora, Filtro, filtrar, lerLista, MANUAL, mesclarLista, rascunho } from '../src/data/chefias';
import assert from 'node:assert/strict';

const lista = lerLista('Nome;E-mail;Setor\nAna Souza;ANA@ifes.edu.br;DG\n"Bia Lima",bia@ifes.edu.br,CSDP\nlinha sem email\nAna Souza;ana@ifes.edu.br;DG');
assert.equal(lista.length, 2);
assert.deepEqual(lista[0], { email: 'ana@ifes.edu.br', nome: 'Ana Souza', setor: 'DG' });
const l = cruzar([...lista, { email: 'c@ifes.edu.br', nome: 'Caio', setor: '' }], { 'ana@ifes.edu.br': { modulos: [0, 1, 2, 3], concluido: true }, 'bia@ifes.edu.br': { modulos: [0], concluido: false } });
assert.deepEqual(l.map((x) => x.situacao), ['concluiu', 'andamento', 'nao-iniciou']);
assert.ok(rascunho(lista[0]).mailto.startsWith('mailto:ana@ifes.edu.br?subject='));

// Andamento somado entre os dois e-mails da mesma pessoa; filtros por função, unidade e busca sem acento.
const gravada = [
  { email: 'ana@ifes.edu.br', nome: 'ANA', setor: 'DIR DE ENSINO', funcao: 'CD-0004', unidade: 'GUA', outrosEmails: ['ana2@ifes.edu.br'] },
  { email: 'bia@ifes.edu.br', nome: 'BIA', setor: 'COORD', funcao: '', unidade: 'VIT' },
];
const g = cruzar(gravada, { 'ana@ifes.edu.br': { modulos: [0, 1], concluido: false }, 'ana2@ifes.edu.br': { modulos: [1, 2, 3], concluido: false } });
assert.deepEqual(g.map((x) => x.situacao), ['concluiu', 'nao-iniciou']);
const nomes = (f: Partial<Filtro>) => filtrar(g, { funcao: 'com', unidade: '', busca: '', ...f }).map((x) => x.nome).join();
assert.equal(nomes({}), 'ANA');
assert.equal(nomes({ funcao: 'sem' }), 'BIA');
assert.equal(nomes({ funcao: 'todos' }), 'ANA,BIA');
assert.equal(nomes({ funcao: 'FG-' }), '');
assert.equal(nomes({ funcao: 'todos', unidade: 'VIT' }), 'BIA');
assert.equal(nomes({ busca: 'énsino' }), 'ANA');
assert.equal(nomes({ busca: 'ana2@ifes' }), 'ANA');

// Colar de novo não apaga função nem setor; e-mail alternativo atualiza a mesma pessoa; colado à mão entra como chefia.
const m = mesclarLista(gravada, lerLista('Ana Maria;ana2@ifes.edu.br\nBia;bia@ifes.edu.br\nCaio;caio@ifes.edu.br;CGP'));
assert.equal(m.length, 3);
assert.deepEqual(m[0], { ...gravada[0], nome: 'Ana Maria' });
assert.equal(m[1].funcao, MANUAL);
assert.equal(m[2].setor, 'CGP');

// E-mail do Ifes colado com o mesmo nome corrige quem só tinha e-mail de fora, sem criar outra pessoa.
const dani = { email: 'dani@gmail.com', nome: 'DANIELA SÁ', setor: 'CGP', funcao: 'FG-0001' };
const corrigida = mesclarLista([dani], lerLista('Daniela Sa;daniela.sa@ifes.edu.br'));
assert.deepEqual(corrigida, [{ ...dani, nome: 'Daniela Sa', outrosEmails: ['daniela.sa@ifes.edu.br'] }]);
assert.deepEqual(mesclarLista([dani], lerLista('Daniela Sa;dani@gmail.com\nDaniela Sa;daniela.sa@ifes.edu.br')), corrigida);
assert.deepEqual([dani,...corrigida].map(emailDeFora), [true, false]);
console.log('ok');
