import assert from "node:assert/strict";
import test from "node:test";

import {
  chaveEntre,
  chaveValida,
  criarLista,
  estatisticas,
  inserir,
  mover,
  ordenar,
  precisaRebalancear,
  rebalancear,
  registrosNaRenumeração,
  remover,
} from "../src/ordenacao.js";

const tarefas = () =>
  criarLista([
    { id: 1, titulo: "Revisar proposta" },
    { id: 2, titulo: "Responder cliente" },
    { id: 3, titulo: "Publicar versão" },
    { id: 4, titulo: "Atualizar documentação" },
    { id: 5, titulo: "Planejar semana" },
  ]);

test("chave entre duas chaves fica estritamente no meio", () => {
  const meio = chaveEntre("h", "q");
  assert.ok("h" < meio && meio < "q");
});

test("chave no começo e no fim da lista", () => {
  assert.ok(chaveEntre(null, "h") < "h");
  assert.ok(chaveEntre("q", null) > "q");
  assert.ok(chaveValida(chaveEntre(null, null)));
});

test("vizinhos colados abrem uma casa a mais em vez de falhar", () => {
  const meio = chaveEntre("h", "h1");
  assert.ok("h" < meio && meio < "h1");
  assert.ok(meio.length > 1);
});

test("chave inválida e ordem invertida são recusadas", () => {
  assert.throws(() => chaveEntre("H", "q"), /inválida/);
  assert.throws(() => chaveEntre("q", "h"), /precisa ser menor/);
  assert.equal(chaveValida("h0"), false);
  assert.equal(chaveValida(""), false);
});

test("lista criada sai ordenada com chaves curtas e únicas", () => {
  const lista = tarefas();
  assert.deepEqual(
    ordenar(lista).map((item) => item.id),
    [1, 2, 3, 4, 5],
  );
  assert.equal(new Set(lista.map((item) => item.chave)).size, 5);
  assert.ok(lista.every((item) => item.chave.length <= 2));
});

test("mover altera somente o registro movido", () => {
  const lista = tarefas();
  const antes = new Map(lista.map((item) => [item.id, item.chave]));
  const resultado = mover(lista, 5, 1);
  assert.deepEqual(
    resultado.lista.map((item) => item.id),
    [1, 5, 2, 3, 4],
  );
  assert.deepEqual(resultado.alterados, [5]);
  for (const item of resultado.lista) {
    if (item.id !== 5) assert.equal(item.chave, antes.get(item.id));
  }
});

test("mover para a mesma posição não altera nada", () => {
  const resultado = mover(tarefas(), 3, 2);
  assert.deepEqual(resultado.alterados, []);
  assert.deepEqual(
    resultado.lista.map((item) => item.id),
    [1, 2, 3, 4, 5],
  );
});

test("mover para o topo e para o fim funciona", () => {
  assert.deepEqual(
    mover(tarefas(), 4, 0).lista.map((item) => item.id),
    [4, 1, 2, 3, 5],
  );
  assert.deepEqual(
    mover(tarefas(), 1, 4).lista.map((item) => item.id),
    [2, 3, 4, 5, 1],
  );
});

test("mover item inexistente ou destino fora da lista é recusado", () => {
  assert.throws(() => mover(tarefas(), 99, 0), /não encontrado/);
  assert.throws(() => mover(tarefas(), 1, 9), /Destino/);
});

test("inserir no meio não toca nas chaves existentes", () => {
  const lista = tarefas();
  const antes = new Map(lista.map((item) => [item.id, item.chave]));
  const resultado = inserir(lista, { id: 6, titulo: "Ligar para fornecedor" }, 2);
  assert.deepEqual(
    resultado.lista.map((item) => item.id),
    [1, 2, 6, 3, 4, 5],
  );
  for (const item of resultado.lista) {
    if (item.id !== 6) assert.equal(item.chave, antes.get(item.id));
  }
  assert.throws(() => inserir(lista, { id: 1, titulo: "Repetida" }, 0), /Já existe/);
});

test("remover não altera a chave de ninguém", () => {
  const lista = tarefas();
  const resultado = remover(lista, 3);
  assert.deepEqual(resultado.alterados, []);
  assert.deepEqual(
    resultado.lista.map((item) => item.chave),
    lista.filter((item) => item.id !== 3).map((item) => item.chave),
  );
});

test("mover sempre para o mesmo vão alonga a chave até pedir rebalanceamento", () => {
  let lista = criarLista([
    { id: 1, titulo: "Fixo no topo" },
    { id: 2, titulo: "Segundo fixo" },
  ]);
  for (let rodada = 0; rodada < 80; rodada += 1) {
    lista = inserir(lista, { id: 100 + rodada, titulo: `Item ${rodada}` }, 1).lista;
  }
  assert.equal(precisaRebalancear(lista, 12), true);
  assert.ok(estatisticas(lista).maiorChave > 12);
  // Mesmo com chaves longas, a ordem continua correta.
  assert.equal(ordenar(lista)[0].id, 1);
  assert.equal(ordenar(lista)[1].id, 179);
});

test("rebalancear encurta as chaves mantendo a ordem", () => {
  let lista = criarLista([
    { id: 1, titulo: "Fixo no topo" },
    { id: 2, titulo: "Segundo fixo" },
  ]);
  for (let rodada = 0; rodada < 80; rodada += 1) {
    lista = inserir(lista, { id: 100 + rodada, titulo: `Item ${rodada}` }, 1).lista;
  }
  const ordemAntes = ordenar(lista).map((item) => item.id);
  const resultado = rebalancear(lista);
  assert.deepEqual(
    resultado.lista.map((item) => item.id),
    ordemAntes,
  );
  assert.ok(estatisticas(resultado.lista).maiorChave <= 3);
  assert.equal(precisaRebalancear(resultado.lista, 12), false);
});

test("estatísticas resumem total e tamanho das chaves", () => {
  const resumo = estatisticas(tarefas());
  assert.equal(resumo.total, 5);
  assert.ok(resumo.maiorChave >= 1);
  assert.ok(resumo.tamanhoMedio >= 1);
  assert.deepEqual(estatisticas([]), { total: 0, maiorChave: 0, tamanhoMedio: 0 });
});

test("renumeração inteira alteraria vários registros onde a chave nova altera um", () => {
  assert.equal(registrosNaRenumeração(5, 4, 1), 4);
  assert.equal(registrosNaRenumeração(5, 2, 2), 0);
  assert.equal(mover(tarefas(), 5, 1).alterados.length, 1);
});

test("mil movimentos seguidos mantêm a ordem e as chaves únicas", () => {
  let lista = criarLista(
    Array.from({ length: 20 }, (_, indice) => ({ id: indice + 1, titulo: `Tarefa ${indice + 1}` })),
  );
  let semente = 42;
  const aleatorio = () => {
    semente = (semente * 1103515245 + 12345) % 2147483648;
    return semente / 2147483648;
  };
  for (let rodada = 0; rodada < 1000; rodada += 1) {
    const id = 1 + Math.floor(aleatorio() * 20);
    const destino = Math.floor(aleatorio() * 20);
    lista = mover(lista, id, destino).lista;
  }
  assert.equal(new Set(lista.map((item) => item.chave)).size, 20);
  const chaves = ordenar(lista).map((item) => item.chave);
  assert.deepEqual(chaves, [...chaves].sort());
});
