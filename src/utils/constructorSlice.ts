import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';

import type { TIngredient } from './types';

export type TConstructorIngredient = TIngredient & {
  uuid: string;
};

export type TBurgerConstructorState = {
  bun: TConstructorIngredient | null;
  ingredients: TConstructorIngredient[];
};

export const initialState: TBurgerConstructorState = {
  bun: null,
  ingredients: [],
};

const burgerConstructorSlice = createSlice({
  name: 'burgerConstructor',
  initialState,
  reducers: {
    addIngredient: {
      reducer(state, action: PayloadAction<TConstructorIngredient>) {
        const ingredient = action.payload;
        if (ingredient.type === 'bun') {
          state.bun = ingredient;
        } else {
          state.ingredients.push(ingredient);
        }
      },
      prepare(ingredient: TIngredient) {
        return {
          payload: {
            ...ingredient,
            uuid: nanoid(),
          },
        };
      },
    },
    removeIngredient(state: TBurgerConstructorState, action: PayloadAction<string>) {
      state.ingredients = state.ingredients.filter(
        (ingredient) => ingredient.uuid !== action.payload
      );
    },

    clearOrderedIngredients(
      state,
      action: PayloadAction<{ bunUuid: string; ingredientUuids: string[] }>
    ) {
      const { bunUuid, ingredientUuids } = action.payload;

      if (state.bun?.uuid === bunUuid) {
        state.bun = null;
      }

      const orderedUuids = new Set(ingredientUuids);

      state.ingredients = state.ingredients.filter(
        (ingredient) => !orderedUuids.has(ingredient.uuid)
      );
    },

    moveIngredient(
      state: TBurgerConstructorState,
      action: PayloadAction<{ fromIndex: number; toIndex: number }>
    ) {
      const { fromIndex, toIndex } = action.payload;

      if (
        fromIndex < 0 ||
        fromIndex >= state.ingredients.length ||
        toIndex < 0 ||
        toIndex >= state.ingredients.length ||
        fromIndex === toIndex
      ) {
        return;
      }

      const [ingredient] = state.ingredients.splice(fromIndex, 1);

      if (ingredient) {
        state.ingredients.splice(toIndex, 0, ingredient);
      }
    },
  },
});

export const {
  addIngredient,
  removeIngredient,
  clearOrderedIngredients,
  moveIngredient,
} = burgerConstructorSlice.actions;

export default burgerConstructorSlice;
