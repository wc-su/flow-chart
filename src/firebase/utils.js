function toErrorResult(error, messageTable) {
  const message = messageTable ? (messageTable[error.code] ?? '發生錯誤，請稍後再試') : error.message;
  return {
    ok: false,
    error: { code: error.code, message },
  };
}

async function withTimeout(promise, timeout = 15000) {
  let timeoutId;
  return Promise.race([
    new Promise((_, reject) => {
      timeoutId = setTimeout(() => {
        const error = new Error(`操作超過 ${timeout} 毫秒沒有回應`);
        error.code = 'timeout';
        reject(error);
      }, timeout);
    }),
    promise,
  ]).finally(() => {
    clearTimeout(timeoutId);
  });
}

export { toErrorResult, withTimeout };
