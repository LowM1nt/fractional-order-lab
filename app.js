// Demonstração da chave de ordenação fracionária, mesma lógica de
// src/ordenacao.js adaptada para o navegador.
const ALFABETO = "0123456789abcdefghijklmnopqrstuvwxyz";
const BASE = 36n;

function valorNaPrecisao(chave, precisao) {
  let valor = 0n;
  for (const caractere of chave) valor = valor * BASE + BigInt(ALFABETO.indexOf(caractere));
  return valor * BASE ** BigInt(precisao - chave.length);
}

function codificar(valor, precisao) {
  let texto = "";
  let restante = valor;
  for (let posicao = 0; posicao < precisao; posicao += 1) {
    texto = ALFABETO[Number(restante % BASE)] + texto;
    restante /= BASE;
  }
  return texto.replace(/0+$/, "") || "0";
}

function chaveEntre(antes, depois) {
  let precisao = Math.max(antes?.length ?? 0, depois?.length ?? 0, 1);
  for (;;) {
    const limite = BASE ** BigInt(precisao);
    const inicio = antes === null ? 0n : valorNaPrecisao(antes, precisao);
    const fim = depois === null ? limite : valorNaPrecisao(depois, precisao);
    if (fim - inicio > 1n) return codificar((inicio + fim) / 2n, precisao);
    precisao += 1;
  }
}

function chavesEspacadas(quantidade) {
  let precisao = 1;
  while (BASE ** BigInt(precisao) <= BigInt(quantidade + 1)) precisao += 1;
  const passo = BASE ** BigInt(precisao) / BigInt(quantidade + 1);
  return Array.from({ length: quantidade }, (_, indice) =>
    codificar(passo * BigInt(indice + 1), precisao),
  );
}

const ordenar = (lista) =>
  [...lista].sort((a, b) => (a.chave < b.chave ? -1 : a.chave > b.chave ? 1 : 0));

let proximoId = 6;
let lista = [];
let ultimoAlterado = null;
let registrosAlterados = 0;
let movimentos = 0;

function listaInicial() {
  const titulos = [
    "Revisar proposta",
    "Responder cliente",
    "Publicar versão",
    "Atualizar documentação",
    "Planejar semana",
  ];
  const chaves = chavesEspacadas(titulos.length);
  return titulos.map((titulo, indice) => ({ id: indice + 1, titulo, chave: chaves[indice] }));
}

function registrar(texto, tipo = "ok") {
  const log = document.getElementById("log");
  const linha = document.createElement("div");
  linha.className = `linha-log ${tipo}`;
  linha.innerHTML = `<span class="ponto"></span><span></span>`;
  linha.lastChild.textContent = texto;
  log.prepend(linha);
  while (log.children.length > 5) log.lastChild.remove();
}

function desenhar() {
  const recipiente = document.getElementById("lista");
  recipiente.innerHTML = "";
  ordenar(lista).forEach((item, indice) => {
    const linha = document.createElement("div");
    linha.className = "item-arrastavel" + (item.id === ultimoAlterado ? " alterado" : "");
    linha.draggable = true;
    linha.dataset.id = String(item.id);
    linha.innerHTML = `
      <span class="alca" aria-hidden="true">⠿</span>
      <span class="titulo-item"></span>
      <code class="chave-item"></code>
      <span class="botoes-item">
        <button type="button" data-mover="-1" aria-label="Mover para cima">↑</button>
        <button type="button" data-mover="1" aria-label="Mover para baixo">↓</button>
      </span>`;
    linha.querySelector(".titulo-item").textContent = item.titulo;
    linha.querySelector(".chave-item").textContent = item.chave;
    linha.addEventListener("dragstart", (evento) => {
      evento.dataTransfer.setData("text/plain", String(item.id));
      linha.classList.add("arrastando");
    });
    linha.addEventListener("dragend", () => linha.classList.remove("arrastando"));
    linha.addEventListener("dragover", (evento) => evento.preventDefault());
    linha.addEventListener("drop", (evento) => {
      evento.preventDefault();
      moverPara(Number(evento.dataTransfer.getData("text/plain")), indice);
    });
    linha.querySelectorAll("button[data-mover]").forEach((botao) => {
      botao.addEventListener("click", () =>
        moverPara(item.id, indice + Number(botao.dataset.mover)),
      );
    });
    recipiente.appendChild(linha);
  });

  const maior = Math.max(...lista.map((item) => item.chave.length), 0);
  document.getElementById("resumo").innerHTML =
    `<strong>${lista.length} tarefas</strong> · maior chave com <strong>${maior} ` +
    `${maior === 1 ? "caractere" : "caracteres"}</strong> · ${movimentos} movimentos ` +
    `alteraram <strong>${registrosAlterados} registros</strong> no total. ` +
    `Arraste um item ou use as setas.`;
}

