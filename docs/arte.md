# Arte do Cinez

De onde vem cada imagem do projeto e como refazer.

| Arquivo | O que é | Como refazer |
|---|---|---|
| `public/favicon.*`, `icon-*.png` e `apple-touch-icon.png` | Ícones da aba e do app | `pnpm icons` |
| `public/og.jpg` | Imagem que aparece ao compartilhar o link | `pnpm captures social` |
| `public/vista-*.webp` | A tela vista de seis poltronas, na página inicial | `pnpm captures views` |
| `docs/assets/01-inicio.webp` a `06-ingresso.webp` | Telas do README | `pnpm captures desktop` |
| `docs/assets/celular.webp` | Telas do README no celular | `pnpm captures phone` |
| `docs/assets/demo.webp` | Gravação da compra inteira | Grave a tela do site |
| `docs/assets/cinez-banner.svg` e `cinez-icon.svg` | Capa e ícone animados do README | Edite o próprio SVG |
| `public/cartazes`, `public/cenas` e `public/pipoca.webp` | Filmes fictícios e foto da bomboniere | Os prompts estão abaixo |

`pnpm captures`, sem mais nada, refaz todas as fotos. Ele sobe o site sozinho, usa a sala de demonstração com a data fixa e precisa do Google Chrome. A assinatura das imagens é a constante `SIGNATURE`, em `scripts/captures.mjs`.

## Marca

O C do logo é uma poltrona de cinema vista de cima: encosto e braços formam a letra, e o assento fica dentro dela. Os traçados estão em `src/lib/mark.ts`, e as letras do nome em `src/components/Brand.tsx`. Depois de mudar o desenho, rode `pnpm icons`.

| Cor | Onde aparece |
|---|---|
| `#dc2a13` | Poltrona livre, botões principais e fundo do ícone |
| `#ffeb9c` | Luz do projetor: a sua poltrona e o que está escolhido |
| `#0f0d10` | Sala com a luz apagada |
| `#e2e6e8` | Luz acesa: programação, bomboniere e pagamento |
| `#ffffff` | Papel do ingresso |

As letras são Special Gothic, no texto, e Special Gothic Condensed One, nos títulos e horários. As duas têm licença SIL Open Font.

## Cartazes e bomboniere

Os seis cartazes e a foto da pipoca foram criados por uma ferramenta de geração de imagens, com os prompts abaixo. Cada cartaz tem uma versão de 384 px e outra de 768 px de largura. Os filmes reais usam as imagens do Ingresso.com e do TMDB.

### horizonte-de-vidro.webp

Create a single outstanding theatrical movie poster for a fictional Brazilian film, full bleed, vertical 2:3 aspect ratio. Premium art-directed key art like a real major theatrical release. Strong silhouette, rich color grading, huge beautiful custom title centered in the lower quarter with safe margins, legible even at thumbnail size. Flat edge to edge poster file, no frame, no mockup. Do not include any other text, credits or logos beyond the exact title and one small line requested. For a prestige science fiction epic. Massive side profile of a female astronaut in a beautifully detailed white space suit facing to the right, her glass visor dramatically reflecting a sunset and orange sand dunes. Behind her a huge moon in a deep midnight blue, star-streaked sky. Painterly, photoreal double exposure dissolving at her shoulders into a wide landscape of blazing orange desert dunes with one tiny explorer and a blinding orange-white sun on the horizon. Powerful warm light against rich blue. Evoke wonder, scale, mystery. Exact title "HORIZONTE DE VIDRO" set on two lines, bold custom wide tracked futuristic cream capitals. Small director credit at bottom "UM FILME DE MARINA ALBUQUERQUE".

### a-ultima-estacao.webp

Create a single outstanding theatrical movie poster for a fictional Brazilian film, full bleed, vertical 2:3 aspect ratio. Premium art-directed key art like a real major theatrical release. Strong silhouette, rich color grading, huge beautiful custom title centered in the lower quarter with safe margins, legible even at thumbnail size. Flat edge to edge poster file, no frame, no mockup. Do not include any other text, credits or logos beyond the exact title and one small line requested. For an emotional Brazilian railway drama. Romantic hand-painted vintage key art, burnt sienna and luminous golden sunset through steam clouds, deep chocolate shadows, close up weathered elderly train driver in uniform and peaked cap looking left in profile, an old passenger train with lights on beneath him coming towards us, tiny figure with luggage on a misty station platform, parallel tracks. Beautiful retro illustrated realism. Exact title "A ÚLTIMA ESTAÇÃO", two lines bold vintage cream serif typography. Small director credit at bottom "UM FILME DE TEODORO LINS".

