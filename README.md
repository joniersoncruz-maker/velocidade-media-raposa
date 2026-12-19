# 🦊 Velocidade Média – A Física em Movimento

Jogo 3D educativo de Física para navegador (computadores, celulares e tablets), no qual uma raposa explora uma floresta mágica para aprender e praticar **Velocidade Média** ($V_m = \Delta S / \Delta t$) e conversão de unidades ($1\text{ m/s} = 3,6\text{ km/h}$).

---

## Parte 1 — Gravação direta no Google Sheets (sem abrir formulário para o aluno)

Os alunos informam **Nome completo** e **Turma** ao entrar no jogo. **Somente após concluir todos os 9/9 desafios**, o botão **📤 Enviar** é liberado. Ao clicar em **Enviar e Registrar**, o jogo grava os dados silenciosamente direto na sua planilha e mostra apenas a mensagem **"✅ Dados registrados com sucesso!"** na tela do aluno.

### Modo 1 — Direto no Google Sheets via Apps Script (Recomendado — 2 minutos)
1. Abra ou crie uma planilha em [sheets.new](https://sheets.new).
2. Clique em **Extensões → Apps Script**, cole o script pronto que está em `configurar-professor.html` (seção 1) e salve.
3. Clique em **Implantar → Nova implantação → App da Web** (*Executar como: Eu* | *Quem pode acessar: Qualquer pessoa*).
4. Copie a URL gerada (termina com `/exec`) e cole no campo `sheetsWebAppUrl` em `src/config/forms.js`.

### Modo 2 — Envio silencioso via Google Forms → Planilha vinculada (já pré-configurado)
Enquanto `sheetsWebAppUrl` estiver vazio, o jogo envia automaticamente em segundo plano para o endpoint `/formResponse` do Google Forms configurado em `src/config/forms.js` (basta ativar **Link para as Planilhas** na aba *Respostas* do Forms e manter *Limitar a 1 resposta* desativado).

### Como conferir se a pontuação é autêntica?
Abra `configurar-professor.html` (seção 2 ou 3), cole os dados da planilha do Google Forms e clique em **Validar**. Se o aluno tiver editado manualmente a pontuação ou o número de desafios antes de enviar o formulário, o código verificador aparecerá como **❌ Inválido**.

---

## Parte 2 — Como publicar gratuitamente no GitHub Pages

O jogo é 100% estático (não precisa de servidor nem build) e já contém o arquivo `.nojekyll` configurado para o GitHub Pages.

### Opção fácil (direto pelo site do GitHub, sem usar comandos)
1. Crie uma conta gratuita em [github.com](https://github.com) (se ainda não tiver).
2. Clique em **New** (Novo repositório), dê o nome `velocidade-media-raposa`, deixe como **Public** e clique em **Create repository**.
3. Na tela do repositório criado, clique em **"uploading an existing file"**.
4. Arraste **todos os arquivos e pastas** de dentro de `velocidade-media-raposa` (`index.html`, `styles.css`, `configurar-professor.html`, `.nojekyll`, `README.md`, e as pastas `src/` e `vendor/`).
   - *Dica:* Se o navegador não permitir arrastar subpastas de uma vez, use a opção via Git abaixo ou o app **GitHub Desktop**.
5. Clique em **Commit changes**.
6. Vá em **Settings** (Configurações) → menu lateral **Pages**.
7. Em **Build and deployment → Branch**, escolha **`main`** e pasta **`/ (root)`**, e clique em **Save**.
8. Aguarde ~1 minuto e seu link público aparecerá no topo da página:
   ```text
   https://SEU-USUARIO.github.io/velocidade-media-raposa/
   ```
9. Compartilhe esse link no Google Sala de Aula, WhatsApp ou QR Code!

### Opção via Git (terminal)
```bash
cd velocidade-media-raposa
git init
git add .
git commit -m "Publica jogo 3D Velocidade Média com Google Forms"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/velocidade-media-raposa.git
git push -u origin main
```
Depois ative **Settings → Pages → Branch: `main` (`/root`) → Save**.

---

## Executar localmente
```bash
python -m http.server 8080
```
Acesse `http://localhost:8080` (jogo) ou `http://localhost:8080/configurar-professor.html` (ferramenta do professor).
