# 🎮 YouTube Plays Bot (Versão Web Local)

Este é um bot completo de *Crowdplay* que conecta o chat de uma live do YouTube ao teu teclado e rato, permitindo que os teus espectadores controlem o jogo no teu PC em tempo real.

**Diferença desta versão:**

> Esta versão corre num terminal (Node.js) e tu acedes ao painel de controlo através do teu navegador (Chrome, Edge, etc.), tornando-a extremamente leve e performática em comparação com versões baseadas em Electron.


<img width="1355" height="607" alt="image" src="https://github.com/user-attachments/assets/b8ee3cb0-f0b8-4f13-8231-de1bcadadfbc" />
<img width="1353" height="599" alt="image" src="https://github.com/user-attachments/assets/62662bef-b3f4-4ded-92c5-0003b2b2111c" />
<img width="1359" height="610" alt="image" src="https://github.com/user-attachments/assets/516f302a-58ab-4a0a-b0e1-be0a0711093a" />


---

## ✨ Funcionalidades Principais

O bot foi desenhado para criar interação máxima e momentos caóticos ou estratégicos na tua live.

### 1. 🕹️ Modos de Jogo Dinâmicos

* **🔥 Modo Anarquia:**

  * O caos total. Cada comando válido digitado no chat é executado imediatamente no teu PC. Ideal para jogos de luta ou momentos de "trollagem".

* **⚖️ Modo Democracia:**

  * Cooperação estratégica. O bot recolhe votos durante um intervalo de tempo (ex.: 5 segundos) e executa apenas o comando vencedor. Perfeito para RPGs, Pokémon ou jogos de puzzle.

* **🔄 Troca via Chat:**

  * O próprio chat pode alterar o modo de jogo usando comandos especiais (ex.: `!anarquia` ou `!democracia`), se tu activares essa opção no painel.

### 2. 🛠️ Tipos de Comandos Flexíveis

O bot não se limita a apertar teclas — suporta vários tipos de ações:

* **Tap (Toque):** Pressiona e solta uma tecla rapidamente (ex.: `Space` para pular, `F` para interagir).
* **Hold (Segurar):** Mantém a tecla pressionada por um tempo configurável (ex.: manter `W` por 2 segundos para andar).
* **Click (Rato):** Simula um clique do botão esquerdo do rato na posição atual do cursor. Útil para menus ou jogos de tiro.

Suporta teclas especiais, NumPad, modificadores (Shift/Ctrl/Alt), F1–F12 e botões do rato.

### 3. 💰 Integração com SuperChat (Monetização)

Cria interações exclusivas para quem apoia o canal:

* **Comandos VIP:** Ações que só são executadas se vierem através de um SuperChat com um valor mínimo (ex.: "Invocar Boss" por R$ 10,00).
* **TTS (Text-to-Speech):** O bot lê automaticamente em voz alta a mensagem enviada no SuperChat.
* **Destaque Visual:** O último SuperChat recebido fica em destaque no topo do painel de controlo.

### 4. 🎛️ Dashboard de Controlo Visual

Esquece a edição de ficheiros de texto complicados — tudo é feito visualmente no painel web:

* **Gestão em Tempo Real:** Adiciona, edita ou remove comandos sem precisar reiniciar o bot.
* **Gravação de Teclas:** Clica em "gravar" e aperta a tecla física; o bot detecta automaticamente.
* **Logs & Rankings:** Vê em tempo real quem são os espectadores mais participativos e quais comandos são os mais usados.

---

## 🚀 Instalação Técnica

### 1. Pré-requisitos (Obrigatório)

* **Node.js:** É estritamente necessário usar a versão **18.20.5**.

**Motivo:** O módulo `robotjs` (que controla o teclado) é nativo e versões mais recentes do Node podem causar incompatibilidade de binários.

### 2. Ferramentas de Compilação (Build Tools)

* **Windows:** Abra o PowerShell como Administrador e rode:

```powershell
npm install --global --production windows-build-tools
```

> O comando instala Python e ferramentas de build necessárias para compilar `robotjs`.

* **Mac/Linux:** Normalmente já vêm com `build-essential` ou Xcode Command Line Tools. Se necessário:

**Linux (Debian/Ubuntu):**

```bash
sudo apt update && sudo apt install -y build-essential python3
```

**macOS:**

```bash
xcode-select --install
```

### 3. Instalação Limpa

Se tinhas uma versão anterior ou Electron, apaga `node_modules/` e `package-lock.json` antes de prosseguir.

No terminal, dentro da pasta do projeto, execute:

```bash
npm install
```

Isto vai compilar o `robotjs` para o teu sistema.

---

## ▶️ Como Usar

**Passo 1: Iniciar**

No terminal, dentro da pasta do projeto, execute:

```bash
npm start
```

Deverás ver uma mensagem como:

```
🚀 PAINEL: http://localhost:3000
```

**Passo 2: Aceder ao Painel**

Abre o teu navegador e entra em `http://localhost:3000`.

**Passo 3: Conectar à Live**

* Copia o ID da Live (a parte final da URL, ex.: `v=AbCd123`) ou o ID do Canal.
* Cola no campo correspondente no topo do painel.
* Clica em **CONECTAR**.

Se a conexão for bem-sucedida, o status mudará para `🟢 ONLINE`.

**Passo 4: Configurar Comandos**

1. Vá na aba **COMANDOS**.
2. Clique em **ADICIONAR**.
3. Defina o comando (ex.: `!pular`).
4. Escolha o tipo (Tap, Hold ou Click).
5. Use o ícone de gravação (⏺️) para definir a tecla.
6. Salve e teste!

---

## 🛠️ Resolução de Problemas Comuns

### Erro ao instalar `robotjs`

* Certifique-se de que está a usar o **Node 18.20.5**.
* No Windows, confirme que `windows-build-tools` foi instalado sem erros. O Python é necessário.

### O jogo não responde aos comandos

Alguns jogos (como Valorant, CS2 ou outros com anti-cheat a nível de kernel) bloqueiam inputs simulados por segurança.

**Soluções:**

1. Tente rodar o terminal (onde iniciou `npm start`) como **Administrador**.
2. Coloque o jogo em modo **Janela** ou **Janela Sem Bordas (Borderless Window)**.

> Nota: Anti-cheats como Riot Vanguard (Valorant) frequentemente bloqueiam a simulação de teclas.

### Porta 3000 ocupada

Se a porta 3000 estiver em uso, edite o final do ficheiro `index.js` e troque `3000` por `3001` ou outra porta livre:

```js
app.listen(3001, () => console.log("PAINEL: http://localhost:3001"));
```
