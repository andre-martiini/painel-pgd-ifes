// Login Google (Firebase Auth) e leitura/gravação na planilha com o token da própria pessoa.
// Quem decide se pode gravar é o Google: só quem tem edição na planilha consegue (403 para os demais);
// cabeçalhos e nomes de abas estão protegidos para só o André mudar.
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, inMemoryPersistence, setPersistence, signInWithPopup, signOut } from 'firebase/auth';
import { FIREBASE, PLANILHA_ID } from '../config';
import type { Escrita, Grade } from './editor';

const auth = getAuth(initializeApp(FIREBASE));
const pronto = setPersistence(auth, inMemoryPersistence);
const API = `https://sheets.googleapis.com/v4/spreadsheets/${PLANILHA_ID}`;

export class ErroPlanilha extends Error {
  constructor(readonly status: number, msg: string) {
    super(msg);
  }
}

export async function entrar(): Promise<{ email: string; token: string }> {
  await pronto;
  const provider = new GoogleAuthProvider();
  provider.addScope('https://www.googleapis.com/auth/spreadsheets');
  provider.setCustomParameters({ prompt: 'select_account' });
  const r = await signInWithPopup(auth, provider);
  const token = GoogleAuthProvider.credentialFromResult(r)?.accessToken;
  if (!token || !r.user.email) throw new Error('O Google não devolveu a permissão da planilha. Tente entrar de novo.');
  return { email: r.user.email.toLowerCase(), token };
}

export const sair = () => signOut(auth);

async function api(token: string, path: string, init?: RequestInit) {
  const r = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  if (r.ok) return r.json();
  const detalhe = (await r.json().catch(() => null))?.error?.message ?? '';
  if (r.status === 401) throw new ErroPlanilha(401, 'O login expirou. Entre de novo.');
  if (r.status === 403) throw new ErroPlanilha(403, `Sua conta não tem permissão de edição na planilha do painel. Peça ao André. (${detalhe})`);
  throw new ErroPlanilha(r.status, `A planilha recusou (${r.status}). ${detalhe}`);
}

export async function lerAbas(token: string): Promise<{ periodos: Grade; indicadores: Grade }> {
  const q = new URLSearchParams([['ranges', 'Periodos!A:D'], ['ranges', 'Indicadores!A:H']]);
  const r = await api(token, `/values:batchGet?${q}`);
  const [p, i] = r.valueRanges.map((x: { values?: Grade }) => x.values ?? []);
  return { periodos: p, indicadores: i };
}

export const gravar = (token: string, data: Escrita[]) =>
  api(token, '/values:batchUpdate', { method: 'POST', body: JSON.stringify({ valueInputOption: 'USER_ENTERED', data }) });
