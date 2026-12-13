export type UserRole = 'USER' | 'ADMIN';

export type EventCategory = string;

export type EventSortOption = 'date' | '-date' | 'price' | '-price' | 'trending';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthSession {
  token: string;
  expiresIn: number;
  user: UserProfile;
}

export interface CategoryItem {
  slug: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  address: string;
  city: string;
  category: EventCategory;
  organizer?: string;
  imageUrl: string | null;
  isFeatured: boolean;
  isPublished?: boolean;
  isDemo?: boolean;
  eventDate: string;
  ticketPrice: number;
  totalSeats: number;
  seatsAvailable: number;
  seatsSold?: number;
}

export interface PromotionItem {
  id: string;
  code: string;
  title: string;
  description: string;
  badgeText: string;
  discountLabel: string;
  discountType?: string;
  discountValue?: number;
  maxDiscount?: number | null;
  minBookingAmount?: number;
  minTickets: number;
  totalUsageLimit?: number | null;
  perUserUsageLimit?: number | null;
  applicableCategories?: string[];
  applicableCities?: string[];
  applicableEventIds?: string[];
  startsAt?: string | null;
  expiresAt?: string | null;
  isActive?: boolean;
  isDemo: boolean;
  sortOrder?: number;
}

export interface AdminPromotionItem {
  id: string;
  code: string;
  title: string;
  description: string;
  badgeText: string;
  discountLabel: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  maxDiscount: number | null;
  minBookingAmount: number;
  minTickets: number;
  totalUsageLimit: number | null;
  perUserUsageLimit: number | null;
  applicableCategories: string[];
  applicableCities: string[];
  applicableEventIds: string[];
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  isDemo: boolean;
  sortOrder: number;
  status?: 'active' | 'scheduled' | 'expired' | 'inactive';
  redemptionCount?: number;
  uniqueUsers?: number;
  totalDiscountGiven?: number;
  remainingUses?: number | null;
}

export interface AdminPromotionsSummary {
  totalOffers: number;
  activeOffers: number;
  scheduledOffers: number;
  expiredOffers: number;
  totalRedemptions: number;
  totalDiscountGiven: number;
}

export interface AdminPromotionsOverview {
  summary: AdminPromotionsSummary;
  data: AdminPromotionItem[];
}

export interface PromotionRedemptionItem {
  id: string;
  bookingId: string;
  userId: string;
  userName: string;
  userEmail: string;
  eventId: string;
  eventName: string;
  discountAmount: number;
  status: string;
  redeemedAt: string;
  reversedAt: string | null;
}

export interface PromoValidationResult {
  valid: boolean;
  promotionId: string;
  promoCode: string;
  title: string;
  discountType: string;
  discountValue: number;
  subtotal: number;
  discountAmount: number;
  finalTotal: number;
  message: string;
}

export interface TicketTierItem {
  id: string;
  eventId: string;
  name: string;
  description: string;
  price: number;
  totalQuantity: number;
  availableQuantity: number;
  soldQuantity: number;
  reservedQuantity: number;
  saleStartsAt: string | null;
  saleEndsAt: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface InventoryAdjustmentItem {
  id: string;
  eventId: string;
  ticketTierId: string | null;
  ticketTierName: string | null;
  actorId: string | null;
  actorName: string | null;
  deltaQuantity: number;
  previousTotal: number;
  newTotal: number;
  reason: string;
  createdAt: string;
}

export interface InventoryOverviewEvent {
  id: string;
  eventCode: string;
  name: string;
  category: string;
  city: string;
  eventDate: string;
  ticketPrice: number;
  totalSeats: number;
  seatsAvailable: number;
  tierCount: number;
}

export interface InventoryOverview {
  summary: {
    totalTickets: number;
    soldTickets: number;
    availableTickets: number;
    reservedTickets: number;
    cancelledTickets: number;
    utilizationPercentage: number;
  };
  events: InventoryOverviewEvent[];
  tiers: TicketTierItem[];
  adjustments: InventoryAdjustmentItem[];
}

export interface CategoryUtilizationItem {
  slug: string;
  name: string;
  totalEvents: number;
  upcomingEvents: number;
  completedEvents: number;
  totalCapacity: number;
  ticketsSold: number;
  availableTickets: number;
  bookingCount: number;
  totalRevenue: number;
  averageTicketPrice: number;
  utilizationPercentage: number;
  performanceStatus: string;
}

export interface CategoryUtilizationAnalytics {
  summary: {
    totalEvents: number;
    upcomingEvents: number;
    completedEvents: number;
    totalCapacity: number;
    ticketsSold: number;
    availableTickets: number;
    bookingCount: number;
    totalRevenue: number;
    overallUtilization: number;
  };
  categories: CategoryUtilizationItem[];
  trends: Array<{
    date: string;
    label: string;
    bookings: number;
    ticketsSold: number;
    revenue: number;
  }>;
  insights: Array<{
    type: string;
    title: string;
    description: string;
    categorySlug: string;
    categoryName: string;
  }>;
  cities: string[];
}

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  bookingsCount: number;
}

export interface NewsletterSubscribeResponse {
  id: string;
  email: string;
  subscribedAt: string;
  alreadySubscribed: boolean;
}

export interface BookingItem {
  id: string;
  eventId: string;
  event: {
    name: string;
    venue: string;
    eventDate: string;
    eventCode: string;
  };
  ticketTierId?: string | null;
  ticketTierName?: string | null;
  promoCode?: string | null;
  tickets: number;
  unitPrice: number;
  subtotal?: number;
  discountAmount?: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
  canCancel: boolean;
}

export interface AdminBookingItem {
  id: string;
  eventId: string;
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    city: string;
    eventDate: string;
  };
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

export type AdminStatsRange = '7d' | '30d' | '90d';

export interface AdminStats {
  totalEvents: number;
  upcomingEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  totalTicketsSold: number;
  totalRevenue: number;
  registeredUsers: number;
  activeUsers: number;
  range: AdminStatsRange;
  periodRevenue: number;
  previousRevenue: number;
  categoryBreakdown: Array<{ category: string; eventCount: number }>;
  revenueSeries: Array<{ date: string; label: string; revenue: number; bookings: number }>;
  topEvents: Array<{
    id: string;
    name: string;
    category: string;
    eventDate: string;
    city: string;
    venue: string;
    imageUrl: string | null;
    ticketsSold: number;
    revenue: number;
    bookingsCount: number;
  }>;
  inventorySummary: Array<{
    category: string;
    totalSeats: number;
    availableSeats: number;
    soldSeats: number;
    avgPrice: number;
    salesRate: number;
  }>;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}
