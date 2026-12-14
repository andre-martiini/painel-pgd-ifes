// Login Google (Firebase Auth) e leitura/gravação na planilha com o token da própria pessoa.
// Quem decide se pode gravar é o Google: só quem tem edição na planilha consegue (403 para os demais);
// cabeçalhos e nomes de abas estão protegidos para só o André mudar.
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, inMemoryPersistence, setPersistence, signInWithPopup, signOut } from 'firebase/auth';
import { FIREBASE, PICKER_CHAVE, PLANILHA_ID } from '../config';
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
  // drive.file = só os arquivos que a pessoa abriu com esta tela (não sensível: sem o aviso de
  // "app não verificado"). A planilha é liberada uma vez pela janela do Google (escolherPlanilha).
  provider.addScope('https://www.googleapis.com/auth/drive.file');
  // 'consent' mostra sempre a tela de permissões: se a pessoa desmarcou a caixa numa vez anterior,
  // o Google não pergunta de novo sozinho.
  provider.setCustomParameters({ prompt: 'consent select_account' });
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
  throw erroDaPlanilha(r.status, (await r.json().catch(() => null))?.error?.message ?? '');
}

// 401 = precisa entrar de novo (a tela volta ao botão "Entrar com Google").
export function erroDaPlanilha(status: number, detalhe: string): ErroPlanilha {
  if (status === 401) return new ErroPlanilha(401, 'O login expirou. Entre de novo.');
  if (status === 403 && /insufficient authentication scopes/i.test(detalhe))
    return new ErroPlanilha(
      401,
      'O Google não liberou o acesso à planilha. Clique em "Entrar com Google" de novo e, na tela de permissões, marque a caixa "Ver, editar, criar e excluir apenas os arquivos específicos do Google Drive que você usa com este app" antes de continuar.',
    );
  if (status === 404)
    return new ErroPlanilha(404, 'A planilha do painel ainda não foi liberada para esta tela. Clique em "Entrar com Google" de novo e, na janela do Google, selecione a planilha do painel.');
  if (status === 403) return new ErroPlanilha(403, 'Sua conta ainda não tem permissão de edição na planilha do painel. Peça ao André para compartilhar a planilha com você como editor.');
  return new ErroPlanilha(status, `A planilha recusou (${status}). ${detalhe}`);
}

export async function lerAbas(token: string): Promise<{ periodos: Grade; indicadores: Grade }> {
  const q = new URLSearchParams([['ranges', 'Periodos!A:D'], ['ranges', 'Indicadores!A:H']]);
  const r = await api(token, `/values:batchGet?${q}`);
  const [p, i] = r.valueRanges.map((x: { values?: Grade }) => x.values ?? []);
  return { periodos: p, indicadores: i };
}

export const gravar = (token: string, data: Escrita[]) =>
  api(token, '/values:batchUpdate', { method: 'POST', body: JSON.stringify({ valueInputOption: 'USER_ENTERED', data }) });

// Janela do Google (Picker) para a pessoa liberar a planilha do painel a esta tela, uma vez por conta:
// o Google guarda a liberação e as próximas entradas já leem direto.
const PROJETO_NUMERO = FIREBASE.appId.split(':')[1];
let gapiPronto: Promise<void> | undefined;
function carregarPicker() {
  return (gapiPronto ??= new Promise<void>((ok, falha) => {
    const erro = () => {
      gapiPronto = undefined;
      falha(new Error('Não foi possível abrir a janela do Google. Confira a internet e tente de novo.'));
    };
    const s = document.createElement('script');
    s.src = 'https://apis.google.com/js/api.js';
    s.onload = () => (window as any).gapi.load('picker', { callback: ok, onerror: erro });
    s.onerror = erro;
    document.head.append(s);
  }));
}

export async function escolherPlanilha(token: string): Promise<boolean> {
  await carregarPicker();
  const p = (window as any).google.picker;
  return new Promise((ok) => {
    new p.PickerBuilder()
      .setAppId(PROJETO_NUMERO)
      .setOAuthToken(token)
      .setDeveloperKey(PICKER_CHAVE)
      .setLocale('pt-BR')
      .setTitle('Selecione a planilha do painel do PGD e clique em Selecionar')
      .addView(new p.DocsView(p.ViewId.SPREADSHEETS).setFileIds(PLANILHA_ID).setMode(p.DocsViewMode.LIST))
      .setCallback((d: { action: string; docs?: { id: string }[] }) => {
        if (d.action === p.Action.PICKED) ok(!!d.docs?.some((x) => x.id === PLANILHA_ID));
        else if (d.action === p.Action.CANCEL) ok(false);
      })
      .build()
      .setVisible(true);
  });
}

export async function lerCsdp(token: string): Promise<Grade> {
  const r = await api(token, '/values/IndicadoresCSDP!A1:G4');
  return r.values ?? [];
}
