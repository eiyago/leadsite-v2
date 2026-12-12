# Site Pro (high ticket): o padrão MotionSites

Estudo do motionsites.ai feito em 12/12/2026. Serve para montar à mão, cliente por cliente, o site Premium/Pro de quem respondeu. Não é um template: cada site é feito com o material real do cliente.

O código dos modelos do motionsites.ai é pago (acesso vitalício, uso pessoal e para clientes). Então copiamos a linguagem visual e as técnicas, com código nosso. Se o usuário entrar na conta dele no site, o código oficial pode ser usado direto.

## O que faz esses sites parecerem caros

1. **Hero de cinema em tela cheia.** O fundo é vídeo, não foto: um drone entrando na casa (Cabin Tour, Villa Tour), o produto girando, a comida caindo em camadas. O texto fica por cima com contraste forte, e o primeiro quadro já é bonito.
2. **Título enorme com duas vozes.** Uma palavra em sans pesada e caixa alta, outra em serifa itálica fina ("DEEP *frost*", "BREAK THE ORDINARY", "UNLOCK *YOUR* AI"). Usa no máximo 2 ou 3 linhas e às vezes passa da tela de propósito.
3. **A rolagem conta a história.** O scroll avança um vídeo ou uma sequência de quadros (Croissant Story, Particle Self, Freight Scroll). A seção fica presa na tela (sticky) enquanto a cena muda.
4. **O produto é a interface.** Sliders de sabor ou cor (Smoothie Slider, Cold Brew Can, Sneaker Colourway) e carrossel de looks (Outfit Carousel): trocar a variação muda o fundo, a cor do título e a imagem principal juntos.
5. **Pouca coisa na tela.** Uma ideia por tela, muito respiro, menu fino em pílula de vidro, um CTA principal.
6. **Micro-interações.** Botão magnético, cursor que revela (Ink Reveal), hover que troca imagem, faixa de texto rolando (marquee), contadores que sobem ao aparecer.
7. **Entrada coreografada.** As palavras do título sobem uma a uma, o vídeo aparece com zoom leve, o menu desce por último. Tudo em menos de 1,2 s.

## Como aplicar num cliente da Nexo (Pro)

- **Material só do cliente.** Logo, fotos e vídeos do Instagram e do Google Maps, avaliações reais. Nada inventado (regra do usuário).
- **Vídeo do hero:**
  1. Primeiro, um vídeo real do Instagram do cliente (reels do espaço, do produto ou do serviço), recortado em loop de 6 a 10 s, mudo e comprimido.
  2. Se não houver vídeo, animar uma foto real dele (movimento de câmera lento, profundidade). Só com a foto do próprio cliente, sem mudar o que ela mostra.
- **Escolha da cena por nicho:**
  - **Restaurante, café, doceria:** ingrediente em camadas ou prato em close, com o scroll montando o prato (estilo Croissant Story ou Burger Layers).
  - **Barbearia, estética, beleza:** retrato com revelação pelo cursor (Ink Reveal), serviços em lista editorial numerada.
  - **Academia, pilates:** vídeo de treino em tela cheia, números que sobem (alunos, anos, avaliação), horários em grade.
  - **Imobiliária, hotel, pousada:** tour com o scroll (estilo Cabin Tour ou Villa Tour) e galeria em grade grande.
  - **Loja, moda:** carrossel de produtos com troca de cor de fundo (estilo Outfit Carousel ou Colourway).
  - **Serviços técnicos (ar-condicionado, oficina):** antes e depois com divisória arrastável, faixa de marcas atendidas e contador de anos de mercado.
- **Tipografia:** uma sans display pesada (Anton, Archivo Black ou Inter Tight 800) com uma serifa itálica (Instrument Serif ou Fraunces itálico) na palavra de destaque.
- **Desempenho:** vídeo com `muted playsinline loop preload="metadata"`, um poster com o primeiro quadro e no máximo 3 MB. Com `prefers-reduced-motion`, a página fica parada no poster. Animar só `transform` e `opacity`.
- **Celular primeiro:** o hero precisa funcionar a 375 px. Sliders funcionam por arraste e a rolagem com cena não pode travar.
- **Fundo escuro** (regra do usuário: sem site branco).

## Checklist antes de mandar a prévia Pro

- [ ] Hero com movimento real nos primeiros 2 s, sem tela preta enquanto carrega (poster).
- [ ] Título em duas vozes com o nome ou a promessa real do cliente.
- [ ] Pelo menos 1 interação de assinatura do nicho (slider, scroll com cena, revelação, antes e depois).
- [ ] Avaliações e números reais do Google, com nota e quantidade.
- [ ] WhatsApp e localização a um toque. Telefone e horários conferidos.
- [ ] Testado no celular: sem rolagem lateral, vídeo leve, texto legível sobre o vídeo.
- [ ] Movimento reduzido respeitado.
