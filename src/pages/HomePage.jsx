import Hero from '../components/home/Hero';
import StatsStrip from '../components/home/StatsStrip';
import BookShelf from '../components/home/BookShelf';
import CtaBand from '../components/home/CtaBand';

export default function HomePage() {
  return (
    <>
      <Hero />
      <StatsStrip />
      <BookShelf />
      <CtaBand />
    </>
  );
}
