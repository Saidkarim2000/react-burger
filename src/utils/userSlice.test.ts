import { describe, expect, it } from 'vitest';

import { burgerIngredientsApi } from './api/api';
import userSlice, { setIsAuthChecked, setUser } from './userSlice';

import type { TUser } from './api/api';
import type { UnknownAction } from '@reduxjs/toolkit';

const reducer = userSlice.reducer;

const user: TUser = {
  email: 'karim@example.com',
  name: 'Карим',
};

const initialState = {
  user: null,
  isAuthChecked: false,
};

type TUserEndpoint = 'login' | 'register' | 'getUser' | 'updateUser' | 'logout';

function createFulfilledAction(
  endpointName: TUserEndpoint,
  payload: TUser | null
): UnknownAction {
  const operation = endpointName === 'getUser' ? 'executeQuery' : 'executeMutation';

  return {
    type: `${burgerIngredientsApi.reducerPath}/${operation}/fulfilled`,
    payload,
    meta: {
      arg: { endpointName },
      requestId: 'test-request',
      requestStatus: 'fulfilled',
    },
  };
}

describe('Редьюсер пользователя', () => {
  it('возвращает начальное состояние при инициализации', () => {
    expect(reducer(undefined, { type: '@@INIT' })).toEqual(initialState);
  });

  it('сохраняет пользователя через setUser', () => {
    const result = reducer(initialState, setUser(user));

    expect(result).toEqual({ user, isAuthChecked: false });
  });

  it('очищает пользователя через setUser(null)', () => {
    const result = reducer({ user, isAuthChecked: true }, setUser(null));

    expect(result).toEqual({ user: null, isAuthChecked: true });
  });

  it.each([true, false])('устанавливает isAuthChecked в %s', (value) => {
    const result = reducer({ user, isAuthChecked: !value }, setIsAuthChecked(value));

    expect(result).toEqual({ user, isAuthChecked: value });
  });

  it.each(['login', 'register'] as const)(
    'после успешного %s сохраняет пользователя и завершает проверку авторизации',
    (endpointName) => {
      const result = reducer(initialState, createFulfilledAction(endpointName, user));

      expect(result).toEqual({ user, isAuthChecked: true });
    }
  );

  it('после getUser сохраняет полученного пользователя', () => {
    const result = reducer(initialState, createFulfilledAction('getUser', user));

    expect(result).toEqual({ user, isAuthChecked: false });
  });

  it('после updateUser заменяет прежние данные пользователя новыми', () => {
    const updatedUser: TUser = { ...user, name: 'Новое имя' };

    const result = reducer(
      { user, isAuthChecked: true },
      createFulfilledAction('updateUser', updatedUser)
    );

    expect(result).toEqual({ user: updatedUser, isAuthChecked: true });
  });

  it('после logout очищает пользователя и сохраняет признак завершённой проверки', () => {
    const result = reducer(
      { user, isAuthChecked: true },
      createFulfilledAction('logout', null)
    );

    expect(result).toEqual({ user: null, isAuthChecked: true });
  });
});
