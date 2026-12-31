# Laboratório de chave de ordenação fracionária

Projeto pessoal de estudo sobre listas arrastáveis: como guardar a ordem dos itens para que arrastar um deles altere somente um registro, e não a lista inteira.

**Demonstração:** https://lowm1nt.github.io/fractional-order-lab/

## O problema

Guardar a posição como número inteiro parece simples até o primeiro arrastar. Mover o item da posição 5 para a posição 2 obriga a renumerar todos os registros entre os dois pontos, e duas pessoas arrastando ao mesmo tempo disputam os mesmos números. A alternativa é guardar uma chave de texto que funciona como uma fração entre os vizinhos: entre as chaves `6` e `c` cabe a chave `9`, sem tocar em mais ninguém.

## O que ele faz

- Chave fracionária em base 36: a chave é lida como fração e ordena como texto comum, então a lista sai ordenada com uma ordenação simples pela chave.
- Geração de chave entre dois vizinhos, inclusive no começo e no fim da lista. Quando os vizinhos estão colados, a chave abre uma casa a mais em vez de falhar.
- Mover, inserir e remover alterando somente o registro envolvido. Remover não altera a chave de ninguém, e o buraco na sequência é normal.
- Detecção de chave longa demais após muitas inserções no mesmo vão, com rebalanceamento que devolve chaves curtas e espaçadas mantendo a ordem.
- Estatísticas de tamanho das chaves e cálculo de quantos registros a renumeração inteira alteraria no mesmo movimento, para comparar os dois desenhos.
- Validação de chave e de destino, com erros próprios para item não encontrado, item duplicado e ordem invertida.

## Como rodar

Requer Node.js 20 ou mais recente. Não há dependências para instalar.

```bash
npm test          # testes da lógica
npm run exemplo   # arrastar, inserir no topo e rebalancear após 80 inserções no mesmo vão
```

A página em `web/` é a demonstração publicada no GitHub Pages. Para abrir localmente, sirva a pasta `web/` com qualquer servidor de arquivos estáticos.

## Estrutura

- `src/ordenacao.js`: lógica pura (chave entre vizinhos, mover, inserir, remover, rebalancear e estatísticas).
- `tests/ordenacao.test.js`: testes com o runner nativo do Node, incluindo mil movimentos seguidos mantendo ordem e chaves únicas.
- `examples/uso.js`: exemplo executável.
- `web/`: demonstração no navegador, no padrão visual Releasy com destaque verde pinho, com lista arrastável e botões de mover para o celular.

## O que eu aprendi

A posição inteira cobra o preço no movimento, que é justamente a operação mais comum numa lista arrastável. Com a chave fracionária, o movimento vira uma escrita só, e o custo muda de lugar: inserir sempre no mesmo vão alonga a chave um pouco a cada vez. No exemplo, 80 inserções entre os mesmos dois vizinhos levaram a maior chave a 17 caracteres, e um rebalanceamento devolveu todas para 2 caracteres sem mudar a ordem. Ou seja, a técnica não elimina manutenção, ela troca renumeração constante por uma manutenção rara e planejada.
