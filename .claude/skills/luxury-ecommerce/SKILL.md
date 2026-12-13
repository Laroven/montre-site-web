---
name: luxury-ecommerce
description: Parcours e-commerce et clienteling d'horlogerie de luxe sans faux paiement — prix « sur demande » (null), récapitulatif de configuration, demande de rendez-vous ou de rappel, panier de démonstration explicitement non transactionnel, réassurance sans promesse inventée, données produit structurées, points juridiques à faire valider (mentions légales, RGPD, rétractation, biens personnalisés). À utiliser pour concevoir ou relire un tunnel d'achat, un panier, une fiche produit, une page de demande, des textes de vente, ou le catalogue src/data/catalog.ts.
---

# E-commerce de luxe honnête

Contexte : projet étudiant, marque non définie, aucun prix/délai/stock/garantie fourni. Le site doit être crédible **sans rien simuler de trompeur**. Skills globaux utiles : `copywriting` (ton), `cro` (clarté du parcours, sans dark patterns), `schema` (données structurées), `accessibility`.

## Règles non négociables
1. `PRICE = null` (`src/data/catalog.ts`) → affichage « Prix sur demande ». Aucun prix, fourchette, « à partir de », remise ou devise inventés.
2. Aucun délai de livraison, stock, garantie, certification, avis client, récompense, partenaire, chiffre de production inventés.
3. Le panier est une **démonstration** : bandeau permanent, pas de champ de paiement, pas de bouton « Payer », confirmation non transactionnelle.
4. Aucune donnée personnelle envoyée à un service tiers sans accord explicite de l'utilisateur ; aucun formulaire réel branché sans backend validé.
5. Toute question juridique est marquée « à valider par un juriste », avec source officielle.

## Parcours cible
```
Accueil / récit ──> Configurateur ──> Récapitulatif ──┬─> Demander un rendez-vous (formulaire maquette, non envoyé)
                                                       ├─> Partager la configuration (lien ?c=)
                                                       └─> Ajouter au panier de démonstration ──> Panier démo ──> Fin de démonstration
```

## Procédure
1. **Inventaire des données** : lister ce qui est fourni / manquant dans `00_GESTION_PROJET/specs/ecommerce/contenus-a-fournir.md` (prix, matériaux réels, dimensions, mouvement, étanchéité, garanties, délais, boutique, mentions). Chaque manque = `[À FOURNIR]`.
2. **Récapitulatif** : visuel (capture du configurateur), liste slot → variante et rôle → finition en libellés humains, gravure, lien de partage, « Prix sur demande », deux actions maximum (principale : « Demander un rendez-vous » ; secondaire : « Ajouter au panier de démonstration »).
3. **Demande de rendez-vous** : champs minimaux (nom, moyen de contact, message facultatif), consentement explicite non pré-coché, mention de la finalité ; en démonstration, l'envoi affiche « Démonstration : aucune donnée n'a été transmise » et ne stocke rien.
4. **Panier de démonstration** : stocke des configurations encodées (localStorage), quantité 1 par défaut, suppression possible, total affiché « sur demande ». Libellés :
   - Bandeau : « Panier de démonstration — aucune commande ni aucun paiement ne sera effectué. »
   - Action finale : « Terminer la démonstration » → page qui récapitule et propose la demande de rendez-vous.
