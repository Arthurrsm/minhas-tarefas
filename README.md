# Minhas Tarefas

Widget de tarefas para Windows que fica no canto da tela e inicia junto com o computador.

## Baixar

Baixe o instalador na aba **[Releases](https://github.com/Arthurrsm/minhas-tarefas/releases/latest)** (link direto para a última versão): clique em **Releases** e, em *Assets*, baixe o arquivo `Minhas-Tarefas-Setup-X.Y.Z.exe`.

- Tarefas com prioridade (Urgente, Alta, Média, Baixa), prazo em dias (padrão 7, editável) e tempo em andamento
- Abas **A fazer** / **Concluído**; clique no card para ver/editar descrição ou excluir
- **Ditado por voz offline** (modelo Whisper embutido, nada é enviado à internet)
- Janela redimensionável; lembra tamanho e posição
- **Atualização automática** a partir das Releases do GitHub

## Desenvolvimento

Requer Node.js 20+.

```powershell
npm install
npm start          # baixa o modelo de voz na 1ª vez (~80 MB) e abre o app
npm run dist       # gera o instalador em dist/
```

## Publicar no GitHub (grátis)

1. Crie uma conta em https://github.com e um repositório **público** (ex.: `minhas-tarefas`). Repositórios públicos têm Releases e GitHub Actions gratuitos.
2. Em `package.json`, troque `Arthurrsm` pelo seu usuário do GitHub (em `build.publish.owner` e em `repository.url`). Se o repositório tiver outro nome, ajuste `repo`.
3. Envie o código:
   ```powershell
   git remote add origin https://github.com/Arthurrsm/minhas-tarefas.git
   git push -u origin main
   ```

## Lançar uma versão nova (e o app avisar quem já instalou)

1. Faça suas alterações e dê commit.
2. Aumente a versão e crie a tag (isso edita o `package.json` e cria o commit + tag):
   ```powershell
   npm version patch    # 1.0.0 -> 1.0.1   (ou: minor / major)
   git push origin main --follow-tags
   ```
3. O GitHub Actions (`.github/workflows/release.yml`) compila o instalador e cria a Release com `Minhas Tarefas Setup X.Y.Z.exe` e `latest.yml`. Não precisa fazer mais nada.
4. Quem já tem o app instalado é avisado sozinho (o app confere ao abrir e a cada 6 horas; também há "Verificar atualizações" no menu do ícone da bandeja).

> A atualização automática só enxerga Releases **publicadas** do repositório configurado. Para distribuir a 1ª vez, mande o link da Release para as pessoas.

## Instalação

O instalador mostra os termos de uso (incluindo o aviso sobre o microfone) e pergunta se instala **só para o usuário atual** ou **para todos os usuários da máquina** (pede administrador). O app é registrado para iniciar com o Windows conforme a opção escolhida. Para desativar: Configurações → Aplicativos → Inicialização.

## Estrutura

```
src/            código do app (main.js, index.html, app.js, voice.js, stt-worker.js, ...)
build/          ícone, termos de uso e script extra do instalador (NSIS)
scripts/        preparar.js: copia/baixa os arquivos pesados de voz (não vão para o Git)
.github/        workflow que publica as versões
```

## Aviso do Windows SmartScreen

Como o instalador não é assinado digitalmente (certificado é pago), o Windows pode exibir "editor desconhecido": clique em *Mais informações → Executar assim mesmo*.
