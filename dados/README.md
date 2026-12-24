# Dados

`jogadores.csv` tem uma linha por jogador que entrou em quadra na temporada regular de 2022-23. Ele é montado por `preparar_dados.py` a partir dos arquivos de `fontes/`.

| Arquivo em `fontes/` | Conteúdo | Origem | Licença declarada |
|---|---|---|---|
| `estatisticas_2022_23.csv` | Estatísticas dos 539 jogadores | [NBA Per Game and Advanced Stats](https://www.kaggle.com/datasets/jamiewelsh2/nba-per-game-player-statistics-2022-2023-season), de jamiewelsh2, com dados do Basketball Reference | ODC-By |
| `hoopshype_2022_23.csv` | Salários de 467 jogadores | [NBA Player Salaries](https://www.kaggle.com/datasets/jamiewelsh2/nba-player-salaries-2022-23-season), de jamiewelsh2, com dados do HoopsHype | ODC-By |
| `espn_salarios.csv` | Salários de 2022-23 a 2024-25 | [NBA Player Stats and Salaries](https://www.kaggle.com/datasets/jacksonparker04/nba-player-stats-and-salaries-2018-2026), de jacksonparker04, com dados da ESPN | CC0 |
| `estatisticas_2021_22.csv` | Estatísticas da temporada anterior | Mesmo conjunto, com dados do Basketball Reference | CC0 |
| `draft_2016_2022.csv` | Ano, rodada e ordem de escolha | Páginas "NBA draft" da Wikipédia em inglês, uma por ano. Rodada 0: inscrito e não escolhido | CC BY-SA |

## Decisões

- **Salário.** Vale o HoopsHype. Para os 72 jogadores que ele não traz, quase todos com acento ou sufixo no nome, vale a ESPN. As duas fontes diferem menos de 10% em 92% dos 365 jogadores com contrato de temporada inteira e sem rescisão que aparecem em ambas.
- **Rescisão.** O HoopsHype soma o que um time anterior ainda paga. A ESPN traz só o contrato atual. A coluna `rescisao` marca os 21 casos em que a diferença é grande. Quem falta na ESPN não passa por essa comparação. Entre os novatos, a própria escala resolve: quem recebe mais do que dois ou mais novatos do mesmo ano escolhidos antes soma outro pagamento. É o caso de Ty Jerome, com [4.220.057 do Houston](https://www.spotrac.com/nba/player/_/id/31582) e 508.891 do Golden State.
- **Contrato de temporada inteira.** Só entram na análise salários de pelo menos US$ 1.017.781, o mínimo da liga para um estreante. Abaixo disso estão os contratos de duas vias (US$ 508.891), os de 10 dias e os assinados no meio da temporada. São 83 jogadores. Outros 10 ficaram sem salário confirmado.
- **Fase do contrato.** Vem do ano e da rodada do draft. Escala de novato: 1ª rodada de 2019 a 2022. Início de carreira: os demais que entraram nesses anos. Já negociou: quem entrou até 2018.
- **Ano do contrato.** As quatro temporadas da escala contam a partir da assinatura, na coluna `ano_contrato`. Só difere do ano do draft em dois casos: Chuma Okeke, escolhido em 2019, [assinou em 2020](https://basketball.realgm.com/wiretap/260275/Magic-Sign-Chuma-Okeke-To-Rookie-Contract), e Leandro Bolmaro, escolhido em 2020, [assinou em 2021](https://www.hoopsrumors.com/2021/09/wolves-to-sign-leandro-bolmaro-to-rookie-contract.html).
- **Troca de time.** Quem jogou por mais de um time tem uma linha só, com as médias da temporada inteira.

## Colunas

`MP`, `PTS`, `AST`, `TOV`, `TRB`, `STL` e `BLK` são médias por jogo. `GP` é o número de jogos. `USG%` é a parcela das jogadas do time que terminam no jogador. `BPM` estima o impacto no placar por 100 posses e `VORP` acumula esse impacto na temporada.
