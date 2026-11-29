const allowedLevels = ["Beginner", "Intermediate", "Advanced"];
const allowedStatuses = ["draft", "published", "archived"];

export const validateCreateCourseBody = (body) => {
  const errors = [];

  if (!body.title?.trim()) errors.push("Title is required.");
  if (!body.description?.trim()) errors.push("Description is required.");
  if (!body.duration?.trim()) errors.push("Duration is required.");
  if (!body.category?.trim()) errors.push("Category is required.");

  if (!allowedLevels.includes(body.level)) {
    errors.push(`Level must be one of: ${allowedLevels.join(", ")}.`);
  }

  for (const field of ["price", "originalPrice"]) {
    if (body[field] !== undefined && body[field] !== "") {
      const value = Number(body[field]);
      if (!Number.isFinite(value) || value < 0) {
        errors.push(`${field} must be zero or greater.`);
      }
    }
  }

  if (body.status && !allowedStatuses.includes(body.status)) {
    errors.push(`Status must be one of: ${allowedStatuses.join(", ")}.`);
  }

  return errors;
};
