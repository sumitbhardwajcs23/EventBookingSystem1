import type { EventItem } from '../../types/api';
import { EventCarousel } from './EventCarousel';

interface FeaturedEventCarouselProps {
  events: EventItem[];
  isLoading?: boolean;
  onBook: (event: EventItem) => void;
}

export function FeaturedEventCarousel({
  events,
  isLoading = false,
  onBook,
}: FeaturedEventCarouselProps) {
  return (
    <EventCarousel
      title="Trending Events"
      subtitle="The events everyone's talking about."
      events={events}
      viewAllTo="/events?sort=trending"
      isLoading={isLoading}
      showTrendingBadge
      onBook={onBook}
    />
  );
}
