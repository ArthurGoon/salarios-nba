// Campo de busca de jogador: aceita nome sem acento, setas, Enter e Esc.
import { milhoes, simples } from "./calculos.js";
import { elemento } from "./comum.js";

const CONHECIDOS = ["LeBron James", "Stephen Curry", "Luka Dončić", "Nikola Jokić", "Ja Morant", "Zion Williamson", "Austin Reaves"];

export function criarBusca(campo, lista, { jogadores, fora }, aoEscolher) {
  let [achados, atual, escolhido] = [[], 0, null];
  const foraSimples = fora.map((nome) => [nome, simples(nome)]);

  const mostrar = (j) => {
    escolhido = j;
    campo.value = j.nome;
    campo.dispatchEvent(new Event("nome"));
  };
  const fechar = () => {
    lista.hidden = true;
    campo.setAttribute("aria-expanded", "false");
    campo.removeAttribute("aria-activedescendant");
  };
  const marcar = (i) => {
    atual = i;
    [...lista.children].slice(0, achados.length).forEach((li, k) => li.setAttribute("aria-selected", k === i));
    lista.children[i].scrollIntoView({ block: "nearest" });
    campo.setAttribute("aria-activedescendant", lista.children[i].id);
  };
  const confirmar = (j) => {
    mostrar(j);
    fechar();
    campo.blur();
    aoEscolher(j);
  };

  function procurar() {
    const t = campo.value === escolhido?.nome ? "" : simples(campo.value.trim());
    const combina = (nome) => nome.startsWith(t) || nome.includes(` ${t}`);
    const todos = jogadores.filter((j) => (t ? combina(j.busca) : CONHECIDOS.includes(j.nome)));
    achados = todos.slice(0, 7);
    lista.replaceChildren(...achados.map((j, i) => {
      const li = elemento("li");
      li.id = `${lista.id}-${i}`;
      li.setAttribute("role", "option");
      li.append(elemento("b", j.nome), elemento("span", j.time), elemento("em", milhoes(j.salario)));
      li.addEventListener("pointerdown", (e) => e.preventDefault());
      li.addEventListener("click", () => confirmar(j));
      return li;
    }));
    if (!achados.length) {
      const f = foraSimples.find(([, nome]) => combina(nome));
      lista.append(elemento("li", f ? `${f[0]} ficou fora: sem contrato de temporada inteira ou sem salário confirmado.`
        : "Não achei esse nome entre os jogadores de 2022-23.", "vazio"));
    }
    const resto = todos.length - achados.length;
    if (resto) lista.append(elemento("li", `Há mais ${resto}. Continue digitando.`, "vazio"));
    lista.hidden = false;
    campo.setAttribute("aria-expanded", "true");
    if (achados.length) marcar(0);
  }

  campo.addEventListener("input", procurar);
  campo.addEventListener("focus", () => {
    campo.select();
    procurar();
  });
  campo.addEventListener("click", () => {
    if (!lista.hidden) return;
    campo.select();
    procurar();
  });
  campo.addEventListener("blur", () => {
    fechar();
    campo.value = escolhido?.nome ?? "";
  });
  campo.addEventListener("keydown", (e) => {
    if (e.key === "Escape") return campo.blur();
    if (lista.hidden || !achados.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      marcar((atual + (e.key === "ArrowDown" ? 1 : achados.length - 1)) % achados.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      confirmar(achados[atual]);
    }
  });
  return () => {
    escolhido = null;
    campo.value = "";
  };
}
