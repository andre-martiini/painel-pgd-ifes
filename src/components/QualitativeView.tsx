import React, { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Flag,
  HelpCircle,
  Lightbulb,
  Target,
} from 'lucide-react';
import texts from '../data/qualitativeTexts.json';
import { PgdPeriod, QualitativeAnswer } from '../types/pgd';

type QuestionId = 'i' | 'ii' | 'iii' | 'iv';

interface QuestionMeta {
  id: QuestionId;
  roman: string;
  short: string;
  title: string;
  mandatory: boolean;
  /** Resposta registrada sem conteúdo de mérito (ex.: “Não sei informar”). */
  semMerito?: boolean;
  status: string;
  chars: number;
  limit: number;
}

const joinChars = (paras: string[]) => paras.join('\n').length;

const QUESTIONS: QuestionMeta[] = [
  {
    id: 'i',
    roman: 'I',
    short: 'Racionalização de recursos',
    title:
      'O PGD contribuiu para a racionalização do uso de recursos administrativos no seu órgão ou entidade?',
    mandatory: true,
    semMerito: true,
    status: `Resposta: “${texts.qual_i.resposta}”`,
    chars: joinChars(texts.qual_i.impossibilidade),
    limit: 6000,
  },
  {
    id: 'ii',
    roman: 'II',
    short: 'Maior contribuição',
    title: 'Qual foi a maior contribuição do PGD para a melhoria do Desempenho Organizacional?',
    mandatory: false,
    status: 'Respondida',
    chars: texts.qual_ii.caracteres,
    limit: 3000,
  },
  {
    id: 'iii',
    roman: 'III',
    short: 'Principal desafio',
    title:
      'Qual é o principal desafio a ser enfrentado para que o PGD atinja o seu potencial para melhorar o Desempenho Organizacional?',
    mandatory: false,
    status: 'Respondida',
    chars: texts.qual_iii.caracteres,
    limit: 3000,
  },
  {
    id: 'iv',
    roman: 'IV',
    short: 'Boas práticas',
    title: 'Boas práticas implementadas',
    mandatory: false,
    status: `Houve boas práticas: “${texts.qual_iv.resposta}”`,
    chars: texts.qual_iv.caracteres,
    limit: 6000,
  },
];

// Fatores citados no parágrafo 4 da resposta à pergunta I.
const FATORES_I = [
  'Férias e recessos discentes e institucionais',
  'Calendário acadêmico e administrativo',
  'Variações sazonais de consumo',
  'Horário de funcionamento das unidades',
  'Ocupação dos espaços físicos',
  'Contratos administrativos',
  'Reajustes tarifários e contratuais',
  'Ampliação ou redução de estruturas e serviços',
];

// Dimensões do desafio (pergunta III): cada uma aponta para um parágrafo da resposta.
const DIMENSOES_III = [
  { titulo: 'Instituição descentralizada', p: 1 },
  { titulo: 'Diagnóstico e padronização (GT-PGD)', p: 2 },
  { titulo: 'Tecnologia e informação (Petrvs)', p: 3 },
  { titulo: 'Capacitação e comunicação', p: 4 },
  { titulo: 'Institucionalização (Portaria nº 1.407/2026)', p: 5 },
];

// Estrutura da resposta IV segundo as perguntas norteadoras da ficha.
const ACOES_IV = [
  { titulo: 'Governança em rede', p: 1 },
  { titulo: 'Página institucional do PGD', p: 2 },
  { titulo: '“PGD em Diálogo” · 33 participações', p: 3 },
  { titulo: 'Atualização do sistema do PGD', p: 4 },
];

const ETAPAS_IV = [
  { titulo: 'Desafio que motivou a prática', icon: Target, p: [0] },
  { titulo: 'Recursos investidos', icon: BookOpen, p: [5] },
  { titulo: 'Resultados obtidos em 2025', icon: CheckCircle2, p: [6] },
  { titulo: 'Aspectos ainda não superados e metodologia', icon: Flag, p: [7] },
];

const URL_RE = /(https?:\/\/[^\s)]+)/g;

const Linked: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(URL_RE).map((part, i) =>
      i % 2 === 1 ? (
        <a
          key={i}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#1B5E20] font-medium underline underline-offset-2 break-all"
        >
          {part}
        </a>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    )}
  </>
);

const Paragraphs: React.FC<{ items: string[] }> = ({ items }) => (
  <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
    {items.map((t, i) => (
      <p key={i}>
        <Linked text={t} />
      </p>
    ))}
  </div>
);

const FullText: React.FC<{ items: string[]; label?: string }> = ({
  items,
  label = 'Ler a resposta na íntegra',
}) => (
  <details className="group bg-slate-50 border border-slate-200 rounded-xl">
    <summary className="cursor-pointer list-none flex items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-800">
      <span>{label}</span>
      <ChevronDown className="w-4 h-4 text-slate-500 transition-transform group-open:rotate-180" />
    </summary>
    <div className="px-4 pb-4">
      <Paragraphs items={items} />
    </div>
  </details>
);

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <section className={`bg-white border border-slate-200 rounded-xl p-5 sm:p-6 ${className}`}>
    {children}
  </section>
);

