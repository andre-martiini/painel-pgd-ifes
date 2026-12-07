// Tela da equipe (#chefias): quem da chefia concluiu a capacitação, quem não, e o sino que monta o rascunho do lembrete.
// O sino abre o rascunho no programa de e-mail da pessoa; nada é enviado pelo painel.
import { useState } from 'react';
import { Bell, CheckCircle2, LogIn, LogOut } from 'lucide-react';
import { EDITORES } from '../config';
import { entrar, sair } from '../data/google';
import { carregar, Chefia, cruzar, emailDeFora, filtrar, lerLista, Linha, mesclarLista, MODULOS_TOTAL, rascunho, salvarLista } from '../data/chefias';
import { IfesMark } from './IfesMark';

const rotulo = { concluiu: 'Concluiu', andamento: 'Em andamento', 'nao-iniciou': 'Não iniciou' } as const;
const cor = { concluiu: 'text-green-700 bg-green-50', andamento: 'text-amber-700 bg-amber-50', 'nao-iniciou': 'text-red-700 bg-red-50' } as const;

export function ChefiasView() {
  const [email, setEmail] = useState('');
  const [todas, setTodas] = useState<Linha[]>([]);
  const [filtro, setFiltro] = useState({ funcao: 'com', unidade: '', busca: '' });
  const [lista, setLista] = useState<Chefia[]>([]);
  const [colado, setColado] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const atualizar = async () => {
    const d = await carregar();
    setLista(d.lista);
    setTodas(cruzar(d.lista, d.andamentos));
  };
  const rodar = async (f: () => Promise<void>) => {
    setErro('');
    setAviso('');
    setOcupado(true);
    try {
      await f();
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setOcupado(false);
    }
  };

  const login = () =>
    rodar(async () => {
      const s = await entrar();
      if (!EDITORES.includes(s.email)) {
        await sair();
        throw new Error(`A conta ${s.email} não está autorizada a ver este painel.`);
      }
      setEmail(s.email);
      await atualizar();
    });

  const carregarLista = () =>
    rodar(async () => {
      const nova = lerLista(colado);
      if (!nova.length) throw new Error('Não achei nenhum e-mail na lista colada.');
      await salvarLista(mesclarLista((await carregar()).lista, nova));
      setColado('');
      await atualizar();
      setAviso(`${nova.length} chefias gravadas na lista.`);
    });

  const linhas = filtrar(todas, filtro);
  const opcoes = (v: (string | undefined)[]) => [...new Set(v.filter((x): x is string => !!x))].sort();
  const niveis = opcoes(todas.map((l) => l.funcao));
  const grupos = opcoes(niveis.filter((n) => n.includes('-')).map((n) => n.split('-')[0]));
  const deFora = linhas.filter(emailDeFora).length;
  const pendentes = linhas.filter((l) => l.situacao !== 'concluiu');
  const copiarPendentes = () =>
    rodar(async () => {
      const r = rascunho({ email: '', nome: '' } as Chefia);
      await navigator.clipboard.writeText(`Para (Cco): ${pendentes.map((p) => p.email).join('; ')}\nAssunto: ${r.assunto}\n\n${r.corpo}`);
      setAviso(`Rascunho com ${pendentes.length} destinatários copiado. Cole no e-mail, revise e envie você.`);
    });

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex items-center justify-between gap-3">
          <IfesMark />
          <h1 className="text-lg font-semibold text-slate-800">Capacitação das chefias — quem concluiu</h1>
          {email ? (
            <button onClick={() => sair().then(() => { setEmail(''); setTodas([]); setLista([]); })} className="text-xs text-slate-500 flex items-center gap-1">
              <LogOut size={14} /> {email}
            </button>
          ) : null}
        </div>
        {erro && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{erro}</p>}
        {aviso && <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">{aviso}</p>}

        {!email ? (
          <button disabled={ocupado} onClick={login} className="px-4 py-2 rounded-lg bg-[#1B5E20] text-white text-sm flex items-center gap-2 disabled:opacity-50">
            <LogIn size={16} /> Entrar com Google
          </button>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 text-sm">
              <select aria-label="Função" value={filtro.funcao} onChange={(e) => setFiltro({ ...filtro, funcao: e.target.value })} className="p-2 border border-slate-300 rounded-lg bg-white">
                <option value="com">Só quem tem função</option>
                {grupos.map((g) => <option key={g} value={`${g}-`}>{g} (todos os níveis)</option>)}
                {niveis.map((n) => <option key={n} value={n}>{n}</option>)}
                <option value="sem">Sem função</option>
                <option value="todos">Todos os servidores</option>
              </select>
              <select aria-label="Unidade" value={filtro.unidade} onChange={(e) => setFiltro({ ...filtro, unidade: e.target.value })} className="p-2 border border-slate-300 rounded-lg bg-white">
                <option value="">Todas as unidades</option>
                {opcoes(todas.map((l) => l.unidade)).map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
              <input type="search" aria-label="Buscar" placeholder="Nome, e-mail ou setor" value={filtro.busca} onChange={(e) => setFiltro({ ...filtro, busca: e.target.value })} className="p-2 border border-slate-300 rounded-lg flex-1 min-w-48" />
            </div>
            <p className="text-xs text-slate-500">
              Mostrando {linhas.length} de {todas.length}. Os totais e o rascunho abaixo valem só para quem está no filtro.
              {deFora > 0 && ` ${deFora} sem e-mail @ifes.edu.br na lista: a conclusão dessas pessoas não é reconhecida. Para corrigir, cole abaixo o mesmo nome com o e-mail do Ifes.`}
            </p>
            <div className="flex flex-wrap gap-3 text-sm">
              <span className="px-3 py-1 rounded-full bg-green-50 text-green-700">{linhas.filter((l) => l.situacao === 'concluiu').length} concluíram</span>
              <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700">{linhas.filter((l) => l.situacao === 'andamento').length} em andamento</span>
              <span className="px-3 py-1 rounded-full bg-red-50 text-red-700">{linhas.filter((l) => l.situacao === 'nao-iniciou').length} não iniciaram</span>
              {pendentes.length > 0 && (
                <button onClick={copiarPendentes} className="px-3 py-1 rounded-full border border-slate-300 text-slate-700 flex items-center gap-1">
                  <Bell size={14} /> Copiar rascunho para os {pendentes.length} pendentes do filtro
                </button>
              )}
            </div>
            <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-slate-100 text-left text-xs text-slate-600">
                <tr><th className="p-2">Nome</th><th>Setor</th><th>Função</th><th>Situação</th><th>Módulos</th><th className="text-center px-2">Lembrete</th></tr>
              </thead>
              <tbody>
                {linhas.map((l) => (
                  <tr key={l.email} className="border-t border-slate-100">
                    <td className="p-2">{l.nome || l.email}<div className="text-xs text-slate-400">{l.email}{emailDeFora(l) && <span className="ml-1 text-amber-700">(não é do Ifes)</span>}</div></td>
                    <td>{l.setor}{l.unidade && <div className="text-xs text-slate-400">{l.unidade}</div>}</td>
                    <td className="whitespace-nowrap pr-2">{l.funcao || '—'}</td>
                    <td><span className={`px-2 py-0.5 rounded-full text-xs whitespace-nowrap ${cor[l.situacao]}`}>{rotulo[l.situacao]}</span></td>
                    <td>{l.modulos}/{MODULOS_TOTAL}</td>
                    <td className="text-center">
                      {l.situacao === 'concluiu' ? <CheckCircle2 size={16} className="inline text-green-600" /> : (
                        <a href={rascunho(l).mailto} title="Abrir rascunho do e-mail (nada é enviado sozinho)" className="inline-block p-1 text-[#1B5E20]"><Bell size={16} /></a>
                      )}
                    </td>
                  </tr>
                ))}
                {!linhas.length && <tr><td colSpan={6} className="p-4 text-center text-slate-400">{todas.length ? 'Ninguém neste filtro.' : 'Lista vazia. Cole abaixo as chefias (nome, e-mail, setor).'}</td></tr>}
              </tbody>
            </table>
            </div>
            <div className="space-y-2">
              <label className="block text-xs text-slate-600">Lista de servidores ({lista.length} gravados): cole do Excel/Planilhas — nome, e-mail, setor, uma pessoa por linha. Gravar de novo atualiza as pessoas citadas.</label>
              <textarea value={colado} onChange={(e) => setColado(e.target.value)} rows={5} className="w-full p-2 text-sm border border-slate-300 rounded-lg" />
              <button disabled={ocupado || !colado.trim()} onClick={carregarLista} className="px-4 py-2 rounded-lg bg-[#1B5E20] text-white text-sm disabled:opacity-50">Gravar lista</button>
              <button disabled={ocupado} onClick={() => rodar(atualizar)} className="ml-2 px-4 py-2 rounded-lg border border-slate-300 text-sm">Atualizar</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
