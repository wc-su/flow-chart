function toErrorResult(error, messageTable) {
  const message = messageTable ? (messageTable[error.code] ?? '發生錯誤，請稍後再試') : error.message;
  return {
    ok: false,
    error: { code: error.code, message },
  };
}

export { toErrorResult };
