// Painel de conclusão da capacitação das chefias (#chefias): lista esperada x andamento gravado no Firestore
// (projeto sgch-ifes; regras em SGCG_Ifes/firestore.rules). Nada é enviado: o sino só monta o rascunho do e-mail.
import { getApp } from 'firebase/app';
import { collection, doc, getDocs, getFirestore, writeBatch } from 'firebase/firestore';

// funcao: nível da função (CD-0004, FG-0001, FUC-0001...); '' = servidor sem função. unidade: campus (sigla da UPAG).
// outrosEmails: outros endereços @ifes.edu.br da mesma pessoa, com que ela também pode ter entrado na capacitação.
export type Chefia = { email: string; nome: string; setor: string; funcao?: string; unidade?: string; outrosEmails?: string[] };
export type Filtro = { funcao: string; unidade: string; busca: string };
export type Andamento = { modulos: number[]; concluido: boolean };
export type Linha = Chefia & { situacao: 'concluiu' | 'andamento' | 'nao-iniciou'; modulos: number };

export const MODULOS_TOTAL = 4;
export const MANUAL = 'Incluída à mão';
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

// Lista colada por cima da gravada: campo vazio não apaga o que já existe, e quem foi colado à mão conta como chefia.
// E-mail colado que já é o alternativo de alguém atualiza essa pessoa, sem criar outra. E-mail do Ifes colado com o mesmo
// nome de quem só tinha e-mail de fora é a correção dele: entra como alternativo.
export function mesclarLista(atual: Chefia[], nova: Chefia[]): Chefia[] {
  const saida = new Map<string, Chefia>();
  for (const n of nova) {
    const pessoas = [...saida.values(), ...atual.filter((c) => !saida.has(c.email))]; // já com as linhas anteriores
    let a = pessoas.find((c) => c.email === n.email) ?? pessoas.find((c) => c.outrosEmails?.includes(n.email));
    if (!a && n.nome && !emailDeFora(n)) {
      const iguais = pessoas.filter((c) => semAcento(c.nome) === semAcento(n.nome));
      if (iguais.length === 1 && emailDeFora(iguais[0])) a = { ...iguais[0], outrosEmails: [...(iguais[0].outrosEmails ?? []), n.email] };
    }
    const email = a?.email ?? n.email;
    saida.set(email, { ...a, email, nome: n.nome || a?.nome || '', setor: n.setor || a?.setor || '', funcao: a?.funcao || MANUAL });
  }
  return [...saida.values()];
}

const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// funcao: 'com' (qualquer função), 'sem', 'todos' ou o começo do nível (CD, FG, FG-0001...).
export function filtrar<T extends Chefia>(linhas: T[], f: Filtro): T[] {
  const busca = semAcento(f.busca.trim());
  return linhas.filter(
    (l) =>
      (f.funcao === 'todos' || (f.funcao === 'com' ? !!l.funcao : f.funcao === 'sem' ? !l.funcao : !!l.funcao?.startsWith(f.funcao))) &&
      (!f.unidade || l.unidade === f.unidade) &&
      (!busca || semAcento([l.nome, l.email, l.setor, ...(l.outrosEmails ?? [])].join(' ')).includes(busca)),
  );
}

// A capacitação só aceita login @ifes.edu.br: quem está na lista só com e-mail pessoal nunca apareceria como concluído.
export const emailDeFora = (c: Chefia) => ![c.email, ...(c.outrosEmails ?? [])].some((e) => e.endsWith('@ifes.edu.br'));

export function cruzar(lista: Chefia[], andamentos: Record<string, Andamento>): Linha[] {
  return lista
    .map((c) => {
      const as = [c.email, ...(c.outrosEmails ?? [])].flatMap((e) => andamentos[e] ?? []);
      const modulos = new Set(as.flatMap((a) => a.modulos)).size;
      const situacao = as.some((a) => a.concluido) || modulos >= MODULOS_TOTAL ? 'concluiu' : modulos > 0 ? 'andamento' : 'nao-iniciou';
      return { ...c, situacao, modulos } as Linha;
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function rascunho(c: Chefia) {
  const assunto = 'Lembrete: capacitação de chefias — Estágio Probatório';
  const corpo = `${c.nome ? `Prezado(a) ${c.nome},` : 'Prezado(a),'}\n\nIdentificamos que a sua capacitação de chefias sobre o Estágio Probatório (Resoluções CONSUP/Ifes nº 399 e 400/2026) ainda não foi concluída. Ela tem carga horária de 1 hora e pode ser feita neste endereço, entrando com a sua conta Google do Ifes:\n\n${URL_CAPACITACAO}\n\nQualquer dúvida, fale com a CSDP.\n\nAtenciosamente,`;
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
