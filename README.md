# Papa Automação (Electron + Vite + React + TS + Tailwind)

## 1. Instalação (Windows)

```bash
npx create-electron-app@latest my-new-app --template=vite-typescript
cd my-new-app

# runtime
npm i react react-dom unpdf
npm i https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz   # SheetJS oficial (a versão do npm está desatualizada)

# dev
npm i -D @types/react @types/react-dom tailwindcss@3 postcss autoprefixer
```

## 2. Ajustes no template

1. Copie os arquivos desta pasta por cima do projeto (`tailwind.config.js`, `postcss.config.js`, `src/*`).
2. **Apague** `src/renderer.ts` (substituído por `src/renderer.tsx`).
3. Em `index.html`, troque o script para:
   `<script type="module" src="/src/renderer.tsx"></script>`
4. Em `tsconfig.json`, em `compilerOptions`, adicione: `"jsx": "react-jsx"`.
5. Rode: `npm start`

O Vite já transpila JSX via esbuild usando o `tsconfig`; o PostCSS/Tailwind é detectado automaticamente pelo `postcss.config.js`.

## 3. Digitação no NotWin

Sem dependências nativas: um processo PowerShell persistente (`keybd_event`) digita e aperta as setas, sem `SendKeys` (que mexia no Num Lock). O estado do Num Lock é conferido e restaurado.
Funciona somente no Windows. Os tempos ficam no topo de `src/automation.ts`.

**Fluxo em duas etapas**
1. **Códigos:** digita `-` + código e desce uma linha (↓), item por item.
2. **Quantidades:** sobe até a 1ª linha (↑), vai para a coluna Quantidade (→ ×9) e digita cada quantidade, descendo (↓) a cada uma.

Antes de iniciar, deixe o cursor na coluna **Código** da primeira linha ainda sem código.

**Digitar: Códigos e quantidades | Códigos | Quantidades | Venda | Código interno** (seletor acima da tabela; a escolha fica salva)
- **Códigos e quantidades:** o fluxo completo em duas etapas, descrito acima.
- **Códigos:** digita `-` + código e desce, item por item, e termina. Cursor na coluna **Código** da primeira linha sem código.
- **Quantidades:** o app **não se desloca para os lados**: digita a quantidade onde o cursor estiver e desce, item por item. Você se posiciona antes, na coluna **Quantidade** da linha do primeiro item a lançar ("Começar no item" também vale aqui).
- **Venda:** igual ao de quantidades, mas digita o valor da coluna **Venda** (com vírgula, sem "R$", como aparece na planilha, ex.: `10,2114`). Cursor na coluna **Venda** do primeiro item a lançar. A coluna NF VENDA e a NF RETORNO são ignoradas. Item sem Venda (ex.: PDF de retorno) não digita nada e só desce a linha, para não desalinhar; a tela avisa quantos são.
  - Planilha: acha o cabeçalho "Venda"; se não achar, usa a coluna logo antes do Pedido (J no JASP, K no HORT e no FRUT).
  - PDF: o Venda é o valor "R$" logo antes do Pedido (só existe nos PDFs de venda).
- **Código interno:** igual ao de quantidades, mas digita o valor da coluna **Código Interno** **sem o `-`** (ex.: `29020`). Cursor na coluna **Código Interno** do primeiro item a lançar. Item sem Código Interno só desce a linha, e a tela avisa quantos são.
  - Planilha: acha o cabeçalho "Código Interno"; se não achar, usa a coluna A.
  - PDF: é o primeiro número da linha (o Código Loja, usado no modo "Códigos", é o terceiro).
- Cada modo tem o seu próprio progresso, do zero: ao trocar de modo, os itens voltam para "Aguardando". Nos modos de uma etapa só, o seletor "Continuar com" não aparece ao pausar.

**Velocidade:** os tempos (pausa antes de digitar, pausa depois do `-`, intervalo entre teclas etc.) ficam no topo de `src/automation.ts`. Se o NotWin ainda perder tecla, aumente `DELAY_BEFORE_TYPING`, `DELAY_AFTER_PREFIX`, `DELAY_AFTER_TYPING`, `CHAR_GAP` e `KEY_HOLD`.

Ao **pausar**, aparece "Continuar com: Códigos | Quantidades"; a automação segue na etapa escolhida a partir de onde o cursor parou.

## 4. Arquivos aceitos

- **Excel** (`.xlsx`, `.xlsm`, `.xlsb`, `.xls`): código na coluna C e quantidade na K (abas com FRUT/HORT no nome: coluna L), a partir da linha 4.
- **PDF** (vendas e retornos): cada linha de item começa com *Código Interno, Loja, Código Loja*. O código digitado é o **Código Loja** e a quantidade é o **Pedido** (o app usa a *Data Validade* como referência, então funciona com PDFs com ou sem as colunas de Venda / NF VENDA).

**Logo e nome:** o app se chama **Papa Automação** e a logo é um "P" vermelho em negrito (Montserrat ExtraBold, convertida em contorno). Ela aparece na barra de título (`LogoIcon` em `src/components/Icons.tsx`) e como ícone da janela (`assets/icon.ico` e `assets/icon.png`; o original vetorial é `assets/icon.svg`).

**Ícone do app instalável (exe, barra de tarefas, atalho):** isso é configurado no empacotador, em arquivos que ficam fora desta pasta. No Electron Forge (`forge.config.ts`) e no `package.json`:

```ts
// forge.config.ts
packagerConfig: {
  asar: true,
  icon: './assets/icon',                 // sem extensão: o Forge usa o icon.ico no Windows
  extraResource: ['./assets/icon.ico'],  // copia o ícone para ao lado do exe (ícone da janela)
},
makers: [
  new MakerSquirrel({
    setupIcon: './assets/icon.ico',      // ícone do instalador
    // name: 'papa_automacao',           // sem espaços (nome interno do Squirrel)
  }),
  // ...
],
```

```jsonc
// package.json
"productName": "Papa Automação",   // nome que aparece no exe, no atalho e no instalador
"description": "Papa Automação"
```

Depois rode `npm run make`. Se o ícone antigo continuar aparecendo na barra de tarefas, desafixe o app, apague a pasta `out/` e gere de novo (o Windows guarda o ícone em cache).
