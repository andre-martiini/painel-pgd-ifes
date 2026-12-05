// Tela "Atualizar dados" (#editar): login Google, formulário do ano com prévia ao lado e publicação na planilha.
import { useMemo, useState } from 'react';
import { CheckCircle2, LogIn, LogOut, Save, TriangleAlert } from 'lucide-react';
import { EDITORES } from '../config';
import { OFFICIAL_2025_INDICATORS } from '../data/initialData';
import { anosDaPlanilha, formularioDoAno, Formulario, Grade, planoDeEscrita, previa, validar } from '../data/editor';
import { entrar, ErroPlanilha, escolherPlanilha, gravar, lerAbas, sair } from '../data/google';
import { PgdPeriod } from '../types/pgd';
import { OverviewView } from './OverviewView';
import { IfesMark } from './IfesMark';

const campo =
  'w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E20] focus:ring-1 focus:ring-[#1B5E20]';
const rotulo = 'block text-xs font-medium text-slate-600 mb-1';

export function EditorView({ periods }: { periods: PgdPeriod[] }) {
  const [sessao, setSessao] = useState<{ email: string; token: string } | null>(null);
  const [abas, setAbas] = useState<{ periodos: Grade; indicadores: Grade } | null>(null);
  const [form, setForm] = useState<Formulario | null>(null);
  const [original, setOriginal] = useState<Formulario | null>(null); // como veio da planilha
  const abrir = (f: Formulario) => {
    setForm(f);
    setOriginal(f);
  };
  const alterado = JSON.stringify(form) !== JSON.stringify(original);
  const [novoAno, setNovoAno] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  const falhou = (e: unknown) => {
    setErro(e instanceof Error ? e.message : String(e));
    if (e instanceof ErroPlanilha && e.status === 401) setSessao(null);
  };

  const carregar = async (token: string, ano?: string) => {
    const a = await lerAbas(token);
    setAbas(a);
    const alvo = ano ?? anosDaPlanilha(a.periodos)[0] ?? String(new Date().getFullYear());
    abrir(formularioDoAno(a.periodos, a.indicadores, alvo));
  };

  const login = async () => {
    setErro('');
    setOcupado(true);
    try {
      const s = await entrar();
      if (!EDITORES.includes(s.email)) {
        await sair();
        setErro(`A conta ${s.email} não está autorizada a atualizar o painel.`);
        return;
      }
      // login vencido no meio da edição: relê a planilha e mantém o que foi digitado
      const ler = async () => (form ? setAbas(await lerAbas(s.token)) : carregar(s.token));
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

  const logout = () => {
    if (alterado && !window.confirm('Sair sem publicar o que foi alterado?')) return;
    sair();
    setSessao(null);
    setAbas(null);
    setForm(null);
  };

  const trocarAno = (ano: string) => {
    if (!abas || !/^\d{4}$/.test(ano)) return;
    if (alterado && !window.confirm('Descartar o que foi alterado e ainda não foi publicado?')) return;
    setAviso('');
    setErro('');
    abrir(formularioDoAno(abas.periodos, abas.indicadores, ano));
  };

  const erros = useMemo(() => (form ? validar(form) : []), [form]);
  const periodoPrevia = useMemo(
    () => form && previa(form, periods.find((p) => p.year === form.ano)),
    [form, periods],
  );

  const publicar = async () => {
    if (!sessao || !form || erros.length) return;
    setErro('');
    setAviso('');
    setOcupado(true);
    try {
      // relê antes de gravar, para não sobrescrever linha que outra pessoa acabou de criar
      const atual = await lerAbas(sessao.token);
      await gravar(sessao.token, planoDeEscrita(atual.periodos, atual.indicadores, form));
      await carregar(sessao.token, form.ano);
      setAviso(`${form.ano} publicado na planilha. O painel público mostra em alguns minutos.`);
    } catch (e) {
      falhou(e);
    } finally {
      setOcupado(false);
    }
  };

  const mudar = (patch: Partial<Formulario>) => form && setForm({ ...form, ...patch });
  const mudarInd = (i: number, campoNome: keyof Formulario['indicadores'][number], valor: string) =>
    form && setForm({ ...form, indicadores: form.indicadores.map((x, j) => (j === i ? { ...x, [campoNome]: valor } : x)) });

  const anos = abas ? anosDaPlanilha(abas.periodos) : [];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3">
        <div className="max-w-[1500px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <IfesMark className="w-8 h-8 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-base font-bold font-display truncate">Atualizar dados do painel do PGD</h1>
              <a href="./" className="text-xs text-[#1B5E20] hover:underline">
                Voltar ao painel público
              </a>
            </div>
          </div>
          {sessao && (
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="truncate max-w-[220px]">{sessao.email}</span>
              <button type="button" onClick={logout} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-slate-100">
                <LogOut className="w-3.5 h-3.5" /> Sair
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-[1500px] mx-auto px-4 sm:px-6 py-6">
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
              Área da equipe do PGD. Entre com a conta Google do Ifes autorizada para editar os números do painel.
              Na primeira vez, o Google pede para você selecionar a planilha do painel.
            </p>
            <button
              type="button"
              onClick={login}
              disabled={ocupado}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1B5E20] hover:bg-[#2E7D32] disabled:opacity-60 text-white text-sm font-semibold rounded-lg"
            >
              <LogIn className="w-4 h-4" /> {ocupado ? 'Entrando…' : 'Entrar com Google'}
            </button>
          </div>
        )}

        {sessao && form && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)] items-start">
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                publicar();
              }}
            >
              <fieldset disabled={ocupado} className="space-y-5 min-w-0">
              <section className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label htmlFor="ano" className={rotulo}>Ano</label>
                    <select id="ano" value={anos.includes(form.ano) ? form.ano : ''} onChange={(e) => trocarAno(e.target.value)} className={campo}>
                      {!anos.includes(form.ano) && <option value="">{form.ano} (novo)</option>}
                      {anos.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end gap-2">
                    <div>
                      <label htmlFor="novo-ano" className={rotulo}>Abrir outro ano</label>
                      <input id="novo-ano" inputMode="numeric" maxLength={4} placeholder="ex.: 2026" value={novoAno} onChange={(e) => setNovoAno(e.target.value.trim())} className={`${campo} w-28`} />
                    </div>
                    <button type="button" onClick={() => trocarAno(novoAno)} disabled={!/^\d{4}$/.test(novoAno)} className="px-3 py-2 text-sm font-medium border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50">
                      Abrir
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="inicio" className={rotulo}>Início (dd/mm/aaaa)</label>
                    <input id="inicio" value={form.inicio} onChange={(e) => mudar({ inicio: e.target.value })} className={campo} />
                  </div>
                  <div>
                    <label htmlFor="fim" className={rotulo}>Fim (dd/mm/aaaa)</label>
                    <input id="fim" value={form.fim} onChange={(e) => mudar({ fim: e.target.value })} className={campo} />
                  </div>
                </div>
                <div>
                  <label htmlFor="sintese" className={rotulo}>Síntese analítica</label>
                  <textarea id="sintese" rows={4} value={form.sintese} onChange={(e) => mudar({ sintese: e.target.value })} className={campo} />
                </div>
              </section>

              {OFFICIAL_2025_INDICATORS.map((meta, i) => {
                const x = form.indicadores[i];
                const o = original?.indicadores[i];
                const nota = meta.kind === 'external_score';
                return (
                  <section key={meta.id} className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
                    <h2 className="text-sm font-bold text-slate-900">
                      {meta.shortCode} · {meta.shortName}
                    </h2>
                    <div className="grid grid-cols-2 gap-3">
                      <div className={nota ? 'col-span-2' : ''}>
                        <label htmlFor={`num-${i}`} className={rotulo}>
                          {nota ? 'Nota média (0 a 100; vazio = sem avaliações)' : meta.numeratorLabel}
                        </label>
                        <input id={`num-${i}`} inputMode="decimal" value={x.numerador} onChange={(e) => mudarInd(i, 'numerador', e.target.value)} className={campo} />
                      </div>
                      {!nota && (
                        <div>
                          <label htmlFor={`den-${i}`} className={rotulo}>{meta.denominatorLabel}</label>
                          <input id={`den-${i}`} inputMode="decimal" value={x.denominador} onChange={(e) => mudarInd(i, 'denominador', e.target.value)} className={campo} />
                        </div>
                      )}
                    </div>
                    <details className="text-sm" open={Boolean(o?.detalhe || o?.relato || o?.observacao)}>
                      <summary className="cursor-pointer text-xs font-medium text-[#1B5E20]">Textos do indicador (opcional)</summary>
                      <div className="mt-3 space-y-3">
                        <div>
                          <label htmlFor={`det-${i}`} className={rotulo}>Detalhe (linha curta abaixo do número)</label>
                          <input id={`det-${i}`} value={x.detalhe} onChange={(e) => mudarInd(i, 'detalhe', e.target.value)} className={campo} />
                        </div>
                        <div>
                          <label htmlFor={`rel-${i}`} className={rotulo}>Relato do Ifes</label>
                          <textarea id={`rel-${i}`} rows={2} value={x.relato} onChange={(e) => mudarInd(i, 'relato', e.target.value)} className={campo} />
                        </div>
                        <div>
                          <label htmlFor={`obs-${i}`} className={rotulo}>Observação</label>
                          <textarea id={`obs-${i}`} rows={2} value={x.observacao} onChange={(e) => mudarInd(i, 'observacao', e.target.value)} className={campo} />
                        </div>
                      </div>
                    </details>
                  </section>
                );
              })}
              </fieldset>

              <div className="sticky bottom-0 -mx-1 px-1 py-3 bg-[#F8FAFC]/95 backdrop-blur border-t border-slate-200">
                {erros.length > 0 && (
                  <ul className="mb-3 text-xs text-red-700 list-disc pl-5 space-y-0.5">
                    {erros.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                )}
                <button
                  type="submit"
                  disabled={ocupado || erros.length > 0}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1B5E20] hover:bg-[#2E7D32] disabled:opacity-50 text-white text-sm font-semibold rounded-lg"
                >
                  <Save className="w-4 h-4" /> {ocupado ? 'Publicando…' : `Publicar ${form.ano} no painel`}
                </button>
                <p className="mt-2 text-[11px] text-slate-500">
                  Grava na planilha do painel. As respostas qualitativas continuam na aba Qualitativas da planilha.
                </p>
              </div>
            </form>

            <aside className="xl:sticky xl:top-20" aria-label="Prévia do painel">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Prévia: como o painel vai ficar</div>
              <div className="p-4 bg-white border border-slate-200 rounded-xl">
                {periodoPrevia ? (
                  <OverviewView period={periodoPrevia} onInspectIndicator={() => {}} />
                ) : (
                  <p className="text-sm text-slate-500">Preencha o ano para ver a prévia.</p>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
