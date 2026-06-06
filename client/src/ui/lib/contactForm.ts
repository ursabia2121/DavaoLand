import { phpUiUrl } from "./phpUiBase";

export type ContactFormValues = {
  name: string;
  email: string;
  phone: string;
  message: string;
};

export type ContactFormErrors = Partial<Record<keyof ContactFormValues, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
/** Philippines mobile: +639XXXXXXXXX or 09XXXXXXXXX (10–11 digits after country/leading zero). */
const PHONE_RE = /^(?:\+63|0)9\d{9}$/;

export function normalizePhone(input: string): string {
  return input.replace(/[\s\-().]/g, "");
}

export function validateContactForm(values: ContactFormValues): ContactFormErrors {
  const errors: ContactFormErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const phone = normalizePhone(values.phone);
  const message = values.message.trim();

  if (!name) errors.name = "Your name is required.";
  else if (name.length < 2) errors.name = "Please enter your full name.";

  if (!email) errors.email = "Email is required.";
  else if (!EMAIL_RE.test(email)) errors.email = "Please enter a valid email address.";

  if (!values.phone.trim()) errors.phone = "Contact number is required.";
  else if (!PHONE_RE.test(phone)) {
    errors.phone = "Use a valid PH mobile number (e.g. +639171234567 or 09171234567).";
  }

  if (!message) errors.message = "Your message is required.";
  else if (message.length < 10) errors.message = "Please enter at least 10 characters.";

  return errors;
}

export function getSubmitContactInquiryEndpoint(): string {
  return phpUiUrl("/pages/contact/SubmitContactInquiry.php");
}
