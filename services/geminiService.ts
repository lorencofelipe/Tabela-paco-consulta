import { GoogleGenAI, Type } from "@google/genai";
import { FoodAnalysisResult, NutrientInfo, ProcessedIngredient, RecipeAnalysisResult } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const nutrientSchema = {
    type: Type.OBJECT,
    properties: {
        energy_kcal: { type: Type.NUMBER, description: "Valor energético em kcal" },
        carbohydrates_g: { type: Type.NUMBER, description: "Carboidratos em gramas" },
        total_sugars_g: { type: Type.NUMBER, description: "Açúcares totais em gramas. Use nulo se não disponível." },
        added_sugars_g: { type: Type.NUMBER, description: "Açúcares adicionados em gramas. Use nulo se não disponível." },
        proteins_g: { type: Type.NUMBER, description: "Proteínas em gramas" },
        total_fats_g: { type: Type.NUMBER, description: "Gorduras totais em gramas" },
        saturated_fats_g: { type: Type.NUMBER, description: "Gorduras saturadas em gramas" },
        dietary_fiber_g: { type: Type.NUMBER, description: "Fibra alimentar em gramas" },
        sodium_mg: { type: Type.NUMBER, description: "Sódio em miligramas" },
    },
    required: ["energy_kcal", "carbohydrates_g", "proteins_g", "total_fats_g", "saturated_fats_g", "dietary_fiber_g", "sodium_mg"]
};

function safeParseJSON<T>(jsonString: string): T {
    try {
        const cleanedString = jsonString.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleanedString);
    } catch (error) {
        console.error("Failed to parse JSON:", jsonString, error);
        throw new Error("A resposta da IA não estava em um formato JSON válido.");
    }
}

export const getNutritionalInfoForFood = async (foodName: string): Promise<FoodAnalysisResult> => {
    const tacoPrompt = `Forneça os valores nutricionais para 100g de "${foodName}". Busque apenas por alimentos genéricos na Tabela TACO. Se o alimento não for encontrado ou parecer ser um produto de marca, retorne um objeto JSON com uma chave "error" e a mensagem "Alimento não encontrado na tabela TACO.". Responda APENAS com um objeto JSON.`;
    const systemInstruction = "Você é um especialista em nutrição e sua principal fonte de dados é a 4ª edição da Tabela Brasileira de Composição de Alimentos (TACO). Responda apenas com dados desta tabela para alimentos genéricos. Se um valor nutricional específico não estiver disponível, use nulo. Não invente valores. Os nomes dos nutrientes no JSON devem ser em inglês, conforme o schema. Responda sempre em português brasileiro.";

    try {
        const geminiResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: tacoPrompt,
            config: {
                systemInstruction: systemInstruction,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        foodName: { type: Type.STRING },
                        basePortion: { type: Type.STRING, description: "Sempre '100g'" },
                        nutrients: nutrientSchema,
                        error: { type: Type.STRING, nullable: true }
                    },
                },
            },
        });
        
        const tacoResult = safeParseJSON<FoodAnalysisResult>(geminiResponse.text);

        // FIX: Ensure nutrients object exists before considering it a success
        if (tacoResult.nutrients && !tacoResult.error) {
            tacoResult.source = 'Tabela TACO';
            return tacoResult;
        }
    } catch (error) {
        console.error("Gemini API error (getNutritionalInfoForFood - TACO):", error);
    }

    try {
        const offResponse = await fetch(`https://br.openfoodfacts.org/cgi/search.pl?json=1&action=process&search_simple=1&search_terms=${encodeURIComponent(foodName)}`);
        if (!offResponse.ok) throw new Error('Network response was not ok');
        
        const offData = await offResponse.json();

        if (offData.products && offData.products.length > 0) {
            const product = offData.products[0];
            const nutriments = product.nutriments || {};

            const mappedResult: FoodAnalysisResult = {
                foodName: product.product_name_pt || product.product_name || foodName,
                basePortion: "100g",
                source: "Open Food Facts",
                nutrients: {
                    energy_kcal: nutriments['energy-kcal_100g'] ?? null,
                    carbohydrates_g: nutriments.carbohydrates_100g ?? null,
                    total_sugars_g: nutriments.sugars_100g ?? null,
                    added_sugars_g: null,
                    proteins_g: nutriments.proteins_100g ?? null,
                    total_fats_g: nutriments.fat_100g ?? null,
                    saturated_fats_g: nutriments['saturated-fat_100g'] ?? null,
                    dietary_fiber_g: nutriments.fiber_100g ?? null,
                    sodium_mg: nutriments.sodium_100g ? nutriments.sodium_100g * 1000 : null,
                }
            };
            return mappedResult;
        }
    } catch (error) {
        console.error("Open Food Facts API error:", error);
    }
    
    return {
        foodName: foodName,
        basePortion: "",
        nutrients: { energy_kcal: null, carbohydrates_g: null, total_sugars_g: null, added_sugars_g: null, proteins_g: null, total_fats_g: null, saturated_fats_g: null, dietary_fiber_g: null, sodium_mg: null },
        error: "Não foi possível encontrar o alimento '" + foodName + "' em nossas fontes de dados (TACO, Open Food Facts)."
    };
};

