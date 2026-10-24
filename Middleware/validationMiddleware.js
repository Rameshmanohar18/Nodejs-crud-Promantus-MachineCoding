import AppError from "../Utils/AppError.js";

const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      return next(new AppError(error.details.map(({ message }) => message).join("; "), 400));
    }
    req.body = value;
    next();
  };
};
export default validate;
