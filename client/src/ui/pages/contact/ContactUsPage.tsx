import { useEffect, useState, type FormEvent } from "react";
import { brandBtnPrimary } from "../../lib/brand";
import {
  getSubmitContactInquiryEndpoint,
  validateContactForm,
  type ContactFormErrors,
  type ContactFormValues,
} from "../../lib/contactForm";

const initialValues: ContactFormValues = {
  name: "",
  email: "",
  phone: "",
  message: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-brand-950 shadow-sm transition duration-200 placeholder:text-slate-400 hover:border-brand-200 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200/80";

const inputErrorClass = "border-rose-300 focus:border-rose-400 focus:ring-rose-100";

export function ContactUsPage() {
  const [values, setValues] = useState<ContactFormValues>(initialValues);
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Contact Us | DavaoLand Connect";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  function updateField<K extends keyof ContactFormValues>(key: K, value: ContactFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (status) setStatus(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validation = validateContactForm(values);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      setStatus({ type: "error", text: "Please fix the highlighted fields and try again." });
      return;
    }

    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch(getSubmitContactInquiryEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          message: values.message.trim(),
        }),
      });
      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        throw new Error(data.message ?? "Could not send your message. Please try again.");
      }
      setValues(initialValues);
      setErrors({});
      setStatus({
        type: "success",
        text: data.message ?? "Thank you! Your message was sent successfully.",
      });
    } catch (err) {
      setStatus({
        type: "error",
        text: err instanceof Error ? err.message : "Something went wrong. Please try again later.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="bg-white">
      <section className="relative isolate overflow-hidden bg-brand-900">
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(184,155,114,0.18),transparent_55%)]"
          aria-hidden
        />
        <div className="relative mx-auto max-w-3xl px-4 py-10 sm:py-14">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">Get in touch</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight !text-white sm:text-4xl">Contact Us</h1>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <div className="space-y-4 text-sm leading-relaxed text-slate-600 sm:text-[0.9375rem]">
          <p className="text-base font-semibold uppercase tracking-wide text-brand-900 sm:text-lg">Contact Us</p>
          <p>
            We&apos;d like to hear from you. You may want to schedule a tripping, ask for more information, buy or sell
            a property, or talk about Davao&apos;s new property developments. We like getting email all day everyday.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-8 rounded-2xl border border-slate-200 bg-gradient-to-br from-brand-50/80 to-white p-5 shadow-soft sm:mt-10 sm:p-8"
        >
          <h2 className="text-lg font-semibold text-brand-950">Send us a message</h2>
          <p className="mt-1 text-sm text-slate-500">All fields are required.</p>

          {status ? (
            <div
              role="alert"
              className={[
                "mt-5 rounded-xl border px-4 py-3 text-sm",
                status.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-rose-200 bg-rose-50 text-rose-900",
              ].join(" ")}
            >
              {status.text}
            </div>
          ) : null}

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="contact-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Your Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="contact-name"
                name="name"
                type="text"
                required
                autoComplete="name"
                placeholder="James Smith"
                value={values.name}
                onChange={(e) => updateField("name", e.target.value)}
                className={[inputClass, errors.name ? inputErrorClass : ""].filter(Boolean).join(" ")}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? "contact-name-error" : undefined}
              />
              {errors.name ? (
                <p id="contact-name-error" className="mt-1.5 text-xs text-rose-600">
                  {errors.name}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="contact-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Email <span className="text-rose-600">*</span>
              </label>
              <input
                id="contact-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="jamesmith@gmail.com"
                value={values.email}
                onChange={(e) => updateField("email", e.target.value)}
                className={[inputClass, errors.email ? inputErrorClass : ""].filter(Boolean).join(" ")}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "contact-email-error" : undefined}
              />
              {errors.email ? (
                <p id="contact-email-error" className="mt-1.5 text-xs text-rose-600">
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="contact-phone" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Your Contact Number <span className="text-rose-600">*</span>
              </label>
              <input
                id="contact-phone"
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                placeholder="+639*********"
                value={values.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                className={[inputClass, errors.phone ? inputErrorClass : ""].filter(Boolean).join(" ")}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? "contact-phone-error" : undefined}
              />
              {errors.phone ? (
                <p id="contact-phone-error" className="mt-1.5 text-xs text-rose-600">
                  {errors.phone}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="contact-message" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Your Message <span className="text-rose-600">*</span>
              </label>
              <textarea
                id="contact-message"
                name="message"
                required
                rows={5}
                placeholder="Your Message"
                value={values.message}
                onChange={(e) => updateField("message", e.target.value)}
                className={[inputClass, "resize-y min-h-[7rem]", errors.message ? inputErrorClass : ""]
                  .filter(Boolean)
                  .join(" ")}
                aria-invalid={!!errors.message}
                aria-describedby={errors.message ? "contact-message-error" : undefined}
              />
              {errors.message ? (
                <p id="contact-message-error" className="mt-1.5 text-xs text-rose-600">
                  {errors.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="submit" disabled={busy} className={[brandBtnPrimary, busy ? "opacity-70" : ""].join(" ")}>
              {busy ? "Sending…" : "Send message"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
