export interface Category {
  value: string;
  label: string;
}

export const COMPLAINT_CATEGORIES: Record<string, Category[]> = {
  qsr: [
    { value: 'product_quality',  label: 'Product Quality' },
    { value: 'inventory',        label: 'Inventory' },
    { value: 'variance',         label: 'Variance' },
    { value: 'packaging',        label: 'Packaging' },
    { value: 'delivery_delay',   label: 'Delivery Delay' },
    { value: 'staff_conduct',    label: 'Staff Conduct' },
    { value: 'others',           label: 'Others' },
  ],
  ic: [
    { value: 'product_quality',  label: 'Product Quality' },
    { value: 'inventory',        label: 'Inventory' },
    { value: 'variance',         label: 'Variance' },
    { value: 'packaging',        label: 'Packaging' },
    { value: 'delivery_delay',   label: 'Delivery Delay' },
    { value: 'staff_conduct',    label: 'Staff Conduct' },
    { value: 'others',           label: 'Others' },
  ],
  cinema: [
    { value: 'product_quality',  label: 'Food & Beverage Quality' },
    { value: 'facility',         label: 'Facility / Auditorium' },
    { value: 'staff_conduct',    label: 'Staff Conduct' },
    { value: 'delivery_delay',   label: 'Wait Times' },
    { value: 'variance',         label: 'Ticketing / Pricing' },
    { value: 'others',           label: 'Others' },
  ],
  hotel: [
    { value: 'product_quality',  label: 'Food & Beverage' },
    { value: 'facility',         label: 'Room / Facility' },
    { value: 'staff_conduct',    label: 'Staff Conduct' },
    { value: 'delivery_delay',   label: 'Service Delay' },
    { value: 'variance',         label: 'Billing / Pricing' },
    { value: 'others',           label: 'Others' },
  ],
  icb: [
    { value: 'staff_conduct',    label: 'Staff / HR Issue' },
    { value: 'facility',         label: 'Facility / Equipment' },
    { value: 'delivery_delay',   label: 'Process Delay' },
    { value: 'variance',         label: 'Policy / Compliance' },
    { value: 'inventory',        label: 'Resource / Inventory' },
    { value: 'others',           label: 'Others' },
  ],
};

export const BUSINESS_LABELS: Record<string, string> = {
  qsr:    'Quick Service Restaurant',
  ic:     'Industrial Catering',
  cinema: 'Cinemas',
  hotel:  'Hotels',
  icb:    'Internal Business',
};

export function getCategoriesForBusiness(business: string): Category[] {
  return COMPLAINT_CATEGORIES[business] ?? COMPLAINT_CATEGORIES.qsr;
}
