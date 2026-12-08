// Logs every request as: [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
// The 'finish' event fires after the response is sent, so the status code is final.
function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${ms.toFixed(1)} ms]`);
  });

  next();
}

module.exports = requestLogger;
