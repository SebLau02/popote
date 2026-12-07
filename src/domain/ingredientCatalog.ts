import { slugify } from './text.ts';
import type { AisleKey, Ingredient } from './types.ts';

// Ingrédients proposés à la saisie ; l'utilisateur peut en ajouter d'autres.
const BY_AISLE: Record<AisleKey, string[]> = {
  produce: [
    'Ail', 'Aubergine', 'Avocat', 'Banane', 'Basilic', 'Brocoli', 'Carotte', 'Champignons de Paris',
    'Citron', 'Concombre', 'Coriandre', 'Courge butternut', 'Courgette', 'Échalote', 'Épinards frais',
    'Gingembre', 'Menthe', 'Oignon jaune', 'Oignon rouge', 'Persil plat', 'Poireau', 'Poivron',
    'Pomme', 'Pomme de terre', 'Salade', 'Tomate',
  ],
  fresh: [
    'Beurre', 'Bœuf haché', 'Chèvre', 'Comté râpé', 'Crème fraîche', 'Escalopes de poulet', 'Feta',
    'Hauts de cuisse de poulet', 'Jambon', 'Lardons', 'Lait', 'Mozzarella', 'Œufs', 'Parmesan',
    'Pâte brisée', 'Pâte feuilletée', 'Saumon', 'Yaourt nature',
  ],
  pantry: [
    'Bouillon de légumes', 'Citrons confits', 'Concentré de tomate', 'Cumin', 'Farine',
    "Huile d'olive", 'Lait de coco', 'Lentilles', 'Miel', 'Moutarde', 'Olives vertes', 'Paprika',
    'Pâte de curry', 'Pâtes', 'Poivre', 'Pois chiches cuits', 'Riz arborio', 'Riz basmati', 'Sel',
    'Semoule', 'Sauce soja', 'Sucre', 'Tomates concassées', 'Vin blanc', 'Haricots rouges',
  ],
  frozen: ['Crevettes surgelées', 'Épinards surgelés', 'Petits pois surgelés', 'Glace vanille'],
  other: ['Pain', 'Eau'],
};

export const INGREDIENT_CATALOG: Ingredient[] = Object.entries(BY_AISLE).flatMap(
  ([category, names]) =>
    names.map((name) => ({ id: slugify(name), name, category: category as AisleKey })),
);
