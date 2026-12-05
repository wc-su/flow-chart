import { createSlice } from '@reduxjs/toolkit';

export const USER_STATUS = Object.freeze({
  UNKNOWN: 'unknown',
  LOGGED_IN: 'loggedIn',
  GUEST: 'guest',
});

const initialState = { status: USER_STATUS.UNKNOWN };

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    login(state) {
      state.status = USER_STATUS.LOGGED_IN;
    },
    logout(state) {
      state.status = USER_STATUS.GUEST;
    },
  },
});

export const userActions = userSlice.actions;

export default userSlice.reducer;
