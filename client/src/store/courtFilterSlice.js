import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  search: '',
  sport: 'all',
  district: 'all',
  minPrice: '',
  maxPrice: '',
  sort: 'newest',
  page: 1,
};

const courtFilterSlice = createSlice({
  name: 'courtFilter',
  initialState,
  reducers: {
    setFilter(state, action) {
      Object.assign(state, action.payload);
      if (action.payload.page === undefined) {
        state.page = 1;
      }
    },
    setPage(state, action) {
      state.page = action.payload;
    },
    resetFilters() {
      return initialState;
    },
  },
});

export const { setFilter, setPage, resetFilters } = courtFilterSlice.actions;
export const selectCourtFilter = (state) => state.courtFilter;

export default courtFilterSlice.reducer;
