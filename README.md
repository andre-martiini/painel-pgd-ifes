# Painel de Indicadores do PGD – Ifes

Resultados do Instrumento de Avaliação do Programa de Gestão e Desempenho (PGD) do Ifes, ano de referência 2025: os 7 indicadores quantitativos e as 4 perguntas qualitativas.

- Dados: `src/data/initialData.ts` (indicadores) e `src/data/qualitativeTexts.json` (respostas abertas), extraídos da planilha `Planilha_Atualizada_Instrumento_de_Avaliacao_do_PGD_2025_vfinal.xlsx`. Só dados agregados da instituição; nenhum dado pessoal.
- Base visual: esboço feito pela equipe do PGD no Google AI Studio.

```bash
bun install
bun run dev      # http://localhost:3000
bun run build    # gera dist/ (site estático; a Vercel detecta o Vite sozinha)
```
