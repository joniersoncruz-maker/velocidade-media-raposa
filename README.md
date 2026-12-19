# 🦊 Velocidade Média – A Física em Movimento

Jogo 3D educativo de Física para navegador (computadores, celulares e tablets), no qual uma raposa explora uma floresta mágica para aprender e praticar **Velocidade Média** ($V_m = \Delta S / \Delta t$) e conversão de unidades ($1\text{ m/s} = 3,6\text{ km/h}$).

---

## Parte 1 — Como conectar seu Google Forms pré-preenchido (2 minutos)

Os alunos informam **Nome completo** e **Turma** ao entrar no jogo. Ao clicar em **📤 Enviar** (no topo da tela ou ao concluir os desafios), o jogo abre o seu **Google Forms** já preenchido automaticamente com pontuação, desafios concluídos, placas lidas, trilhas medidas, tempo jogado e um **Código Verificador** antifraude. O aluno só precisa conferir e clicar em **Enviar**!

### Passo a passo:
1. Acesse [forms.new](https://forms.new) e crie um formulário com **6 perguntas de "Resposta curta"**, exatamente nesta ordem:
   1. `Nome do Aluno`
   2. `Turma`
   3. `Pontuação`
   4. `Desafios Concluídos`
   5. `Detalhes da Exploração`
   6. `Código Verificador`
2. No canto superior direito do Google Forms, clique nos **3 pontinhos (⋮)** → **"Gerar link preenchido automaticamente"**.
3. Preencha qualquer texto de exemplo nos 6 campos (ex.: `A`, `B`, `C`, `D`, `E`, `F`), clique em **"Gerar link"** e depois em **"Copiar link"**.
4. Abra o arquivo `configurar-professor.html` no navegador (por exemplo, em `http://localhost:8080/configurar-professor.html` ou no seu link do GitHub Pages).
5. Cole o link copiado e clique em **"✨ Extrair IDs Automaticamente"**.
6. Copie o bloco gerado e substitua `GOOGLE_FORMS_CONFIG` dentro do arquivo `src/config/forms.js`.
7. Na aba **Respostas** do seu Google Forms, clique em **"Link para as Planilhas"** para acompanhar automaticamente todos os alunos em uma planilha!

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
