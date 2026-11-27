# NEON BAY: O Último Golpe

**Escape room de Análise Combinatória em mundo aberto.** Projeto 2 de Matemática Discreta (UTFPR, CDIA).

> Neon Bay, 1986. A Madame Zero planejou o maior assalto da história da cidade: esvaziar o Banco Central.
> Você é o **Ás**, o melhor piloto da costa. Em **20 minutos** a polícia fecha a cidade.
> Cada missão termina numa trava (placa, celular, terminal, GPS, cofre) que só abre com **contagem**.

🎮 **Jogar:** **https://marchiori-eduardo.github.io/neon-bay/**
📂 **Código-fonte:** https://github.com/marchiori-eduardo/neon-bay
📘 **Banco de questões:** [BANCO_DE_QUESTOES.md](BANCO_DE_QUESTOES.md)

> Funciona no computador (teclado) e no **celular/tablet** (controles na tela, jogando na horizontal). Recomendado: Chrome ou Edge, com som ligado.

**Equipe:** Eduardo Marchiori · Eiji Hirahata Felix de Sa · Lucas Mateus Gomes Martins
**Professor:** Alireza Mohebi Ashtiani · Matemática Discreta · CDIA · UTFPR

---

## O que torna o jogo diferente

| Ideia | Como aparece no jogo |
|---|---|
| **Mundo aberto em 3D, não um quiz** | Você dirige pela cidade neon com a câmera atrás do carro (Three.js): prédios com janelas acesas, faróis que iluminam a rua, mar com sol synthwave, trânsito, derrapagem, turbo, minimapa e GPS. As questões são as **travas das missões**, no lugar onde a história acontece. |
| **Cidade interativa** | Cones, hidrantes e caixas voam quando você bate; pedestres pulam para fora do caminho; viaturas com giroflex te perseguem com sirene que fica mais alta quando chegam perto; marcas de pneu e som de pneu cantando na derrapagem; buzina, rádio e duas câmeras (atrás do carro / de cima). |
| **Câmera de cinema** | Ao começar cada missão, a câmera sobrevoa o destino enquanto o nome da missão aparece; ao concluir, ela gira em volta do carro. No final, uma cutscene: o carro atravessa o píer, a lancha parte rumo ao sol synthwave e os créditos sobem com as estatísticas da partida. |
| **A cidade fala de matemática** | Outdoors nos telhados com trocadilhos: *Pizzaria Fatorial (5! = 120 sabores)*, *Táxi Pascal*, *Lava-Jato 2ⁿ*, *Hotel Anagrama*, *Arranjos Florais (aqui a ordem importa!)*… |
| **A matemática está no mapa** | Na missão *Rota de Fuga*, as ruas da cidade formam uma grade, e os problemas de **caminhos mínimos** (permutação com repetição) são desenhados como mapas com blitz ✖ e passagens obrigatórias ★. |
| **Erro tem consequência no mundo** | Cada erro = **+1 estrela de procurado** e uma **viatura de verdade** sai te caçando pelas ruas. Se ela te alcança, você perde 15 s. 5 estrelas = preso. |
| **Força bruta ao vivo** | Ao acertar, o jogo **enumera de verdade** todos os casos do problema (sem fórmula) e mostra: *"20 160 casos enumerados em 9 ms ✔"*. |
| **Banco verificado por computador** | `node tools/verificar.js` confere as 60 respostas por força bruta e gera o documento do banco. |
| **Som 100% procedural** | Rádio do carro com 2 estações synthwave geradas por código (Web Audio API), motor que responde à velocidade, sirenes e efeitos. Nenhum arquivo de áudio externo. |

## Como jogar

- **WASD / setas:** dirigir · **Espaço:** freio de mão (derrapa!) · **Shift:** turbo
- **C:** troca a câmera · **H:** buzina · **G:** gráficos leves (para PC fraco)
- **No celular:** gire para a horizontal. ◀ ▶ viram o carro; ACELERAR, RÉ, TURBO e FREIO DE MÃO à direita; pausa, câmera, rádio e som no topo. O jogo entra em tela cheia e usa gráficos mais leves automaticamente.
- Siga o **GPS** (minimapa e a seta flutuante sobre o carro) até o feixe de luz da missão e pare dentro dele.
- Leia o problema e digite o **número** que responde (teclado ou teclado numérico na tela).
- **Dica:** mostra o primeiro passo da resolução e custa 30 s.
- **R:** troca a estação de rádio · **M:** mudo · **P / Esc:** pausa.

## Regras (conforme o enunciado do Projeto 2)

| Fase | Missão | Nível | Acertos | Questões no banco |
|---|---|---|---|---|
| 1 | Placa Fria | Fácil | 1 | 12 |
| 2 | Recrutamento | Básico | 2 | 12 |
| 3 | Olhos Fechados | Intermediário | 2 | 12 |
| 4 | Rota de Fuga | Avançado | 3 | 12 |
| 5 | O Cofre | Difícil | 4 | 12 |

