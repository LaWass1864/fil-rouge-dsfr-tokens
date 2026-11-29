# Règles du projet — Fil rouge DSFR – IGN

Ce projet transforme les variables Figma du fichier « Fil rouge DSFR – IGN » en variables CSS
(`dist/tokens.css`) et les montre sur une page de démo (`demo/index.html`).

## Langue
- Réponds en français. Commentaires de code en français.

## Design system : règles absolues
- Toute valeur de style vient de `dist/tokens.css` : couleurs, espacements, rayons, tailles de texte,
  hauteurs de ligne, durées, courbes d'animation. Écris `var(--nom-du-token)`.
- Aucune valeur en dur : pas de `#hex`, `rgb()`, `px`, `rem`, `ms` pour ces propriétés.
  Seules exceptions : `0`, `100%`, et `width` d'un composant si Figma la fixe.
- Épaisseur des bordures : `var(--border-width-thin)` (1 px) ou `var(--border-width-thick)` (2 px), jamais `1px`.
- Les noms CSS sont ceux du Dev Mode de Figma : la variable Figma `background/alt` devient `--background-alt`.
- N'utilise que les tokens sémantiques (`--background-*`, `--text-*`, `--border-*`, `--padding-*`,
  `--gap-*`, `--spacing-*`, `--radius-*`, `--border-width-*`, `--title-*`, `--body-*`, `--duration-*`, `--easing-*`).
  N'utilise jamais une primitive (`--blue-france-*`, `--grey-*`, `--red-marianne-*`) dans un composant.
- Si un token manque, ne l'invente pas : signale-le et propose son nom, à créer d'abord dans Figma.
- Ne modifie jamais `dist/tokens.css` ni les fichiers de `tokens/` : ils viennent de Figma.

## Modes à respecter
- Thème : `<html data-theme="dark">` pour Sombre (Clair par défaut).
- Densité : `<html data-density="compact">` pour Compact.
- Typographie : Mobile automatique sous 768 px, ou `data-viewport="mobile"`.
- Motion : les durées passent à 0 si l'utilisateur réduit les animations ; ne pas contourner.

## Composants
- HTML sémantique et accessible (DSFR) : vrais `<button>`, titres hiérarchisés, `:focus-visible` visible,
  texte alternatif sur les images, contraste vérifié en clair et en sombre.
- Les composants vivent dans `demo/index.html` (seul fichier copié dans `dist/` par le build) :
  le CSS dans le `<style>` existant, sous un commentaire `/* Composant : Nom */`, le HTML dans `.stage`.
  Ne modifie pas les composants déjà présents sans le demander.
- Reprends la structure et les noms de calques Figma pour les classes (Card → `.card`, Titre → `.card__title`).

## Depuis Figma (MCP Figma)
- Pars toujours d'un lien Figma vers le composant ou la frame.
- Lis le contexte de design et les variables utilisées avant d'écrire du code.
- Le code proposé par Figma (React + Tailwind par défaut) est une référence : adapte-le en HTML/CSS
  avec les tokens ci-dessus, sans Tailwind.
- Compare ensuite ton rendu à la capture Figma et liste les écarts.

## Vérification avant de dire « terminé »
1. `npm run build` passe.
2. Aucune valeur en dur (cherche `#`, `px`, `ms` dans le CSS du composant).
3. Le composant suit les modes Clair/Sombre, Confortable/Compact, Desktop/Mobile.
4. Liste les tokens utilisés.

## Commandes
- `npm install` : une seule fois.
- `npm run build` : génère `dist/tokens.css` et `dist/index.html`.
- `npm run preview` : sert la démo en local (http://localhost:3000).