function moverPara(id, destino) {
  const ordenada = ordenar(lista);
  const origem = ordenada.findIndex((item) => item.id === id);
  if (origem === -1 || destino < 0 || destino >= ordenada.length || origem === destino) return;
  const semOItem = ordenada.filter((item) => item.id !== id);
  const antes = destino > 0 ? semOItem[destino - 1].chave : null;
  const depois = destino < semOItem.length ? semOItem[destino].chave : null;
  const chaveNova = chaveEntre(antes, depois);
  lista = ordenar([...semOItem, { ...ordenada[origem], chave: chaveNova }]);
  ultimoAlterado = id;
  movimentos += 1;
  registrosAlterados += 1;
  const naRenumeração = Math.abs(destino - origem) + 1;
  registrar(
    `"${ordenada[origem].titulo}" ganhou a chave ${chaveNova}. Um registro alterado; ` +
      `renumerando posições seriam ${naRenumeração}.`,
  );
  desenhar();
}

document.getElementById("adicionar").addEventListener("click", () => {
  const campo = document.getElementById("nova-tarefa");
  const titulo = campo.value.trim() || `Tarefa nova ${proximoId}`;
  const ordenada = ordenar(lista);
  const item = {
    id: proximoId,
    titulo,
    chave: chaveEntre(null, ordenada.length ? ordenada[0].chave : null),
  };
  proximoId += 1;
  lista = ordenar([...lista, item]);
  ultimoAlterado = item.id;
  registrosAlterados += 1;
  campo.value = "";
  registrar(`"${titulo}" entrou no topo com a chave ${item.chave}, sem tocar nas demais.`);
  desenhar();
});

document.getElementById("apertar").addEventListener("click", () => {
  for (let rodada = 0; rodada < 40; rodada += 1) {
    const ordenada = ordenar(lista);
    const item = {
      id: proximoId,
      titulo: `Item encaixado ${proximoId}`,
      chave: chaveEntre(ordenada[0].chave, ordenada[1]?.chave ?? null),
    };
    proximoId += 1;
    lista = ordenar([...lista, item]);
    ultimoAlterado = item.id;
    registrosAlterados += 1;
  }
  const maior = Math.max(...lista.map((item) => item.chave.length));
  registrar(
    `Quarenta inserções no mesmo vão: a maior chave chegou a ${maior} caracteres. ` +
      `A ordem continua correta, mas já vale rebalancear.`,
    "bloqueada",
  );
  desenhar();
});

document.getElementById("rebalancear").addEventListener("click", () => {
  const ordenada = ordenar(lista);
  const chaves = chavesEspacadas(ordenada.length);
  let alterados = 0;
  lista = ordenada.map((item, indice) => {
    if (item.chave !== chaves[indice]) alterados += 1;
    return { ...item, chave: chaves[indice] };
  });
  ultimoAlterado = null;
  registrosAlterados += alterados;
  registrar(
    `Rebalanceamento concluído: ${alterados} chaves reatribuídas, mesma ordem, ` +
      `maior chave com ${Math.max(...chaves.map((chave) => chave.length))} caracteres.`,
  );
  desenhar();
});

document.getElementById("restaurar").addEventListener("click", () => {
  lista = listaInicial();
  proximoId = 6;
  ultimoAlterado = null;
  registrosAlterados = 0;
  movimentos = 0;
  document.getElementById("log").innerHTML = "";
  registrar("Lista restaurada com as cinco tarefas iniciais.");
  desenhar();
});

lista = listaInicial();
desenhar();
