import { expect, test, type Locator, type Request } from '@playwright/test';
import { API } from '../src/utils/api/client';

const bun = {
  _id: 'test-bun',
  name: 'Краторная булка N-200i',
};

const filling = {
  _id: 'test-filling',
  name: 'Тестовая начинка',
};

test.beforeEach(async ({ page }) => {
  await page.routeFromHAR('e2e/fixtures/constructor.har', {
    url: `${API.url}/**`,
    notFound: 'abort',
  });
});

test('на главной странице отображается конструктор бургера', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Соберите бургер')).toBeVisible();
});
test('открывает детали выбранного ингредиента и закрывает их по Escape', async ({
  page,
}) => {

  await page.goto('/');
  await page.getByText(bun.name, { exact: true }).click();

  const modal = page.locator('#modal');
  const ingredientHeading = modal.getByRole('heading', {
    level: 2,
    name: bun.name,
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

  const bunCard = page.getByRole('listitem').filter({
    has: page.getByText(bun.name, { exact: true }),
  });
  const dropTarget = page.getByText('Выберите начинку', { exact: true });
  const orderButton = page.getByRole('button', { name: 'Оформить заказ' });

  await expect(orderButton).toBeDisabled();

  await bunCard.dragTo(dropTarget);

  await expect(page.getByText(`${bun.name} (верх)`, { exact: true })).toBeVisible();
  await expect(page.getByText(`${bun.name} (низ)`, { exact: true })).toBeVisible();
  await expect(orderButton).toBeEnabled();
});
test('гость после авторизации возвращается к собранному бургеру без отправки заказа', async ({
  page,
}) => {
  const orderRequests: Request[] = [];

  page.on('request', (request) => {
    if (
      request.method() === 'POST' &&
      new URL(request.url()).pathname === '/api/orders'
    ) {
      orderRequests.push(request);
    }
  });

  await page.goto('/');

  const bunCard = page.getByRole('listitem').filter({
    has: page.getByText(bun.name, { exact: true }),
  });

  await bunCard.dragTo(
    page.getByText('Выберите начинку', { exact: true })
  );

  await page.getByRole('button', { name: 'Оформить заказ' }).click();

  await expect(page).toHaveURL('/login');
  expect(orderRequests).toHaveLength(0);

  const loginForm = page.locator('form').filter({
    has: page.getByRole('button', { name: 'Войти', exact: true }),
  });

  await loginForm.locator('input[name="email"]').fill('user@example.test');

  await loginForm
    .locator('input[type="password"]')
    .fill('test-password');

  await loginForm
    .getByRole('button', { name: 'Войти', exact: true })
    .click();

  await expect(page).toHaveURL('/');

  await expect(
    page.getByText(`${bun.name} (верх)`, { exact: true })
  ).toBeVisible();

  await expect(
    page.getByText(`${bun.name} (низ)`, { exact: true })
  ).toBeVisible();

  await expect(
    page.getByRole('button', { name: 'Оформить заказ' })
  ).toBeEnabled();

  expect(orderRequests).toHaveLength(0);
});
test('авторизованный пользователь оформляет бургер и видит номер заказа', async ({
  page,
}) => {
  const orderNumber = 73219;

  await page.addInitScript(() => {
    localStorage.setItem('accessToken', 'Bearer test-access-token');
  });

  const profileResponse = page.waitForResponse(
    `${API.url}/auth/user`
  );

  await page.goto('/');

  expect((await profileResponse).ok()).toBe(true);

  const ingredientCard = (name: string): Locator =>
    page.getByRole('listitem').filter({
      has: page.getByText(name, { exact: true }),
    });

  const dropTarget = page.getByText('Выберите начинку', {
    exact: true,
  });

  await ingredientCard(bun.name).dragTo(dropTarget);
  await ingredientCard(filling.name).dragTo(dropTarget);

  const orderRequestPromise = page.waitForRequest(
    (request) =>
      new URL(request.url()).pathname === '/api/orders' &&
      request.method() === 'POST'
  );

  await page.getByRole('button', { name: 'Оформить заказ' }).click();

  const orderRequest = await orderRequestPromise;

  expect(orderRequest.postDataJSON()).toEqual({
    ingredients: [bun._id, filling._id, bun._id],
  });

  const modal = page.locator('#modal');

  const number = modal.getByRole('heading', {
    name: String(orderNumber),
    exact: true,
  });

  await expect(number).toBeVisible();

  await modal
    .getByRole('button', { name: 'Закрыть окно' })
    .click();

  await expect(number).toHaveCount(0);

  await expect(
    page.getByRole('button', { name: 'Оформить заказ' })
  ).toBeVisible();

  await expect(
    page.getByRole('button', { name: 'Оформить заказ' })
  ).toBeDisabled();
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
