import { describe, it, expect } from 'vitest';
import userReducer, { userActions, USER_STATUS } from './userSlice';

describe('userReducer', () => {
  it('初始狀態 -> status 是 unknown、user 是 null', () => {
    const state = userReducer(undefined, { type: '@@INIT' });
    expect(state).toEqual({ status: USER_STATUS.UNKNOWN, user: null });
  });

  it('原狀態為 unknown，參數帶入 null -> status 改成 guest，不異動 user', () => {
    const state = userReducer({ status: USER_STATUS.UNKNOWN, user: null }, userActions.authStateChanged(null));
    expect(state).toEqual({ status: USER_STATUS.GUEST, user: null });
  });

  it('原狀態為 unknown，帶入 user -> status 改成 loggedIn，並存入 user', () => {
    const user = { uid: 'abc', email: 'test@example.com' };
    const state = userReducer({ status: USER_STATUS.UNKNOWN, user: null }, userActions.authStateChanged(user));
    expect(state).toEqual({ status: USER_STATUS.LOGGED_IN, user: { uid: 'abc', email: 'test@example.com' } });
  });

  it('原狀態為 loggedIn，參數帶入 null -> status 改成 guest，並清除 user', () => {
    const state = userReducer(
      { status: USER_STATUS.LOGGED_IN, user: { uid: 'abc', email: 'test@example.com' } },
      userActions.authStateChanged(null)
    );
    expect(state).toEqual({ status: USER_STATUS.GUEST, user: null });
  });

  it('原狀態為 guest，帶入 user -> status 改成 loggedIn，並存入 user', () => {
    const state = userReducer(
      { status: USER_STATUS.GUEST, user: null },
      userActions.authStateChanged({ uid: 'abc', email: 'test@example.com' })
    );
    expect(state).toEqual({ status: USER_STATUS.LOGGED_IN, user: { uid: 'abc', email: 'test@example.com' } });
  });
});
