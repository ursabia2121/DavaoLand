import { FormEvent, useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { AdminPageShell } from "../AdminLayout";
import { useNavigate, useSearchParams } from "react-router-dom";

const SAVE_LISTING_ENDPOINT = "http://localhost/restate/client/src/ui/admin/AddClients/AllClients.php";

const typeClientOptions = ["", "Sale", "Rent"] as const;
const propertyTypeOptions = ["", "Lot", "Land", "Apartment", "Condo", "House and lot"] as const;
const lotSizeUnits = ["Square Kilometre", "Square Metre", "Square Mile", "Hectare", "Acre"] as const;
const imageFieldConfigs = [
  { key: "FeaturedImage", label: "Featured Image" },
  { key: "Gallery1", label: "Gallery 1" },
  { key: "Gallery2", label: "Gallery 2" },
  { key: "Gallery3", label: "Gallery 3" },
  { key: "Gallery4", label: "Gallery 4" },
  { key: "Gallery5", label: "Gallery 5" },
  { key: "Gallery6", label: "Gallery 6" }
] as const;

type ImageFieldKey = (typeof imageFieldConfigs)[number]["key"];
type ListingFormState = {
  OwnersFName: string;
  OwnersLName: string;
  OwnersContact: string;
  OwnersEmail: string;
  TypeClient: string;
  Bedroom: string;
  CR: string;
  LotSize: string;
  LotSizeUnit: string;
  PropertyType: string;
  Baranggay: string;
  City: string;
  FullAddress: string;
  LotPrice: string;
  LotPapers: string;
  Features1: string;
  Features2: string;
  Features3: string;
  Features4: string;
  Features5: string;
  Features6: string;
  Features7: string;
  Features8: string;
};

const initialFormState: ListingFormState = {
  OwnersFName: "",
  OwnersLName: "",
  OwnersContact: "",
  OwnersEmail: "",
  TypeClient: "",
  Bedroom: "",
  CR: "",
  LotSize: "",
  LotSizeUnit: "Square Metre",
  PropertyType: "",
  Baranggay: "",
  City: "",
  FullAddress: "",
  LotPrice: "",
  LotPapers: "",
  Features1: "",
  Features2: "",
  Features3: "",
  Features4: "",
  Features5: "",
  Features6: "",
  Features7: "",
  Features8: ""
};

export function AddClients() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState<ListingFormState>(initialFormState);
  const [images, setImages] = useState<Partial<Record<ImageFieldKey, File>>>({});
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof ListingFormState | "FeaturedImage", string>>>({});
  const fieldRefs = useRef<Partial<Record<keyof ListingFormState | "FeaturedImage", HTMLElement | null>>>({});

  function setFieldRef(key: keyof ListingFormState | "FeaturedImage", element: HTMLElement | null) {
    fieldRefs.current[key] = element;
  }

  function focusField(key: keyof ListingFormState | "FeaturedImage") {
    const element = fieldRefs.current[key];
    if (!element) return;
    element.scrollIntoView({ behavior: "smooth", block: "center" });
    if ("focus" in element && typeof element.focus === "function") {
      element.focus();
    }
  }

  const previews = useMemo(() => {
    const next: Partial<Record<ImageFieldKey, string>> = {};
    imageFieldConfigs.forEach(({ key }) => {
      const file = images[key];
      if (file) {
        next[key] = URL.createObjectURL(file);
      }
    });
    return next;
  }, [images]);

  useEffect(() => {
    return () => {
      Object.values(previews).forEach((value) => {
        if (value) URL.revokeObjectURL(value);
      });
    };
  }, [previews]);

  useEffect(() => {
    const preset = searchParams.get("preset");
    const pt = searchParams.get("propertyType");
    if (preset !== "sale" && !pt) return;
    setForm((prev) => ({
      ...prev,
      ...(preset === "sale" ? { TypeClient: "Sale" } : {}),
      ...(pt ? { PropertyType: decodeURIComponent(pt.trim()) } : {}),
    }));
  }, [searchParams]);

  function handleTextChange(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  }

  function handleImageChange(key: ImageFieldKey, fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setIsError(true);
      setMessage(`${key} must be an image file.`);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setIsError(true);
      setMessage(`${key} must be below 5MB.`);
      return;
    }

    setImages((prev) => ({ ...prev, [key]: file }));
    if (key === "FeaturedImage") {
      setFieldErrors((prev) => ({ ...prev, FeaturedImage: "" }));
    }
    setMessage("");
  }

  function validateForm() {
    const nextErrors: Partial<Record<keyof ListingFormState | "FeaturedImage", string>> = {};
    const requiredFieldMessages: Array<[keyof ListingFormState, string]> = [
      ["OwnersFName", "Owner first name is required."],
      ["OwnersLName", "Owner last name is required."],
      ["OwnersContact", "Owner contact is required."],
      ["OwnersEmail", "Owner email is required."],
      ["TypeClient", "Please choose a type of client."],
      ["City", "City is required."],
      ["Baranggay", "Baranggay is required."],
      ["LotPrice", "Lot price is required."],
      ["LotPapers", "Lot papers is required."],
      ["FullAddress", "Full address is required."]
    ];

    requiredFieldMessages.forEach(([key, errorMessage]) => {
      if (!form[key].trim()) nextErrors[key] = errorMessage;
    });

    if (form.TypeClient && !["Sale", "Rent"].includes(form.TypeClient)) {
      nextErrors.TypeClient = "Please choose a type of client.";
    }

    if (!images.FeaturedImage) {
      nextErrors.FeaturedImage = "Featured image is required.";
    }

    if (form.OwnersEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.OwnersEmail.trim())) {
      nextErrors.OwnersEmail = "Please enter a valid owner email.";
    }

    return nextErrors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");
    const validationErrors = validateForm();
    setFieldErrors(validationErrors);

    const firstErrorKey = Object.keys(validationErrors)[0] as keyof ListingFormState | "FeaturedImage" | undefined;
    if (firstErrorKey) {
      setIsError(true);
      setMessage(validationErrors[firstErrorKey] ?? "Please fill out all required fields.");
      focusField(firstErrorKey);
      setIsSubmitting(false);
      return;
    }

    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      payload.append(key, value);
    });
    payload.set("TypeClient", form.TypeClient.trim());

    imageFieldConfigs.forEach(({ key }) => {
      const file = images[key];
      if (file) payload.append(key, file);
    });

    try {
      const response = await fetch(SAVE_LISTING_ENDPOINT, {
        method: "POST",
        body: payload
      });
      const raw = await response.text();
      let data: { success?: boolean; message?: string; error?: string; field?: keyof ListingFormState | "FeaturedImage" };

      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(`Server returned invalid JSON: ${raw.slice(0, 180)}`);
      }

      if (!response.ok || !data.success) {
        const backendMessage = data.error || data.message || "Failed to save listing.";
        if (data.field) {
          setFieldErrors((prev) => ({ ...prev, [data.field as keyof ListingFormState | "FeaturedImage"]: backendMessage }));
          focusField(data.field);
        }
        throw new Error(backendMessage);
      }

      setIsError(false);
      setMessage(data.message ?? "Listing saved successfully.");
      setFieldErrors({});
      setForm(initialFormState);
      setImages({});
    } catch (error) {
      setIsError(true);
      const errorMessage = error instanceof Error ? error.message : "Failed to save listing.";
      setMessage(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AdminPageShell title="Add Clients">
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <button
          type="button"
          onClick={() => navigate("/admin/clients")}
          className="mb-4 inline-flex items-center rounded-xl bg-[#0f4c81] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0c3d68] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f4c81] focus-visible:ring-offset-2"
        >
          ← Go Back to All Clients
        </button>
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Owner First Name *" name="OwnersFName" value={form.OwnersFName} onChange={handleTextChange} error={fieldErrors.OwnersFName} inputRef={(element) => setFieldRef("OwnersFName", element)} />
            <Input label="Owner Last Name *" name="OwnersLName" value={form.OwnersLName} onChange={handleTextChange} error={fieldErrors.OwnersLName} inputRef={(element) => setFieldRef("OwnersLName", element)} />
            <Input label="Owner Contact *" name="OwnersContact" value={form.OwnersContact} onChange={handleTextChange} error={fieldErrors.OwnersContact} inputRef={(element) => setFieldRef("OwnersContact", element)} />
            <Input label="Owner Email *" name="OwnersEmail" type="email" value={form.OwnersEmail} onChange={handleTextChange} error={fieldErrors.OwnersEmail} inputRef={(element) => setFieldRef("OwnersEmail", element)} />

            <Select label="Type of Client *" name="TypeClient" value={form.TypeClient} onChange={handleTextChange} error={fieldErrors.TypeClient} selectRef={(element) => setFieldRef("TypeClient", element)}>
              {typeClientOptions.map((option) => (
                <option key={option} value={option}>
                  {option || "Choose Type"}
                </option>
              ))}
            </Select>

            <Select label="Property type" name="PropertyType" value={form.PropertyType} onChange={handleTextChange}>
              {propertyTypeOptions.map((option) => (
                <option key={option || "_empty"} value={option}>
                  {option || "Select type (optional)"}
                </option>
              ))}
            </Select>

            <div className="grid grid-cols-2 gap-2">
              <Input label="Lot Size Value" name="LotSize" value={form.LotSize} onChange={handleTextChange} />
              <Select label="Lot Size Unit" name="LotSizeUnit" value={form.LotSizeUnit} onChange={handleTextChange}>
                {lotSizeUnits.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </div>

            <Input label="Bedrooms" name="Bedroom" type="number" value={form.Bedroom} onChange={handleTextChange} />
            <Input label="Comfort Rooms (CR)" name="CR" type="number" value={form.CR} onChange={handleTextChange} />
            <Input label="Baranggay *" name="Baranggay" value={form.Baranggay} onChange={handleTextChange} error={fieldErrors.Baranggay} inputRef={(element) => setFieldRef("Baranggay", element)} />
            <Input label="City *" name="City" value={form.City} onChange={handleTextChange} error={fieldErrors.City} inputRef={(element) => setFieldRef("City", element)} />
            <Input label="Lot Price *" name="LotPrice" type="number" value={form.LotPrice} onChange={handleTextChange} error={fieldErrors.LotPrice} inputRef={(element) => setFieldRef("LotPrice", element)} />
            <Input label="Lot Papers *" name="LotPapers" value={form.LotPapers} onChange={handleTextChange} error={fieldErrors.LotPapers} inputRef={(element) => setFieldRef("LotPapers", element)} />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Full Address</label>
            <textarea
              name="FullAddress"
              value={form.FullAddress}
              onChange={handleTextChange}
              rows={2}
              ref={(element) => setFieldRef("FullAddress", element)}
              className={`w-full rounded-xl border px-3 py-2 outline-none focus:border-violet-400 ${
                fieldErrors.FullAddress ? "border-red-500" : "border-slate-300"
              }`}
            />
            {fieldErrors.FullAddress ? <p className="mt-1 text-xs text-red-600">{fieldErrors.FullAddress}</p> : null}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Feature 1" name="Features1" value={form.Features1} onChange={handleTextChange} />
            <Input label="Feature 2" name="Features2" value={form.Features2} onChange={handleTextChange} />
            <Input label="Feature 3" name="Features3" value={form.Features3} onChange={handleTextChange} />
            <Input label="Feature 4" name="Features4" value={form.Features4} onChange={handleTextChange} />
            <Input label="Feature 5" name="Features5" value={form.Features5} onChange={handleTextChange} />
            <Input label="Feature 6" name="Features6" value={form.Features6} onChange={handleTextChange} />
            <Input label="Feature 7" name="Features7" value={form.Features7} onChange={handleTextChange} />
            <Input label="Feature 8" name="Features8" value={form.Features8} onChange={handleTextChange} />
          </div>

          <div>
            <h2 className="mb-2 text-lg font-semibold text-slate-900">Property Images</h2>
            <p className="mb-4 text-sm text-slate-500">Upload one image per field. Allowed types: JPG, PNG, WEBP, GIF (max 5MB each).</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {imageFieldConfigs.map(({ key, label }) => (
                <div key={key} className="rounded-xl border border-slate-200 p-3">
                  <label className="mb-2 block text-sm font-medium text-slate-700">{label}{key === "FeaturedImage" ? " *" : ""}</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) => handleImageChange(key, event.target.files)}
                    ref={key === "FeaturedImage" ? (element) => setFieldRef("FeaturedImage", element) : undefined}
                    className="w-full text-xs"
                  />
                  {key === "FeaturedImage" && fieldErrors.FeaturedImage ? (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.FeaturedImage}</p>
                  ) : null}
                  {previews[key] ? (
                    <img src={previews[key]} alt={label} className="mt-2 h-28 w-full rounded-lg object-cover" />
                  ) : (
                    <div className="mt-2 grid h-28 place-items-center rounded-lg bg-slate-100 text-xs text-slate-500">No image selected</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {message ? <p className={`text-sm ${isError ? "text-red-600" : "text-green-600"}`}>{message}</p> : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-[#3d2478] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2f1d5f] disabled:opacity-60"
          >
            {isSubmitting ? "Saving..." : "Save Listing"}
          </button>
        </form>
      </section>
    </AdminPageShell>
  );
}

type InputProps = {
  label: string;
  name: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  error?: string;
  inputRef?: (element: HTMLInputElement | null) => void;
};

function Input({ label, name, value, onChange, type = "text", error, inputRef }: InputProps) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        ref={inputRef}
        className={`w-full rounded-xl border px-3 py-2 outline-none focus:border-violet-400 ${
          error ? "border-red-500" : "border-slate-300"
        }`}
      />
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

type SelectProps = {
  label: string;
  name: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLSelectElement>) => void;
  children: ReactNode;
  error?: string;
  selectRef?: (element: HTMLSelectElement | null) => void;
};

function Select({ label, name, value, onChange, children, error, selectRef }: SelectProps) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <select
        name={name}
        value={value}
        onChange={onChange}
        ref={selectRef}
        className={`w-full rounded-xl border px-3 py-2 outline-none focus:border-violet-400 ${
          error ? "border-red-500" : "border-slate-300"
        }`}
      >
        {children}
      </select>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