### mare-baixa.webp

Create a single outstanding theatrical movie poster for a fictional Brazilian film, full bleed, vertical 2:3 aspect ratio. Premium art-directed key art like a real major theatrical release. Strong silhouette, rich color grading, huge beautiful custom title centered in the lower quarter with safe margins, legible even at thumbnail size. Flat edge to edge poster file, no frame, no mockup. Do not include any other text, credits or logos beyond the exact title and one small line requested. A prestige Brazilian coastal mystery thriller. Iconic close-up portrait of an adult Brazilian woman with black wet windswept hair blowing across her face and a haunting expression looking straight into camera, cliff coastline dissolving into her face in double exposure, crashing white foamy waves, tiny person in a bright yellow raincoat on a black beach. Deep moody cyan and emerald teal, silver highlights, stormy and compelling. Exact title "MARÉ BAIXA", bold condensed weathered white all caps striking poster typography. Small director credit at bottom "UM FILME DE JÚLIA SARAIVA".

### orbita.webp

Create a single outstanding theatrical movie poster for a fictional Brazilian film, full bleed, vertical 2:3 aspect ratio. Premium art-directed key art like a real major theatrical release. Strong silhouette, rich color grading, huge beautiful custom title centered in the lower quarter with safe margins, legible even at thumbnail size. Flat edge to edge poster file, no frame, no mockup. Do not include any other text, credits or logos beyond the exact title and one small line requested. For a stunning original 3D animated family movie. A tiny joyful plump baby moon with two shiny dark eyes, smiling with open mouth, rosy cheeks and tiny arms, its round glowing cratered body mid-flight, glowing stardust trail through a magical purple indigo starfield above a huge peach orange ringed planet with gorgeous curving rings, smaller planets around. Radiant pinks, lavender and tangerine, magical stylized render, playful, vibrant, incredible details. Exact title "ÓRBITA" curved chunky dimensional rounded gold letters. Small line at bottom "ESTÚDIO LAGOA".

### noite-sem-fim.webp

Create a single outstanding theatrical movie poster for a fictional Brazilian film, full bleed, vertical 2:3 aspect ratio. Premium art-directed key art like a real major theatrical release. Strong silhouette, rich color grading, huge beautiful custom title centered in the lower quarter with safe margins, legible even at thumbnail size. Flat edge to edge poster file, no frame, no mockup. Do not include any other text, credits or logos beyond the exact title and one small line requested. For a striking supernatural horror mystery. Graphic arthouse gothic art print. A black eclipse with a brilliant glowing deep red corona dominates a scarlet sky, a silhouetted isolated old Brazilian rural church in black pine forest, one window glowing against the pitch dark and a solitary small figure on an empty road. Palette rich red, black and bone. Chilling minimalist, intense and evocative film grain. Exact title "NOITE SEM FIM" in tall narrow eerie vintage serif capitals in ivory. Small director credit at bottom "UM FILME DE RAFAEL TENÓRIO".

### os-relojoeiros.webp

Create a single outstanding theatrical movie poster for a fictional Brazilian film, full bleed, vertical 2:3 aspect ratio. Premium art-directed key art like a real major theatrical release. Strong silhouette, rich color grading, huge beautiful custom title centered in the lower quarter with safe margins, legible even at thumbnail size. Flat edge to edge poster file, no frame, no mockup. Do not include any other text, credits or logos beyond the exact title and one small line requested. For a big fantasy adventure film, magical realistic painterly detail. A young adult brother and sister in dark Edwardian clothing, one with goggles on his forehead, holding a bright pocket watch, dramatically lit by golden glow. Huge intricate golden clock dial behind their heads, a fantasy European clockwork city with a clocktower beneath, faded parchment light, dark petrol blue and brass gold. Exact title "OS RELOJOEIROS" ornate dimensional vintage metallic serif letterforms. Small director credit at bottom "UM FILME DE SOFIA ANDRADE".

### pipoca.webp

A delicious close-up advertising photograph for a Brazilian boutique movie theater, landscape 3:2. A striped burgundy and ivory cardboard popcorn bucket heaped with buttery golden popcorn and a deep red paper cup of iced cola with striped straw in the cupholder of a plush deep crimson velvet cinema chair, a few loose popped kernels on the armrest. The red seats of a cozy empty movie theater and tiny amber aisle lights are out of focus in the background. Soft cinematic warm sidelight from a projection screen, rich dark shadows and golden bokeh, super crisp detailed texture, appetizing. Hero product in center, absolutely no writing or logos, no people, no interface.

## Cenas panorâmicas

As seis imagens de `public/cenas` aparecem na tela do cinema e na ficha de cada filme fictício. Foram criadas da mesma forma.

