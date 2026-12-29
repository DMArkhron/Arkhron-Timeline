# 🕰️ Arkhron — Timeline — Foundry VTT

[Português (Brasil)](README.md) · [English](README-EN.md) · [Español](README-ES.md) · [Русский](README-RU.md) · [Deutsch](README-DE.md) · [Français](README-FR.md) · [Italiano](README-IT.md)

Linhas do tempo de campanha e de mundo. Registre guerras, catástrofes, nascimentos e sessões com data, descrição, imagem e etiquetas com ícones, e mostre aos jogadores só o que eles podem saber.

## ✨ Por que usar?

Use uma linha do tempo para a história do mundo, outra para cada arco da campanha e outra para o passado de um personagem. Os jogadores acompanham tudo numa linha horizontal, e o Mestre decide o que fica oculto ou em mistério.

## 🎯 Principais recursos

- 📜 **Eventos** — Título, data em texto livre ("Ano 1023 DR", "Era das Cinzas"), descrição com links do Foundry, imagem ou vídeo com ponto de foco.
- 🏷️ **Etiquetas com ícones** — Catástrofe, Guerra, Política, Magia e outras já vêm prontas. Crie as suas, com cor e ícone.
- 🗓️ **Data do mundo** — Um clique preenche a data com o calendário do Foundry. A ordem cronológica aceita anos negativos.
- 🧭 **Eras** — Faixas coloridas que cobrem vários eventos e acompanham a reordenação.
- 🎭 **Modo mistério** — O jogador vê que o evento existe, sem título, descrição, imagem ou data. Cada parte é escolhida separadamente.
- 🔒 **Eventos ocultos e permissões por jogador** — Sempre vê, nunca vê ou segue a visibilidade geral.
- 📡 **Mostrar aos jogadores** — Abre a linha do tempo na tela de todos de uma vez.
- 💬 **Publicar no chat** — Envia um cartão do evento, já mascarado como o jogador o veria.
- 🔗 **Vínculos** — Arraste um Diário, Página, Ator, Item, Cena ou Tabela para o evento. Arrastado para a descrição, vira um link clicável no meio do texto.
- 🔍 **Filtros, zoom e escala** — Filtre por era e por etiqueta, afaste o zoom para ver a linha inteira e escolha entre espaçamento uniforme ou proporcional ao tempo.
- 📅 **Calendaria** — Um clique envia os eventos com data para o Calendaria. Enviar de novo atualiza as notas.
- 🔁 **Importar e exportar** — Backup em JSON e migração do módulo Timeline Builder.
- 🌐 **Sete idiomas na interface** — Português, inglês, espanhol, russo, alemão, francês e italiano. Cada usuário escolhe o seu nas configurações do módulo.

## ⚙️ Compatibilidade

| Requisito | Versão |
| --- | --- |
| Foundry VTT | V13 e V14 (13.341 a 14.371) |
| Sistema de jogo | Qualquer um |
| Arkhron — Timeline | 0.3.0 |

Ao iniciar, o módulo detecta a versão do Foundry e usa as APIs certas para a V13 ou para a V14. O relatório fica em **Configurar opções → Arkhron - Timeline → Relatório de compatibilidade**.

## 📦 Instalação

1. Na tela inicial do Foundry, abra **Módulos Adicionais → Instalar Módulo**.
2. Cole o endereço abaixo no campo **Manifest URL**.
3. Clique em **Instalar** e aguarde o download.
4. Abra o mundo e ative o **Arkhron — Timeline** em **Gerenciar Módulos**.

```text
https://github.com/DMArkhron/Arkhron-Timeline/releases/latest/download/module.json
```

### Instalação manual

1. Baixe o [ZIP da versão 0.3.0](https://github.com/DMArkhron/Arkhron-Timeline/releases/download/v0.3.0/module.zip).
2. Com o Foundry fechado, extraia o conteúdo para `Data/modules/arkhron-timeline`.
3. Confira se o manifesto está em `Data/modules/arkhron-timeline/module.json`.
4. Abra o Foundry e ative o módulo no mundo.

## 🎮 Primeiros passos

- Abra pelos botões no topo da aba **Diários** ou pelo botão **Linha do tempo (Arkhron)** nos controles de Notas.
- Os controles da esquerda só funcionam com uma cena ativa. Sem cena, use os botões da aba Diários.
- Para trocar o idioma, abra **Configurar opções → Arkhron - Timeline → Language / Idioma / Язык** e recarregue o mundo.
- No gerenciador, crie uma linha do tempo e clique em **Novo evento**.
- Ligue o olho ao lado do nome da linha do tempo para que os jogadores a vejam.

## 🧑‍💻 API

```js
const api = game.modules.get("arkhron-timeline").api;
api.manage();                 // gerenciador (Mestre)
api.open("ID");               // visualizador
api.list();                   // [{ id, name }]
api.addEvent("ID", { title: "A Queda", dateText: "Ano 1023", tags: ["Catástrofe"], useWorldTime: false });
api.broadcast("ID");          // abre para os jogadores
```

## ⚠️ Avisos

- Os dados ficam numa configuração do mundo, que o Foundry envia a todos os jogadores. Eventos ocultos e partes em mistério só ficam escondidos na tela: alguém com conhecimento técnico consegue lê-los pelo console do navegador.

## 🔄 Atualizações

Use **Atualizar** em **Módulos Adicionais** na tela inicial do Foundry. Consulte as notas na [página de releases](https://github.com/DMArkhron/Arkhron-Timeline/releases).

## 🐛 Problemas e sugestões

Abra uma [**Issue**](https://github.com/DMArkhron/Arkhron-Timeline/issues) e inclua, quando possível, as seguintes informações.

- As versões do Foundry, do sistema de jogo e do módulo.
- Os passos para reproduzir o problema.
- Uma captura de tela ou mensagem do console.
- Os outros módulos ativos no mundo.

## 👤 Créditos e licença

**Desenvolvido por DM Arkhron.** Inspirado no [Timeline Builder](https://github.com/brunocalado/timeline-builder), de Bruno Calado. O código foi escrito do zero: nenhuma parte do Timeline Builder foi copiada.

[Licença Arkhron de uso e distribuição gratuita v1.0](LICENSE)

Uso em mesas pagas e comissionadas é permitido. A venda de cópias e a cobrança pelo acesso ao módulo exigem autorização.

[Português (Brasil)](LICENSE) · [English](LICENSES/Arkhron.en.md) · [Español](LICENSES/Arkhron.es.md) · [Русский](LICENSES/Arkhron.ru.md) · [Deutsch](LICENSES/Arkhron.de.md) · [Français](LICENSES/Arkhron.fr.md) · [Italiano](LICENSES/Arkhron.it.md)
