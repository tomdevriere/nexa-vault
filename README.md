# Nexa Vault

Nexa Vault est un coffre d'adresses publiques multi-reseaux deployable comme site statique. Il sert a recevoir des paiements crypto et a fournir aux futurs bots un profil JSON de destinations de paiement.

## Limite de securite volontaire

Nexa Vault ne collecte jamais de seed, de cle privee ou de phrase de recuperation. Il ne signe aucune transaction et ne permet pas de depenser des fonds. Les sorties de fonds doivent rester signees par le proprietaire dans un portefeuille non-custodial dedie, idealement avec un hardware wallet.

Les donnees stockees localement sont des adresses publiques, des symboles d'actifs, des memos et des notes. La sauvegarde telechargeable est chiffree dans le navigateur avec `PBKDF2-SHA-256` puis `AES-GCM`.

## Demarrage

```bash
npm install
npm run dev
```

Puis ouvre l'URL affichee par Vite.

## Verification

```bash
npm test
npm run build
```

## Mise en ligne

Le dossier genere par `npm run build` est `dist/`. Il peut etre deploye sur un hebergeur statique HTTPS tel que Cloudflare Pages, Netlify, Vercel ou GitHub Pages.

Configuration de build :

- Commande : `npm run build`
- Dossier publie : `dist`
- HTTPS : obligatoire pour les fonctions Web Crypto en production

Pour GitHub Pages, le build statique peut etre publie sur une branche `gh-pages`, avec la racine `/` comme dossier public. Le code source reste sur `main`.

## Profil public pour bots

Le bouton `Profil pour bots` telecharge un fichier `nexa-vault-public-payment-profile.json`. Ce fichier contient uniquement les destinations publiques :

```json
{
  "kind": "public-payment-profile",
  "routes": [
    {
      "network": "Ethereum & EVM",
      "networkId": "evm",
      "assetSymbol": "USDC",
      "address": "0x..."
    }
  ]
}
```

Un bot peut lire ce profil pour choisir une adresse de paiement entrant. Il ne doit jamais recevoir de seed ou de cle privee.
