import * as yup from "yup";
import {
  APPLICATION_TYPES,
  APPLICATION_STATUS,
  PAYMENT_METHODS,
} from "../models/Application.js";
import { COMPLAINT_CATEGORIES } from "../models/Complaint.js";

const passwordRules = yup
  .string()
  .required("Password is required")
  .min(8, "Password must be at least 8 characters")
  .matches(/[a-z]/, "Password must contain at least one lowercase letter")
  .matches(/[A-Z]/, "Password must contain at least one uppercase letter")
  .matches(/[0-9]/, "Password must contain at least one number")
  .matches(
    /[!@#$%^&*(),.?":{}|<>]/,
    "Password must contain at least one special character"
  );

export const registerSchema = yup.object({
  name: yup
    .string()
    .required("Name is required")
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),
  email: yup
    .string()
    .required("Email is required")
    .email("Please provide a valid email")
    .lowercase()
    .trim(),
  password: passwordRules,
});

export const loginSchema = yup.object({
  email: yup
    .string()
    .required("Email is required")
    .email("Please provide a valid email")
    .lowercase()
    .trim(),
  password: yup.string().required("Password is required"),
});

export const forgotPasswordSchema = yup.object({
  email: yup
    .string()
    .required("Email is required")
    .email("Please provide a valid email")
    .lowercase()
    .trim(),
});

export const resetPasswordSchema = yup.object({
  password: passwordRules,
  confirmPassword: yup
    .string()
    .required("Confirm password is required")
    .oneOf([yup.ref("password")], "Passwords must match"),
});

export const editProfileSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),
  email: yup.string().email("Please provide a valid email").lowercase().trim(),
});

export const changePasswordSchema = yup.object({
  oldPassword: yup.string().required("Current password is required"),
  newPassword: passwordRules,
  confirmPassword: yup
    .string()
    .required("Confirm password is required")
    .oneOf([yup.ref("newPassword")], "Passwords must match"),
});

/** Allow details as object or JSON string (multipart form-data). */
const detailsField = yup
  .mixed()
  .required("Application details are required")
  .transform((value) => {
    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    return value;
  })
  .test("is-object", "Details must be a valid object", (value) => {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  });

const homeNumberField = yup.mixed().nullable().optional();

export const homeNumberSchema = yup
  .string()
  .trim()
  .required("Home number is required")
  .matches(
    /^[A-Za-z0-9][A-Za-z0-9/ -]{0,19}$/,
    'Home number must be 1-20 characters using letters, digits, "-", "/" or spaces'
  );

export const postSchema = yup.object({
  type: yup.string().required("Type is required").oneOf(["notice", "event"], "Type must be notice or event"),
  title: yup
    .string()
    .trim()
    .required("Title is required")
    .min(3, "Title must be at least 3 characters")
    .max(120, "Title cannot exceed 120 characters"),
  date: yup
    .string()
    .required("Date is required")
    .test("valid-date", "Date must be a valid YYYY-MM-DD date", (value) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
      const parsed = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
    }),
  description: yup.string().trim().max(1000, "Description cannot exceed 1000 characters").default(""),
});

export const applicationSchema = yup.object({
  homeNumber: homeNumberField,
  home_number: homeNumberField,
  applicationType: yup
    .string()
    .required("Application type is required")
    .oneOf(APPLICATION_TYPES, `Application type must be one of: ${APPLICATION_TYPES.join(", ")}`),
  details: detailsField,
});

export const editApplicationSchema = yup.object({
  homeNumber: homeNumberField,
  home_number: homeNumberField,
  details: yup
    .mixed()
    .optional()
    .transform((value) => {
      if (value === undefined) return value;
      if (typeof value === "string") {
        try {
          return JSON.parse(value);
        } catch {
          return value;
        }
      }
      return value;
    })
    .test("is-object", "Details must be a valid object", (value) => {
      if (value === undefined) return true;
      return value !== null && typeof value === "object" && !Array.isArray(value);
    }),
  applicationType: yup
    .string()
    .optional()
    .oneOf(APPLICATION_TYPES, `Application type must be one of: ${APPLICATION_TYPES.join(", ")}`),
});

