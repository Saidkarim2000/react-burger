import { burgerIngredientsApi, useLogoutMutation } from '@/utils/api/api';
import { useAppDispatch } from '@/utils/hook';
import { NavLink, Outlet } from 'react-router-dom';

import styles from './profileLayout.module.css';

export default function ProfileLayout(): React.JSX.Element {
  const dispatch = useAppDispatch();
  const [logout, { isLoading, isError, isSuccess }] = useLogoutMutation();
  async function handleLogout(): Promise<void> {
    if (isLoading) {
      return;
    }

    try {
      await logout().unwrap();

      dispatch(burgerIngredientsApi.util.resetApiState());
    } catch {
      // isError
    }
  }
  return (
    <main className={styles.page}>
      <aside className={styles.sidebar}>
        <nav className={styles.menu}>
          <NavLink
            to="/profile"
            end
            className={({ isActive }) =>
              `${styles.menuItem} text text_type_main-medium ${
                isActive ? styles.link_active : ''
              }`
            }
          >
            Профиль
          </NavLink>

          <NavLink
            to="/profile/orders"
            className={({ isActive }) =>
              `${styles.menuItem} text text_type_main-medium ${
                isActive ? styles.link_active : ''
              }`
            }
          >
            История заказов
          </NavLink>
          {isError && (
            <p
              role="alert"
              className="text text_type_main-default text_color_inactive mt-4"
            >
              Не удалось выйти из аккаунта. Попробуйте снова.
            </p>
          )}
          {isSuccess && (
            <p className="text text_type_main-default">Выход из аккаунта успешен.</p>
          )}
          <button
            type="button"
            className={`${styles.menuItem} text text_type_main-medium`}
            onClick={() => {
              void handleLogout();
            }}
            disabled={isLoading}
          >
            {isLoading ? 'Выход...' : 'Выход'}
          </button>
        </nav>

        <p
          className={`${styles.description} text text_type_main-default text_color_inactive`}
        >
          В этом разделе вы можете изменить свои персональные данные
        </p>
      </aside>

      <div className={styles.content}>
        <Outlet />
      </div>
    </main>
  );
}
