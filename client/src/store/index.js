import { configureStore } from '@reduxjs/toolkit';
import bookingCartReducer from './bookingCartSlice';
import courtFilterReducer from './courtFilterSlice';

export const store = configureStore({
  reducer: {
    bookingCart: bookingCartReducer,
    courtFilter: courtFilterReducer,
  },
});
