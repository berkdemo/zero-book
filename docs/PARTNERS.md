# For makers of scopes, rifles and ammunition

Your product goes in with your own figures, under your own name, with a link to your page. It gets no advantage in the game: the solver sees only the numbers.

Send one row per product. Leave a cell empty if you do not publish the figure; the game then says so.

**Scope:** model · magnification from–to · objective mm · focal plane · click value and unit · clicks per turn · elevation travel · zero stop yes/no · parallax from · weight g · reticle drawing (PDF or SVG with subtensions) · product page.

**Rifle:** model · calibre · barrel length · twist · weight · trigger pull from–to · magazine · product page.

**Ammunition:** name · calibre · bullet weight gr · G1 and/or G7 · muzzle velocity and test barrel length · standard deviation if published · product page.

Pictures and logos: only with a written licence that names Zero Book, the media and the term.

Checked by `checkPartner()` in `src/data/partner.ts`, which holds a row to the same fields and kinds as the catalogue and wants a page with the figures. Ranges come as one file, `zero-book-range`, checked by `checkPack()` there.

How a row enters: `src/data/gear.json` plus its source in `src/data/gear-sources.json`. `npm test` fails if a figure has no source.

Range Edition for clubs: the club table, student report files and certificates are in the app already (Academy page). Seats and central student lists need the server online.
