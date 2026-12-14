// Tela #indicadores-csdp: a equipe da CSDP atualiza os números da página de indicadores (login Google, mesma planilha do PGD).
import { useMemo, useState } from 'react';
import { CheckCircle2, LogIn, LogOut, Save, TriangleAlert } from 'lucide-react';
import { EDITORES } from '../config';
import { CAMPOS, FormCsdp, formularioCsdp, INDICADORES_CSDP, planoCsdp, validarCsdp } from '../data/indicadoresCsdp';
import { entrar, ErroPlanilha, escolherPlanilha, gravar, lerCsdp, sair } from '../data/google';
import { IfesMark } from './IfesMark';

const campo =
  'w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E20] focus:ring-1 focus:ring-[#1B5E20]';
const ROTULOS = { num2025: 'Numerador 2025', den2025: 'Denominador 2025', num2026: 'Numerador 2026', den2026: 'Denominador 2026' };

export function IndicadoresCsdpView() {
  const [sessao, setSessao] = useState<{ email: string; token: string } | null>(null);
  const [form, setForm] = useState<FormCsdp | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const erros = useMemo(() => (form ? validarCsdp(form) : []), [form]);

  const falhou = (e: unknown) => {
    setErro(e instanceof Error ? e.message : String(e));
    if (e instanceof ErroPlanilha && e.status === 401) setSessao(null);
  };

  const login = async () => {
    setErro('');
    setOcupado(true);
    try {
      const s = await entrar();
      if (!EDITORES.includes(s.email)) {
        await sair();
        setErro(`A conta ${s.email} não está autorizada a atualizar os indicadores.`);
        return;
      }
      const ler = async () => setForm(formularioCsdp(await lerCsdp(s.token)));
      try {
        await ler();
      } catch (e) {
        // primeira vez da conta: a planilha ainda não foi liberada a esta tela
        if (!(e instanceof ErroPlanilha) || (e.status !== 403 && e.status !== 404)) throw e;
        if (!(await escolherPlanilha(s.token)))
          throw new Error('Para continuar, clique em "Entrar com Google" de novo e, na janela do Google, selecione a planilha do painel e clique em Selecionar.');
        await ler();
      }
      setSessao(s);
    } catch (e) {
      falhou(e);
    } finally {
      setOcupado(false);
    }
  };

  const publicar = async () => {
    if (!sessao || !form || erros.length) return;
    setErro('');
    setAviso('');
    setOcupado(true);
    try {
      // relê antes de gravar: cada indicador vai para a linha que a aba tem agora
      await gravar(sessao.token, planoCsdp(await lerCsdp(sessao.token), form));
      setForm(formularioCsdp(await lerCsdp(sessao.token)));
      setAviso('Números publicados. A página de indicadores mostra os novos valores em alguns minutos.');
    } catch (e) {
      falhou(e);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <IfesMark className="w-8 h-8 shrink-0" />
            <div>
              <h1 className="text-base font-bold font-display">Atualizar indicadores da CSDP</h1>
              <a href="./indicadores-csdp/" className="text-xs text-[#1B5E20] hover:underline">Ver a página de indicadores</a>
            </div>
          </div>
          {sessao && (
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="truncate max-w-[220px]">{sessao.email}</span>
              <button type="button" onClick={() => { sair(); setSessao(null); setForm(null); }} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-slate-100">
                <LogOut className="w-3.5 h-3.5" /> Sair
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6">
        {erro && (
          <div role="alert" className="mb-4 flex gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            <TriangleAlert className="w-4 h-4 shrink-0 mt-0.5" /> {erro}
          </div>
        )}
        {aviso && (
          <div role="status" className="mb-4 flex gap-2 p-3 rounded-lg bg-green-50 border border-green-200 text-sm text-green-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> {aviso}
          </div>
        )}

        {!sessao && (
          <div className="max-w-md mx-auto mt-10 p-6 bg-white border border-slate-200 rounded-xl text-center">
            <p className="text-sm text-slate-600 mb-5">
              Entre com a conta Google do Ifes autorizada. Na primeira vez, o Google pede para você selecionar a planilha do painel.
            </p>
            <button type="button" onClick={login} disabled={ocupado} className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1B5E20] hover:bg-[#2E7D32] disabled:opacity-60 text-white text-sm font-semibold rounded-lg">
              <LogIn className="w-4 h-4" /> {ocupado ? 'Entrando…' : 'Entrar com Google'}
            </button>
          </div>
        )}

        {sessao && form && (
          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); publicar(); }}>
            <fieldset disabled={ocupado} className="space-y-5 min-w-0">
              {INDICADORES_CSDP.map((nome, i) => (
                <section key={nome} className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
                  <h2 className="text-sm font-bold">Indicador {i + 1} · {nome}</h2>
                  <div className="grid grid-cols-2 gap-3">
                    {CAMPOS.map((c) => (
                      <div key={c}>
                        <label htmlFor={`${c}-${i}`} className="block text-xs font-medium text-slate-600 mb-1">{ROTULOS[c]}</label>
                        <input
                          id={`${c}-${i}`}
                          inputMode="numeric"
                          value={form.linhas[i][c]}
                          onChange={(e) => setForm({ ...form, linhas: form.linhas.map((l, k) => (k === i ? { ...l, [c]: e.target.value } : l)) })}
                          className={campo}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              ))}
              <section className="p-4 bg-white border border-slate-200 rounded-xl">
                <label htmlFor="atualizado" className="block text-xs font-medium text-slate-600 mb-1">Última atualização (aparece no rodapé da página)</label>
                <input id="atualizado" value={form.atualizado} onChange={(e) => setForm({ ...form, atualizado: e.target.value })} placeholder="ex.: Janeiro de 2027" className={campo} />
              </section>
            </fieldset>
            {erros.length > 0 && (
              <ul className="text-xs text-red-700 list-disc pl-5 space-y-0.5">{erros.map((e) => <li key={e}>{e}</li>)}</ul>
            )}
            <button type="submit" disabled={ocupado || erros.length > 0} className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1B5E20] hover:bg-[#2E7D32] disabled:opacity-50 text-white text-sm font-semibold rounded-lg">
              <Save className="w-4 h-4" /> {ocupado ? 'Publicando…' : 'Publicar números'}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
