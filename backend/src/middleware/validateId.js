const mongoose = require('mongoose');
const { AppError } = require('../utils/AppError');

function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(
        new AppError(`Invalid ${paramName} parameter: "${value}" is not a valid ID`, 400, 'INVALID_ID')
      );
    }
    return next();
  };
}

module.exports = { validateObjectId };
