import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { HomeComponent } from './pages/home/home.component';
import { ProductCatalogComponent } from './pages/product-catalog/product-catalog.component';
import { ProductDetailComponent } from './pages/product-detail/product-detail.component';
import { CartComponent } from './pages/cart/cart.component';
import { CheckoutComponent } from './pages/checkout/checkout.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { ProductAddComponent } from './pages/admin/product-add/product-add.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { OrderManagementComponent } from './pages/order-management/order-management.component';
import { WishlistComponent } from './pages/wishlist/wishlist.component';
import { AdminDashboardComponent } from './pages/admin/admin-dashboard/admin-dashboard.component';
import { AdminProductsComponent } from './pages/admin/admin-products/admin-products.component';
import { AdminOrdersComponent } from './pages/admin/admin-orders/admin-orders.component';
import { AdminUsersComponent } from './pages/admin/admin-users/admin-users.component';
import { AdminCategoriesComponent } from './pages/admin/admin-categories/admin-categories.component';

import { SupportComponent } from './pages/support/support.component';
import { AdminLayoutComponent } from './layout/admin-layout/admin-layout.component';
import { adminGuard } from './guards/admin.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'forgot-password', loadComponent: () => import('./pages/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent) },
  { path: 'reset-password', loadComponent: () => import('./pages/reset-password/reset-password.component').then(m => m.ResetPasswordComponent) },
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      { 
        path: '', 
        component: HomeComponent,
        data: {
          seo: {
            title: 'Trang chủ',
            description: 'Chào mừng bạn đến với ToolCNC - Hệ thống cung cấp Dao cụ Cắt gọt và Phụ kiện CNC Kỹ thuật cao chính hãng.',
            keywords: 'toolcnc, dao phay, chip tiện, phụ kiện cnc, dao cụ cắt gọt'
          }
        }
      },
      { path: 'products', component: ProductCatalogComponent },
      { path: 'products/new', component: ProductAddComponent },
      { path: 'products/:id/edit', component: ProductAddComponent },
      { path: 'products/:id', component: ProductDetailComponent },
      { path: 'cart', component: CartComponent },
      { path: 'checkout', component: CheckoutComponent },
      { path: 'profile', component: ProfileComponent },
      { path: 'profile/quotations', loadComponent: () => import('./pages/profile/my-quotations/my-quotations.component').then(m => m.MyQuotationsComponent) },
      { path: 'orders', component: OrderManagementComponent },
      { path: 'wishlist', component: WishlistComponent },
      { path: 'support', component: SupportComponent },
      { path: 'compare', loadComponent: () => import('./pages/compare/compare.component').then(m => m.CompareComponent) }
    ]
  },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [adminGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: AdminDashboardComponent },
      { path: 'products', component: AdminProductsComponent },
      { path: 'products/new', component: ProductAddComponent },
      { path: 'products/bulk', loadComponent: () => import('./pages/admin/bulk-import/admin-bulk-import.component').then(m => m.AdminBulkImportComponent) },
      { path: 'products/:id/edit', component: ProductAddComponent },
      { path: 'categories', component: AdminCategoriesComponent },
      { path: 'brands', loadComponent: () => import('./pages/admin/admin-brands/admin-brands.component').then(m => m.AdminBrandsComponent) },
      { path: 'orders', component: AdminOrdersComponent },
      { path: 'users', component: AdminUsersComponent },
      { path: 'quotations', loadComponent: () => import('./pages/admin/admin-quotations/admin-quotations.component').then(m => m.AdminQuotationsComponent) },
    ]
  }
];

