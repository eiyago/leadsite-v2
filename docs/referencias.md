# Referências de design (pesquisa de 13/12/2026)

**Status: lista encerrada por enquanto (usuário, 13/12).** O grátis foi aplicado; o pago fica aqui para quando houver decisão de compra.

Usuário: "extraia tudo que der de gratuito; o que não der, salve e utilize depois".
Regra: recriar ideias com identidade própria. Nada de copiar site, imagem, ícone ou fonte paga.

## Já aplicado nos sites (todos os 58 modelos Signature)
| Ideia | De onde veio | Onde está |
|---|---|---|
| Rodapé com o nome da empresa em letras gigantes, que sobe ao aparecer | footer.design (tendência mais vista na galeria: rodapé tipográfico grande) | `js/signature4.js` → `.nxw` |
| Cartões, avaliações, galeria e serviços que inclinam de leve com o cursor (só mouse; desligado em "reduzir movimento") | pedido do usuário ("elementos que reagem ao visitante") + galerias de motion | `js/signature4.js` → `[data-tilt]` |
| Bloco padrão em todo site: serviços reais, nota e avaliações reais do Google, como funciona, perguntas, contato com Google Maps | padrão obrigatório da Nexo | `js/signature4.js` → `.nxc` |
| Elementos surgem ao rolar e barra de progresso | já existia; mantido | `XJS` |
| Rodapé completo (navegar, contato, horários, redes, voltar ao topo, cadeado do painel) em 3 estilos: institucional (nome em caixa alta), editorial (itálico) e vibrante (cor da marca) | footer.design (categorias "Typographic", "Grid", "Small type") | `js/signature4.js` → `.nxf`; cadeado em `js/dono.js` |
| Nome gigante do rodapé com fonte gratuita do Google por ramo: Anton (automotivo, academia, tatuagem, barbearia), Cinzel (advocacia, contabilidade, ótica, joias, bar noturno), Pacifico (gelato, chocolate, confeitaria, açaí), Orbitron (tecnologia), Bangers (pet shop, lanchonete, cervejaria). Só as letras do nome são baixadas | fontinlogo.com | `js/signature4.js` → `FT` |
| Nexo Signature Motion (leve no Standard, completa no Premium) e "Developed by" + logo da Nexo em todo rodapé | galerias de motion + pedido do usuário | `js/site.js` → `nxMotion` |

## Gratuito, já aproveitado (fica como consulta)
- **fontinlogo.com**: marcas conhecidas usam fontes gratuitas do Google Fonts. Combinações por ramo (aplicadas no rodapé):
  - Anton: automotivo, academia, tatuagem (já em uso no estilo "bold").
  - Cinzel / Cinzel Decorative: advocacia, joalheria, vinhos.
  - Pacifico: açaí, sorveteria, confeitaria.
  - Orbitron: tecnologia, games, assistência técnica.
  - Bangers: lanchonete divertida, pet shop.
- **footer.design**: categorias de rodapé (tipográfico, tipo pequeno, ilustrado, em grade). Aplicado: rodapé em 3 estilos por ramo.
- **landdding.com** e **inspora.design**: galerias gratuitas para consultar. Tendências do dia: fontes sem serifa grandes, sites de serviço com foto real no topo.
- **recordmee.com**: galeria por ramo (Food & Drink, Health & Wellness, Real Estate, Hotel & Travel, Industry) para tirar ideias de composição. Os prompts 3D são pagos ("Get Lifetime Access").

## Pago: salvo para depois (decisão do usuário)
- **wedoflow.com**: templates Webflow, US$ 79–169 cada ou assinatura. Organizados por ramo (Medical, Consulting, Finance, Architecture…).
- **wonderlist.design**: 127 designs em Figma, a partir de US$ 329 (licença para projetos ilimitados).
- **iconly.pro**: 40 mil ícones planos, animados e 3D (plano pago; versão 5.0 em lista de espera).
- **modulify.ai**: gera sites por descrição (serviço pago). Ideia aproveitável: escolher o tipo de página antes de gerar.
- **recordmee**: prompts de sites 3D (acesso vitalício pago).

## Não abriu
- **godly.website**: redireciona para recent.design, que não carregou o conteúdo.
- **motionin.com**: o domínio está à venda; não há mais galeria.
- **theinternet.design**: o endereço não existe.
- **land-book.com**: abriu, mas com aviso de cookies; não aceitei. Dá para ver depois recusando os cookies.
- **skill.lounchpad.com**: o site está com erro ("Application error") ao abrir.
- **3d.site.recordmee.com**: abriu. Ideia anotada (não copiada): produto flutuando na frente de uma palavra gigante com o nome da marca. Já é parecido com os modelos de produto (Berry, Blendy…). Os prompts são pagos.

## Scrolltide (scrolltide.co, 13/12/2026)
A biblioteca tem 190 modelos, todos pagos (Premium). Grátis são só os 9 da skill **scrolltide-ai-studio**, já instalada em `~/.claude/skills`.

**Licença:**
- Código dos padrões: MIT, pode usar à vontade.
- Modelos e mídias: liberados para sites de clientes, inclusive pagos.
- **Proibido** redistribuir modelos ou mídias como template ou kit. Por isso os vídeos **não vão para este repositório público**.

**Vídeos e mídias baixados** (em `Y:\templates videos\scrolltide`, fora do git; usar só no site de um cliente que comprou):
| Arquivo | O que mostra | Bom para |
|---|---|---|
| `monsoon-hero.mp4` | vale verde com estrada, céu nublado | agronomia, turismo, pousada, trilhas |
| `aurora-hero.mp4` | deserto, portal de luz e carro clássico | automotivo premium, eventos |
| `glacier-hero.mp4` | céu dourado com pássaros | clínica, terapia, espiritualidade, abertura elegante |
| `fluxora-hero.mp4` | pessoa com visor de luz laranja | tecnologia, agência, games |
| `visor-hero.mp4` | mulher com óculos de realidade virtual (fundo claro) | tecnologia, ótica moderna |
| `naiade/` | 481 quadros de um filme de produto + mídias | loja de um produto só (rolagem que "toca" o filme) |
| `selene/` | 6 camadas de paisagem (parallax) | turismo, energia, aventura |
| `otis/` | rostos para efeito de esticar (WebGL) | brincadeira; pouco uso para comércio local |

**Já aplicado nos sites:**
- **"Drawn path"** (linha que se desenha com a rolagem): nos passos de "Como funciona", com um ponto que percorre a linha. É horizontal no computador e vertical no celular. Fica em `js/site.js`, item 7 do `nxMotion`.

**Ideias dos padrões, para os próximos modelos:**
- **Filme de quadros:** um produto que gira conforme a rolagem (naiade).
- **Camadas que se abrem** (selene).
- **Galeria que anda de lado com a rolagem** (reel).
- **Título gigante dividido em volta de um vídeo** (visor).
