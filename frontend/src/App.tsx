import { DebateRoom } from './components/room/DebateRoom';
import { useHashRoute } from './hooks/useHashRoute';
import { LandingPage } from './pages/LandingPage';

export default function App() {
  const route = useHashRoute();

  if (route.name === 'room') {
    return (
      <DebateRoom
        initialDemo={route.demo}
        autoStartDemo={route.autostart}
      />
    );
  }

  return <LandingPage />;
}
