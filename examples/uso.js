import {
  criarLista,
  estatisticas,
  inserir,
  mover,
  precisaRebalancear,
  rebalancear,
  registrosNaRenumeração,
} from "../src/ordenacao.js";

let lista = criarLista([
  { id: 1, titulo: "Revisar proposta" },
  { id: 2, titulo: "Responder cliente" },
  { id: 3, titulo: "Publicar versão" },
  { id: 4, titulo: "Atualizar documentação" },
  { id: 5, titulo: "Planejar semana" },
]);

const mostrar = (titulo, itens) => {
  console.log(titulo);
  for (const item of itens) console.log(`  ${item.chave.padEnd(6)} ${item.titulo}`);
};

mostrar("Lista inicial, com a chave de cada tarefa:", lista);

const movimento = mover(lista, 5, 1);
lista = movimento.lista;
mostrar("\nDepois de arrastar Planejar semana para a segunda posição:", lista);
console.log(
  `\nRegistros alterados com a chave nova: ${movimento.alterados.length}. ` +
    `Renumerando posições inteiras seriam ${registrosNaRenumeração(5, 4, 1)}.`,
);

lista = inserir(lista, { id: 6, titulo: "Ligar para fornecedor" }, 0).lista;
mostrar("\nInserindo uma tarefa no topo, sem tocar nas demais chaves:", lista);

// O preço da técnica: inserir sempre no mesmo vão alonga a chave.
let apertada = criarLista([
  { id: 1, titulo: "Fixo no topo" },
  { id: 2, titulo: "Segundo fixo" },
]);
for (let rodada = 0; rodada < 80; rodada += 1) {
  apertada = inserir(apertada, { id: 100 + rodada, titulo: `Item ${rodada}` }, 1).lista;
}
console.log(
  `\nApós 80 inserções no mesmo vão, a maior chave tem ${estatisticas(apertada).maiorChave} caracteres ` +
    `e precisa rebalancear: ${precisaRebalancear(apertada) ? "sim" : "não"}.`,
);
const equilibrada = rebalancear(apertada);
console.log(
  `Depois do rebalanceamento, a maior chave volta para ${estatisticas(equilibrada.lista).maiorChave} caracteres, ` +
    `com a mesma ordem de ${equilibrada.lista.length} itens.`,
);
