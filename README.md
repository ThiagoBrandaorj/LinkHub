# Chef Fabrício Diniz · site

Site de uma página (HTML, CSS e JavaScript puros), em português e inglês (botão PT | EN, ou `?lang=en` no endereço).

## Ver no computador
```
cd frontend
python3 -m http.server 8000
```
Abra http://localhost:8000. Para ver como celular, use `?touch=1` no endereço ou o modo celular do navegador.

## Estrutura
- `frontend/index.html`, `style.css`, `script.js`, `i18n.js`: o site e a tradução (todos os textos em inglês estão em `i18n.js`).
- `frontend/vendor/`: GSAP, ScrollTrigger e Lenis (animações), hospedados no próprio site.
- `frontend/fonts/`: fonte própria "Brasa Sans" (Light, Regular, Bold). O gerador está em `fonts/src/build_font.py`.
- `frontend/images/original/`: fotos do chef (WebP e JPG). `frontend/assets/`: logo CFD, ícones e alfabeto da marca.
- `docs/`: cópia do site para publicação (GitHub Pages).

## Vídeos
Coloque o vídeo do topo em `frontend/assets/videos/hero.mp4` (8 a 15 s, em loop, de preferência sem áudio) e peça para ligá-lo no topo do site.

## Publicar
Qualquer hospedagem estática serve. No Netlify, envie a pasta `frontend` (os cabeçalhos de cache já estão em `_headers`).

## O que trocar quando algo mudar
- WhatsApp: procure `5521965970932` em `index.html` e `script.js`.
- Redes sociais: links no topo de `index.html` (barra lateral, menu, cartões e rodapé).
- Regiões atendidas: textos "Barra, Recreio, Zona Sul e outros" em `index.html` (e a tradução em `i18n.js`).
