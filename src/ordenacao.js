// Chave de ordenação fracionária para listas arrastáveis.
//
// Cada item guarda uma chave curta de texto, por exemplo "h", "q" ou "h8".
// A chave é lida como uma fração em base 36: "h" vale 17/36, "h8" vale
// (17 * 36 + 8) / 36^2. Ordenar o texto ordena a fração, então a lista
// sai ordenada com um ORDER BY simples na chave.
//
// Mover um item gera uma chave nova entre os dois vizinhos do destino e
// altera somente esse registro. Não é preciso renumerar a lista inteira,
// que é o custo escondido de guardar a posição como número inteiro.

const ALFABETO = "0123456789abcdefghijklmnopqrstuvwxyz";
const BASE = 36n;

export class ErroOrdenacao extends Error {
  constructor(codigo, mensagem) {
    super(mensagem);
    this.name = "ErroOrdenacao";
    this.codigo = codigo;
  }
}

export function chaveValida(chave) {
  return (
    typeof chave === "string" &&
    chave.length > 0 &&
    !chave.endsWith("0") &&
    [...chave].every((caractere) => ALFABETO.includes(caractere))
  );
}

function valorNaPrecisao(chave, precisao) {
  // Valor inteiro da fração escalado para a precisão pedida.
  // chave nula no início vale 0; chave nula no fim vale a fração inteira.
  if (chave === null) return null;
  let valor = 0n;
  for (const caractere of chave) {
    valor = valor * BASE + BigInt(ALFABETO.indexOf(caractere));
  }
  return valor * BASE ** BigInt(precisao - chave.length);
}

function codificar(valor, precisao) {
  let texto = "";
  let restante = valor;
  for (let posicao = 0; posicao < precisao; posicao += 1) {
    texto = ALFABETO[Number(restante % BASE)] + texto;
    restante /= BASE;
  }
  // Zero no fim não muda a fração e só alonga a chave.
  return texto.replace(/0+$/, "") || "0";
}

/**
 * Gera uma chave estritamente entre `antes` e `depois`.
 * Passe null para o começo ou para o fim da lista.
 */
export function chaveEntre(antes, depois) {
  if (antes !== null && !chaveValida(antes)) {
    throw new ErroOrdenacao("CHAVE_INVALIDA", `Chave anterior inválida: ${antes}`);
  }
  if (depois !== null && !chaveValida(depois)) {
    throw new ErroOrdenacao("CHAVE_INVALIDA", `Chave seguinte inválida: ${depois}`);
  }
  if (antes !== null && depois !== null && antes >= depois) {
    throw new ErroOrdenacao(
      "ORDEM_INVALIDA",
      `A chave anterior (${antes}) precisa ser menor que a seguinte (${depois}).`,
    );
  }

  let precisao = Math.max(antes?.length ?? 0, depois?.length ?? 0, 1);
  for (;;) {
    const limite = BASE ** BigInt(precisao);
    const inicio = antes === null ? 0n : valorNaPrecisao(antes, precisao);
    const fim = depois === null ? limite : valorNaPrecisao(depois, precisao);
    if (fim - inicio > 1n) {
      return codificar((inicio + fim) / 2n, precisao);
    }
    // Vizinhos colados nesta precisão: abrir mais uma casa e tentar de novo.
    precisao += 1;
  }
}

function chavesEspacadas(quantidade) {
  if (quantidade === 0) return [];
  let precisao = 1;
  while (BASE ** BigInt(precisao) <= BigInt(quantidade + 1)) precisao += 1;
  const limite = BASE ** BigInt(precisao);
  const passo = limite / BigInt(quantidade + 1);
  const chaves = [];
  for (let indice = 0; indice < quantidade; indice += 1) {
    chaves.push(codificar(passo * BigInt(indice + 1), precisao));
  }
  return chaves;
}

/** Cria a lista já ordenada, com chaves curtas e espaçadas. */
export function criarLista(itens) {
  const chaves = chavesEspacadas(itens.length);
  return itens.map((item, indice) => ({ ...item, chave: chaves[indice] }));
}

export function ordenar(lista) {
  return [...lista].sort((a, b) => (a.chave < b.chave ? -1 : a.chave > b.chave ? 1 : 0));
}

