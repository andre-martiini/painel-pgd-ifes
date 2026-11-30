# Painel de Indicadores do PGD – Ifes

Resultados do Instrumento de Avaliação do Programa de Gestão e Desempenho (PGD) do Ifes, ano de referência 2025: os 7 indicadores quantitativos e as 4 perguntas qualitativas.

- Dados: `src/data/initialData.ts` (indicadores) e `src/data/qualitativeTexts.json` (respostas abertas), extraídos da planilha `Planilha_Atualizada_Instrumento_de_Avaliacao_do_PGD_2025_vfinal.xlsx`. Só dados agregados da instituição; nenhum dado pessoal.
- Dados novos (2026 em diante): o painel lê ao abrir a planilha Google cujo id está em `src/config.ts` (`PLANILHA_ID`), abas `Periodos`, `Indicadores` e `Qualitativas`; a aba `Como preencher` explica o formato. Ano da planilha substitui o mesmo ano do código. Se a planilha não abrir (sem "qualquer pessoa com o link pode ver", fora do ar), fica o que está no código. Checagem: `bun scripts/check-planilha.ts`.
- Tela da equipe: `#editar` no fim do endereço (ex.: https://andre-martiini.github.io/painel-pgd-ifes/#editar). Login Google (Firebase do projeto `sgch-ifes`); só as contas de `EDITORES` em `src/config.ts` veem o formulário, e só grava quem tem edição na planilha. Escolhe o ano, corrige período, síntese e os 7 indicadores com prévia ao lado e grava nas abas `Periodos` e `Indicadores`. Qualitativas continuam na planilha. Checagem: `bun scripts/check-editor.ts`.
- Base visual: esboço feito pela equipe do PGD no Google AI Studio.

```bash
bun install
bun run dev      # http://localhost:3000
bun run build    # gera dist/ (site estático; a Vercel detecta o Vite sozinha)
```
