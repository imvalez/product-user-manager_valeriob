const bufferModule = require('buffer');

if (!bufferModule.SlowBuffer) {
  bufferModule.SlowBuffer = Buffer;
}

module.exports = require('jsonwebtoken');
