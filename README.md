# Criminologia em questões

App web instalável (PWA) com a amostra grátis do banco de questões de Criminologia do Prof. Matheus Ayres: 28 questões FGV com gabarito comentado, uma a quatro por tema do edital PCMG.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | O app inteiro: tela, questões e lógica |
| `manifest.webmanifest` | Nome, cores e ícone para o celular instalar o app |
| `sw.js` | Service worker: guarda o app para funcionar sem internet |
| `icons/` | Ícones do app |

## Como atualizar

1. Gere um novo `index.html` com `gerar_app.py` (pasta `app-questoes` do projeto).
2. Aumente a versão em `sw.js` (`crim-v1` → `crim-v2`).
3. Envie os arquivos: o GitHub Pages publica sozinho em cerca de 1 minuto.

O banco completo não fica neste repositório: ele vai para o Supabase, protegido por login (fase 4).
