
import React from 'react';
import { AnalysisResult, AppMode, NutrientInfo, RecipeAnalysisResult, FoodAnalysisResult, ProcessedIngredient } from '../types';

const nutrientLabels: Record<keyof NutrientInfo, string> = {
  energy_kcal: 'Valor Energético',
  carbohydrates_g: 'Carboidratos',
  total_sugars_g: 'Açúcares Totais',
  added_sugars_g: 'Açúcares Adicionados',
  proteins_g: 'Proteínas',
  total_fats_g: 'Gorduras Totais',
  saturated_fats_g: 'Gorduras Saturadas',
  dietary_fiber_g: 'Fibra Alimentar',
  sodium_mg: 'Sódio',
};

const nutrientUnits: Record<keyof NutrientInfo, string> = {
  energy_kcal: 'kcal',
  carbohydrates_g: 'g',
  total_sugars_g: 'g',
  added_sugars_g: 'g',
  proteins_g: 'g',
  total_fats_g: 'g',
  saturated_fats_g: 'g',
  dietary_fiber_g: 'g',
  sodium_mg: 'mg',
};

const formatValue = (value: number | string | null | undefined) => {
  if (value === null || value === undefined) return 'Não disponível';
  if (typeof value === 'string' && value.trim() === '') return 'Não disponível';
  if (typeof value === 'string') return value;
  return value.toLocaleString('pt-BR');
};


const NutrientTable: React.FC<{ title: string; nutrients: NutrientInfo; basePortion?: string; source?: string; partialNutrients?: (keyof NutrientInfo)[] }> = ({ title, nutrients, basePortion, source, partialNutrients = [] }) => (
  <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200">
    <h3 className="text-xl font-bold text-brand-green-dark mb-2">{title}</h3>
    {basePortion && <p className="text-sm text-gray-500 mb-1">Valores por porção de {basePortion}</p>}
    {source && <p className="text-xs text-gray-400 mb-4">Fonte: {source}</p>}
    <ul className="space-y-3">
      {(Object.keys(nutrientLabels) as Array<keyof NutrientInfo>).map((key) => (
        <li key={key} className="flex justify-between items-center border-b border-gray-100 pb-2">
          <span className="text-gray-600">{nutrientLabels[key]}</span>
          <span className="font-semibold text-brand-gray-dark">
            {formatValue(nutrients[key])}
            {nutrients[key] !== null && nutrients[key] !== undefined ? ` ${nutrientUnits[key]}` : ''}
            {partialNutrients.includes(key) && <span className="text-xs text-gray-400 ml-1">(parcial)</span>}
          </span>
        </li>
      ))}
    </ul>
  </div>
);


const RecipeDetails: React.FC<{ result: RecipeAnalysisResult }> = ({ result }) => {
    return (
        <div className="mt-6 space-y-6">
            <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-3 border-b pb-2">Ingredientes Identificados</h4>
                <ul className="space-y-2 text-sm">
                    {result.foundIngredients.map((ing, index) => (
                        <li key={index} className="flex justify-between p-2 rounded-md bg-gray-50">
                           <span>
                                <span className="font-medium">{ing.name}</span>
                                <span className="text-gray-500 ml-2">({ing.originalQuantity})</span>
                           </span>
                           <span className="text-xs bg-green-100 text-green-800 font-semibold px-2 py-1 rounded-full">{ing.source}</span>
                        </li>
                    ))}
                </ul>
            </div>

            {result.notFoundIngredients.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                    <h4 className="text-lg font-semibold text-yellow-800 mb-2">Avisos</h4>
                    <p className="text-sm text-yellow-700 mb-2">Os seguintes ingredientes não foram encontrados e não foram incluídos no cálculo:</p>
                     <ul className="list-disc list-inside space-y-1 text-sm text-yellow-700">
                        {result.notFoundIngredients.map((name, index) => (
                            <li key={index}>{name}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};


type NutrientDisplayProps = {
  result: AnalysisResult;
  mode: AppMode;
};

export const NutrientDisplay = React.forwardRef<HTMLDivElement, NutrientDisplayProps>(({ result, mode }, ref) => {
  if (!result) return null;

  if (mode === 'food') {
    const foodResult = result as FoodAnalysisResult;
    return <NutrientTable title={foodResult.foodName} nutrients={foodResult.nutrients} basePortion={foodResult.basePortion} source={foodResult.source} />;
  }

  if (mode === 'recipe') {
    const recipeResult = result as RecipeAnalysisResult;
    return (
      <div ref={ref} className="p-2">
        <h2 className="text-2xl md:text-3xl font-bold text-brand-green-dark mb-4 text-center">{recipeResult.recipeName}</h2>
        <NutrientTable title="Tabela Nutricional Total (Estimativa)" nutrients={recipeResult.totals} partialNutrients={recipeResult.partialNutrients} />
        <RecipeDetails result={recipeResult} />
        <p className="text-xs text-center text-gray-400 mt-6">Nota: Os valores são uma estimativa baseada nos dados encontrados. Ingredientes não encontrados não são contabilizados.</p>
      </div>
    );
  }

  return null;
});
