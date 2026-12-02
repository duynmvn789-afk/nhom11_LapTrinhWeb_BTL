import { createSlice } from '@reduxjs/toolkit';

const CART_KEY = 'sannhanh_cart';

function loadInitialItems() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveItems(items) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    // Bỏ qua lỗi quota
  }
}

const bookingCartSlice = createSlice({
  name: 'bookingCart',
  initialState: {
    items: loadInitialItems(),
  },
  reducers: {
    toggleSlot(state, action) {
      const slot = action.payload;
      const key = `${slot.courtId}_${slot.date}_${slot.startHour}`;
      const existingIdx = state.items.findIndex((i) => i.key === key);
      if (existingIdx >= 0) {
        state.items.splice(existingIdx, 1);
      } else {
        state.items.push({
          key,
          courtId: slot.courtId,
          courtName: slot.courtName,
          district: slot.district || '',
          sportType: slot.sportType || '',
          date: slot.date,
          startHour: slot.startHour,
          endHour: slot.endHour,
          price: slot.price,
          note: '',
        });
      }
      saveItems(state.items);
    },
    removeSlot(state, action) {
      state.items = state.items.filter((i) => i.key !== action.payload);
      saveItems(state.items);
    },
    updateSlotNote(state, action) {
      const { key, note } = action.payload;
      const target = state.items.find((i) => i.key === key);
      if (target) {
        target.note = note;
        saveItems(state.items);
      }
    },
    clearCart(state) {
      state.items = [];
      saveItems([]);
    },
  },
});

export const { toggleSlot, removeSlot, updateSlotNote, clearCart } = bookingCartSlice.actions;

export const selectCartItems = (state) => state.bookingCart.items;
export const selectCartCount = (state) => state.bookingCart.items.length;
export const selectCartTotal = (state) =>
  state.bookingCart.items.reduce((sum, item) => sum + (Number(item.price) || 0), 0);

export default bookingCartSlice.reducer;
