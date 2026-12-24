import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { QuoteCartProvider } from './context/QuoteCartContext';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import SimplePage from './pages/SimplePage';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import QuotePage from './pages/QuotePage';
import QuoteDock from './components/quote/QuoteDock';
import AdminDock from './components/admin/AdminDock';

const PAGES = {
  about: { title: { zh: '关于 AOSUO', en: 'About AOSUO' }, subtitle: { zh: '内容建设中。', en: 'Content coming soon.' } },
  contact: { title: { zh: '联系与询盘', en: 'Contact & Inquiry' }, subtitle: { zh: '请通过页脚邮箱或 WhatsApp 联系我们。', en: 'Reach us via the email or WhatsApp in the footer.' } }
};

export default function App() {
  return (
    <LanguageProvider>
      <QuoteCartProvider>
        <BrowserRouter>
        <Header />
        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/quote" element={<QuotePage />} />
            <Route path="*" element={<SimplePage title={{ zh: '404', en: '404' }} subtitle={{ zh: '页面未找到', en: 'Page not found' }} />} />
          </Routes>
        </main>
        <Footer />
        <QuoteDock />
        <AdminDock />
      </BrowserRouter>
      </QuoteCartProvider>
    </LanguageProvider>
  );
}
