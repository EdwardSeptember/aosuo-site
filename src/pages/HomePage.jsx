import Hero from '../components/home/Hero';
import StatsStrip from '../components/home/StatsStrip';
import BookShelf from '../components/home/BookShelf';
import CtaBand from '../components/home/CtaBand';
import { useLang } from '../context/LanguageContext';
import { useSeo } from '../seo';

export default function HomePage() {
  const { lang } = useLang();
  useSeo({
    title: lang === 'zh' ? 'AOSUO · 假肢与矫形部件 | Prosthetic Components' : 'AOSUO · Prosthetic Components | Prosthetics & Orthotics',
    description: lang === 'zh'
      ? 'AOSUO 供应假足、膝关节、下肢部件、髋关节、矫形支具、衬垫及车间设备，9 大系列 364 款产品，CNC 精密加工，ISO 9001 / ISO 13485 / CE 认证，服务全球装配机构。'
      : 'AOSUO supplies prosthetic feet, knee joints, lower-limb parts, hip joints, orthotic braces, liners and workshop equipment — 9 lines, 364 products, CNC precision, ISO 9001 / 13485 and CE certified.',
  });
  return (
    <>
      <Hero />
      <StatsStrip />
      <BookShelf />
      <CtaBand />
    </>
  );
}
