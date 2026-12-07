// bun scripts/check-chefias.ts — conferência rápida da lista e do cruzamento do painel de chefias.
import { cruzar, lerLista, rascunho } from '../src/data/chefias';
import assert from 'node:assert/strict';

const lista = lerLista('Nome;E-mail;Setor\nAna Souza;ANA@ifes.edu.br;DG\n"Bia Lima",bia@ifes.edu.br,CSDP\nlinha sem email\nAna Souza;ana@ifes.edu.br;DG');
assert.equal(lista.length, 2);
assert.deepEqual(lista[0], { email: 'ana@ifes.edu.br', nome: 'Ana Souza', setor: 'DG' });
const l = cruzar([...lista, { email: 'c@ifes.edu.br', nome: 'Caio', setor: '' }], { 'ana@ifes.edu.br': { modulos: [0, 1, 2, 3], concluido: true }, 'bia@ifes.edu.br': { modulos: [0], concluido: false } });
assert.deepEqual(l.map((x) => x.situacao), ['concluiu', 'andamento', 'nao-iniciou']);
assert.ok(rascunho(lista[0]).mailto.startsWith('mailto:ana@ifes.edu.br?subject='));
console.log('ok');
