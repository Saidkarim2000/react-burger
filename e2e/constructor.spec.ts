import { test, expect, type Locator } from '@playwright/test';

const bun = {
  _id: 'test-bun',
  name: 'Краторная булка N-200i',
  type: 'bun',
  price: 100,
};

const filling = {
  _id: 'test-filling',
  name: 'Тестовая начинка',
  type: 'main',
  price: 50,
};

test.beforeEach(async ({ page }) => {
  await page.route('**/api/ingredients', (route) =>
    route.fulfill({
      json: {
        success: true,
        data: [bun, filling].map((ingredient) => ({
          ...ingredient,
          proteins: 0,
          fat: 0,
          carbohydrates: 0,
          calories: 0,
          image:
            'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
          image_mobile: '',
          image_large: '',
          __v: 0,
        })),
      },
    })
  );
});

test('на главной странице отображается конструктор бургера', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Соберите бургер')).toBeVisible();
});
test('открывает детали выбранного ингредиента и закрывает их по Escape', async ({
  page,
}) => {
  const ingredientName = 'Краторная булка N-200i';

  await page.goto('/');
  await page.getByText(ingredientName, { exact: true }).click();

  const modal = page.locator('#modal');
  const ingredientHeading = modal.getByRole('heading', {
    level: 2,
    name: ingredientName,
    exact: true,
  });

  await expect(ingredientHeading).toBeVisible();

  await page.keyboard.press('Escape');

  await expect(ingredientHeading).toBeHidden();
  await expect(page).toHaveURL('/');
});
test('перетаскивание булки добавляет обе половины и включает кнопку заказа', async ({
  page,
}) => {
  await page.goto('/');

  const bunName = 'Краторная булка N-200i';
  const bunCard = page.getByRole('listitem').filter({
    has: page.getByText(bunName, { exact: true }),
  });
  const dropTarget = page.getByText('Выберите начинку', { exact: true });
  const orderButton = page.getByRole('button', { name: 'Оформить заказ' });

  await expect(orderButton).toBeDisabled();

  await bunCard.dragTo(dropTarget);

  await expect(page.getByText(`${bunName} (верх)`, { exact: true })).toBeVisible();
  await expect(page.getByText(`${bunName} (низ)`, { exact: true })).toBeVisible();
  await expect(orderButton).toBeEnabled();
});
test('гость после авторизации возвращается к собранному бургеру без отправки заказа', async ({
  page,
}) => {
  const orderRequests: string[] = [];

  await page.route('**/api/orders', async (route) => {
    if (route.request().method() === 'POST') {
      orderRequests.push(route.request().url());
      await route.fulfill({ status: 403, json: { success: false } });
      return;
    }

    await route.continue();
  });

  await page.route('**/api/auth/login', (route) =>
    route.fulfill({
      json: {
        success: true,
        user: { name: 'Тестовый пользователь', email: 'user@example.test' },
        accessToken: 'Bearer test-access-token',
        refreshToken: 'test-refresh-token',
      },
    })
  );

  await page.goto('/');

  const bunCard = page.getByRole('listitem').filter({
    has: page.getByText('Краторная булка N-200i', { exact: true }),
  });

  await bunCard.dragTo(page.getByText('Выберите начинку', { exact: true }));
  await page.getByRole('button', { name: 'Оформить заказ' }).click();

  await expect(page).toHaveURL('/login');
  expect(orderRequests).toHaveLength(0);
  const loginForm = page.locator('form').filter({
    has: page.getByRole('button', { name: 'Войти', exact: true }),
  });

  await loginForm.locator('input[name="email"]').fill('user@example.test');
  await loginForm.locator('input[type="password"]').fill('test-password');
  await loginForm.getByRole('button', { name: 'Войти', exact: true }).click();

  await expect(page).toHaveURL('/');
  await expect(page.getByText(`${bun.name} (верх)`, { exact: true })).toBeVisible();
  await expect(page.getByText(`${bun.name} (низ)`, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Оформить заказ' })).toBeEnabled();
  expect(orderRequests).toHaveLength(0);
});
test('авторизованный пользователь оформляет бургер и видит номер заказа', async ({
  page,
}) => {
  const orderNumber = 73219;

  // Приложение прочитает токен при загрузке и запросит профиль.
  await page.addInitScript(() => {
    localStorage.setItem('accessToken', 'Bearer test-access-token');
  });

  await page.route('**/api/auth/user', (route) =>
    route.fulfill({
      json: {
        success: true,
        user: { name: 'Тестовый пользователь', email: 'user@example.test' },
      },
    })
  );

  await page.route('**/api/ingredients', (route) =>
    route.fulfill({
      json: {
        success: true,
        data: [bun, filling].map((ingredient) => ({
          ...ingredient,
          proteins: 0,
          fat: 0,
          carbohydrates: 0,
          calories: 0,
          image:
            'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
          image_mobile: '',
          image_large: '',
          __v: 0,
        })),
      },
    })
  );

  await page.route('**/api/orders', (route) =>
    route.fulfill({
      json: {
        success: true,
        name: 'Тестовый бургер',
        order: { number: orderNumber },
      },
    })
  );

  await page.goto('/');

  const ingredientCard = (name: string): Locator =>
    page.getByRole('listitem').filter({
      has: page.getByText(name, { exact: true }),
    });

  const dropTarget = page.getByText('Выберите начинку', { exact: true });
  await ingredientCard(bun.name).dragTo(dropTarget);
  await ingredientCard(filling.name).dragTo(dropTarget);

  // Начинаем ждать запрос до клика, чтобы успеть его перехватить.
  const orderRequestPromise = page.waitForRequest(
    (request) =>
      new URL(request.url()).pathname === '/api/orders' && request.method() === 'POST'
  );

  await page.getByRole('button', { name: 'Оформить заказ' }).click();

  const orderRequest = await orderRequestPromise;
  expect(orderRequest.postDataJSON()).toEqual({
    ingredients: [bun._id, filling._id, bun._id],
  });

  const modal = page.locator('#modal');
  await expect(
    modal.getByRole('heading', { name: String(orderNumber), exact: true })
  ).toBeVisible();
  await modal.getByRole('button', { name: 'Закрыть окно' }).click();

  await expect(
    modal.getByRole('heading', { name: String(orderNumber), exact: true })
  ).toHaveCount(0);

  await expect(page.getByRole('button', { name: 'Оформить заказ' })).toBeVisible();
});
test('окно ингредиента остаётся открытым при клике внутри и закрывается по клику на фон', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByText(bun.name, { exact: true }).click();

  const ingredientHeading = page.locator('#modal').getByRole('heading', {
    name: bun.name,
    level: 2,
    exact: true,
  });

  await ingredientHeading.click();
  await expect(ingredientHeading).toBeVisible();
  await expect(page).toHaveURL(`/ingredients/${bun._id}`);

  await page.getByTestId('modal-overlay').click({ position: { x: 10, y: 10 } });

  await expect(ingredientHeading).toBeHidden();
  await expect(page).toHaveURL('/');
});