5. **Réassurance honnête** : seulement des faits fournis ; sinon formulations de service neutres (« Un conseiller vous recontacte pour préciser votre configuration. ») marquées à valider.
6. **Données structurées** : `Product` (nom via `brand.ts`, image, description) **sans** `offers` tant que le prix n'existe pas ; aucune `aggregateRating`.
```ts
const jsonLd = { "@context": "https://schema.org", "@type": "Product",
  name: brand.modelName, image: [posterUrl], description: "[À FOURNIR]" };   // champs de src/config/brand.ts
```
7. **Relecture du catalogue** : `grep -nE "€|EUR|prix|jours|garantie|livraison|stock" src/` doit ne rien renvoyer d'inventé ; `PRICE` vaut `null` tant qu'aucune donnée n'est fournie.
8. **Points juridiques à faire valider** (liste, pas de conclusion) : mentions légales (éditeur, hébergeur), politique de confidentialité et cookies (CNIL), CGV si vente réelle, droit de rétractation en vente à distance et son exception pour les biens nettement personnalisés (gravure) dans le Code de la consommation — sources : https://www.legifrance.gouv.fr, https://www.cnil.fr, https://www.economie.gouv.fr/dgccrf.

## Modèles de données (démonstration)
```ts
// src/store/demo-cart.ts (propriété senior-fullstack-engineer)
export type DemoCartLine = { id: string; code: string; addedAt: string };   // code = encodeConfig(config)
export type DemoCart = { v: 1; lines: DemoCartLine[] };                       // localStorage "demo-cart"
// Aucun prix stocké : il est relu depuis catalog.ts (null => « Prix sur demande »).
```
Une ligne de panier ne contient qu'une configuration encodée : si le catalogue évolue, `decodeConfig` + `applyRules` la normalisent à la lecture.

## Matrice « contenus à fournir » (modèle)
| Donnée | Utilisée où | Statut | Source / responsable |
|---|---|---|---|
| Prix par modèle / option | récapitulatif, panier, JSON-LD `offers` | [À FOURNIR] | associés |
| Matériaux réels par finition | configurateur, fiche technique | [À FOURNIR] | 04_PRODUIT_3D + associés |
| Dimensions, mouvement, étanchéité | fiche technique | [À FOURNIR] | associés |
| Garantie, délais, retours | récapitulatif, FAQ | [À FOURNIR] | associés + juriste |
| Mentions légales, confidentialité | pied de page | [À FOURNIR] | associés + juriste |
| Nom de marque (`brand.name`), modèle (`brand.modelName`) | `brand.ts` | [À FOURNIR] | associés |

## Formulaires (accessibilité et RGPD)
- Libellés visibles liés (`<label for>`), erreurs annoncées (`aria-describedby`, `aria-invalid`), pas de validation uniquement par couleur.
- Minimisation : ne demander que ce qui sert à recontacter ; finalité et durée de conservation indiquées (textes à valider).
- Consentement distinct, non pré-coché ; lien vers la politique de confidentialité.

## Microcopie (registre)
- Oui : « Prix sur demande », « Demander un rendez-vous », « Partager cette configuration », « Votre configuration est enregistrée sur cet appareil. »
- Non : « Dernières pièces ! », « Livraison offerte », « Garantie 5 ans », « Payer maintenant », compte à rebours, faux stock.

## Pièges
- Un bouton « Commander » qui mène au panier démo : ambiguïté → toujours « panier de démonstration ».
- Un total à 0 € : laisse croire à un prix réel → « sur demande ».
- Un faux formulaire de carte « pour le réalisme » : interdit.
- Le lien de partage contient la gravure (donnée potentiellement personnelle) : le signaler à l'utilisateur au moment du partage.

## Checklist
- [ ] Aucun prix, délai, stock, garantie, avis inventé (grep consigné)
- [ ] Panier et demande clairement marqués démonstration ; aucun envoi réseau de données personnelles (onglet Réseau vérifié)
- [ ] Récapitulatif complet et cohérent avec la configuration (règle Chrono ⇒ poussoirs visible)
- [ ] Liste « contenus à fournir » à jour
- [ ] Points juridiques listés avec sources, marqués « à valider »

## Références
- https://schema.org/Product — https://developers.google.com/search/docs/appearance/structured-data/product
- https://www.cnil.fr/fr/rgpd-de-quoi-parle-t-on — https://www.legifrance.gouv.fr
- https://www.w3.org/WAI/tutorials/forms/
