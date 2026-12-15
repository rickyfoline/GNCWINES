# GNC Wines: site com o conceito do cliente

Pasta de trabalho do site adaptado ao material que a GNC enviou (brochura, fotos, vídeos e diplomas). Curadoria aprovada a 15/12/2026.

## Estrutura

- `site/`: o site adaptado. Abrir `site/index.html` através de um servidor local (a garrafa 3D não carrega em `file://`).
- `ficheiros-do-cliente/`: os originais ficam no GitHub, branch `ficheiros-do-cliente`, pasta `cliente/`.

## O que mudou em relação ao template

- **Catálogo:** os 7 vinhos reais da brochura, com fichas técnicas reais (castas, região, solo, vindima, estágio, álcool, acidez, pH, açúcares, temperatura). As fotos do Papaluas Branco Reserva, do Sacrifício Tinto Grande Reserva e do Ostium Tinto são renders das garrafas 3D (Blender, rótulos tirados das fotos do cliente); as restantes continuam recortadas da brochura.
- **Prêmios:** nova parede com as 7 medalhas dos diplomas e a crítica de 18,5 pontos da Revista Paixão pelo Vinho. Os selos do catálogo só aparecem nas colheitas premiadas; as restantes mantêm o "Espaço para selo".
- **Dois lugares:** a vinha em Monsaraz (7 ha, 255 m, sequeiro, 4 000 kg/ha) e a adega no Escoural.
- **Garrafa 3D:** o Papaluas, o Sacrifício e o Ostium do topo e do tour usam os modelos reais em `models/` (um .glb por vinho, feito no Blender a partir das fotos). Se um modelo não carregar, aparece a garrafa desenhada de antes.
- **Tour 3D:** textos com a história real (assinatura, rótulo, vinha, vindima noturna, inox, carvalho francês). Os fundos passaram a ser fotos da GNC. O tanque do capítulo 4 passou a inox.
- **Vídeos:** três vídeos verticais (vindima noturna, Papaluas entre as folhas, vinha com Monsaraz). Só carregam quando aparecem no ecrã e têm botão de pausa.
- **Visitas:** a adega, a loja e a sala de provas no Escoural, mais os arredores (Gruta do Escoural, anta, castelo de Montemor).
- **Identidade:** logótipo GNC, azul-cobalto da brochura, assinatura de Gonçalo Carapeto, "vinhos com alma" como assinatura do site. "Há luas que se contemplam" ficou só no Papaluas.
- **Preços:** "Sob consulta" em todo o site.

## Confirmar com o cliente

1. Preços: ficam "sob consulta" ou mostramos valores?
2. Ostium Branco 2024: a brochura indica Antão Vaz e Arinto num sítio e Roupeiro noutro. No site está Antão Vaz e Arinto.
3. Diplomas com nomes trocados: "SCRF VB2029" (Ouro 2022, colheita por confirmar) e "SCRF VT2018" (Prata 2021; no site está Sacrifício Tinto Grande Reserva 2019).
4. Prazos de envio para o Brasil (12 dias de viagem, 2 dias úteis em Fortaleza) continuam a ser estimativas.
5. Horário da loja e marcação das provas e visitas.
6. A foto do Ostium Tinto no seletor ainda vem do Instagram, em baixa resolução: pedir o original.

## Fora do site, de propósito

E-mail pessoal, NIF, código postal e telefone da brochura. O vídeo com uma terceira pessoa não foi usado.

## A versão anterior

https://github.com/rickyfoline/GNCWINES (branch main) e `sites/gnc-wines/`. Fica intacta.
