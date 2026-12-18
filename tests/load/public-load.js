function assertHealthy(requestParams, response, context, ee, next) {
  if (response.statusCode !== 200 || response.body?.status !== "ok") {
    return next(new Error(`Health check failed with ${response.statusCode}`));
  }
  return next();
}

module.exports = { assertHealthy };
