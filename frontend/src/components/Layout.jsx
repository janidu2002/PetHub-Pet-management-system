import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Header from './Header';
import AdminHeader from './AdminHeader';
import Footer from './Footer';

const Layout = ({ children }) => {
  const location = useLocation();
  const { user } = useAuth();
  
  // Check if current path is login or register
  const hideHeaderFooter = ['/login', '/register', '/admin/login'].includes(location.pathname);
  
  // Check if user is admin and on admin routes
  const isAdminRoute = location.pathname.startsWith('/admin');
  const shouldShowAdminHeader = user?.role === 'admin' && isAdminRoute;

  return (
    <div className="min-h-screen flex flex-col">
      {!hideHeaderFooter && (shouldShowAdminHeader ? <AdminHeader /> : <Header />)}
      <main className="flex-grow">
        {children}
      </main>
      {!hideHeaderFooter && !shouldShowAdminHeader && <Footer />}
    </div>
  );
};

export default Layout;