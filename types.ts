
export type AppMode = 'food' | 'recipe';

export interface NutrientInfo {
  energy_kcal: number | string | null;
  carbohydrates_g: number | string | null;
  total_sugars_g: number | string | null;
  added_sugars_g: number | string | null;
  proteins_g: number | string | null;
  total_fats_g: number | string | null;
  saturated_fats_g: number | string | null;
  dietary_fiber_g: number | string | null;
  sodium_mg: number | string | null;
}

export interface FoodAnalysisResult {
  foodName: string;
  basePortion: string;
  nutrients: NutrientInfo;
  source?: string;
  error?: string;
}

export interface ProcessedIngredient {
  name: string;
  quantityInGrams: number;
  originalQuantity: string;
  source: string;
  nutrients: NutrientInfo; // per 100g
}

export interface RecipeAnalysisResult {
  recipeName: string;
  foundIngredients: ProcessedIngredient[];
  notFoundIngredients: string[];
  totals: NutrientInfo;
  partialNutrients: (keyof NutrientInfo)[];
  error?: string;
}

export type AnalysisResult = FoodAnalysisResult | RecipeAnalysisResult | null;