const emptyNutrients = (): NutrientInfo => ({
    energy_kcal: 0, carbohydrates_g: 0, total_sugars_g: 0, added_sugars_g: 0,
    proteins_g: 0, total_fats_g: 0, saturated_fats_g: 0, dietary_fiber_g: 0, sodium_mg: 0
});

export const analyzeRecipe = async (recipeText: string): Promise<RecipeAnalysisResult> => {
    const parserSystemInstruction = `Você é um assistente de culinária e engenheiro de dados. Sua tarefa é analisar o texto de uma receita, extrair o nome da receita e a lista de ingredientes. Para cada ingrediente, extraia o nome (incluindo marca, se houver), a quantidade original e converta essa quantidade para gramas (g) usando a tabela de conversão padrão. Responda APENAS com um objeto JSON.
    Tabela de conversão:
    - 1 ovo (grande): 60g
    - 1 ovo (médio): 50g
    - 1 xícara de chá (farináceos): 120g
    - 1 xícara de chá (líquidos): 240g
    - 1 xícara de chá (açúcar): 160g
    - 1 colher de sopa: 15g
    - 1 colher de chá: 5g
    - 1 unidade de banana nanica: 100g
    Se a unidade não for reconhecida, faça sua melhor estimativa. O nome do ingrediente deve ser o mais limpo possível para facilitar a busca de dados.`;

    const parserResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Analise esta receita:\n\n${recipeText}`,
        config: {
            systemInstruction: parserSystemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    recipeName: { type: Type.STRING },
                    ingredients: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                name: { type: Type.STRING, description: "Nome limpo do ingrediente, com marca se houver." },
                                originalQuantity: { type: Type.STRING, description: "Quantidade como escrita na receita, ex: '2 xícaras'." },
                                quantityInGrams: { type: Type.NUMBER, description: "Quantidade convertida para gramas." }
                            },
                            required: ["name", "originalQuantity", "quantityInGrams"]
                        }
                    }
                },
                required: ["recipeName", "ingredients"]
            }
        }
    });
    
    const parsedData = safeParseJSON<{ recipeName: string; ingredients: { name: string; originalQuantity: string; quantityInGrams: number }[] }>(parserResponse.text);

    const totals = emptyNutrients();
    const foundIngredients: ProcessedIngredient[] = [];
    const notFoundIngredients: string[] = [];
    const partialNutrients = new Set<keyof NutrientInfo>();

    for (const ing of parsedData.ingredients) {
        const foodData = await getNutritionalInfoForFood(ing.name);

        if (foodData.error || !foodData.nutrients) {
            notFoundIngredients.push(`${ing.originalQuantity} de ${ing.name}`);
        } else {
            foundIngredients.push({
                name: foodData.foodName,
                quantityInGrams: ing.quantityInGrams,
                originalQuantity: ing.originalQuantity,
                source: foodData.source || 'N/A',
                nutrients: foodData.nutrients // Nutrients per 100g
            });

            const ratio = ing.quantityInGrams / 100.0;
            for (const key of Object.keys(totals) as Array<keyof NutrientInfo>) {
                const nutrientValue = foodData.nutrients[key];
                if (typeof nutrientValue === 'number') {
                    (totals[key] as number) += nutrientValue * ratio;
                } else {
                    if (key === 'total_sugars_g' || key === 'saturated_fats_g' || key === 'added_sugars_g') {
                        partialNutrients.add(key);
                    }
                }
            }
        }
    }
    
    // Format totals to have 1 decimal place, except for kcal and mg
    Object.keys(totals).forEach(key => {
        const k = key as keyof NutrientInfo;
        const value = totals[k] as number;
        if (k === 'energy_kcal' || k === 'sodium_mg') {
            totals[k] = Math.round(value);
        } else {
            totals[k] = parseFloat(value.toFixed(1));
        }
    });

    return {
        recipeName: parsedData.recipeName,
        foundIngredients,
        notFoundIngredients,
        totals,
        partialNutrients: Array.from(partialNutrients)
    };
};