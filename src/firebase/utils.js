function toErrorResult(error) {
  return { ok: false, error: { code: error.code, message: error.message } };
}

export { toErrorResult };
