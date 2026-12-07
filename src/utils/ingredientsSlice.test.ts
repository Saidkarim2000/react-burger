import { describe, expect, it } from 'vitest';

import ingredientsSlice, {
  clearSelectedIngredient,
  selectIngredient,
} from './ingredientsSlice';

import type { TIngredient } from './types';

const reducer = ingredientsSlice.reducer;

const ingredient: TIngredient = {
  _id: 'ingredient-1',
  name: 'Краторная булка N-200i',
  type: 'bun',
  proteins: 80,
  fat: 24,
  carbohydrates: 53,
  calories: 420,
  price: 1255,
  image: 'bun.png',
  image_large: 'bun-large.png',
  image_mobile: 'bun-mobile.png',
  __v: 0,
};

describe('Редьюсер выбранного ингредиента', () => {
  it('возвращает начальное состояние без выбранного ингредиента', () => {
    const result = reducer(undefined, { type: '@@INIT' });

    expect(result).toEqual({ selectedIngredient: null });
  });

  it('сохраняет выбранный ингредиент', () => {
    const result = reducer({ selectedIngredient: null }, selectIngredient(ingredient));

    expect(result).toEqual({ selectedIngredient: ingredient });
  });

  it('сбрасывает выбранный ингредиент', () => {
    const result = reducer(
      { selectedIngredient: ingredient },
      clearSelectedIngredient()
    );

    expect(result).toEqual({ selectedIngredient: null });
  });
});
