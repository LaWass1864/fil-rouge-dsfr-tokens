# Fil rouge DSFR – IGN · Tokens

Des **variables Figma** aux **variables CSS**, automatiquement.

```
Figma (variables)  →  « Exporter les modes »  →  tokens/*.tokens.json
        →  GitHub Action + Style Dictionary  →  dist/tokens.css  →  démo en ligne
```

## Le circuit en 4 étapes

1. **Le designer modifie** les variables dans Figma (une couleur, un espacement…).
2. **Il exporte** chaque collection modifiée : panneau Variables › clic droit sur la collection › *Exporter les modes*.
3. **Il remplace** les fichiers dans `tokens/<Collection>/` et ouvre une **pull request**.
4. **La GitHub Action** génère `tokens.css`. À la fusion sur `main`, la démo en ligne est mise à jour.

Les développeurs n'ont qu'un fichier à utiliser : `dist/tokens.css`. Les noms des variables CSS sont **identiques** à ceux affichés par le Dev Mode de Figma (`var(--background-alt)`, `var(--padding-card)`…).

## Structure

```
tokens/                      Exports Figma, sans modification
  Primitives/Mode 1.tokens.json
  Semantiques/Clair.tokens.json, Sombre.tokens.json
  Densite/Confortable.tokens.json, Compact.tokens.json
  Typographie/Desktop.tokens.json, Mobile.tokens.json
  Motion/Standard.tokens.json
tokens.config.json           Quel mode correspond à quel sélecteur CSS
build.mjs                    Normalisation des exports + Style Dictionary
demo/index.html              Page de démo (n'utilise que les tokens)
.github/workflows/tokens.yml La GitHub Action
```

## Les modes côté code

| Collection Figma | Mode par défaut | Autre mode | Activation en CSS |
|---|---|---|---|
| Sémantiques | Clair | Sombre | `<html data-theme="dark">` |
| Densité | Confortable | Compact | `<html data-density="compact">` |
| Typographie | Desktop | Mobile | automatique sous 768 px, ou `data-viewport="mobile"` |
| Motion | Standard | — | durées à 0 si l'utilisateur réduit les animations |

Les sémantiques restent **reliées aux primitives** :

```css
:root               { --background-default: var(--grey-1000); }
[data-theme="dark"] { --background-default: var(--grey-50); }
```

## Utilisation en local

```bash
npm install
npm run build      # génère dist/tokens.css et dist/index.html
npm run preview    # ouvre la démo
```

## Mise en ligne de la démo (une seule fois)

Dans le repo GitHub : **Settings › Pages › Build and deployment › Source : GitHub Actions**.
Chaque push sur `main` qui touche `tokens/` publie ensuite la démo.

## Ajouter un mode ou une collection

1. Exporter la collection depuis Figma dans `tokens/<NomCollection>/`.
2. Ajouter une ligne dans `tokens.config.json` avec le sélecteur CSS voulu.
3. `npm run build`.
