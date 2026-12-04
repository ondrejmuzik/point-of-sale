// Kinds of free-of-charge orders (is_staff_order = true for both)
export const FREE_TYPES = {
  staff: { label: 'Interní', tag: 'INTERNÍ', icon: '😈', tagClass: 'free-tag--staff', textClass: 'free-text--staff' },
  pastelka: { label: 'PASTELKA', tag: 'PASTELKA', icon: '🖍️', tagClass: 'free-tag--pastelka', textClass: 'free-text--pastelka' },
};

// 'staff' | 'pastelka' | null (paid order).
// Free orders from before free_type was recorded count as internal.
export const freeTypeOf = (order) => {
  if (!order.is_staff_order) return null;
  return order.free_type === 'pastelka' ? 'pastelka' : 'staff';
};