- **12 acertos** concluem o golpe; depois, uma fuga final até a Marina.
- Cada fase tem seu próprio banco; as questões são **sorteadas** e **não se repetem** enquanto houver questões inéditas.
- **Ao errar**, aparece uma nova questão do **mesmo nível**, sem perder os acertos anteriores.
- **Derrota:** tempo limite (20 min) **ou** 5 erros (5 estrelas de procurado).
- Telas de início, vitória e derrota, com **nova partida** e recorde salvo no navegador.

## Conteúdos matemáticos

- **Princípio Fundamental da Contagem:** placas, senhas, disfarces, rotas (Fase 1, e em todas as outras).
- **Permutação simples e com repetição:** anagramas (ROTA, NEON, SISTEMA, DINHEIRO), filas, semáforos, **caminhos na grade**.
- **Arranjo simples:** cargos na equipe, pódios, vagas numeradas, códigos sem repetição.
- **Combinação simples:** escolha de equipe, apertos de mão, ferramentas, divisão de grupos.
- **Problemas com restrições:** blocos ("juntos"), complementar ("não juntos", "pelo menos um"), separação por espaços, casos (algarismos pares/maiores que…), passagem obrigatória e bloqueio em caminhos.

O banco completo, com enunciado, resolução e resposta de cada questão, está em **[BANCO_DE_QUESTOES.md](BANCO_DE_QUESTOES.md)**.

## Verificação das respostas por força bruta

Cada questão em `js/questions.js` tem, além da resolução por fórmula, uma função `brute()` que **gera todas as configurações possíveis e conta as válidas**. Por exemplo, para *"anagramas de MALETA com as vogais juntas"*, o programa gera as 720 permutações das letras, remove as repetidas e conta as que têm A, E, A em posições consecutivas.

```powershell
node tools/verificar.js
```

Saída (resumo):

```
✔ F4-04  resposta=20160  força bruta=20160
✔ F5-11  resposta=36000  força bruta=36000
...
✔ Todas as respostas conferem com a força bruta.
```

O mesmo script **gera o arquivo `BANCO_DE_QUESTOES.md`**. Para alterar uma questão, edite `js/questions.js` e rode o script de novo.

## Tecnologias e estrutura

HTML + CSS + JavaScript, sem etapa de build. Gráficos 3D com **Three.js** (carregado de CDN), som com Web Audio API.

A lógica do jogo (física, missões, regras, polícia) roda num plano 2D em `game.js`; o `render3d.js` apenas **desenha** esse mundo em 3D. Por isso o jogo tem um **modo 2D de reserva**: se o Three.js não carregar (sem internet, por exemplo), o jogo continua funcionando com o renderizador 2D. Para forçar o 2D, use `?2d` no endereço.

Otimizações: prédios, contornos neon e postes são fundidos em poucas malhas (≈140 chamadas de desenho por quadro); se o jogo detectar menos de ~38 FPS, desliga o brilho (bloom) sozinho.

```
index.html               telas, HUD e painéis
css/style.css            visual neon, animações e transições
js/combi.js              enumeração: produto cartesiano, arranjos, permutações, combinações, caminhos
js/questions.js          banco de 60 questões (enunciado, resposta, resolução, força bruta)
js/audio.js              música e efeitos sonoros procedurais
js/game.js               cidade, física do carro, trânsito, polícia, missões, regras, telas e modo 2D
js/render3d.js           renderização 3D (Three.js): cidade, carros, luzes, câmera, objetos destrutíveis
tools/verificar.js       verifica o banco e gera BANCO_DE_QUESTOES.md
```

## Rodar localmente

Qualquer servidor estático serve. Na pasta do projeto:

```powershell
python -m http.server 8000
```

Depois abra `http://localhost:8000`. (Abrir `index.html` com dois cliques também funciona, mas aí o navegador bloqueia o 3D e o jogo abre no modo 2D.)

**Modo de demonstração:** abra o jogo com `?debug` no final do endereço (ex.: `https://marchiori-eduardo.github.io/neon-bay/?debug`) e use no console do navegador (F12):

| Comando | O que faz |
|---|---|
| `NEON.fase(4)` | pula para a missão 4 (vale de 1 a 5), com os acertos anteriores já contados |
| `NEON.fuga()` | pula para a fuga final (12/12 acertos) |
| `NEON.final()` | roda direto a cutscene final com os créditos |
| `NEON.congelar(5)` | congela a cutscene no segundo 5 (`NEON.congelar()` solta) |
| `NEON.irAoAlvo()` | teletransporta o carro até o marcador da missão |
| `NEON.resposta()` | mostra a resposta da questão aberta |

## Publicação

O jogo é publicado pelo **GitHub Pages** direto da branch `main` (pasta raiz), em
**https://marchiori-eduardo.github.io/neon-bay/**. Cada `git push` na `main` atualiza o jogo em cerca de 1 minuto.

## Uso de Inteligência Artificial

Como o enunciado permite, usamos IA como apoio no desenvolvimento. A equipe revisou as resoluções, e **todas as respostas foram validadas de forma independente pela verificação por força bruta** descrita acima.
