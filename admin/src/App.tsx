import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { BrandsListPage } from './pages/BrandsListPage';
import { CategoriesListPage } from './pages/CategoriesListPage';
import { LoginPage } from './pages/LoginPage';
import { OrdersListPage } from './pages/OrdersListPage';
import { ProductFormPage } from './pages/ProductFormPage';
import { ProductsListPage } from './pages/ProductsListPage';
import { ProfilePage } from './pages/ProfilePage';
import { RolesListPage } from './pages/RolesListPage';
import { UsersListPage } from './pages/UsersListPage';
import { Permission } from './types';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/products"
        element={
          <ProtectedRoute permission={Permission.Products}>
            <Layout>
              <ProductsListPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/products/new"
        element={
          <ProtectedRoute permission={Permission.Products}>
            <Layout>
              <ProductFormPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/products/:id"
        element={
          <ProtectedRoute permission={Permission.Products}>
            <Layout>
              <ProductFormPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/categories"
        element={
          <ProtectedRoute permission={Permission.Categories}>
            <Layout>
              <CategoriesListPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/brands"
        element={
          <ProtectedRoute permission={Permission.Brands}>
            <Layout>
              <BrandsListPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders"
        element={
          <ProtectedRoute permission={Permission.Orders}>
            <Layout>
              <OrdersListPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedRoute permission={Permission.Users}>
            <Layout>
              <UsersListPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/roles"
        element={
          <ProtectedRoute permission={Permission.Users}>
            <Layout>
              <RolesListPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Layout>
              <ProfilePage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/profile" replace />} />
    </Routes>
  );
}

export default App;
