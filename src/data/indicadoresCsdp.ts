// Tela #indicadores-csdp: números dos 3 indicadores da CSDP (página public/indicadores-csdp) na aba IndicadoresCSDP
// da planilha do painel. Colunas: indicador, nome, num2025, den2025, num2026, den2026, atualizado_em (só na linha 2).
import type { Escrita, Grade } from './editor';

export const INDICADORES_CSDP = [
  'Necessidades atendidas por ações de desenvolvimento (PDP)',
  'Participantes que realizaram a avaliação de reação',
  'Participantes com avaliação de impacto feita pela chefia',
] as const;

export const CAMPOS = ['num2025', 'den2025', 'num2026', 'den2026'] as const;
export type Campo = (typeof CAMPOS)[number];
export interface FormCsdp {
  linhas: Record<Campo, string>[]; // 3, na ordem dos indicadores
  atualizado: string;
}

const cel = (g: Grade, r: number, c: number) => (g[r]?.[c] ?? '').toString().trim();

/** Formulário a partir da aba (linha 0 = cabeçalho). */
export function formularioCsdp(g: Grade): FormCsdp {
  return {
    linhas: INDICADORES_CSDP.map((_, i) => {
      const r = g.findIndex((l, k) => k > 0 && cel([l], 0, 0) === String(i + 1));
      return Object.fromEntries(CAMPOS.map((c, j) => [c, r > 0 ? cel(g, r, 2 + j) : ''])) as Record<Campo, string>;
    }),
    atualizado: cel(g, 1, 6),
  };
}

// contagens: só inteiros; 1.879 (milhar com ponto) e 1879 valem igual
const inteiro = (t: string) => (/^\d{1,3}(\.\d{3})+$|^\d+$/.test(t.trim()) ? Number(t.trim().replace(/\./g, '')) : null);

export function validarCsdp(f: FormCsdp): string[] {
  const erros: string[] = [];
  f.linhas.forEach((l, i) => {
    const nome = `Indicador ${i + 1}`;
    const n = Object.fromEntries(CAMPOS.map((c) => [c, inteiro(l[c])])) as Record<Campo, number | null>;
    if (CAMPOS.some((c) => n[c] == null)) erros.push(`${nome}: preencha os quatro números com dígitos, sem vírgula (milhar com ponto: 1.879).`);
    else {
      if (n.num2025! > n.den2025!) erros.push(`${nome}: em 2025 o numerador não pode passar o denominador.`);
      if (n.num2026! > n.den2026!) erros.push(`${nome}: em 2026 o numerador não pode passar o denominador.`);
      if (n.den2025 === 0 || n.den2026 === 0) erros.push(`${nome}: o denominador não pode ser zero.`);
    }
  });
  if (!f.atualizado.trim()) erros.push('Informe a data de atualização (ex.: Janeiro de 2027).');
  return erros;
}

/** Cada indicador vai para a linha que tem o seu número na coluna A (a ordem da aba não importa). */
export function planoCsdp(g: Grade, f: FormCsdp): Escrita[] {
  const linhas = f.linhas.map((l, i) => {
    const r = g.findIndex((x, k) => k > 0 && cel([x], 0, 0) === String(i + 1));
    if (r < 0) throw new Error(`A aba IndicadoresCSDP não tem a linha do indicador ${i + 1}. Peça ao André para conferir a aba.`);
    return { range: `IndicadoresCSDP!C${r + 1}:F${r + 1}`, values: [CAMPOS.map((c) => inteiro(l[c]) ?? '')] };
  });
  return [...linhas, { range: 'IndicadoresCSDP!G2', values: [[`'${f.atualizado.trim()}`]] }];
}
