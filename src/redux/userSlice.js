import { createSlice } from '@reduxjs/toolkit';

export const USER_STATUS = Object.freeze({
  UNKNOWN: 'unknown',
  LOGGED_IN: 'loggedIn',
  GUEST: 'guest',
});

const initialState = { status: USER_STATUS.UNKNOWN, user: null };

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    authStateChanged(state, action) {
      if (action.payload) {
        state.status = USER_STATUS.LOGGED_IN;
        state.user = action.payload;
      } else {
        state.status = USER_STATUS.GUEST;
        state.user = null;
      }
    },
  },
});

export const userActions = userSlice.actions;

export default userSlice.reducer;
