import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Accueil from "/home/user/devis-artisans/app/page";
import AppShell from "/home/user/devis-artisans/components/AppShell";
import CompteProvider from "/home/user/devis-artisans/components/CompteProvider";
import { appliquerTarifs, calculerDevis, type LigneSaisie } from "/home/user/devis-artisans/lib/devis";
import { familleDe } from "/home/user/devis-artisans/lib/metiers";

// ---------- Limites du bac à sable de l'aperçu (pas de téléchargement, de partage ni de confirm) ----------
window.confirm = () => true;
try {
  Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
  Object.defineProperty(navigator, "canShare", { value: undefined, configurable: true });
} catch {
  // navigateur qui refuse : sans effet
}
const toast = (t: string) => {
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  el.textContent = t;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4500);
};
const clic = HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
  if (this.download) return toast("Dans la vraie app, le PDF se télécharge ici (bloqué dans cet aperçu).");
  return clic.call(this);
};

// ---------- Chiffrage de démonstration (la vraie app appelle l'IA) ----------
const titre = (d: string) => {
  const t = d.trim().replace(/\s+/g, " ");
  const c = t.charAt(0).toUpperCase() + t.slice(1);
  return c.length > 70 ? `${c.slice(0, 68)}…` : c;
};

function lignesDemo(metier: string, description: string, local: string): LigneSaisie[] {
  const f = familleDe(metier);
  const tva = f === "batiment" && local === "logement_ancien" ? 10 : 20;
  const l = (d: string, quantite: number, unite: string, prix_unitaire: number): LigneSaisie => ({ description: d, quantite, unite, prix_unitaire, taux_tva: tva });
  if (f === "auto") return [l(`Pièces : ${titre(description)}`, 1, "u", 290), l("Ingrédients et consommables", 1, "forfait", 65), l("Main-d'œuvre atelier", 3.5, "h", 58)];
  if (f === "services") return [l(titre(description), 1, "forfait", 180), l("Main-d'œuvre", 2, "h", 42), l("Déplacement", 1, "forfait", 25)];
  if (/chauffe-eau/i.test(description))
    return [
      l("Chauffe-eau électrique 200 L", 1, "u", 489),
      l("Groupe de sécurité et raccords", 1, "forfait", 68),
      l("Main-d'œuvre", 3, "h", 48),
      l("Dépose et évacuation de l'ancien appareil", 1, "forfait", 45),
      l("Déplacement", 1, "forfait", 35),
    ];
  if (/repeindre|peinture/i.test(description) && /plafond/i.test(description))
    return [
      l("Protection des sols et des meubles", 1, "forfait", 80),
      l("Préparation des murs : rebouchage, ponçage", 40, "m²", 7),
      l("Peinture des murs, deux couches", 40, "m²", 14),
      l("Peinture du plafond, deux couches", 20, "m²", 16),
      l("Déplacement", 1, "forfait", 35),
    ];
  if (/placard/i.test(description))
    return [
      l("Caisson sur mesure, panneaux chêne", 1, "forfait", 640),
      l("Portes coulissantes en chêne", 3, "u", 185),
      l("Rails, roulettes et quincaillerie", 1, "forfait", 120),
      l("Fabrication et pose", 14, "h", 48),
      l("Déplacement", 1, "forfait", 35),
    ];
  if (/carrelage/i.test(description) && /plinthes/i.test(description))
    return [
      l("Dépose de l'ancien carrelage", 18, "m²", 16),
      l("Ragréage du sol", 18, "m²", 14),
      l("Pose du carrelage 60 × 60", 18, "m²", 52),
      l("Plinthes et joints", 17, "m", 17),
      l("Déplacement", 1, "forfait", 35),
    ];
  if (/tableau/i.test(description) && /prise/i.test(description))
    return [
      l("Prises de courant 16 A encastrées", 3, "u", 42),
      l("Tableau électrique 2 rangées", 1, "u", 145),
      l("Interrupteurs différentiels 30 mA", 2, "u", 48),
      l("Disjoncteurs divisionnaires", 8, "u", 9.5),
      l("Main-d'œuvre", 12, "h", 48),
      l("Déplacement", 1, "forfait", 35),
    ];
  return [
    l(`Fournitures : ${titre(description)}`, 1, "forfait", 260),
    l("Main-d'œuvre", 3, "h", 48),
    l("Déplacement", 1, "forfait", 35),
    l("Protection, nettoyage et évacuation des déchets", 1, "forfait", 45),
  ];
}