### horizonte-de-vidro.webp

A gorgeous single live-action film still for a fictional Brazilian movie, ultra-wide CinemaScope 2.39:1, edge to edge with no black bars, no letters or typography, no logos. Cinematic composition designed for a real theater screen, atmospheric depth, rich dramatic color and strong silhouettes, textured luminous highlights, subtle analog 35mm film grain. A magnificent science fiction landscape. On the left third a lone woman astronaut seen from behind three-quarter view wearing a white exploration suit with a sunlit glass helmet, a life support pack, standing on a windswept bright burnt-orange dune. An epic expanse of orange sand dunes leading to jagged mountain ranges far below, a gleaming low sunset directly ahead slightly right of center, huge partially visible blue ringed planet spanning the deep starry cobalt sky. Bright and awe inspiring, real location photography, scale of a large format space epic.

### a-ultima-estacao.webp

A gorgeous single live-action film still for a fictional Brazilian movie, ultra-wide CinemaScope 2.39:1, edge to edge with no black bars, no letters or typography, no logos. Cinematic composition designed for a real theater screen, atmospheric depth, rich dramatic color and strong silhouettes, textured luminous highlights, subtle analog 35mm film grain. A melancholy golden sunset on the last day of a historic Brazilian railway in the 1950s. An old man wearing a conductor's cap, seen in profile on the far right, looking towards a dark vintage steam locomotive approaching on the left in backlit clouds of luminous golden steam, a few passengers in silhouette, dappled shadows cast by intricate iron arches along a platform, Minas Gerais mountains in the distance, amber light.

### mare-baixa.webp

A gorgeous single live-action film still for a fictional Brazilian movie, ultra-wide CinemaScope 2.39:1, edge to edge with no black bars, no letters or typography, no logos. Cinematic composition designed for a real theater screen, atmospheric depth, rich dramatic color and strong silhouettes, textured luminous highlights, subtle analog 35mm film grain. A moody Brazilian coastal mystery thriller. A woman in a bright yellow raincoat from behind on a black sand beach, towards the right third, looking out at a battered old car half buried in the wet sand near the retreating tide on the left. Towering sea cliffs, distant small coastal village on green hills, white sea foam, light rays piercing storm clouds. Cinematic dark teal and silver palette.

### orbita.webp

A gorgeous single 3D animated film still for a fictional Brazilian movie, ultra-wide CinemaScope 2.39:1, edge to edge with no black bars, no letters or typography, no logos. Cinematic composition designed for a real theater screen, atmospheric depth, rich dramatic color and strong silhouettes, textured luminous highlights, subtle analog 35mm film grain. A magical colorful high-end original 3D animated family film still. In a whimsical purple and deep indigo starfield, a tiny adorable round glowing pale yellow baby moon with rosy cheeks, little craters, two shiny dark eyes, joyful open mouth and tiny arms flies towards the viewer trailing glittering golden stardust, swinging around the spectacular curving rings of a huge tangerine planet with luminous peach clouds just to the right. Rich violet, coral and gold light. Exquisitely detailed stylized animation still.

### noite-sem-fim.webp

A gorgeous single live-action film still for a fictional Brazilian movie, ultra-wide CinemaScope 2.39:1, edge to edge with no black bars, no letters or typography, no logos. Cinematic composition designed for a real theater screen, atmospheric depth, rich dramatic color and strong silhouettes, textured luminous highlights, subtle analog 35mm film grain. A haunting gothic Brazilian arthouse film still. A black eclipse surrounded by an enormous fiery glowing red corona in a deep scarlet sky dominates the horizon. On an empty road between silhouetted black pines stands an isolated little church in rural southern Brazil, light in a single window. One tiny lonely figure walks towards the building. Foggy layers of mountains, dramatic crimson and black, beautifully eerie composition.

### os-relojoeiros.webp

A gorgeous single live-action film still for a fictional Brazilian movie, ultra-wide CinemaScope 2.39:1, edge to edge with no black bars, no letters or typography, no logos. Cinematic composition designed for a real theater screen, atmospheric depth, rich dramatic color and strong silhouettes, textured luminous highlights, subtle analog 35mm film grain. A grand Edwardian clockwork fantasy adventure film still. A young adult sister and her young adult brother, wearing dark Edwardian clothing and goggles on his forehead, leaning over a workbench together inside a grand old clock tower, examining a small golden pocketwatch that emits warm shimmering light reflected in their amazed faces. Their silhouettes and hair are rim lit by bright golden evening light through the translucent giant Roman numeral clock face filling the background. Intricate brass gears and teal shadows.