function vizinhos(semOItem, indiceDestino) {
  const antes = indiceDestino > 0 ? semOItem[indiceDestino - 1].chave : null;
  const depois = indiceDestino < semOItem.length ? semOItem[indiceDestino].chave : null;
  return { antes, depois };
}

/**
 * Move o item para a posição de destino alterando somente a chave dele.
 * Devolve a lista nova e a lista de identificadores alterados, que tem
 * sempre um elemento só. É esse o contraste com renumerar posições.
 */
export function mover(lista, id, indiceDestino) {
  const ordenada = ordenar(lista);
  const origem = ordenada.findIndex((item) => item.id === id);
  if (origem === -1) {
    throw new ErroOrdenacao("ITEM_NAO_ENCONTRADO", `Item não encontrado: ${id}`);
  }
  if (!Number.isInteger(indiceDestino) || indiceDestino < 0 || indiceDestino >= ordenada.length) {
    throw new ErroOrdenacao(
      "DESTINO_INVALIDO",
      `Destino precisa estar entre 0 e ${ordenada.length - 1}.`,
    );
  }
  if (origem === indiceDestino) {
    return { lista: ordenada, alterados: [], chaveNova: ordenada[origem].chave };
  }

  const semOItem = ordenada.filter((item) => item.id !== id);
  const { antes, depois } = vizinhos(semOItem, indiceDestino);
  const chaveNova = chaveEntre(antes, depois);
  const movido = { ...ordenada[origem], chave: chaveNova };
  const novaLista = ordenar([...semOItem, movido]);
  return { lista: novaLista, alterados: [id], chaveNova };
}

/** Insere um item novo na posição pedida, sem tocar nos demais. */
export function inserir(lista, item, indiceDestino) {
  const ordenada = ordenar(lista);
  if (ordenada.some((existente) => existente.id === item.id)) {
    throw new ErroOrdenacao("ITEM_DUPLICADO", `Já existe um item com o identificador ${item.id}.`);
  }
  if (!Number.isInteger(indiceDestino) || indiceDestino < 0 || indiceDestino > ordenada.length) {
    throw new ErroOrdenacao(
      "DESTINO_INVALIDO",
      `Destino precisa estar entre 0 e ${ordenada.length}.`,
    );
  }
  const { antes, depois } = vizinhos(ordenada, indiceDestino);
  const novo = { ...item, chave: chaveEntre(antes, depois) };
  return { lista: ordenar([...ordenada, novo]), alterados: [item.id], chaveNova: novo.chave };
}

export function remover(lista, id) {
  const ordenada = ordenar(lista);
  if (!ordenada.some((item) => item.id === id)) {
    throw new ErroOrdenacao("ITEM_NAO_ENCONTRADO", `Item não encontrado: ${id}`);
  }
  // Remover não altera a chave de ninguém: o buraco na sequência é normal.
  return { lista: ordenada.filter((item) => item.id !== id), alterados: [] };
}

/**
 * Mover sempre para o mesmo vão alonga a chave um pouco a cada vez.
 * Quando a maior chave passa do limite, vale rebalancear a lista.
 */
export function precisaRebalancear(lista, limiteDeTamanho = 12) {
  return lista.some((item) => item.chave.length > limiteDeTamanho);
}

/** Reatribui chaves curtas e espaçadas, mantendo a ordem atual. */
export function rebalancear(lista) {
  const ordenada = ordenar(lista);
  const chaves = chavesEspacadas(ordenada.length);
  const alterados = [];
  const novaLista = ordenada.map((item, indice) => {
    if (item.chave !== chaves[indice]) alterados.push(item.id);
    return { ...item, chave: chaves[indice] };
  });
  return { lista: novaLista, alterados };
}

export function estatisticas(lista) {
  const tamanhos = lista.map((item) => item.chave.length);
  return {
    total: lista.length,
    maiorChave: tamanhos.length ? Math.max(...tamanhos) : 0,
    tamanhoMedio: tamanhos.length
      ? Number((tamanhos.reduce((soma, tamanho) => soma + tamanho, 0) / tamanhos.length).toFixed(2))
      : 0,
  };
}

/**
 * Quantos registros a renumeração inteira alteraria para mover um item
 * da origem ao destino: todos os que estão entre os dois pontos, mais o
 * próprio item. Serve para comparar com o registro único da chave nova.
 */
export function registrosNaRenumeração(total, origem, destino) {
  if (origem === destino) return 0;
  return Math.abs(destino - origem) + 1;
}
