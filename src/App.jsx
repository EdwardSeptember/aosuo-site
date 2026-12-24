import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import SimplePage from './pages/SimplePage';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import TechnologyPage from './pages/TechnologyPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';

const PAGES = {
  technology: { title: { zh: '技术与智造', en: 'Technology' }, subtitle: { zh: '内容建设中。', en: 'Content coming soon.' } },
  about: { title: { zh: '关于 AOSUO', en: 'About AOSUO' }, subtitle: { zh: '内容建设中。', en: 'Content coming soon.' } },
  contact: { title: { zh: '联系与询盘', en: 'Contact & Inquiry' }, subtitle: { zh: '请通过页脚邮箱或 WhatsApp 联系我们。', en: 'Reach us via the email or WhatsApp in the footer.' } }
};

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Header />
        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/technology" element={<TechnologyPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<SimplePage title={{ zh: '404', en: '404' }} subtitle={{ zh: '页面未找到', en: 'Page not found' }} />} />
          </Routes>
        </main>
        <Footer />
      </BrowserRouter>
    </LanguageProvider>
  );
}