/** One party (male or female) of a marriage certificate application. */
export const marriagePartySchema = (label, draft = false) => {
  const need = (schema, message) => (draft ? schema.optional() : schema.required(message));
  const text = () =>
    yup.string().trim().transform((value) => (value === "" ? undefined : value));

  return yup.object({
    fullName: need(text(), `${label} full name is required`)
      .min(2, `${label} full name must be at least 2 characters`)
      .max(100, `${label} full name cannot exceed 100 characters`),
    citizenNo: need(text(), `${label} citizenship number is required`).matches(
      /^[0-9][0-9/ -]{2,28}[0-9]$/,
      `${label} citizenship number must be 4-30 characters using digits, "-", "/" or spaces`
    ),
    phone: need(text(), `${label} phone is required`).matches(
      /^(97|98)\d{8}$/,
      `${label} phone must be 10 digits starting with 97 or 98`
    ),
    email: need(text().lowercase(), `${label} email is required`)
      .email(`${label} email is invalid`)
      .matches(/^\S+@\S+\.\S+$/, `${label} email is invalid`),
  });
};

export const complaintSchema = yup.object({
  title: yup
    .string()
    .required("Title is required")
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(150, "Title cannot exceed 150 characters"),
  description: yup
    .string()
    .required("Description is required")
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(2000, "Description cannot exceed 2000 characters"),
  category: yup
    .string()
    .required("Category is required")
    .oneOf(
      COMPLAINT_CATEGORIES,
      `Category must be one of: ${COMPLAINT_CATEGORIES.join(", ")}`
    ),
});

export const editComplaintSchema = yup.object({
  title: yup
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(150, "Title cannot exceed 150 characters"),
  description: yup
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(2000, "Description cannot exceed 2000 characters"),
  category: yup
    .string()
    .oneOf(
      COMPLAINT_CATEGORIES,
      `Category must be one of: ${COMPLAINT_CATEGORIES.join(", ")}`
    ),
});

export const feedbackSchema = yup.object({
  subject: yup
    .string()
    .required("Subject is required")
    .trim()
    .min(3, "Subject must be at least 3 characters")
    .max(150, "Subject cannot exceed 150 characters"),
  rating: yup
    .number()
    .transform((value, original) =>
      original === "" || original === null || original === undefined
        ? undefined
        : Number(original)
    )
    .required("Rating is required")
    .integer("Rating must be an integer")
    .min(1, "Rating must be at least 1")
    .max(5, "Rating cannot exceed 5"),
  message: yup
    .string()
    .required("Message is required")
    .trim()
    .min(5, "Message must be at least 5 characters")
    .max(2000, "Message cannot exceed 2000 characters"),
});

export const paymentSchema = yup.object({
  method: yup
    .string()
    .required("Payment method is required")
    .oneOf(PAYMENT_METHODS, `Payment method must be one of: ${PAYMENT_METHODS.join(", ")}`),
  walletNumber: yup
    .string()
    .trim()
    .when("method", {
      is: (method) => method === "eSewa" || method === "Khalti",
      then: (schema) =>
        schema
          .required("Wallet number is required")
          .matches(/^(97|98)\d{8}$/, "Wallet number must be 10 digits starting with 97 or 98"),
      otherwise: (schema) => schema.notRequired(),
    }),
  pin: yup
    .string()
    .when("method", {
      is: (method) => method === "eSewa" || method === "Khalti",
      then: (schema) =>
        schema
          .required("PIN is required")
          .matches(/^\d{4}$/, "PIN must be 4 digits"),
      otherwise: (schema) => schema.notRequired(),
    }),
});

export const staffApplicationStatusSchema = yup.object({
  status: yup
    .string()
    .required("Status is required")
    .oneOf(
      APPLICATION_STATUS.filter((s) => s !== "Pending"),
      "Status must be Approved or Rejected"
    ),
  remarks: yup.string().trim().max(500, "Remarks cannot exceed 500 characters"),
});

export const assistantAskSchema = yup.object({
  question: yup
    .string()
    .trim()
    .required("Question is required")
    .max(500, "Question cannot exceed 500 characters"),
  service: yup
    .string()
    .required("Service is required")
    .oneOf(APPLICATION_TYPES, `Service must be one of: ${APPLICATION_TYPES.join(", ")}`),
});

export const mongoIdParamSchema = yup.object({
  id: yup
    .string()
    .required("ID is required")
    .matches(/^[0-9a-fA-F]{24}$/, "Invalid ID format"),
});
