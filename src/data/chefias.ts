// Painel de conclusão da capacitação das chefias (#chefias): lista esperada x andamento gravado no Firestore
// (projeto sgch-ifes; regras em SGCG_Ifes/firestore.rules). Nada é enviado: o sino só monta o rascunho do e-mail.
import { getApp } from 'firebase/app';
import { collection, doc, getDocs, getFirestore, writeBatch } from 'firebase/firestore';

export type Chefia = { email: string; nome: string; setor: string };
export type Andamento = { modulos: number[]; concluido: boolean };
export type Linha = Chefia & { situacao: 'concluiu' | 'andamento' | 'nao-iniciou'; modulos: number };

export const MODULOS_TOTAL = 4;
export const URL_CAPACITACAO = 'https://andre-martiini.github.io/painel-pgd-ifes/chefias/capacitacao-chefias-estagio-probatorio.html';

// Colado do Excel/Planilhas (tab), CSV com ; ou , : nome, e-mail, setor (uma pessoa por linha; cabeçalho é ignorado).
export function lerLista(texto: string): Chefia[] {
  const vistos = new Map<string, Chefia>();
  for (const l of texto.split(/\r?\n/)) {
    const c = l.split(/\t|;|,/).map((x) => x.trim().replace(/^"|"$/g, ''));
    const email = c.find((x) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x))?.toLowerCase();
    if (!email) continue;
    const resto = c.filter((x) => x.toLowerCase() !== email);
    vistos.set(email, { email, nome: resto[0] ?? '', setor: resto[1] ?? '' });
  }
  return [...vistos.values()];
}

export function cruzar(lista: Chefia[], andamentos: Record<string, Andamento>): Linha[] {
  return lista
    .map((c) => {
      const a = andamentos[c.email];
      const modulos = a ? new Set(a.modulos).size : 0;
      const situacao = a?.concluido || modulos >= MODULOS_TOTAL ? 'concluiu' : modulos > 0 ? 'andamento' : 'nao-iniciou';
      return { ...c, situacao, modulos } as Linha;
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function rascunho(c: Chefia) {
  const assunto = 'Lembrete: capacitação de chefias — Estágio Probatório';
  const corpo = `${c.nome ? `Prezado(a) ${c.nome},` : 'Prezado(a),'}\n\nIdentificamos que a sua capacitação de chefias sobre o Estágio Probatório (Resoluções CONSUP/Ifes nº 399 e 400/2026) ainda não foi concluída. Ela leva poucos minutos e pode ser feita neste endereço, entrando com a sua conta Google do Ifes:\n\n${URL_CAPACITACAO}\n\nQualquer dúvida, fale com a CSDP.\n\nAtenciosamente,`;
  return { assunto, corpo, mailto: `mailto:${c.email}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}` };
}

const db = () => getFirestore(getApp());

export async function carregar(): Promise<{ lista: Chefia[]; andamentos: Record<string, Andamento> }> {
  const [l, a] = await Promise.all([getDocs(collection(db(), 'capacitacao_chefias_lista')), getDocs(collection(db(), 'capacitacao_chefias'))]);
  const andamentos: Record<string, Andamento> = {};
  a.forEach((d) => (andamentos[d.id] = { modulos: d.data().modulos ?? [], concluido: !!d.data().concluido }));
  return { lista: l.docs.map((d) => d.data() as Chefia), andamentos };
}

export async function salvarLista(lista: Chefia[]) {
  for (let i = 0; i < lista.length; i += 400) {
    const b = writeBatch(db());
    lista.slice(i, i + 400).forEach((c) => b.set(doc(db(), 'capacitacao_chefias_lista', c.email), c));
    await b.commit();
  }
}