const QuestionI: React.FC = () => {
  const p = texts.qual_i.impossibilidade;
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-start gap-3">
          <HelpCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display font-bold text-slate-900">
              Ainda não é possível medir com segurança
            </h3>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed">{p[0]}</p>
          </div>
        </div>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <h4 className="text-xs font-semibold text-slate-500">Por quê</h4>
          <p className="mt-2 text-sm text-slate-700 leading-relaxed">{p[1]}</p>
          <p className="mt-3 text-sm text-slate-700 leading-relaxed">{p[2]}</p>
        </Card>
        <Card>
          <h4 className="text-xs font-semibold text-slate-500">
            Fatores que também alteram o consumo e precisam ser isolados
          </h4>
          <ul className="mt-3 flex flex-wrap gap-2">
            {FATORES_I.map((f) => (
              <li
                key={f}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-full"
              >
                {f}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-slate-700 leading-relaxed">{p[4]}</p>
        </Card>
      </div>
      <FullText items={p} label="Registro completo da impossibilidade de preenchimento" />
    </div>
  );
};

const QuestionII: React.FC = () => (
  <Card>
    <Paragraphs items={texts.qual_ii.texto} />
  </Card>
);

const QuestionIII: React.FC = () => {
  const p = texts.qual_iii.texto;
  const [sel, setSel] = useState(0);
  return (
    <div className="space-y-4">
      <section className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 sm:p-6">
        <h3 className="text-xs font-semibold text-slate-500">Síntese do desafio</h3>
        <p className="mt-2 text-base text-slate-900 leading-relaxed font-medium">{p[0]}</p>
      </section>
      <Card>
        <h3 className="text-xs font-semibold text-slate-500">
          Dimensões do desafio · toque em uma para ler o trecho
        </h3>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {DIMENSOES_III.map((d, i) => (
            <button
              key={d.titulo}
              type="button"
              onClick={() => setSel(i)}
              aria-pressed={sel === i}
              className={`text-left px-3 py-2.5 rounded-lg border text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#1B5E20] ${
                sel === i
                  ? 'bg-[#1B5E20] border-[#1B5E20] text-white'
                  : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
              }`}
            >
              <span className={`mr-1.5 tabular-nums ${sel === i ? 'text-white/70' : 'text-slate-400'}`}>
                {i + 1}.
              </span>
              {d.titulo}
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-4">
          {p[DIMENSOES_III[sel].p]}
        </p>
      </Card>
      <FullText items={p} />
    </div>
  );
};

const QuestionIV: React.FC = () => {
  const p = texts.qual_iv.texto;
  const baseIdx = p.indexOf('Base documental');
  const base = baseIdx >= 0 ? p.slice(baseIdx + 1) : [];
  return (
    <div className="space-y-4">
      <Card>
        <h3 className="text-xs font-semibold text-slate-500">O que foi feito</h3>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          {ACOES_IV.map((a) => (
            <div key={a.titulo} className="border border-slate-200 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-[#1B5E20] shrink-0" />
                <h4 className="font-display font-bold text-sm text-slate-900">{a.titulo}</h4>
              </div>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">{p[a.p]}</p>
            </div>
          ))}
        </div>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ETAPAS_IV.map((e) => {
          const Icon = e.icon;
          return (
            <Card key={e.titulo}>
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-[#1B5E20] shrink-0" />
                <h4 className="text-xs font-semibold text-slate-500">{e.titulo}</h4>
              </div>
              <div className="mt-2">
                <Paragraphs items={e.p.map((i) => p[i])} />
              </div>
            </Card>
          );
        })}
      </div>
      {base.length > 0 && (
        <Card>
          <h3 className="text-xs font-semibold text-slate-500">Base documental</h3>
          <ul className="mt-3 space-y-3">
            {base.map((t) => (
              <li key={t} className="flex gap-2 text-sm text-slate-700 leading-relaxed">
                <ExternalLink className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  <Linked text={t} />
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
};

const BODIES: Record<QuestionId, React.FC> = {
  i: QuestionI,
  ii: QuestionII,
  iii: QuestionIII,
  iv: QuestionIV,
};

const Qualitative2025: React.FC = () => {
  const [active, setActive] = useState<QuestionId>('iii');
  const q = QUESTIONS.find((x) => x.id === active)!;
  const Body = BODIES[active];
  const chartData = QUESTIONS.map((x) => ({
    name: `Perg. ${x.roman}`,
    usados: x.chars,
    restante: Math.max(0, x.limit - x.chars),
    limite: x.limit,
  }));

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1">
          <div className="text-xs font-medium text-slate-500">Perguntas qualitativas</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-display text-slate-900 tabular-nums">
              {QUESTIONS.length} de {QUESTIONS.length}
            </span>
            <span className="text-xs text-slate-500">com resposta registrada</span>
          </div>
          <p className="mt-3 text-xs text-slate-600 leading-relaxed">
            Respostas abertas do Ifes ao Instrumento de Avaliação do PGD (ano de referência 2025). A
            pergunta I, obrigatória, foi registrada como “Não sei informar”, com a justificativa
            metodológica.
          </p>
        </Card>
        <Card className="lg:col-span-2">
          <div className="text-xs font-medium text-slate-500">
            Extensão das respostas (caracteres usados em relação ao limite da ficha)
          </div>
          <div className="mt-2 h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 4, right: 16 }}>
                <CartesianGrid horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={64}
                  tick={{ fontSize: 12, fill: '#334155' }}
                />
                <Tooltip
                  formatter={(v, n) => [
                    Number(v).toLocaleString('pt-BR'),
                    n === 'usados' ? 'Caracteres usados' : 'Disponível',
                  ]}
                />
                <Bar dataKey="usados" stackId="a" fill="#1B5E20" radius={[4, 0, 0, 4]} />
                <Bar dataKey="restante" stackId="a" fill="#e2e8f0" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      <nav
        aria-label="Escolher pergunta"
        className="grid grid-cols-2 lg:grid-cols-4 gap-2 no-print"
      >
        {QUESTIONS.map((x) => (
          <button
            key={x.id}
            type="button"
            onClick={() => setActive(x.id)}
            aria-pressed={active === x.id}
            className={`text-left rounded-xl border px-4 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-[#1B5E20] ${
              active === x.id
                ? 'bg-[#1B5E20] border-[#1B5E20] text-white'
                : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-900'
            }`}
          >
            <div
              className={`text-xs font-semibold ${active === x.id ? 'text-white/70' : 'text-slate-500'}`}
            >
              Pergunta {x.roman}
            </div>
            <div className="mt-0.5 text-sm font-bold font-display">{x.short}</div>
          </button>
        ))}
      </nav>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">
            Pergunta {q.roman} · {q.mandatory ? 'obrigatória' : 'opcional'}
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${
              !q.semMerito
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {!q.semMerito ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5" />
            )}
            {q.status}
          </span>
        </div>
        <h2 className="text-lg sm:text-xl font-bold font-display text-slate-900 leading-snug">
          {q.title}
        </h2>
      </header>

      <Body />
    </div>
  );
};

/** Anos lidos da planilha: título da pergunta, opção marcada e o texto em parágrafos. */
const QualitativeFromSheet: React.FC<{ answers: QualitativeAnswer[]; year: string }> = ({
  answers,
  year,
}) => {
  const [active, setActive] = useState(answers[0].pergunta);
  const a = answers.find((x) => x.pergunta === active) ?? answers[0];
  const q = QUESTIONS.find((x) => x.roman === a.pergunta)!;
  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600">
        Respostas abertas do Ifes ao Instrumento de Avaliação do PGD (ano de referência {year}).
      </p>
      <nav aria-label="Escolher pergunta" className="grid grid-cols-2 lg:grid-cols-4 gap-2 no-print">
        {answers.map((x) => {
          const meta = QUESTIONS.find((m) => m.roman === x.pergunta)!;
          return (
            <button
              key={x.pergunta}
              type="button"
              onClick={() => setActive(x.pergunta)}
              aria-pressed={a.pergunta === x.pergunta}
              className={`text-left rounded-xl border px-4 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-[#1B5E20] ${
                a.pergunta === x.pergunta
                  ? 'bg-[#1B5E20] border-[#1B5E20] text-white'
                  : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-900'
              }`}
            >
              <div
                className={`text-xs font-semibold ${a.pergunta === x.pergunta ? 'text-white/70' : 'text-slate-500'}`}
              >
                Pergunta {x.pergunta}
              </div>
              <div className="mt-0.5 text-sm font-bold font-display">{meta.short}</div>
            </button>
          );
        })}
      </nav>
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">
            Pergunta {q.roman} · {q.mandatory ? 'obrigatória' : 'opcional'}
          </span>
          {a.resposta && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border bg-emerald-50 text-emerald-800 border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Resposta: “{a.resposta}”
            </span>
          )}
        </div>
        <h2 className="text-lg sm:text-xl font-bold font-display text-slate-900 leading-snug">
          {q.title}
        </h2>
      </header>
      {a.paragrafos.length > 0 && (
        <Card>
          <Paragraphs items={a.paragrafos} />
        </Card>
      )}
    </div>
  );
};

export const QualitativeView: React.FC<{ period: PgdPeriod }> = ({ period }) => {
  if (period.qualitative?.length) {
    return <QualitativeFromSheet key={period.id} answers={period.qualitative} year={period.year} />;
  }
  if (period.year === '2025') return <Qualitative2025 />;
  return (
    <Card>
      <p className="text-sm text-slate-600">
        Ainda não há respostas qualitativas registradas para {period.year}.
      </p>
    </Card>
  );
};