const conditions = (metier: string) => {
  const f = familleDe(metier);
  return `Acompte de 30 % à la commande, solde ${f === "auto" ? "à la restitution du véhicule" : f === "services" ? "à la fin de la prestation" : "à la fin des travaux"}.`;
};

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
const vraiFetch = window.fetch.bind(window);
window.fetch = async (entree: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof entree === "string" ? entree : entree instanceof URL ? entree.href : entree.url;
  if (url.includes("/api/generate")) {
    const b = JSON.parse(String(init?.body ?? "{}"));
    await new Promise((r) => setTimeout(r, 2600));
    const tarifs = { taux_horaire: Number(b.tarifs?.taux_horaire) || 0, deplacement: Number(b.tarifs?.deplacement) || 0 };
    const lignes = appliquerTarifs(lignesDemo(b.metier, b.description ?? "", b.local), tarifs);
    return json(calculerDevis(lignes, { regime: b.regime ?? "normal", remise_pct: 0, acompte_pct: 30, conditions: conditions(b.metier), client_nom: b.clientNom ?? "" }));
  }
  if (url.includes("/api/abonnement")) {
    return init?.method === "POST"
      ? json({ error: "Aperçu : ici s'ouvre le paiement Stripe de l'offre choisie." }, 400)
      : json({ actif: true, statut: "essai", jours_restants: 14 });
  }
  return vraiFetch(entree, init);
};

// ---------- Données d'exemple (premier passage seulement) ----------
const jour = 864e5;
const d = (lignes: LigneSaisie[], acompte_pct: number, client_nom: string) =>
  calculerDevis(lignes, { regime: "normal", remise_pct: 0, acompte_pct, conditions: conditions("Carrossier"), client_nom });
const p = (description: string, quantite: number, unite: string, prix_unitaire: number): LigneSaisie => ({ description, quantite, unite, prix_unitaire, taux_tva: 20 });
const veh = (marque: string, modele: string, immatriculation: string, kilometrage: string, sinistre = "") => ({ marque, modele, immatriculation, kilometrage, sinistre });
const rec = (id: string, numero: string, date: string, statut: string, jours: number, description: string, nom: string, adresse: string, vehicule: object, devis: object) => ({
  id, numero, date, metier: "Carrossier", local: "sans_objet", statut, updated_at: new Date(Date.now() - jours * jour).toISOString(), signature: null,
  description, client: { nom, adresse, adresse_chantier: "" }, vehicule, devis,
});
try {
  if (!localStorage.getItem("devis-express:entreprise")) {
    localStorage.setItem(
      "devis-express:entreprise",
      JSON.stringify({ nom: "Carrosserie du Parc", adresse: "14 rue des Peupliers\n94350 Villiers-sur-Marne", telephone: "06 12 34 56 78", email: "contact@carrosserie-du-parc.fr",
        siret: "81234567800021", tva_intra: "FR12812345678", franchise_tva: false, mediateur: "CNPM Médiation Consommation", metier: "Carrossier", taux_horaire: 55, deplacement: 0 })
    );
    localStorage.setItem(
      "devis-express:devis",
      JSON.stringify([
        rec("d1", "DEV-2026-014", "16/12/2026", "brouillon", 0, "Débosselage portière avant gauche, peinture aile avant droite, 4 h de main-d'œuvre", "M. Karim Haddad",
          "8 allée des Tilleuls\n94500 Champigny-sur-Marne", veh("Peugeot", "308 SW", "GH-482-KL", "84000", "SIN-2026-55871"),
          d([p("Débosselage sans peinture, portière avant gauche", 1, "forfait", 180), p("Peinture aile avant droite : préparation, apprêt, base et vernis", 1, "forfait", 320),
            p("Main-d'œuvre carrosserie", 4, "h", 55), p("Ingrédients peinture", 1, "forfait", 95)], 30, "M. Karim Haddad")),
        rec("d2", "DEV-2026-012", "11/12/2026", "envoye", 5, "Remplacement pare-chocs arrière et capteurs de recul", "Mme Sophie Martin", "3 rue Victor Hugo\n94350 Villiers-sur-Marne",
          veh("Renault", "Clio V", "FT-127-BX", "41000"), d([p("Pare-chocs arrière (pièce)", 1, "u", 410), p("Main-d'œuvre", 3, "h", 55)], 0, "Mme Sophie Martin")),
        rec("d3", "DEV-2026-010", "05/12/2026", "accepte", 9, "Réparation et peinture capot", "M. Julien Moreau", "27 avenue Foch\n94100 Saint-Maur", veh("Citroën", "C3", "EK-905-RT", "96000"),
          d([p("Réparation et peinture capot", 1, "forfait", 850), p("Main-d'œuvre", 6, "h", 55)], 30, "M. Julien Moreau")),
      ])
    );
  }
} catch {
  // stockage bloqué : l'aperçu démarre vide
}

function Racine() {
  const [page, setPage] = useState<"accueil" | "app">("accueil");
  useEffect(() => {
    (window as unknown as { aller: (h: string) => void }).aller = (h) => {
      try {
        if (h.includes("?")) history.replaceState(null, "", h.slice(h.indexOf("?")));
      } catch {} // chantier choisi sur l'accueil
      setPage(h.startsWith("/app") ? "app" : "accueil");
      window.scrollTo(0, 0);
    };
  }, []);
  return page === "app" ? (
    <CompteProvider>
      <AppShell />
    </CompteProvider>
  ) : (
    <Accueil />
  );
}

createRoot(document.getElementById("root")!).render(<Racine />);
