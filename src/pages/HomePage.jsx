import Hero from '../components/home/Hero';
import StatsStrip from '../components/home/StatsStrip';
import BookShelf from '../components/home/BookShelf';
import CraftSection from '../components/home/CraftSection';
import CtaBand from '../components/home/CtaBand';

export default function HomePage() {
  return (
    <>
      <Hero />
      <StatsStrip />
      <BookShelf />
      <CraftSection />
      <CtaBand />
    </>
  );
}
