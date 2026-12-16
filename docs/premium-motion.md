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

## Personalizar o produto do cliente (depois do pagamento confirmado)

Os modelos de produto (Berry, Blendy, Pint, Nocturne, Fuel Bar, Gelato, Cocoveil, Croissant, Parfait, Jasmim, Ember)
usam fotos e vídeos de demonstração com marca fictícia. Depois do pagamento, troca-se tudo pelo produto do cliente:

1. **Foto do produto com o logo do cliente.** Gerar a embalagem (lata, garrafa, pote, barra, caixa de chá…)
   em modelo de imagem que aceita referência (ex.: GPT Image no Higgsfield, ~1 crédito), mandando o **logo real**
   do cliente e, se houver, a foto real da embalagem. Pedir fundo transparente/branco, mesmo ângulo das demos.
   Nunca inventar rótulo, selo, prêmio ou informação nutricional.
2. **Vídeo do topo/faixa.** Usar a foto do passo 1 como quadro inicial em modelo de vídeo (Seedance 2.5, 4 s,
   720p, sem áudio, ~28 créditos) e depois Topaz 1080p (~3 créditos). Movimento lento; sem objetos novos.
   Alternativa gratuita/barata: qualquer image-to-video que aceite quadro inicial (o site só precisa de um .mp4).
3. **Ligar no site** pelos dados do cliente (sem mexer no código do modelo):
   - `pimg`: lista de URLs das fotos do produto, na ordem dos sabores/itens do modelo (vazio = mantém a demo);
   - `vid`: `{ hd: '…1080p.mp4', sd: '…720p.mp4', poster: '…quadro.webp' }` para a faixa de vídeo
     (Cocoveil, Ember; Jasmim usa o mesmo formato).
4. QA: celular e computador, nos 3 idiomas, sem rolagem lateral e sem imagem quebrada.

## Venda de ticket médio e alto (pedido do usuário, 16/12/2026)

O site não pode ser só bonito: precisa reduzir o risco percebido e levar a uma conversa boa. Ordem que o gerador Pro já segue:

1. **Topo:** proposta clara e um CTA principal. Nos ramos consultivos (logística, agro, solar, imóveis, laboratório, contabilidade) o botão é "Pedir orçamento" ou "Falar com a equipe".
2. **Prova:** nota e número de avaliações reais. Sem dado, a seção não aparece.
3. **Serviços**, depois **Como funciona** em três passos.
4. **Fotos e avaliações reais.**
5. **Antes de decidir:** perguntas de preço, contato, endereço e horário, sem prometer o que o cliente não disse.
6. **Pedido guiado** (`js/pedido.js`): o visitante escolhe o serviço e o prazo, e a mensagem do WhatsApp sai pronta. Nada é guardado.

Sem urgência falsa, sem prazo, garantia, preço ou resultado inventado. Cada seção precisa ajudar na decisão; se não ajuda, sai.

## Sites de referência abertos em 16/12/2026

Servem para inspiração e para ferramentas prontas. Não copiar layout, texto nem imagem de ninguém. O que entra no site de um cliente precisa ter licença livre, conferida na hora.

| Uso | Onde olhar |
|---|---|
| Ícones | Lucide (já em uso, ISC), Hugeicons (6 mil grátis, MIT), Iconsax, Neat Icons, Isocons (isométricos) |
| Fontes | Fontshare, além do Google Fonts |
| Fundos e texturas | backgrounds.supply, gradient-lab.com, playgrnd.tools (roda no navegador, sem conta) |
| Seções e componentes | component.gallery, cta.gallery, checklist.design, ui-skills.com, libraries.dev, affectui.com, motionin.design |
| Movimento | 60fps.design, refs.video, jitter.video, scrolltide.co, spottedinprod.com |
| Sites inteiros | recent.design (o endereço godly.website hoje leva para ele), landdding.com, theinternetdesigns.com, mobbin.com |
| Mostrar o site ao cliente | shots.so, shotreel.app e one.design (moldura de celular e vídeo curto; a conta grátis tem limites) |
| Imagens | Lummi (geradas por IA). Só como ilustração, nunca como se fosse foto do cliente |
| Coleções e estúdios | cosmos.so, voyager.so |

Não abriram na conferência: deck.gallery (bloqueia acesso automático), inspora.io e shotbase.co.

## Repositórios gratuitos: qual usar em cada caso

Regra do usuário: ao receber um repositório, abrir, conferir a licença e usar se for gratuito. Todos abaixo foram conferidos em 16/12/2026.

| Repositório | Licença | Quando usar |
|---|---|---|
| franciscop/ola | MIT | Já está no gerador Pro: luz do ponteiro, botões e cartões sem tranco (2 KB) |
| motiondivision/motion | MIT | Cena sob medida com molas ou troca de layout |
| juliangarnier/anime | MIT | Linha do tempo, SVG que se desenha, texto por letra |
| jeremyckahn/shifty, CreateJS/TweenJS | MIT | Só se um projeto já usar; para o resto, Motion ou Anime |
| airbnb/lottie-web | MIT | Cliente com animação Lottie pronta |
| konvajs/konva, jonobr1/two.js | MIT | Interação em canvas: montar produto, planta, diagrama |
| lume/lume | MIT | Produto em 3D com HTML e WebGL |
| mattdesl/gifenc | MIT | Exportar GIF |
| motion-canvas, ManimCommunity/manim | MIT | Vídeo explicativo |
| remotion-dev/remotion | Própria | Vídeo em React. Grátis para pessoa física e empresa com até 3 funcionários |
| blender/blender | GPL | Programa de mesa para modelar 3D; o que se cria nele é livre |

Uma biblioteca só entra no site se fizer algo que o código atual não faz. Nunca somar duas para o mesmo efeito, e guardar o aviso de licença no arquivo.

Referências visuais gratuitas para consultar antes de desenhar: godly.website, landdding.com, recent.design, cta.gallery, component.gallery, checklist.design, 60fps.design. Ícones: Lucide. Fontes: Fontshare. Servem de inspiração; não copiar o design nem o código pago de outros.
