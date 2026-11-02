// Builds our Indian food database: ingredient values from the USDA table and
// package labels, then every standard recipe computed from them.

import { standInId, standInWords, type Per100g } from '../types'
import { tagsFromIngredients } from '../dietTags'
import { computeRecipe, MissingIngredientsError, type RecipeResult } from '../recipe'
import { INGREDIENTS } from './ingredients'
import { RECIPES } from './recipes'
import { parseUsdaMacros, resolveIngredients, type Resolved } from './resolve'

export interface IndianDatabase {
  ingredients: Resolved['foods']
  unresolvedIngredients: Resolved['unresolved']
  dishes: RecipeResult[]
  /** Dishes that can't be computed yet, with the ingredients they wait on. */
  pendingDishes: { id: string; missing: string[] }[]
}

export function buildIndianDatabase(usdaCsv: string, labels: Record<string, Per100g> = {}): IndianDatabase {
  const usda = parseUsdaMacros(usdaCsv)
  const { foods, unresolved } = resolveIngredients(INGREDIENTS, usda, labels)
  // Recipes may also use any USDA food directly as "usda:<fdc_id>".
  for (const row of usda) {
    const id = `usda:${row.fdcId}`
    foods.set(id, { id, name: row.description, state: 'raw', per100g: row.per100g, portions: [], source: 'usda', sourceId: row.fdcId })
  }
  const dishes: RecipeResult[] = []
  const pendingDishes: IndianDatabase['pendingDishes'] = []
  for (const recipe of RECIPES) {
    try {
      const result = computeRecipe(recipe, (id) => foods.get(id))
      result.food.aliases = recipe.aliases
      const texts = recipe.ingredients.map((i) => {
        const f = foods.get(i.foodId)!
        return [f.name, ...(f.aliases ?? [])].join(' ')
      })
      result.food.tags = [...tagsFromIngredients(texts)].sort()
      // A dish with a stand-in ingredient is an estimate, not "Checked".
      const words = recipe.ingredients.flatMap((i) => standInWords(foods.get(i.foodId)!))
      if (words.length) result.food.sourceId = standInId(words, recipe.id)
      dishes.push(result)
    } catch (e) {
      if (!(e instanceof MissingIngredientsError)) throw e
      pendingDishes.push({ id: recipe.id, missing: e.missing })
    }
  }
  return { ingredients: foods, unresolvedIngredients: unresolved, dishes, pendingDishes }
}
